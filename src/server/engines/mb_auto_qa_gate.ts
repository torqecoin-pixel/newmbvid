import { execFile } from 'child_process';
import fs from 'fs';
import { promisify } from 'util';
import {
  estimateHindiSpeechDurationSec,
  isAssetSemanticallyAllowedForScene,
  matchAssetForScene,
  normalizeCharacterId,
  normalizeHindiTypos,
  roundDurationBucket,
  splitCaptionIntoBeats,
  type MBCropPreset,
  type MBDurationSec,
  type MBHookOption,
  type MBSceneBeat,
  type MBScriptBlueprint,
  type MBVisualAssetRecord,
} from '../../shared/mbRahasyaTypes';

const execFileAsync = promisify(execFile);

const DISTINCT_CROP_CYCLE: MBCropPreset[] = [
  'full',
  'closeup_top',
  'detail_zoom',
  'pan_frame_left',
  'pan_frame_right',
  'closeup_center',
];

export interface PreRenderAutoQaResult {
  blueprint: MBScriptBlueprint;
  scenes: MBSceneBeat[];
  fixes: string[];
  warnings: string[];
  estimatedDurationSec: number;
  recommendedDurationBucket: MBDurationSec;
}

export interface PostRenderMp4Metrics {
  width: number;
  height: number;
  videoCodec: string;
  audioCodec: string;
  audioStreams: number;
  videoDurationSec: number;
  audioDurationSec: number;
  containerDurationSec: number;
  avSyncDeltaSec: number;
  sizeBytes: number;
  integratedLufs: number | null;
  truePeakDbtp: number | null;
  maxSilenceSec: number;
  silenceCount: number;
  maxBlackSec: number;
  blackCount: number;
}

export interface PostRenderMp4QaResult {
  passed: boolean;
  blockers: string[];
  warnings: string[];
  metrics: PostRenderMp4Metrics;
}

function normWordsForParity(s: string): string {
  return (s || '')
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fixOptionalText(
  value: string | undefined,
  label: string,
  fixes: string[]
): string | undefined {
  if (typeof value !== 'string' || !value) return value;
  const normalized = normalizeHindiTypos(value);
  if (normalized !== value) {
    fixes.push(`typo_fixed:${label}`);
  }
  return normalized;
}

/**
 * Zero-cost deterministic Pre-Render Auto QA Gate.
 *
 * Architectural guarantee:
 * - WYSIWYG lock: respects DB-verified scene paintings and NEVER runs render-time regex hero hijacks.
 * - Normalizes Devanagari typos across title, hooks, CTA, and scenes.
 * - Syncs activeHook <-> Scene 0.
 * - Repairs a scene's painting ONLY when missing, character-mismatched, or rejected by
 *   isAssetSemanticallyAllowedForScene (e.g., calm-mood Sudarshan Chakra, Saraswati river, Shabari/Setu/Lakshmi/Karna leaks).
 * - Rotates cropPreset only on consecutive identical (asset, crop) pairs.
 * - Computes honest Hindi narration duration estimate & checks subtitle beat word parity.
 */
export function runPreRenderAutoQaGate(
  inputBlueprint: MBScriptBlueprint,
  assets: MBVisualAssetRecord[]
): PreRenderAutoQaResult {
  const fixes: string[] = [];
  const warnings: string[] = [];
  const assetsByKey = new Map<string, MBVisualAssetRecord>(assets.map((a) => [a.assetKey, a]));
  const assetsById = new Map<number, MBVisualAssetRecord>(assets.map((a) => [a.id, a]));

  const nextTitle = fixOptionalText(inputBlueprint.title, 'title', fixes) || inputBlueprint.title;
  const nextCta = fixOptionalText(inputBlueprint.ctaLoopLine, 'ctaLoopLine', fixes) || inputBlueprint.ctaLoopLine;

  const nextHooks: MBHookOption[] = (inputBlueprint.hooks || []).map((h, idx) => ({
    ...h,
    spokenLine: fixOptionalText(h.spokenLine, `hook_${idx}_spoken`, fixes) || h.spokenLine,
    spokenDevanagari: fixOptionalText(h.spokenDevanagari, `hook_${idx}_dev`, fixes),
    onScreenText: fixOptionalText(h.onScreenText, `hook_${idx}_text`, fixes) || h.onScreenText,
    highlightWords: (h.highlightWords || []).map((w) => normalizeHindiTypos(w)),
  }));

  const safeHookIdx =
    nextHooks.length > 0
      ? Math.max(0, Math.min(nextHooks.length - 1, inputBlueprint.selectedHookIndex ?? 0))
      : 0;
  const activeHook = nextHooks[safeHookIdx];

  const lockedScenes: MBSceneBeat[] = [];
  const usedKeys = new Set<string>();

  for (let idx = 0; idx < (inputBlueprint.scenes || []).length; idx++) {
    const rawScene = inputBlueprint.scenes[idx];
    const baseNarration = fixOptionalText(rawScene.narrationLine, `scene_${idx}_narration`, fixes) || rawScene.narrationLine;
    const baseDev = fixOptionalText(rawScene.narrationDevanagari, `scene_${idx}_dev`, fixes);
    const baseCaption = fixOptionalText(rawScene.onScreenCaption, `scene_${idx}_caption`, fixes) || rawScene.onScreenCaption;

    const syncedNarration =
      idx === 0 && activeHook?.spokenLine ? activeHook.spokenLine.trim() : baseNarration;
    const syncedDev =
      idx === 0 && (activeHook?.spokenDevanagari || activeHook?.spokenLine)
        ? (activeHook.spokenDevanagari || activeHook.spokenLine).trim()
        : baseDev || syncedNarration;
    const syncedCaption =
      idx === 0 && activeHook?.onScreenText ? activeHook.onScreenText.trim() : baseCaption;
    const syncedHighlights =
      idx === 0 && activeHook?.highlightWords?.length
        ? activeHook.highlightWords
        : (rawScene.captionHighlightWords || []).map((w) => normalizeHindiTypos(w));

    const taggedChars = Array.from(
      new Set(
        (rawScene.characters || [])
          .map((c) => normalizeCharacterId(c) || c.trim().toLowerCase())
          .filter(Boolean)
      )
    );
    const combinedText = `${syncedCaption || ''} ${syncedDev || ''} ${syncedNarration || ''}`.trim();

    let resolvedAsset =
      (rawScene.imageAssetKey ? assetsByKey.get(rawScene.imageAssetKey) : undefined) ||
      (rawScene.imageAssetId ? assetsById.get(rawScene.imageAssetId) : undefined);

    const hasCharMatch = Boolean(
      resolvedAsset &&
        (taggedChars.length === 0 ||
          resolvedAsset.characters.some((c) =>
            taggedChars.includes(normalizeCharacterId(c) || c.trim().toLowerCase())
          ))
    );
    const isSemanticOk = Boolean(
      resolvedAsset && isAssetSemanticallyAllowedForScene(resolvedAsset, taggedChars, combinedText)
    );

    let nextCrop: MBCropPreset = rawScene.cropPreset || 'full';

    if (!resolvedAsset || !hasCharMatch || !isSemanticOk) {
      const reason = !resolvedAsset
        ? 'missing_asset'
        : !hasCharMatch
          ? 'character_mismatch'
          : 'semantic_guard_blocked';

      const prevKey = idx > 0 ? lockedScenes[idx - 1]?.imageAssetKey : undefined;
      const prevCrop = idx > 0 ? lockedScenes[idx - 1]?.cropPreset : undefined;

      const candidateChars = taggedChars.length > 0 ? taggedChars : inputBlueprint.characters || [];
      const strictPool = assets.filter((a) => {
        if (!isAssetSemanticallyAllowedForScene(a, candidateChars, combinedText)) return false;
        if (inputBlueprint.epic !== 'connection' && a.epic !== inputBlueprint.epic && a.epic !== 'connection') {
          return false;
        }
        return true;
      });
      const fallbackPool =
        strictPool.length > 0
          ? strictPool
          : assets.filter((a) => isAssetSemanticallyAllowedForScene(a, candidateChars, combinedText));

      const matched =
        fallbackPool.length > 0
          ? matchAssetForScene(
              {
                characters: candidateChars,
                epic: inputBlueprint.epic,
                moodTheme: rawScene.moodTheme || inputBlueprint.themeId,
                shotType: rawScene.shotType,
                sceneIndex: idx,
                previousAssetKey: prevKey,
                previousCropPreset: prevCrop,
                usedAssetKeys: usedKeys,
                textContext: combinedText,
              },
              fallbackPool
            )
          : null;

      if (matched && !matched.isFallback && matched.score >= 0) {
        resolvedAsset = matched.asset;
        nextCrop = matched.cropPreset;
        fixes.push(`scene_${idx}_repaired:${reason}:${rawScene.imageAssetKey || 'none'}->${resolvedAsset.assetKey}`);
      } else {
        // Last resort: pick any semantically allowed painting matching the scene's tagged hero
        const sameHero = fallbackPool.find((a) =>
          taggedChars.some((tc) =>
            a.characters.map((c) => normalizeCharacterId(c) || c.trim().toLowerCase()).includes(tc)
          )
        );
        if (sameHero) {
          resolvedAsset = sameHero;
          fixes.push(`scene_${idx}_repaired_same_hero:${reason}:${rawScene.imageAssetKey || 'none'}->${sameHero.assetKey}`);
        } else if (fallbackPool.length > 0) {
          resolvedAsset = matched?.asset || fallbackPool[0];
          warnings.push(`scene_${idx}_fallback_asset:${resolvedAsset.assetKey}`);
        } else {
          warnings.push(`scene_${idx}_no_valid_asset`);
        }
      }
    }

    // Prevent consecutive identical (asset, crop) framing without swapping away the verified hero
    if (idx > 0 && resolvedAsset) {
      const prev = lockedScenes[idx - 1];
      if (prev && prev.imageAssetKey === resolvedAsset.assetKey && (prev.cropPreset || 'full') === nextCrop) {
        const altCrop =
          DISTINCT_CROP_CYCLE.find((c) => c !== prev.cropPreset) ||
          (idx % 2 === 0 ? 'closeup_top' : 'pan_frame_right');
        nextCrop = altCrop;
        fixes.push(`scene_${idx}_crop_rotated:${resolvedAsset.assetKey}:${altCrop}`);
      }
    }

    // Subtitle beat sanity check (word parity & dangling/short beat warning)
    const captionToSplit = (syncedDev || syncedNarration || syncedCaption || '').trim();
    if (captionToSplit) {
      const beats = splitCaptionIntoBeats(captionToSplit, 4, 14);
      const origNorm = normWordsForParity(captionToSplit);
      const beatNorm = normWordsForParity(beats.join(' '));
      if (origNorm !== beatNorm) {
        warnings.push(`scene_${idx}_caption_word_parity_mismatch`);
      }
    }

    if (resolvedAsset?.assetKey) usedKeys.add(resolvedAsset.assetKey);

    lockedScenes.push({
      ...rawScene,
      sceneIndex: idx,
      narrationLine: syncedNarration,
      narrationDevanagari: syncedDev,
      onScreenCaption: syncedCaption,
      captionHighlightWords: syncedHighlights,
      characters: taggedChars.length > 0 ? taggedChars : rawScene.characters,
      cropPreset: nextCrop,
      imageAssetKey: resolvedAsset?.assetKey || rawScene.imageAssetKey,
      imageAssetId: resolvedAsset ? resolvedAsset.id : rawScene.imageAssetId,
      imageTitle: resolvedAsset ? resolvedAsset.title : rawScene.imageTitle,
    });
  }

  const estimatedDurationSec = estimateHindiSpeechDurationSec(lockedScenes);
  const recommendedDurationBucket = roundDurationBucket(estimatedDurationSec);
  if (inputBlueprint.durationSec && Math.abs(inputBlueprint.durationSec - estimatedDurationSec) > 12) {
    warnings.push(
      `duration_label_mismatch:labeled_${inputBlueprint.durationSec}s_est_${estimatedDurationSec}s`
    );
  }

  const nextSeoTitle = fixOptionalText(inputBlueprint.seoTitle, 'seoTitle', fixes) || inputBlueprint.seoTitle;
  const nextSeoDescription = fixOptionalText(inputBlueprint.seoDescription, 'seoDescription', fixes) || inputBlueprint.seoDescription;
  const nextSocialSeo = inputBlueprint.socialSeo
    ? {
        youtube: {
          ...inputBlueprint.socialSeo.youtube,
          title: fixOptionalText(inputBlueprint.socialSeo.youtube.title, 'seo_yt_title', fixes) || inputBlueprint.socialSeo.youtube.title,
          description: fixOptionalText(inputBlueprint.socialSeo.youtube.description, 'seo_yt_desc', fixes) || inputBlueprint.socialSeo.youtube.description,
        },
        instagram: {
          ...inputBlueprint.socialSeo.instagram,
          caption: fixOptionalText(inputBlueprint.socialSeo.instagram.caption, 'seo_ig_caption', fixes) || inputBlueprint.socialSeo.instagram.caption,
        },
        facebook: {
          ...inputBlueprint.socialSeo.facebook,
          title: fixOptionalText(inputBlueprint.socialSeo.facebook.title, 'seo_fb_title', fixes) || inputBlueprint.socialSeo.facebook.title,
          description: fixOptionalText(inputBlueprint.socialSeo.facebook.description, 'seo_fb_desc', fixes) || inputBlueprint.socialSeo.facebook.description,
        },
        twitter: {
          ...inputBlueprint.socialSeo.twitter,
          text: fixOptionalText(inputBlueprint.socialSeo.twitter.text, 'seo_tw_text', fixes) || inputBlueprint.socialSeo.twitter.text,
        },
      }
    : inputBlueprint.socialSeo;

  const nextBlueprint: MBScriptBlueprint = {
    ...inputBlueprint,
    title: nextTitle,
    ctaLoopLine: nextCta,
    seoTitle: nextSeoTitle,
    seoDescription: nextSeoDescription,
    socialSeo: nextSocialSeo,
    hooks: nextHooks,
    selectedHookIndex: safeHookIdx,
    scenes: lockedScenes,
  };

  return {
    blueprint: nextBlueprint,
    scenes: lockedScenes,
    fixes,
    warnings,
    estimatedDurationSec,
    recommendedDurationBucket,
  };
}

/**
 * Pure parser for FFmpeg ebur128 + silencedetect stderr output (exported for unit tests).
 */
export function parseAudioAnalysisStderr(stderr: string): {
  integratedLufs: number | null;
  truePeakDbtp: number | null;
  maxSilenceSec: number;
  silenceCount: number;
} {
  let integratedLufs: number | null = null;
  let truePeakDbtp: number | null = null;

  // Match summary section after "Integrated loudness:" / "True peak:"
  const lufsMatches = [...stderr.matchAll(/\bI:\s*(-?\d+(?:\.\d+)?)\s*LUFS/gi)];
  if (lufsMatches.length > 0) {
    integratedLufs = Number(lufsMatches[lufsMatches.length - 1][1]);
  }
  const peakMatches = [...stderr.matchAll(/\bPeak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/gi)];
  if (peakMatches.length > 0) {
    truePeakDbtp = Number(peakMatches[peakMatches.length - 1][1]);
  }

  const silences = [...stderr.matchAll(/silence_duration:\s*(\d+(?:\.\d+)?)/gi)].map((m) => Number(m[1]));
  const maxSilenceSec = silences.length > 0 ? Math.round(Math.max(...silences) * 1000) / 1000 : 0;

  return {
    integratedLufs: Number.isFinite(integratedLufs as number) ? integratedLufs : null,
    truePeakDbtp: Number.isFinite(truePeakDbtp as number) ? truePeakDbtp : null,
    maxSilenceSec,
    silenceCount: silences.length,
  };
}

/**
 * Pure parser for FFmpeg blackdetect stderr output (exported for unit tests).
 */
export function parseBlackDetectStderr(stderr: string): {
  maxBlackSec: number;
  blackCount: number;
} {
  const blacks = [...stderr.matchAll(/black_duration:\s*(\d+(?:\.\d+)?)/gi)].map((m) => Number(m[1]));
  const maxBlackSec = blacks.length > 0 ? Math.round(Math.max(...blacks) * 1000) / 1000 : 0;
  return {
    maxBlackSec,
    blackCount: blacks.length,
  };
}

/**
 * Zero-cost automated Post-Render MP4 QA Gate.
 * Checks dimensions, codec, audio stream presence, A/V sync drift, loudness (LUFS / true peak),
 * unintended silence gaps, and black frames. Throws nothing — caller inspects result.passed & blockers.
 */
export async function runPostRenderMp4QaGate(mp4Path: string): Promise<PostRenderMp4QaResult> {
  const blockers: string[] = [];
  const warnings: string[] = [];

  if (!mp4Path || !fs.existsSync(mp4Path)) {
    return {
      passed: false,
      blockers: ['Rendered MP4 file does not exist on disk.'],
      warnings,
      metrics: {
        width: 0,
        height: 0,
        videoCodec: '',
        audioCodec: '',
        audioStreams: 0,
        videoDurationSec: 0,
        audioDurationSec: 0,
        containerDurationSec: 0,
        avSyncDeltaSec: 0,
        sizeBytes: 0,
        integratedLufs: null,
        truePeakDbtp: null,
        maxSilenceSec: 0,
        silenceCount: 0,
        maxBlackSec: 0,
        blackCount: 0,
      },
    };
  }

  const stat = fs.statSync(mp4Path);
  const { stdout: probeStdout } = await execFileAsync(
    'ffprobe',
    ['-v', 'error', '-show_streams', '-show_format', '-print_format', 'json', mp4Path],
    { timeout: 15_000, maxBuffer: 4 * 1024 * 1024 }
  );
  const parsed = JSON.parse(probeStdout || '{}') as {
    streams?: Array<{
      codec_type?: string;
      codec_name?: string;
      width?: number;
      height?: number;
      duration?: string;
    }>;
    format?: { duration?: string };
  };
  const streams = parsed.streams || [];
  const vStream = streams.find((s) => s.codec_type === 'video');
  const aStreams = streams.filter((s) => s.codec_type === 'audio');
  const aStream = aStreams[0];

  const width = Number(vStream?.width || 0);
  const height = Number(vStream?.height || 0);
  const videoCodec = String(vStream?.codec_name || '');
  const audioCodec = String(aStream?.codec_name || '');
  const audioStreams = aStreams.length;
  const videoDurationSec = Number(vStream?.duration || parsed.format?.duration || 0) || 0;
  const audioDurationSec = Number(aStream?.duration || parsed.format?.duration || 0) || 0;
  const containerDurationSec = Number(parsed.format?.duration || Math.max(videoDurationSec, audioDurationSec)) || 0;
  const avSyncDeltaSec =
    videoDurationSec > 0 && audioDurationSec > 0
      ? Math.round(Math.abs(videoDurationSec - audioDurationSec) * 1000) / 1000
      : 0;

  if (width !== 1080 || height !== 1920) {
    blockers.push(`Unexpected MP4 dimensions (${width}x${height}, expected 1080x1920).`);
  }
  if (!videoCodec) {
    blockers.push('Rendered MP4 is missing a valid video stream.');
  }
  if (audioStreams < 1) {
    blockers.push('Rendered MP4 is missing its audio stream.');
  }
  if (containerDurationSec < 2.0) {
    blockers.push(`Rendered MP4 duration is too short (${containerDurationSec.toFixed(2)}s).`);
  }
  if (stat.size < 50_000) {
    blockers.push(`Rendered MP4 file size is abnormally small (${stat.size} bytes).`);
  }
  if (avSyncDeltaSec > 0.25) {
    blockers.push(`Severe A/V sync drift detected (${avSyncDeltaSec.toFixed(3)}s > 0.250s).`);
  } else if (avSyncDeltaSec > 0.08) {
    warnings.push(`Minor A/V duration delta detected: ${avSyncDeltaSec.toFixed(3)}s`);
  }

  let audioStats = {
    integratedLufs: null as number | null,
    truePeakDbtp: null as number | null,
    maxSilenceSec: 0,
    silenceCount: 0,
  };
  if (audioStreams >= 1) {
    try {
      const { stderr } = await execFileAsync(
        'ffmpeg',
        [
          '-hide_banner',
          '-nostats',
          '-i', mp4Path,
          '-af', 'ebur128=peak=true,silencedetect=noise=-38dB:d=0.6',
          '-f', 'null',
          '-',
        ],
        { timeout: 60_000, maxBuffer: 8 * 1024 * 1024 }
      );
      audioStats = parseAudioAnalysisStderr(stderr || '');
    } catch (err: unknown) {
      const stderr = String((err as { stderr?: string })?.stderr || '');
      if (stderr) audioStats = parseAudioAnalysisStderr(stderr);
    }

    if (audioStats.integratedLufs !== null && (audioStats.integratedLufs < -20 || audioStats.integratedLufs > -10)) {
      warnings.push(`Integrated loudness ${audioStats.integratedLufs.toFixed(1)} LUFS outside ideal [-20, -10] range.`);
    }
    if (audioStats.truePeakDbtp !== null && audioStats.truePeakDbtp > -0.3) {
      warnings.push(`Audio true peak ${audioStats.truePeakDbtp.toFixed(2)} dBFS approaches clipping.`);
    }
    if (audioStats.maxSilenceSec >= 2.0) {
      warnings.push(`Long silence gap detected (${audioStats.maxSilenceSec.toFixed(2)}s).`);
    }
  }

  let blackStats = { maxBlackSec: 0, blackCount: 0 };
  try {
    const { stderr } = await execFileAsync(
      'ffmpeg',
      [
        '-hide_banner',
        '-nostats',
        '-i', mp4Path,
        '-vf', 'blackdetect=d=0.5:pix_th=0.10',
        '-an',
        '-f', 'null',
        '-',
      ],
      { timeout: 60_000, maxBuffer: 8 * 1024 * 1024 }
    );
    blackStats = parseBlackDetectStderr(stderr || '');
  } catch (err: unknown) {
    const stderr = String((err as { stderr?: string })?.stderr || '');
    if (stderr) blackStats = parseBlackDetectStderr(stderr);
  }

  if (blackStats.maxBlackSec >= 0.8) {
    blockers.push(`Black frame segment detected (${blackStats.maxBlackSec.toFixed(2)}s >= 0.80s).`);
  } else if (blackStats.maxBlackSec >= 0.5) {
    warnings.push(`Brief dark/black segment detected (${blackStats.maxBlackSec.toFixed(2)}s).`);
  }

  return {
    passed: blockers.length === 0,
    blockers,
    warnings,
    metrics: {
      width,
      height,
      videoCodec,
      audioCodec,
      audioStreams,
      videoDurationSec,
      audioDurationSec,
      containerDurationSec,
      avSyncDeltaSec,
      sizeBytes: stat.size,
      ...audioStats,
      ...blackStats,
    },
  };
}
