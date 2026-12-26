import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import * as googleTts from 'google-tts-api';
import { getAppDb } from '../db/database';
import {
  DEFAULT_MAYA_TTS_VOICE,
  getEffectiveCustomTtsConfig,
  synthesizeViaCustomTtsApi,
} from './maya_tts_client';
import { isAuthFailureError } from './mb_render_plan';
import {
  isGeminiNarrationVoice,
  isMaya2Voice,
  type MBMoodThemeId,
  type MBNarrationStyleId,
  type MBSceneBeat,
  type MBVoiceId,
} from '../../shared/mbRahasyaTypes';
import type { EdgeWordBoundary } from '../../shared/mbVaultQuality';

const execFileAsync = promisify(execFile);

export interface SynthesizedVoiceResult {
  wavPath: string;
  durationSec: number;
  providerUsed: string;
  voiceName: string;
  fallbackUsed: boolean;
  warning?: string;
  warnings?: string[];
  maya2Unavailable?: boolean;
  wordBoundaries?: EdgeWordBoundary[];
  leadingTrimSec?: number;
}

export interface SoundtrackMixOptions {
  totalDurationSec: number;
  voiceWavPath: string;
  themeId: MBMoodThemeId;
  sceneStartsSec: Array<{ startSec: number; role: MBSceneBeat['role']; hookShift: boolean }>;
  musicEnabled: boolean;
  musicVolume: number; // 0..1 (mapped cleanly under voice)
  sfxEnabled: boolean;
  workDir: string;
  outWavPath: string;
}

export async function probeAudioDurationSec(filePath: string): Promise<number> {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ]);
    const val = Number(stdout.trim());
    return Number.isFinite(val) && val > 0 ? Number(val.toFixed(3)) : 0;
  } catch {
    return 0;
  }
}

export function cleanSpeechTextForHindiTts(raw: string): string {
  return raw
    .replace(/[#*_`~]/g, '')
    .replace(/\s*\.\.\.+\s*/g, ', ')
    .replace(/[—–]+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getProsodyForRole(
  role: MBSceneBeat['role'],
  variant: 'madhur' | 'swara'
): { ratePct: number; pitchHz: number } {
  const isMale = variant === 'madhur';
  switch (role) {
    case 'hook':
      return { ratePct: isMale ? 4 : 3, pitchHz: isMale ? -3 : 0 };
    case 'mystery':
      return { ratePct: -5, pitchHz: isMale ? -5 : -2 };
    case 'reveal':
      return { ratePct: -3, pitchHz: isMale ? -4 : -1 };
    case 'twist':
      return { ratePct: -2, pitchHz: isMale ? -3 : 1 };
    case 'cta':
      return { ratePct: 4, pitchHz: isMale ? -2 : 1 };
    case 'setup':
    default:
      return { ratePct: 0, pitchHz: isMale ? -3 : 0 };
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  return Promise.race([
    promise,
    new Promise<T>((_res, rej) => {
      timer = setTimeout(() => rej(new Error(`${label} timed out after ${ms}ms`)), ms);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function collectStreamBuffer(stream: NodeJS.ReadableStream, timeoutMs: number): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let settled = false;
    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) reject(err);
      else resolve(Buffer.concat(chunks));
    };
    const timer = setTimeout(() => {
      try {
        (stream as { destroy?: () => void }).destroy?.();
      } catch {
        // ignore
      }
      finish(new Error(`Edge TTS stream timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    stream.on('data', (chunk: Buffer | Uint8Array | string) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    stream.on('error', (err: unknown) => finish(err instanceof Error ? err : new Error(String(err))));
    stream.on('end', () => finish());
    stream.on('close', () => {
      // Only treat close as error if zero bytes were collected
      if (chunks.length === 0) finish(new Error('Edge TTS stream closed with zero audio data'));
      else finish();
    });
  });
}

function collectOptionalMetadataBoundaries(
  metadataStream: NodeJS.ReadableStream | null | undefined,
  timeoutMs: number
): Promise<EdgeWordBoundary[]> {
  if (!metadataStream) return Promise.resolve([]);
  return new Promise<EdgeWordBoundary[]>((resolve) => {
    const out: EdgeWordBoundary[] = [];
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(out);
    };
    const timer = setTimeout(finish, timeoutMs);
    metadataStream.on('data', (chunk: Buffer | Uint8Array | string) => {
      try {
        const parsed = JSON.parse(chunk.toString()) as {
          Metadata?: Array<{ Type?: string; Data?: { Offset?: number; Duration?: number; text?: { Text?: string } } }>;
        };
        for (const item of parsed.Metadata || []) {
          if (item.Type === 'WordBoundary' && item.Data && typeof item.Data.Offset === 'number') {
            const word = String(item.Data.text?.Text || '').trim();
            if (!word) continue;
            // Edge TTS offsets & durations are in 100-nanosecond ticks (1e7 per second)
            out.push({
              text: word,
              offsetSec: item.Data.Offset / 10_000_000,
              durationSec: Math.max(0.05, (item.Data.Duration || 0) / 10_000_000),
            });
          }
        }
      } catch {
        // Ignore malformed metadata chunks safely; audio remains intact
      }
    });
    metadataStream.on('error', finish);
    metadataStream.on('end', finish);
    metadataStream.on('close', finish);
  });
}

async function tryEdgeHindiSynthesis(params: {
  text: string;
  voiceName: 'hi-IN-MadhurNeural' | 'hi-IN-SwaraNeural';
  ratePct: number;
  pitchHz: number;
  outMp3Path: string;
}): Promise<{ ok: boolean; wordBoundaries: EdgeWordBoundary[] }> {
  const rateStr = `${params.ratePct >= 0 ? '+' : ''}${params.ratePct}%`;
  const pitchStr = `${params.pitchHz >= 0 ? '+' : ''}${params.pitchHz}Hz`;

  // Retry 3 times with a brand-new WebSocket connection (fixes intermittent msedge-tts 2.1.1 early-close bug)
  for (let attempt = 1; attempt <= 3; attempt++) {
    const tts = new MsEdgeTTS();
    try {
      const fmt =
        attempt === 3
          ? OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
          : OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3;
      const metaOpts = attempt === 3 ? undefined : { wordBoundaryEnabled: true };
      await withTimeout(tts.setMetadata(params.voiceName, fmt, metaOpts), 12_000, 'Edge TTS handshake');

      const opts = attempt === 3 ? undefined : { rate: rateStr, pitch: pitchStr };
      const { audioStream, metadataStream } = tts.toStream(params.text, opts);
      const [buf, wordBoundaries] = await Promise.all([
        collectStreamBuffer(audioStream as NodeJS.ReadableStream, 22_000),
        collectOptionalMetadataBoundaries(metadataStream as NodeJS.ReadableStream | null, 22_000),
      ]);
      if (buf.length >= 1024) {
        fs.writeFileSync(params.outMp3Path, buf);
        return { ok: true, wordBoundaries };
      }
    } catch {
      // brief jitter backoff before fresh socket retry
      await new Promise((r) => setTimeout(r, 350 * attempt));
    } finally {
      try {
        tts.close();
      } catch {
        // ignore close errors
      }
    }
  }
  return { ok: false, wordBoundaries: [] };
}

async function tryGoogleHindiSynthesis(text: string, outMp3Path: string): Promise<boolean> {
  try {
    // google-tts-api supports ~200 chars per call; chunk safely on sentences
    const parts = await googleTts.getAllAudioBase64(text, {
      lang: 'hi',
      slow: false,
      timeout: 12_000,
      splitPunct: '।,.?!',
    });
    if (!parts || parts.length === 0) return false;
    const buffers = parts.map((p) => Buffer.from(p.base64, 'base64')).filter((b) => b.length > 0);
    if (buffers.length === 0) return false;
    fs.writeFileSync(outMp3Path, Buffer.concat(buffers));
    return true;
  } catch {
    return false;
  }
}

/**
 * Broadcast storytelling mastering chain:
 * - Cuts low rumble below 75Hz
 * - Adds subtle warm chest resonance at 145Hz
 * - Adds crisp vocal clarity/presence at 3.2kHz
 * - Smooth dynamic compression for punchy Reels/Shorts delivery
 * - EBU R128 loudness normalization (-15 LUFS)
 */
export async function masterVoiceToWav(inputPath: string, outWavPath: string): Promise<void> {
  await execFileAsync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-i',
    inputPath,
    '-af',
    [
      'silenceremove=start_periods=1:start_silence=0.04:start_threshold=-44dB',
      'areverse',
      'silenceremove=start_periods=1:start_silence=0.08:start_threshold=-44dB',
      'areverse',
      'highpass=f=75',
      'equalizer=f=145:t=q:w=1.2:g=2.6',
      'equalizer=f=3200:t=q:w=1.8:g=2.0',
      'acompressor=threshold=-18dB:ratio=1.5:attack=18:release=180:makeup=1.0',
      'alimiter=limit=0.92',
      'loudnorm=I=-15:TP=-1.0:LRA=11',
    ].join(','),
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    outWavPath,
  ]);
}

export async function createSilentStereoWav(outWavPath: string, durationSec: number): Promise<void> {
  await execFileAsync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'anullsrc=r=48000:cl=stereo',
    '-t',
    Math.max(0.15, durationSec).toFixed(3),
    '-c:a',
    'pcm_s16le',
    outWavPath,
  ]);
}

/**
 * Synthesizes a single MB Rahasya scene narration beat (100% Zero-AI runtime):
 * - Optional custom Maya2 Hindi TTS HTTP endpoint (POST /v1/tts)
 * - Free Edge Neural Hindi (hi-IN-MadhurNeural / hi-IN-SwaraNeural) with real WordBoundary timestamps
 * - Free Google Hindi TTS backup
 * - Legacy Gemini TTS voice IDs automatically route to Edge Neural Hindi with no AI API calls.
 */
export async function synthesizeMbSceneVoice(params: {
  text: string;
  preferredProvider: MBVoiceId;
  role: MBSceneBeat['role'];
  narrationStyle?: MBNarrationStyleId;
  customStylePrompt?: string;
  workDir: string;
  fileStem: string;
  lockEdgeVoice?: 'hi-IN-MadhurNeural' | 'hi-IN-SwaraNeural';
  allowGenderSwitch?: boolean;
  skipMaya2?: boolean;
}): Promise<SynthesizedVoiceResult> {
  const cleaned = cleanSpeechTextForHindiTts(params.text);
  const rawMp3 = path.join(params.workDir, `${params.fileStem}.mp3`);
  const masteredWav = path.join(params.workDir, `${params.fileStem}.wav`);

  if (!cleaned) {
    await createSilentStereoWav(masteredWav, 3.0);
    return {
      wavPath: masteredWav,
      durationSec: 3.0,
      providerUsed: 'silent_empty',
      voiceName: 'none',
      fallbackUsed: true,
      warning: 'Scene narration text was empty.',
      warnings: ['Scene narration text was empty.'],
    };
  }

  let fallbackUsed = false;
  let maya2Unavailable = false;
  const collectedWarnings: string[] = [];
  const pushWarning = (w: string) => {
    if (w && !collectedWarnings.includes(w)) collectedWarnings.push(w);
  };

  // Custom Maya2 Hindi TTS HTTP API (POST /v1/tts)
  if (isMaya2Voice(params.preferredProvider) && !params.skipMaya2) {
    const rawCustomWav = path.join(params.workDir, `${params.fileStem}_maya2_raw.wav`);
    const cfg = await getEffectiveCustomTtsConfig(getAppDb());
    if (!cfg.apiKey) {
      fallbackUsed = true;
      maya2Unavailable = true;
      pushWarning('Maya2 TTS API key is not configured — fell back to default free Hindi TTS.');
    } else {
      try {
        const synthRes = await synthesizeViaCustomTtsApi({
          baseUrl: cfg.url,
          apiKey: cfg.apiKey,
          text: cleaned,
          lang: 'hi',
          voice: DEFAULT_MAYA_TTS_VOICE,
          normalize: true,
          outWavPath: rawCustomWav,
        });
        await masterVoiceToWav(rawCustomWav, masteredWav);
        const durationSec = (await probeAudioDurationSec(masteredWav)) || 4.0;
        try {
          fs.unlinkSync(rawCustomWav);
        } catch {
          // ignore cleanup
        }
        return {
          wavPath: masteredWav,
          durationSec,
          providerUsed: params.preferredProvider,
          voiceName: `${synthRes.serviceName} (${synthRes.voiceUsed})`,
          fallbackUsed: false,
        };
      } catch (err) {
        fallbackUsed = true;
        maya2Unavailable = true;
        const reason = isAuthFailureError(err)
          ? 'auth rejected / API key invalid'
          : err instanceof Error
            ? err.message
            : 'network error';
        pushWarning(`Maya2 TTS unavailable (${reason}) — fell back to default free Hindi TTS.`);
      }
    }
  } else if (isMaya2Voice(params.preferredProvider) && params.skipMaya2) {
    fallbackUsed = true;
    maya2Unavailable = true;
  }

  // Zero-AI mode: reroute any legacy Gemini TTS voice IDs to free Edge Neural Hindi
  if (isGeminiNarrationVoice(params.preferredProvider)) {
    fallbackUsed = true;
    pushWarning('Zero-AI mode active: Gemini TTS is disabled — using free Edge Neural Hindi.');
  }

  const wantsGoogle = params.preferredProvider === 'google_tts';
  const requestedEdgeVoice: 'hi-IN-MadhurNeural' | 'hi-IN-SwaraNeural' =
    params.lockEdgeVoice || (params.preferredProvider === 'edge_neural_swara' ? 'hi-IN-SwaraNeural' : 'hi-IN-MadhurNeural');
  const variant: 'madhur' | 'swara' = requestedEdgeVoice === 'hi-IN-SwaraNeural' ? 'swara' : 'madhur';
  const allowGenderSwitch = params.allowGenderSwitch !== false;
  const prosody = getProsodyForRole(params.role, variant);

  let ok = false;
  let providerUsed = '';
  let actualVoiceName: string = requestedEdgeVoice;
  let wordBoundaries: EdgeWordBoundary[] = [];

  if (!wantsGoogle) {
    let edgeRes = await tryEdgeHindiSynthesis({
      text: cleaned,
      voiceName: requestedEdgeVoice,
      ratePct: prosody.ratePct,
      pitchHz: prosody.pitchHz,
      outMp3Path: rawMp3,
    });
    if (!edgeRes.ok) {
      // Retry the EXACT SAME voice once before any fallback so narration stays consistent
      edgeRes = await tryEdgeHindiSynthesis({
        text: cleaned,
        voiceName: requestedEdgeVoice,
        ratePct: prosody.ratePct,
        pitchHz: prosody.pitchHz,
        outMp3Path: rawMp3,
      });
    }
    if (edgeRes.ok) {
      ok = true;
      wordBoundaries = edgeRes.wordBoundaries;
      providerUsed = variant === 'swara' ? 'edge_neural_swara' : 'edge_neural_madhur';
      actualVoiceName = requestedEdgeVoice;
    } else if (allowGenderSwitch) {
      // Only allow switching voice gender when explicitly permitted (e.g., scene 0 before locking reel voice)
      const altName: 'hi-IN-MadhurNeural' | 'hi-IN-SwaraNeural' =
        variant === 'swara' ? 'hi-IN-MadhurNeural' : 'hi-IN-SwaraNeural';
      const altRes = await tryEdgeHindiSynthesis({
        text: cleaned,
        voiceName: altName,
        ratePct: prosody.ratePct,
        pitchHz: prosody.pitchHz,
        outMp3Path: rawMp3,
      });
      if (altRes.ok) {
        ok = true;
        wordBoundaries = altRes.wordBoundaries;
        providerUsed = altName === 'hi-IN-SwaraNeural' ? 'edge_neural_swara' : 'edge_neural_madhur';
        actualVoiceName = altName;
        fallbackUsed = true;
        pushWarning(`Primary voice ${requestedEdgeVoice} busy; locked reel to ${altName}.`);
      }
    }
  }

  if (!ok) {
    ok = await tryGoogleHindiSynthesis(cleaned, rawMp3);
    if (ok) {
      providerUsed = wantsGoogle ? 'google_tts' : 'google_tts_fallback';
      actualVoiceName = 'hi-IN-Google';
      if (!wantsGoogle) {
        fallbackUsed = true;
        pushWarning('Edge Neural Hindi voice timed out — fell back to Google Hindi TTS. Upload custom audio for studio quality.');
      }
    }
  }

  if (!ok || !fs.existsSync(rawMp3)) {
    await createSilentStereoWav(masteredWav, 4.5);
    pushWarning('All outbound TTS providers were unreachable; generated silent bed.');
    return {
      wavPath: masteredWav,
      durationSec: 4.5,
      providerUsed: 'silent_fallback',
      voiceName: 'none',
      fallbackUsed: true,
      warning: collectedWarnings[0],
      warnings: collectedWarnings,
      maya2Unavailable,
      wordBoundaries: [],
      leadingTrimSec: 0,
    };
  }

  await masterVoiceToWav(rawMp3, masteredWav);
  const durationSec = (await probeAudioDurationSec(masteredWav)) || 4.0;
  // Estimate leading silence trimmed by silenceremove (raw first word offset minus ~0.04s kept lead)
  const leadingTrimSec =
    wordBoundaries.length > 0 ? Math.max(0, wordBoundaries[0].offsetSec - 0.04) : 0;
  try {
    fs.unlinkSync(rawMp3);
  } catch {
    // ignore cleanup
  }

  return {
    wavPath: masteredWav,
    durationSec,
    providerUsed,
    voiceName: actualVoiceName,
    fallbackUsed,
    warning: collectedWarnings[0],
    warnings: collectedWarnings,
    maya2Unavailable,
    wordBoundaries,
    leadingTrimSec,
  };
}

/**
 * Generates a 100% free, copyright-free procedural mythic ambient drone + soft temple wind bed.
 * Tuned harmonically to the selected story mood theme.
 */
export async function generateEpicAmbientBedWav(
  outWavPath: string,
  durationSec: number,
  themeId: MBMoodThemeId
): Promise<void> {
  const dur = Math.max(3, durationSec);
  // Fundamental root frequencies (Hz) tuned for emotional Indian epic atmosphere
  let root = 73.42; // D2 — deep Kurukshetra war drone
  let fifth = 110.0; // A2
  let shimmer = 220.0; // A3
  if (themeId === 'dwarka_sapphire' || themeId === 'kailash_silver') {
    root = 65.41; // C2 — cosmic mystery
    fifth = 98.0; // G2
    shimmer = 196.0; // G3
  } else if (themeId === 'ayodhya_dawn' || themeId === 'dandaka_mist') {
    root = 82.41; // E2 — serene divine dawn tanpura
    fifth = 123.47; // B2
    shimmer = 246.94; // B3
  } else if (themeId === 'lanka_obsidian') {
    root = 61.74; // B1 — dark brooding tension
    fifth = 92.5; // F#2
    shimmer = 185.0; // F#3
  }

  const expr =
    `0.24*sin(2*PI*${root}*t)*(0.80+0.20*sin(2*PI*0.11*t))` +
    `+0.18*sin(2*PI*${fifth}*t)*(0.72+0.28*sin(2*PI*0.07*t))` +
    `+0.11*sin(2*PI*${shimmer}*t)*(0.52+0.48*sin(2*PI*0.19*t))` +
    `+0.07*sin(2*PI*${(root * 2).toFixed(2)}*t)*(0.55+0.45*sin(2*PI*0.15*t))` +
    `+0.04*sin(2*PI*${(root * 3).toFixed(2)}*t)*(0.45+0.55*sin(2*PI*0.23*t))` +
    `+0.15*sin(2*PI*${(root / 2).toFixed(2)}*t)*(0.78+0.22*sin(2*PI*0.42*t))`;

  const fadeOutStart = Math.max(0.5, dur - 2.2).toFixed(2);
  await execFileAsync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    `aevalsrc='${expr}':s=48000:d=${dur.toFixed(2)}`,
    '-f',
    'lavfi',
    '-i',
    `anoisesrc=c=pink:r=48000:d=${dur.toFixed(2)}:a=0.06`,
    '-filter_complex',
    [
      '[0:a]lowpass=f=480,aecho=0.8:0.88:120|260:0.25|0.18[drone]',
      '[1:a]bandpass=f=320:width_type=q:w=1.8,volume=0.35[wind]',
      `[drone][wind]amix=inputs=2:duration=shortest:normalize=0,afade=t=in:st=0:d=1.2,afade=t=out:st=${fadeOutStart}:d=2.0,aformat=channel_layouts=stereo[out]`,
    ].join(';'),
    '-map',
    '[out]',
    '-ar',
    '48000',
    '-c:a',
    'pcm_s16le',
    outWavPath,
  ]);
}

/**
 * Generates a cinematic deep sub-bass impact boom SFX (100% free procedural FFmpeg).
 */
export async function generateHookBoomSfxWav(outWavPath: string): Promise<void> {
  await execFileAsync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    `aevalsrc='0.75*sin(2*PI*(95*exp(-3.4*t)+34)*t)*exp(-2.8*t)+0.22*sin(2*PI*52*t)*exp(-1.9*t)':s=48000:d=1.4`,
    '-af',
    'lowpass=f=220,aecho=0.6:0.75:90:0.25,afade=t=in:st=0:d=0.015,afade=t=out:st=0.85:d=0.5,aformat=channel_layouts=stereo',
    '-ar',
    '48000',
    '-c:a',
    'pcm_s16le',
    outWavPath,
  ]);
}

/**
 * Generates a dramatic filtered whoosh riser SFX for hook shifts (100% free procedural FFmpeg).
 */
export async function generateWhooshSfxWav(outWavPath: string): Promise<void> {
  await execFileAsync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'anoisesrc=c=pink:r=48000:d=0.75:a=0.55',
    '-af',
    'bandpass=f=650:width_type=q:w=1.4,afade=t=in:st=0:d=0.45:curve=exp,afade=t=out:st=0.45:d=0.28:curve=log,aformat=channel_layouts=stereo',
    '-ar',
    '48000',
    '-c:a',
    'pcm_s16le',
    outWavPath,
  ]);
}

/**
 * Mixes continuous narration WAV + auto-ducked epic ambient drone + timed hook/reveal SFX.
 * Outputs a broadcast-ready 48kHz stereo WAV normalized to -14 LUFS.
 */
export async function mixFullVideoSoundtrack(opts: SoundtrackMixOptions): Promise<void> {
  const dur = Math.max(2, opts.totalDurationSec);

  if (!opts.musicEnabled && !opts.sfxEnabled) {
    await execFileAsync('ffmpeg', [
      '-y',
      '-v',
      'error',
      '-i',
      opts.voiceWavPath,
      '-af',
      'loudnorm=I=-14:TP=-1.0:LRA=11',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-t',
      dur.toFixed(2),
      '-c:a',
      'pcm_s16le',
      opts.outWavPath,
    ]);
    return;
  }

  const inputs: string[] = ['-i', opts.voiceWavPath];
  const filterParts: string[] = [];
  const mixInputs: string[] = ['[vox]'];
  let inputIdx = 1;

  if (opts.musicEnabled) {
    const bedPath = path.join(opts.workDir, 'epic_bed.wav');
    await generateEpicAmbientBedWav(bedPath, dur, opts.themeId);
    inputs.push('-i', bedPath);
    const bedVol = Math.max(0.06, Math.min(0.45, opts.musicVolume * 0.42)).toFixed(3);
    // Explicitly lock fltp/48kHz/stereo before sidechaincompress so FFmpeg never hits format negotiation errors
    filterParts.push(`[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,asplit=2[vox_raw][vox_sc]`);
    filterParts.push(`[${inputIdx}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=${bedVol}[bed_pre]`);
    filterParts.push(
      `[bed_pre][vox_sc]sidechaincompress=threshold=0.04:ratio=5:attack=40:release=420:makeup=1[bed_duck]`
    );
    filterParts.push(`[vox_raw]volume=1.08[vox]`);
    mixInputs.push('[bed_duck]');
    inputIdx++;
  } else {
    filterParts.push(`[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=1.08[vox]`);
  }

  if (opts.sfxEnabled) {
    const boomPath = path.join(opts.workDir, 'sfx_boom.wav');
    const whooshPath = path.join(opts.workDir, 'sfx_whoosh.wav');
    await generateHookBoomSfxWav(boomPath);
    await generateWhooshSfxWav(whooshPath);

    // Add boom on Scene 0 (hook) and reveal/twist beats; whoosh slightly before hookShift cuts
    const events = opts.sceneStartsSec.slice(0, 12);
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (i === 0 || ev.role === 'reveal' || ev.role === 'twist') {
        const delayMs = Math.max(0, Math.round(ev.startSec * 1000));
        inputs.push('-i', boomPath);
        filterParts.push(`[${inputIdx}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,adelay=${delayMs}|${delayMs},volume=0.38[sfx_${inputIdx}]`);
        mixInputs.push(`[sfx_${inputIdx}]`);
        inputIdx++;
      } else if (ev.hookShift && i > 0) {
        const delayMs = Math.max(0, Math.round((ev.startSec - 0.35) * 1000));
        inputs.push('-i', whooshPath);
        filterParts.push(`[${inputIdx}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,adelay=${delayMs}|${delayMs},volume=0.28[sfx_${inputIdx}]`);
        mixInputs.push(`[sfx_${inputIdx}]`);
        inputIdx++;
      }
    }
  }

  const mixCount = mixInputs.length;
  filterParts.push(
    `${mixInputs.join('')}amix=inputs=${mixCount}:duration=first:normalize=0,alimiter=limit=0.94,loudnorm=I=-14:TP=-1.0:LRA=11[out]`
  );

  await execFileAsync('ffmpeg', [
    '-y',
    '-v',
    'error',
    ...inputs,
    '-filter_complex',
    filterParts.join(';'),
    '-map',
    '[out]',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-t',
    dur.toFixed(2),
    '-c:a',
    'pcm_s16le',
    opts.outWavPath,
  ]);
}
