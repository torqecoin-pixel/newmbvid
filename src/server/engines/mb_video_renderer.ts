import { execFile } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { config } from '../config';
import type { AppDb } from '../db/app_db';
import {
  MB_MOOD_THEMES,
  isAssetSemanticallyAllowedForScene,
  matchAssetForScene,
  normalizeCharacterId,
  splitCaptionIntoBeats,
  type MBCropPreset,
  type MBNarrationStyleId,
  type MBScriptBlueprint,
  type MBVoiceId,
} from '../../shared/mbRahasyaTypes';
import {
  runPostRenderMp4QaGate,
  runPreRenderAutoQaGate,
} from './mb_auto_qa_gate';
import {
  alignCaptionBeatsToWordBoundaries,
  type EdgeWordBoundary,
} from '../../shared/mbVaultQuality';
import {
  buildSmoothSubpixelKenBurnsFilter,
  buildStaticLoopFilter,
  computeRenderJobProgress,
  computeSceneXfadeSchedule,
  mapToCinemaXfadeTransition,
} from './mb_render_plan';
import {
  createSilentStereoWav,
  masterVoiceToWav,
  mixFullVideoSoundtrack,
  probeAudioDurationSec,
  synthesizeMbSceneVoice,
} from './mb_audio_engine';
import {
  listMbVisualAssets,
  renderMbArtBackdropPng,
  renderMbCaptionBeatPng,
  renderMbChromeOverlayPng,
  renderMbCoverThumbnailPng,
  renderMbEmberTilePng,
  renderMbLightLeakPng,
  renderMbScrimOverlayPng,
  resolveMbAssetDiskPath,
} from '../services/mb_visual_service';
import type { MBCameraMotion } from '../../shared/mbRahasyaTypes';

const execFileAsync = promisify(execFile);
const FFMPEG_EXEC_OPTS = { maxBuffer: 16 * 1024 * 1024, timeout: 240_000 };

async function runFfmpeg(args: string[], label: string): Promise<void> {
  try {
    await execFileAsync('ffmpeg', args, FFMPEG_EXEC_OPTS);
  } catch (err: unknown) {
    const e = err as { stderr?: string; killed?: boolean; signal?: string; code?: number | string; message?: string };
    const stderrTail = (e.stderr || '').trim().split(/\r?\n/).slice(-6).join(' | ');
    const reason = e.killed
      ? `timed out after ${Math.round(FFMPEG_EXEC_OPTS.timeout / 1000)}s`
      : e.signal
        ? `killed by signal ${e.signal}`
        : `exit ${e.code ?? 'error'}`;
    const detail = stderrTail || (e.message || 'unknown ffmpeg error').slice(-300);
    throw new Error(`FFmpeg ${label} failed (${reason}): ${detail}`);
  }
}

const DISTINCT_CROP_CYCLE: MBCropPreset[] = [
  'full',
  'closeup_top',
  'detail_zoom',
  'pan_frame_left',
  'pan_frame_right',
  'closeup_center',
];

const ALT_CAMERA_MOTION: Record<MBCameraMotion, MBCameraMotion> = {
  slow_push: 'pan_right',
  zoom_in_punch: 'pull_out_reveal',
  pull_out_reveal: 'slow_push',
  pan_left: 'zoom_in_punch',
  pan_right: 'drift_up',
  drift_up: 'pan_left',
};

function hasDistinctSpokenVsCaption(spoken: string, caption: string): boolean {
  const norm = (s: string) =>
    s
      .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  const a = norm(spoken);
  const b = norm(caption);
  if (!a) return false;
  if (!b) return true;
  return a !== b;
}

function escapeFfMeta(val: string): string {
  return String(val || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 180);
}

export interface RenderMbVideoResult {
  renderJobId: string;
  outputPath: string;
  fileName: string;
  durationSec: number;
  sizeBytes: number;
  voiceProviderUsed: string;
  voiceName: string;
  fallbackUsed: boolean;
  warnings: string[];
  musicEnabled: boolean;
  sfxEnabled: boolean;
  sceneCount: number;
}

/**
 * Renders a studio-grade 9:16 MB Rahasya short video MP4:
 * - True dual-plane cosine-eased 2.5D Ken Burns parallax with multi-shot sub-beat pacing (~3–5s per shot)
 * - Global anti-repeat painting selection + Hindi narration key-moment detection
 * - Seam-free double-height dual-layer rising embers & bokeh dust
 * - Volumetric golden god-ray light leak on hook & reveal beats
 * - Locked Reels/Shorts safe-zone chrome + crisp centered rounded readability pill captions (100% audio-caption parity)
 * - Smooth 30fps time-based top-edge golden progress bar
 * - Luminous non-black cinema transitions (no fadeblack dips)
 * - Single-generation broadcast H.264 High@L4.1 BT.709 encode + exact A/V sync + dedicated high-CTR cover thumbnail
 */
export async function renderMbRahasyaVideo(
  db: AppDb,
  params: {
    jobId?: string;
    scriptId: number;
    blueprint: MBScriptBlueprint;
    voiceProvider?: MBVoiceId;
    narrationStyle?: MBNarrationStyleId;
    customStylePrompt?: string;
    customVoicePath?: string | null;
    musicEnabled?: boolean;
    musicVolume?: number; // 0..1
    sfxEnabled?: boolean;
    brandWordmark?: string;
    brandHandle?: string;
    brandGroupId?: number | null;
  }
): Promise<RenderMbVideoResult> {
  fs.mkdirSync(config.generatedDir, { recursive: true });
  fs.mkdirSync(config.temporaryDir, { recursive: true });

  const jobId =
    params.jobId && /^[a-zA-Z0-9._-]+$/.test(params.jobId)
      ? params.jobId
      : `mb_vid_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const workDir = path.join(config.temporaryDir, jobId);
  fs.mkdirSync(workDir, { recursive: true });

  const fps = 30;
  const xfadeDur = 0.34;
  const preferredProvider: MBVoiceId = params.voiceProvider || 'edge_neural_madhur';
  const musicEnabled = params.musicEnabled !== false;
  const musicVolume = typeof params.musicVolume === 'number' ? Math.max(0, Math.min(1, params.musicVolume)) : 0.45;
  const sfxEnabled = params.sfxEnabled !== false;

  const allAssets = await listMbVisualAssets(db);

  // Zero-cost deterministic Pre-Render Auto QA Gate:
  // - Fixes Devanagari typos globally across title, hooks, CTA & scenes
  // - Syncs activeHook <-> Scene 0
  // - Strictly locks DB-verified paintings (zero render-time keyword hijacks!)
  // - Repairs a painting ONLY if missing, character-mismatched, or rejected by semantic/mood/river guards
  // - Rotates cropPreset only on consecutive identical (asset, crop) pairs
  const preQa = runPreRenderAutoQaGate(params.blueprint, allAssets);
  const blueprint = preQa.blueprint;
  const matchedScenes = preQa.scenes;

  if (matchedScenes.length === 0) {
    throw new Error('Script has no scenes to render.');
  }

  const rawHooks = blueprint.hooks || [];
  const safeHookIdx =
    rawHooks.length > 0
      ? Math.max(0, Math.min(rawHooks.length - 1, blueprint.selectedHookIndex ?? 0))
      : 0;
  const activeHook = rawHooks[safeHookIdx];
  const usedAssetKeysForQa = new Set<string>(
    matchedScenes.map((s) => s.imageAssetKey).filter(Boolean)
  );

  const manifestJson = JSON.stringify({
    scriptId: params.scriptId,
    title: blueprint.title,
    epic: blueprint.epic,
    pillar: blueprint.pillar,
    hookMood: blueprint.hookMood,
    voiceProvider: preferredProvider,
    narrationStyle: params.narrationStyle || 'epic_mystery',
    brandGroupId: params.brandGroupId ?? null,
    preRenderQaFixes: preQa.fixes.length,
    estimatedDurationSec: preQa.estimatedDurationSec,
  });

  await db.run(
    `INSERT INTO render_jobs (
       job_id, job_type, status, progress, format, theme, input_manifest,
       brand_group_id, generation_source, generation_reason, started_at
     ) VALUES (?, 'mb_rahasya_video', 'RUNNING', 5, 'vertical', ?, ?::jsonb, ?, 'mb_rahasya_studio', ?, NOW())
     ON CONFLICT (job_id) DO UPDATE SET
       status = 'RUNNING',
       progress = GREATEST(render_jobs.progress, 5),
       theme = EXCLUDED.theme,
       input_manifest = EXCLUDED.input_manifest,
       started_at = COALESCE(render_jobs.started_at, NOW()),
       error_message = NULL`,
    jobId,
    blueprint.themeId,
    manifestJson,
    params.brandGroupId ?? null,
    `MB Rahasya: ${blueprint.title}`
  );

  const warnings: string[] = [...preQa.warnings];
  let voiceProviderUsed = preferredProvider as string;
  let voiceName = preferredProvider === 'edge_neural_swara' ? 'hi-IN-SwaraNeural' : 'hi-IN-MadhurNeural';
  let fallbackUsed = false;

  const useCustomVoice = Boolean(params.customVoicePath && fs.existsSync(params.customVoicePath));
  const clipPaths: string[] = [];
  const sceneVoiceDurations: number[] = [];
  const sceneTailPads: number[] = [];
  const sceneWordBoundaries: Array<{ boundaries: EdgeWordBoundary[]; leadingTrimSec: number }> = [];
  const sceneStarts: Array<{ startSec: number; role: (typeof matchedScenes)[number]['role']; hookShift: boolean }> = [];
  const secondaryAssetsUsed = new Set<string>(usedAssetKeysForQa);

  try {
    // 1. Prepare continuous narration voice track (custom upload OR free Edge Hindi Neural)
    const continuousVoiceWav = path.join(workDir, 'voice_full.wav');
    let totalVoiceDur = 0;

    if (useCustomVoice && params.customVoicePath) {
      await masterVoiceToWav(params.customVoicePath, continuousVoiceWav);
      totalVoiceDur = (await probeAudioDurationSec(continuousVoiceWav)) || 30;
      voiceProviderUsed = 'custom_upload';
      voiceName = path.basename(params.customVoicePath);

      const weightSum = matchedScenes.reduce((acc, s) => acc + Math.max(3, s.durationSec || 7), 0);
      for (let i = 0; i < matchedScenes.length; i++) {
        const share = Math.max(3, matchedScenes[i].durationSec || 7) / weightSum;
        const baseDur = Math.max(2.2, totalVoiceDur * share);
        sceneVoiceDurations.push(baseDur);
        sceneTailPads.push(i === matchedScenes.length - 1 ? 0.24 : 0);
      }
      await db.run(`UPDATE render_jobs SET progress = 25 WHERE job_id = ?`, jobId);
    } else {
      const voiceSegments: string[] = [];
      let lockedEdgeVoice: 'hi-IN-MadhurNeural' | 'hi-IN-SwaraNeural' | undefined;
      let skipMaya2ForJob = false;

      for (let i = 0; i < matchedScenes.length; i++) {
        const scene = matchedScenes[i];
        const spokenText =
          i === 0
            ? (activeHook?.spokenDevanagari || scene.narrationDevanagari || activeHook?.spokenLine || scene.narrationLine || scene.onScreenCaption || '').trim()
            : (scene.narrationDevanagari || scene.narrationLine || scene.onScreenCaption || '').trim();

        const synth = await synthesizeMbSceneVoice({
          text: spokenText,
          preferredProvider,
          role: scene.role,
          narrationStyle: params.narrationStyle,
          customStylePrompt: params.customStylePrompt,
          workDir,
          fileStem: `vox_${i}`,
          lockEdgeVoice: lockedEdgeVoice,
          allowGenderSwitch: !lockedEdgeVoice,
          skipMaya2: skipMaya2ForJob,
        });

        if (synth.maya2Unavailable) skipMaya2ForJob = true;
        if (!lockedEdgeVoice && (synth.voiceName === 'hi-IN-MadhurNeural' || synth.voiceName === 'hi-IN-SwaraNeural')) {
          lockedEdgeVoice = synth.voiceName;
        }

        voiceProviderUsed = synth.providerUsed;
        voiceName = synth.voiceName;
        if (synth.fallbackUsed) fallbackUsed = true;
        const synthWarnings = synth.warnings && synth.warnings.length > 0 ? synth.warnings : synth.warning ? [synth.warning] : [];
        for (const w of synthWarnings) {
          if (w && !warnings.includes(w)) warnings.push(w);
        }

        // Enforce non-final breath pad >= xfadeDur (0.34s) so crossfades finish cleanly inside pauses (never cutting speech!)
        const isLastScene = i === matchedScenes.length - 1;
        const tailPadSec = isLastScene
          ? 0.32
          : scene.role === 'reveal' || scene.role === 'twist' || i === 0
            ? 0.38
            : Math.max(xfadeDur + 0.02, 0.36);
        const padWav = path.join(workDir, `pad_${i}.wav`);
        await createSilentStereoWav(padWav, tailPadSec);

        voiceSegments.push(synth.wavPath, padWav);
        sceneVoiceDurations.push(Math.max(1.5, synth.durationSec));
        sceneTailPads.push(tailPadSec);
        sceneWordBoundaries.push({
          boundaries: synth.wordBoundaries || [],
          leadingTrimSec: synth.leadingTrimSec || 0,
        });

        const prog = computeRenderJobProgress('voice', i + 1, matchedScenes.length);
        await db.run(`UPDATE render_jobs SET progress = ? WHERE job_id = ?`, prog, jobId);
      }

      const voxConcatTxt = path.join(workDir, 'vox_concat.txt');
      fs.writeFileSync(
        voxConcatTxt,
        voiceSegments.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'),
        'utf-8'
      );
      await runFfmpeg(
        [
          '-y',
          '-v',
          'error',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          voxConcatTxt,
          '-c:a',
          'pcm_s16le',
          continuousVoiceWav,
        ],
        'voice_concat'
      );
      totalVoiceDur =
        (await probeAudioDurationSec(continuousVoiceWav)) ||
        sceneVoiceDurations.reduce((acc, d, idx) => acc + d + (sceneTailPads[idx] || 0), 0);
    }

    const xfadeSchedule = computeSceneXfadeSchedule({
      voiceDurationsSec: sceneVoiceDurations,
      tailPadsSec: sceneTailPads,
      xfadeDur,
      minClipDurSec: 2.2,
    });

    // 2. Generate shared seamless double-height particle tiles, volumetric light leak & lighter dark scrim
    const theme = MB_MOOD_THEMES[params.blueprint.themeId] || MB_MOOD_THEMES.kurukshetra_ember;
    const embersFarPath = path.join(workDir, 'embers_far.png');
    const embersNearPath = path.join(workDir, 'embers_near.png');
    const lightLeakPath = path.join(workDir, 'light_leak.png');
    const scrimPath = path.join(workDir, 'scrim.png');

    const [embersFarBuf, embersNearBuf, lightLeakBuf, scrimBuf] = await Promise.all([
      renderMbEmberTilePng(1080, 1920, theme.particleColor, 11, 'far'),
      renderMbEmberTilePng(1080, 1920, theme.highlightColor, 29, 'near'),
      renderMbLightLeakPng(1080, 1920, theme.highlightColor),
      renderMbScrimOverlayPng(1080, 1920),
    ]);
    fs.writeFileSync(embersFarPath, embersFarBuf);
    fs.writeFileSync(embersNearPath, embersNearBuf);
    fs.writeFileSync(lightLeakPath, lightLeakBuf);
    fs.writeFileSync(scrimPath, scrimBuf);

    // 3. Render visually lossless single-plane sub-pixel Ken Burns intermediate clips WITH exact zero-drift A/V schedule
    for (let i = 0; i < matchedScenes.length; i++) {
      const scene = matchedScenes[i];
      const sched = xfadeSchedule.items[i];
      const spokenLineForScene =
        i === 0
          ? (activeHook?.spokenDevanagari || scene.narrationDevanagari || activeHook?.spokenLine || scene.narrationLine || '').trim()
          : (scene.narrationDevanagari || scene.narrationLine || '').trim();
      const shortCaption =
        i === 0 && activeHook?.onScreenText
          ? activeHook.onScreenText.trim()
          : (scene.onScreenCaption || scene.narrationLine || '').trim();

      // 100% Audio-to-Caption parity on ALL scenes (including CTA — eliminates spoken/text mismatch!)
      const displayCaption = spokenLineForScene || shortCaption;
      const captionDiffers = hasDistinctSpokenVsCaption(spokenLineForScene, shortCaption);
      const useExpandedBeats = captionDiffers || displayCaption.split(/\s+/).filter(Boolean).length > 5;
      const highlightWords =
        i === 0 && activeHook?.highlightWords?.length
          ? activeHook.highlightWords
          : scene.captionHighlightWords;

      const assetResolved =
        (scene.imageAssetId ? await resolveMbAssetDiskPath(db, scene.imageAssetId) : null) ||
        (scene.imageAssetKey ? await resolveMbAssetDiskPath(db, scene.imageAssetKey) : null) ||
        (allAssets[0] ? await resolveMbAssetDiskPath(db, allAssets[0].id) : null);

      if (!assetResolved) {
        throw new Error(`No visual painting available for scene ${i + 1}. Upload an image in Character Vault.`);
      }

      const dur = sched.clipDurSec;
      const isFirstScene = i === 0;
      const isLastScene = i === matchedScenes.length - 1;
      const spokenSpan = Math.max(0.8, sceneVoiceDurations[i] || dur);
      const sceneTheme = scene.moodTheme || params.blueprint.themeId;
      const isHook = isFirstScene || scene.role === 'hook';
      const isHeroAccent = isHook || scene.role === 'reveal' || scene.role === 'twist';
      sceneStarts.push({ startSec: sched.voiceStartGlobalSec, role: scene.role, hookShift: scene.hookShift });

      // Sub-beat visual pacing: split long narration beats (>6.0s voice) into 2 distinct shots (~3–5s per shot!)
      // STRICT WYSIWYG RULE: A secondary different painting is ONLY allowed if it belongs to the scene's
      // PRIMARY tagged hero AND passes semantic/mood/river guards. Otherwise we stay on the exact verified
      // painting and switch camera framing + smooth motion (eliminates cross-character sub-shot leaks forever).
      const shouldSplitVisual = spokenSpan > 6.0 && dur >= 6.8;
      let secondaryAssetPath: string | null = null;
      let secondaryCrop: MBCropPreset = DISTINCT_CROP_CYCLE.find((c) => c !== scene.cropPreset) || 'closeup_top';
      if (shouldSplitVisual) {
        const sceneCombinedText = `${displayCaption} ${scene.onScreenCaption || ''}`.trim();
        const primaryHero = (scene.characters || [])
          .map((c) => normalizeCharacterId(c) || c.trim().toLowerCase())
          .find(Boolean);
        const subPool = primaryHero
          ? allAssets.filter((a) => {
              if (a.assetKey === scene.imageAssetKey) return false;
              if (secondaryAssetsUsed.has(a.assetKey)) return false;
              if (!isAssetSemanticallyAllowedForScene(a, [primaryHero], sceneCombinedText)) return false;
              const assetChars = a.characters.map((c) => normalizeCharacterId(c) || c.trim().toLowerCase());
              return assetChars.includes(primaryHero);
            })
          : [];
        const altMatch =
          subPool.length > 0 && primaryHero
            ? matchAssetForScene(
                {
                  characters: [primaryHero],
                  epic: blueprint.epic,
                  moodTheme: sceneTheme,
                  shotType: scene.shotType,
                  sceneIndex: i + 1,
                  previousAssetKey: scene.imageAssetKey,
                  previousCropPreset: scene.cropPreset,
                  usedAssetKeys: secondaryAssetsUsed,
                  textContext: sceneCombinedText,
                },
                subPool
              )
            : null;
        if (altMatch && !altMatch.isFallback && altMatch.score >= 0) {
          const altResolved = await resolveMbAssetDiskPath(db, altMatch.asset.id);
          if (altResolved) {
            secondaryAssetPath = altResolved.filePath;
            secondaryCrop = altMatch.cropPreset;
            secondaryAssetsUsed.add(altMatch.asset.assetKey);
          }
        }
      }

      const artPath = path.join(workDir, `art_${i}.png`);
      const artBPath = path.join(workDir, `art_${i}_b.png`);
      const chromePath = path.join(workDir, `chrome_${i}.png`);

      const captionBeats = splitCaptionIntoBeats(displayCaption, 4, useExpandedBeats ? 14 : 4);
      const effectiveBeats = captionBeats.length > 0 ? captionBeats : [displayCaption || ' '];

      const renderPromises: Promise<Buffer>[] = [
        renderMbArtBackdropPng({
          assetPath: assetResolved.filePath,
          cropPreset: scene.cropPreset,
          moodTheme: sceneTheme,
          width: 1080,
          height: 1920,
          oversample: 1.2,
        }),
        renderMbChromeOverlayPng({
          sceneIndex: scene.sceneIndex,
          role: scene.role,
          epic: params.blueprint.epic,
          pillar: params.blueprint.pillar,
          themeId: sceneTheme,
          sceneCount: matchedScenes.length,
          language: params.blueprint.language || 'hi',
          sourceType: params.blueprint.sourceType,
          sourceRef: params.blueprint.sourceRef,
          width: 1080,
          height: 1920,
          brandWordmark: params.brandWordmark,
          brandHandle: params.brandHandle,
          includeScrims: false,
          includeProgressBar: false,
        }),
      ];
      if (shouldSplitVisual) {
        const bSource = secondaryAssetPath || assetResolved.filePath;
        renderPromises.push(
          renderMbArtBackdropPng({
            assetPath: bSource,
            cropPreset: secondaryCrop,
            moodTheme: sceneTheme,
            width: 1080,
            height: 1920,
            oversample: 1.2,
          })
        );
      }

      const beatStartPromiseIdx = renderPromises.length;
      effectiveBeats.forEach((beatText) => {
        renderPromises.push(
          renderMbCaptionBeatPng({
            text: beatText,
            highlightWords: highlightWords || [],
            themeId: sceneTheme,
            isHook,
            width: 1080,
            height: 1920,
          })
        );
      });

      const renderedBuffers = await Promise.all(renderPromises);
      const artBuf = renderedBuffers[0];
      const chromeBuf = renderedBuffers[1];
      const beatBufs = renderedBuffers.slice(beatStartPromiseIdx);

      fs.writeFileSync(artPath, artBuf);
      fs.writeFileSync(chromePath, chromeBuf);
      if (shouldSplitVisual) {
        fs.writeFileSync(artBPath, renderedBuffers[2]);
      }

      const beatPaths: string[] = [];
      beatBufs.forEach((buf, bi) => {
        const bp = path.join(workDir, `cap_${i}_${bi}.png`);
        fs.writeFileSync(bp, buf);
        beatPaths.push(bp);
      });

      const clipPath = path.join(workDir, `clip_${i}.mp4`);
      const sceneFrames = Math.max(fps * 2, Math.round(dur * fps));
      const loopTail = buildStaticLoopFilter(sceneFrames, fps);

      // Strictly align text overlays with the exact frame vox_i starts speaking (0.000s A/V drift!)
      const textStart = sched.textStartSec;
      const textEnd = sched.textEndSec;
      const chromeDur = Math.max(0.4, textEnd - textStart);
      const chromeFrames = Math.max(2, Math.round(chromeDur * fps) + 2);
      const chromeFadeIn = isFirstScene ? 0 : 0.08;
      const chromeFadeOut = isLastScene ? 0 : 0.08;

      // Clean input ordering:
      // 0: artPath, 1: embersFar, 2: embersNear, 3: lightLeak, 4: scrim, 5: chrome, [6: artB], captions...
      const sceneInputs: string[] = [
        '-i', artPath,
        '-i', embersFarPath,
        '-i', embersNearPath,
        '-i', lightLeakPath,
        '-i', scrimPath,
        '-i', chromePath,
        ...(shouldSplitVisual ? ['-i', artBPath] : []),
        ...beatPaths.flatMap((bp) => ['-i', bp]),
      ];

      const filterParts: string[] = [];

      if (shouldSplitVisual) {
        const subXfade = 0.36;
        const shotADur = Number((dur * 0.5 + subXfade * 0.5).toFixed(2));
        const shotBDur = Number((dur - shotADur + subXfade).toFixed(2));
        const shotBOffset = Number((shotADur - subXfade).toFixed(2));
        const altMotion = ALT_CAMERA_MOTION[scene.cameraMotion] || 'pan_right';
        const motionA = buildSmoothSubpixelKenBurnsFilter(scene.cameraMotion, shotADur, fps, { width: 1080, height: 1920 });
        const motionB = buildSmoothSubpixelKenBurnsFilter(altMotion, shotBDur, fps, { width: 1080, height: 1920 });

        filterParts.push(
          `[0:v]${motionA},format=yuv420p[shot_a]`,
          `[6:v]${motionB},format=yuv420p[shot_b]`,
          `[shot_a][shot_b]xfade=transition=fade:duration=${subXfade.toFixed(2)}:offset=${shotBOffset.toFixed(2)}[scene_kb]`
        );
      } else {
        const motion = buildSmoothSubpixelKenBurnsFilter(scene.cameraMotion, dur, fps, { width: 1080, height: 1920 });
        filterParts.push(`[0:v]${motion},format=yuv420p[scene_kb]`);
      }

      // Embers, warm light leak, and lighter cinema scrims
      filterParts.push(
        `[1:v]format=yuva420p,${loopTail}[em_far]`,
        `[scene_kb][em_far]overlay=x='8*sin(t*0.75)':y='-mod(t*48,1920)':shortest=1[with_far]`,
        `[2:v]format=yuva420p,${loopTail}[em_near]`,
        `[with_far][em_near]overlay=x='16*sin(t*0.48+1.1)':y='-mod(t*88,1920)':shortest=1[with_near]`,
        `[3:v]format=yuva420p,colorchannelmixer=aa=${isHeroAccent ? '0.62' : '0.32'},${loopTail}[leak]`,
        `[with_near][leak]overlay=0:0:shortest=1[with_leak]`,
        `[4:v]format=yuva420p,${loopTail}[scrim]`,
        `[with_leak][scrim]overlay=0:0:shortest=1[with_scrim]`
      );

      // Scene chrome overlay text/badges only (safe outside xfade overlap window)
      const chromeFades: string[] = [];
      if (chromeFadeIn > 0) {
        chromeFades.push(`fade=t=in:st=0:d=${chromeFadeIn.toFixed(2)}:alpha=1`);
      }
      if (chromeFadeOut > 0) {
        chromeFades.push(`fade=t=out:st=${Math.max(0.05, chromeDur - chromeFadeOut).toFixed(2)}:d=${chromeFadeOut.toFixed(2)}:alpha=1`);
      }
      filterParts.push(
        `[5:v]format=yuva420p,${buildStaticLoopFilter(chromeFrames, fps)}${chromeFades.length ? `,${chromeFades.join(',')}` : ''},setpts=PTS+${textStart.toFixed(3)}/TB[ov_chrome]`
      );
      let currentLabel = '[with_chrome]';
      filterParts.push(
        `[with_scrim][ov_chrome]overlay=0:0:enable='between(t,${textStart.toFixed(2)},${textEnd.toFixed(2)})':eof_action=pass${currentLabel}`
      );

      // Animated phrase-by-phrase Hindi caption beats locked to real Edge TTS WordBoundary millisecond timestamps
      const beatInputBase = shouldSplitVisual ? 7 : 6;
      const beatCursorStart = textStart + (isFirstScene ? 0.02 : 0.0);
      const capWindowEnd = Math.min(textEnd, Math.max(beatCursorStart + 0.5, textStart + spokenSpan + 0.08));
      const wbMeta = sceneWordBoundaries[i];
      const beatTimings = alignCaptionBeatsToWordBoundaries(
        effectiveBeats,
        wbMeta?.boundaries,
        beatCursorStart,
        capWindowEnd,
        wbMeta?.leadingTrimSec || 0
      );

      let prevBeatEndSec = -1;
      beatPaths.forEach((_, bi) => {
        const inputIdx = beatInputBase + bi;
        const timing = beatTimings[bi] || { startSec: beatCursorStart, endSec: capWindowEnd };
        const rawStart = prevBeatEndSec >= 0 ? Math.max(timing.startSec, prevBeatEndSec + 0.015) : timing.startSec;
        const bStart = Math.min(capWindowEnd - 0.12, Math.max(beatCursorStart, rawStart));
        const nextTimingStart = beatTimings[bi + 1]?.startSec;
        const cappedEnd =
          nextTimingStart && nextTimingStart > bStart + 0.25
            ? Math.min(timing.endSec, nextTimingStart - 0.015)
            : timing.endSec;
        const bEnd = Math.max(bStart + 0.2, Math.min(capWindowEnd, cappedEnd));
        prevBeatEndSec = bEnd;
        const bDur = Math.max(0.2, bEnd - bStart);
        const bFrames = Math.max(2, Math.round(bDur * fps) + 2);
        const fadeIn = isFirstScene && bi === 0 ? 0 : Math.min(0.06, bDur * 0.15);
        const fadeOut = Math.min(0.05, bDur * 0.12);
        const isLastBeat = bi === beatPaths.length - 1;
        const ovLbl = `[ov_cap_${bi}]`;
        const nextLbl = isLastBeat ? '[outv]' : `[with_cap_${bi}]`;
        const fadeChain = [
          ...(fadeIn > 0 ? [`fade=t=in:st=0:d=${fadeIn.toFixed(2)}:alpha=1`] : []),
          ...(fadeOut > 0 ? [`fade=t=out:st=${Math.max(0.04, bDur - fadeOut).toFixed(2)}:d=${fadeOut.toFixed(2)}:alpha=1`] : []),
        ];

        filterParts.push(
          `[${inputIdx}:v]format=yuva420p,${buildStaticLoopFilter(bFrames, fps)}${fadeChain.length ? `,${fadeChain.join(',')}` : ''},setpts=PTS+${bStart.toFixed(3)}/TB${ovLbl}`
        );
        filterParts.push(
          `${currentLabel}${ovLbl}overlay=0:0:enable='between(t,${bStart.toFixed(2)},${bEnd.toFixed(2)})':eof_action=pass${isLastBeat ? ',format=yuv420p' : ''}${nextLbl}`
        );
        currentLabel = nextLbl;
      });

      // Visually lossless intermediate encode (-crf 14) so final H.264 encode preserves crisp oil-painting detail
      await runFfmpeg(
        [
          '-y',
          '-v',
          'error',
          '-threads',
          '0',
          ...sceneInputs,
          '-filter_complex',
          filterParts.join(';'),
          '-map',
          '[outv]',
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '14',
          '-pix_fmt',
          'yuv420p',
          '-r',
          String(fps),
          '-t',
          dur.toFixed(3),
          '-an',
          clipPath,
        ],
        `scene_${i + 1}`
      );

      for (const tmpImg of [artPath, artBPath, chromePath, ...beatPaths]) {
        try {
          if (fs.existsSync(tmpImg)) fs.unlinkSync(tmpImg);
        } catch {
          // ignore per-scene cleanup error
        }
      }

      clipPaths.push(clipPath);
      const prog = computeRenderJobProgress('scene', i + 1, matchedScenes.length);
      await db.run(`UPDATE render_jobs SET progress = ? WHERE job_id = ?`, prog, jobId);
    }

    // 4. Chain luminous non-black FFmpeg xfade transitions + smooth 30fps top-edge golden progress bar
    //    and encode final broadcast H.264 High@L4.1 BT.709 stream in ONE clean final encode pass.
    const videoOnlyPath = path.join(workDir, 'video_composited.mp4');
    const estTotalDur = Math.max(2, xfadeSchedule.totalVisualDurSec);
    const hexColor = (theme.highlightColor || '#FBBF24').replace('#', '0x');

    const joinInputs = [
      ...clipPaths.flatMap((p) => ['-i', p]),
      '-f', 'lavfi', '-i', `color=c=black@0.35:s=1080x6:r=${fps}:d=${(estTotalDur + 2).toFixed(2)},format=rgba`,
      '-f', 'lavfi', '-i', `color=c=${hexColor}@0.96:s=1080x6:r=${fps}:d=${(estTotalDur + 2).toFixed(2)},format=rgba`,
    ];
    const trackIdx = clipPaths.length;
    const fillIdx = clipPaths.length + 1;
    const joinParts: string[] = [];
    let joinedLabel = '[0:v]';

    if (clipPaths.length > 1) {
      for (let i = 1; i < clipPaths.length; i++) {
        const trans = mapToCinemaXfadeTransition(matchedScenes[i].transition, matchedScenes[i].hookShift, i);
        const outLabel = i === clipPaths.length - 1 ? '[vjoined]' : `[v${i}]`;
        const offset = xfadeSchedule.items[i].xfadeOffsetSec;
        joinParts.push(
          `${joinedLabel}[${i}:v]xfade=transition=${trans}:duration=${xfadeDur.toFixed(3)}:offset=${offset.toFixed(3)}${outLabel}`
        );
        joinedLabel = outLabel;
      }
    }

    joinParts.push(
      `${joinedLabel}[${trackIdx}:v]overlay=0:0:shortest=1[v_track]`,
      `[v_track][${fillIdx}:v]overlay=x='-1080+1080*min(1,t/${estTotalDur.toFixed(3)})':y=0:shortest=1,format=yuv420p[vfinal]`
    );

    await runFfmpeg(
      [
        '-y',
        '-v',
        'error',
        '-threads',
        '0',
        ...joinInputs,
        '-filter_complex',
        joinParts.join(';'),
        '-map',
        '[vfinal]',
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '18',
        '-maxrate',
        '8M',
        '-bufsize',
        '16M',
        '-profile:v',
        'high',
        '-level',
        '4.1',
        '-pix_fmt',
        'yuv420p',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-color_range',
        'tv',
        '-r',
        String(fps),
        '-vsync',
        'cfr',
        videoOnlyPath,
      ],
      'xfade_join'
    );

    await db.run(`UPDATE render_jobs SET progress = ? WHERE job_id = ?`, computeRenderJobProgress('mux'), jobId);

    const visualDuration = (await probeAudioDurationSec(videoOnlyPath)) || Math.max(totalVoiceDur, xfadeSchedule.totalVisualDurSec);

    // Export dedicated high-CTR 1080x1920 cover thumbnail (hero painting + bold hook headline)
    const coverFileName = `${jobId}_cover.jpg`;
    const coverAbsPath = path.join(config.generatedDir, coverFileName);
    const heroScene = matchedScenes[0];
    const heroAssetResolved =
      (heroScene?.imageAssetId ? await resolveMbAssetDiskPath(db, heroScene.imageAssetId) : null) ||
      (heroScene?.imageAssetKey ? await resolveMbAssetDiskPath(db, heroScene.imageAssetKey) : null) ||
      (allAssets[0] ? await resolveMbAssetDiskPath(db, allAssets[0].id) : null);

    let coverCreated = false;
    if (heroAssetResolved) {
      try {
        const headline = (activeHook?.onScreenText || blueprint.title || '').trim();
        const coverBuf = await renderMbCoverThumbnailPng({
          assetPath: heroAssetResolved.filePath,
          headline,
          highlightWords: activeHook?.highlightWords || heroScene?.captionHighlightWords || [],
          epic: blueprint.epic,
          sourceType: blueprint.sourceType,
          sourceRef: blueprint.sourceRef,
          themeId: heroScene?.moodTheme || blueprint.themeId,
          cropPreset: heroScene?.cropPreset || 'full',
          language: params.blueprint.language || 'hi',
          brandWordmark: params.brandWordmark,
          brandHandle: params.brandHandle,
          width: 1080,
          height: 1920,
        });
        fs.writeFileSync(coverAbsPath, coverBuf);
        coverCreated = true;
      } catch {
        coverCreated = false;
      }
    }
    if (!coverCreated) {
      await runFfmpeg(
        ['-y', '-v', 'error', '-ss', '0.8', '-i', videoOnlyPath, '-frames:v', '1', '-q:v', '2', coverAbsPath],
        'cover_extract'
      ).catch(() => undefined);
    }

    // 5. Mix full unbroken soundtrack: voice + sidechain-ducked epic drone + hook/reveal SFX
    const finalAudioWav = path.join(workDir, 'soundtrack_master.wav');
    await mixFullVideoSoundtrack({
      totalDurationSec: visualDuration,
      voiceWavPath: continuousVoiceWav,
      themeId: params.blueprint.themeId,
      sceneStartsSec: sceneStarts,
      musicEnabled,
      musicVolume,
      sfxEnabled,
      workDir,
      outWavPath: finalAudioWav,
    });

    // 6. Mux final broadcast-quality 1080x1920 MP4 with exact A/V length sync & clean metadata
    const fileName = `${jobId}.mp4`;
    const outAbsPath = path.join(config.generatedDir, fileName);
    await runFfmpeg(
      [
        '-y',
        '-v',
        'error',
        '-threads',
        '2',
        '-i',
        videoOnlyPath,
        '-i',
        finalAudioWav,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-c:v',
        'copy',
        '-af',
        'apad',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-t',
        visualDuration.toFixed(3),
        '-metadata',
        `title=${escapeFfMeta(blueprint.title)}`,
        '-metadata',
        `artist=${escapeFfMeta(params.brandWordmark || 'MB Rahasya')}`,
        '-metadata',
        `comment=${escapeFfMeta(`${blueprint.epic} | ${blueprint.sourceRef || ''}`)}`,
        '-movflags',
        '+faststart',
        outAbsPath,
      ],
      'final_mux'
    );

    const stat = fs.statSync(outAbsPath);
    const qaGate = await runPostRenderMp4QaGate(outAbsPath);
    for (const w of qaGate.warnings) {
      if (w && !warnings.includes(w)) warnings.push(w);
    }
    if (!qaGate.passed) {
      throw new Error(`Post-render Auto QA Gate failed: ${qaGate.blockers.join(' | ')}`);
    }
    const probe = qaGate.metrics;
    const totalDuration = probe.containerDurationSec || (await probeAudioDurationSec(outAbsPath));

    await db.run(
      `UPDATE render_jobs
       SET status = 'COMPLETED',
           progress = 100,
           output_path = ?,
           validation_report = ?::jsonb,
           completed_at = NOW()
       WHERE job_id = ?`,
      outAbsPath,
      JSON.stringify({
        durationSec: totalDuration,
        videoDurationSec: probe.videoDurationSec,
        audioDurationSec: probe.audioDurationSec,
        avSyncDeltaSec: probe.avSyncDeltaSec,
        audioStreams: probe.audioStreams,
        sizeBytes: stat.size,
        sceneCount: clipPaths.length,
        voiceProviderUsed,
        voiceName,
        fallbackUsed,
        warnings,
        musicEnabled,
        sfxEnabled,
        width: probe.width,
        height: probe.height,
        resolution: `${probe.width}x${probe.height}`,
        fps,
        coverFileName: fs.existsSync(coverAbsPath) ? coverFileName : null,
        codec: probe.videoCodec ? `${probe.videoCodec} (High@L4.1, BT.709)` : 'h264 (High@L4.1, BT.709)',
        audioCodec: probe.audioCodec ? `${probe.audioCodec} 192k 48kHz` : 'aac 192k 48kHz',
        preRenderQa: {
          fixes: preQa.fixes,
          warnings: preQa.warnings,
          estimatedDurationSec: preQa.estimatedDurationSec,
          recommendedDurationBucket: preQa.recommendedDurationBucket,
        },
        qaGate,
      }),
      jobId
    );

    await db.run(
      `UPDATE mb_scripts
       SET video_path = ?, render_job_id = ?, status = 'rendered', updated_at = NOW()
       WHERE id = ?`,
      outAbsPath,
      jobId,
      params.scriptId
    );

    const fileHash = crypto.createHash('sha256').update(`${jobId}:${stat.size}:${stat.mtimeMs}`).digest('hex');
    await db
      .run(
        `INSERT INTO media_assets (asset_type, title, file_path, file_hash, metadata)
         VALUES ('video_mp4', ?, ?, ?, ?::jsonb)`,
        params.blueprint.title,
        outAbsPath,
        fileHash,
        JSON.stringify({
          jobId,
          scriptId: params.scriptId,
          source: 'mb_rahasya_studio',
          width: 1080,
          height: 1920,
          sizeBytes: stat.size,
          validation: {
            width: 1080,
            height: 1920,
            durationSec: totalDuration,
            fileSizeBytes: stat.size,
          },
        })
      )
      .catch(() => undefined);

    return {
      renderJobId: jobId,
      outputPath: outAbsPath,
      fileName,
      durationSec: totalDuration,
      sizeBytes: stat.size,
      voiceProviderUsed,
      voiceName,
      fallbackUsed,
      warnings,
      musicEnabled,
      sfxEnabled,
      sceneCount: clipPaths.length,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await db.run(
      `UPDATE render_jobs SET status = 'FAILED', error_message = ?, completed_at = NOW() WHERE job_id = ?`,
      msg.slice(0, 800),
      jobId
    );
    throw err;
  } finally {
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup error
    }
  }
}
