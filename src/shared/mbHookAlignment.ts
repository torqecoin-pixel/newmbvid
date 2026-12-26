import {
  splitCaptionIntoBeats,
  type MBDurationSec,
  type MBHookOption,
  type MBSceneBeat,
  type MBScriptBlueprint,
} from './mbRahasyaTypes';
import {
  alignCaptionBeatsToWordBoundaries,
  countHindiWords,
  type EdgeWordBoundary,
} from './mbVaultQuality';

export interface SceneMeasuredTiming {
  sceneIndex: number;
  measuredDurationSec: number;
  leadingTrimSec?: number;
  wordBoundaries?: EdgeWordBoundary[];
  voiceName?: string;
}

export interface AlignedCaptionBeat {
  index: number;
  text: string;
  wordCount: number;
  startSec: number;
  endSec: number;
  durationSec: number;
  source: 'word_boundary' | 'estimated';
}

export interface SceneAlignmentDetail {
  index: number;
  label: string;
  role: MBSceneBeat['role'];
  hookShift: boolean;
  narrationLine: string;
  narrationDevanagari: string;
  spokenText: string;
  onScreenCaption: string;
  hasDevanagari: boolean;
  wordCount: number;
  plannedSec: number;
  estimatedSpeechSec: number;
  measuredAudioSec: number | null;
  effectiveAudioSec: number;
  deltaSec: number;
  driftSeverity: 'synced' | 'minor_drift' | 'drift_alert';
  startSec: number;
  endSec: number;
  sfxCue: 'boom' | 'whoosh' | null;
  beats: AlignedCaptionBeat[];
}

export interface SfxCuePoint {
  timeSec: number;
  kind: 'boom' | 'whoosh';
  sceneIndex: number;
  label: string;
}

export interface MBVoiceHookAlignmentReport {
  title: string;
  hookSyncStatus: 'exact_match' | 'normalized_match' | 'mismatch';
  devanagariSyncStatus: 'synced' | 'hook_only' | 'scene_only' | 'mismatch';
  activeHookIndex: number;
  activeHookLabel: string;
  activeHookLine: string;
  activeHookDevanagari: string;
  hookOnScreenText: string;
  scene0Line: string;
  scene0Devanagari: string;
  totalWords: number;
  totalPlannedSec: number;
  totalEstimatedSpeechSec: number;
  totalMeasuredAudioSec: number | null;
  totalEffectiveTimelineSec: number;
  durationIn60To120Range: boolean;
  driftAlertCount: number;
  overallStatus: 'aligned' | 'drift_warning' | 'mismatch_error';
  sfxCues: SfxCuePoint[];
  scenes: SceneAlignmentDetail[];
}

const DEVANAGARI_CHAR_RE = /[\u0900-\u097F]/;

export function normalizeHindiForSyncCompare(text: string): string {
  return String(text || '')
    .replace(/[।|!?.,:;—–\-"'“”‘’()[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function estimateSceneSpeechSeconds(text: string, role?: MBSceneBeat['role'], isLast?: boolean): number {
  const words = countHindiWords(text);
  const voiceSec = words / 2.2;
  const pauseSec = isLast ? 0.28 : role === 'reveal' || role === 'twist' ? 0.34 : 0.22;
  return Number(Math.max(2.5, voiceSec + pauseSec).toFixed(2));
}

export function analyzeScriptVoiceHookAlignment(params: {
  blueprint: Pick<MBScriptBlueprint, 'title' | 'hooks' | 'selectedHookIndex' | 'scenes' | 'ctaLoopLine'>;
  measuredScenes?: Record<number, SceneMeasuredTiming>;
}): MBVoiceHookAlignmentReport {
  const bp = params.blueprint;
  const scenes = bp.scenes || [];
  const hooks: MBHookOption[] = bp.hooks || [];
  const safeHookIdx = Math.max(0, Math.min(Math.max(0, hooks.length - 1), bp.selectedHookIndex || 0));
  const activeHook = hooks[safeHookIdx] || hooks[0];
  const scene0 = scenes[0];

  const activeHookLine = (activeHook?.spokenLine || '').trim();
  const scene0Line = (scene0?.narrationLine || '').trim();
  let hookSyncStatus: MBVoiceHookAlignmentReport['hookSyncStatus'] = 'mismatch';
  if (activeHookLine && scene0Line) {
    if (activeHookLine === scene0Line) {
      hookSyncStatus = 'exact_match';
    } else if (normalizeHindiForSyncCompare(activeHookLine) === normalizeHindiForSyncCompare(scene0Line)) {
      hookSyncStatus = 'normalized_match';
    }
  } else if (!activeHookLine && scene0Line) {
    hookSyncStatus = 'normalized_match';
  }

  const activeHookDev = (activeHook?.spokenDevanagari || '').trim();
  const scene0Dev = (scene0?.narrationDevanagari || '').trim();
  let devanagariSyncStatus: MBVoiceHookAlignmentReport['devanagariSyncStatus'] = 'synced';
  if (activeHookDev && scene0Dev) {
    devanagariSyncStatus =
      normalizeHindiForSyncCompare(activeHookDev) === normalizeHindiForSyncCompare(scene0Dev)
        ? 'synced'
        : 'mismatch';
  } else if (activeHookDev && !scene0Dev) {
    devanagariSyncStatus = 'hook_only';
  } else if (!activeHookDev && scene0Dev) {
    devanagariSyncStatus = 'scene_only';
  }

  let cursorSec = 0;
  let totalWords = 0;
  let totalPlannedSec = 0;
  let totalEstimatedSpeechSec = 0;
  let measuredSum = 0;
  let measuredCount = 0;
  let driftAlertCount = 0;
  const sfxCues: SfxCuePoint[] = [];

  const alignedScenes: SceneAlignmentDetail[] = scenes.map((sc, idx) => {
    const isLast = idx === scenes.length - 1;
    const isFirst = idx === 0;
    const spokenText = isFirst
      ? (
          activeHook?.spokenDevanagari ||
          sc.narrationDevanagari ||
          activeHook?.spokenLine ||
          sc.narrationLine ||
          sc.onScreenCaption ||
          ''
        ).trim()
      : (sc.narrationDevanagari || sc.narrationLine || sc.onScreenCaption || '').trim();

    const wordCount = countHindiWords(spokenText);
    totalWords += wordCount;

    const plannedSec = Number(Math.max(2, sc.durationSec || 6).toFixed(2));
    const estSpeechSec = estimateSceneSpeechSeconds(spokenText, sc.role, isLast);
    const measured = params.measuredScenes?.[idx];
    const measuredSec =
      measured && Number.isFinite(measured.measuredDurationSec) && measured.measuredDurationSec > 0
        ? Number(measured.measuredDurationSec.toFixed(2))
        : null;

    if (measuredSec !== null) {
      measuredSum += measuredSec;
      measuredCount += 1;
    }

    const effectiveAudioSec = measuredSec ?? estSpeechSec;
    const deltaSec = Number((effectiveAudioSec - plannedSec).toFixed(2));
    const absDelta = Math.abs(deltaSec);
    const driftSeverity: SceneAlignmentDetail['driftSeverity'] =
      absDelta >= 2.2 ? 'drift_alert' : absDelta >= 0.9 ? 'minor_drift' : 'synced';
    if (driftSeverity === 'drift_alert') driftAlertCount += 1;

    totalPlannedSec += plannedSec;
    totalEstimatedSpeechSec += estSpeechSec;

    const sceneSpan = measuredSec ?? Math.max(plannedSec, estSpeechSec);
    const startSec = Number(cursorSec.toFixed(2));
    const endSec = Number((cursorSec + sceneSpan).toFixed(2));

    let sfxCue: SceneAlignmentDetail['sfxCue'] = null;
    if (isFirst) {
      sfxCue = 'boom';
      sfxCues.push({ timeSec: startSec, kind: 'boom', sceneIndex: idx, label: 'Hook Boom (0.0s)' });
    } else if (sc.hookShift) {
      sfxCue = 'whoosh';
      sfxCues.push({
        timeSec: Number(Math.max(0, startSec - 0.15).toFixed(2)),
        kind: 'whoosh',
        sceneIndex: idx,
        label: `Reveal Whoosh (S${idx + 1})`,
      });
    }

    const rawBeats = splitCaptionIntoBeats(spokenText, 4, 8);
    const capStart = startSec + (isFirst ? 0.04 : 0);
    const capEnd = Math.max(capStart + 0.5, endSec - 0.15);
    const beatWindows = alignCaptionBeatsToWordBoundaries(
      rawBeats,
      measured?.wordBoundaries,
      capStart,
      capEnd,
      measured?.leadingTrimSec || 0
    );
    const usedWordBoundary = Boolean(
      measured?.wordBoundaries &&
        measured.wordBoundaries.length >= Math.max(2, Math.floor(Math.max(1, wordCount) * 0.6))
    );

    const beats: AlignedCaptionBeat[] = rawBeats.map((text, bi) => {
      const w = beatWindows[bi] || { startSec: capStart, endSec: capEnd };
      return {
        index: bi,
        text,
        wordCount: countHindiWords(text),
        startSec: Number(w.startSec.toFixed(2)),
        endSec: Number(w.endSec.toFixed(2)),
        durationSec: Number(Math.max(0.2, w.endSec - w.startSec).toFixed(2)),
        source: usedWordBoundary ? 'word_boundary' : 'estimated',
      };
    });

    cursorSec = endSec;

    return {
      index: idx,
      label: sc.label,
      role: sc.role,
      hookShift: Boolean(sc.hookShift),
      narrationLine: sc.narrationLine,
      narrationDevanagari: sc.narrationDevanagari || '',
      spokenText,
      onScreenCaption: sc.onScreenCaption || '',
      hasDevanagari: DEVANAGARI_CHAR_RE.test(spokenText),
      wordCount,
      plannedSec,
      estimatedSpeechSec: estSpeechSec,
      measuredAudioSec: measuredSec,
      effectiveAudioSec,
      deltaSec,
      driftSeverity,
      startSec,
      endSec,
      sfxCue,
      beats,
    };
  });

  const totalEffectiveTimelineSec = Number(cursorSec.toFixed(1));
  const durationIn60To120Range = totalEstimatedSpeechSec >= 56 && totalEstimatedSpeechSec <= 124;

  let overallStatus: MBVoiceHookAlignmentReport['overallStatus'] = 'aligned';
  if (hookSyncStatus === 'mismatch' || alignedScenes.some((s) => !s.hasDevanagari)) {
    overallStatus = 'mismatch_error';
  } else if (driftAlertCount > 0 || hookSyncStatus === 'normalized_match' || devanagariSyncStatus === 'mismatch') {
    overallStatus = 'drift_warning';
  }

  return {
    title: bp.title,
    hookSyncStatus,
    devanagariSyncStatus,
    activeHookIndex: safeHookIdx,
    activeHookLabel: activeHook?.label || 'Opening Hook',
    activeHookLine,
    activeHookDevanagari: activeHookDev,
    hookOnScreenText: (activeHook?.onScreenText || '').trim(),
    scene0Line,
    scene0Devanagari: scene0Dev,
    totalWords,
    totalPlannedSec: Number(totalPlannedSec.toFixed(1)),
    totalEstimatedSpeechSec: Number(totalEstimatedSpeechSec.toFixed(1)),
    totalMeasuredAudioSec: measuredCount > 0 ? Number(measuredSum.toFixed(1)) : null,
    totalEffectiveTimelineSec,
    durationIn60To120Range,
    driftAlertCount,
    overallStatus,
    sfxCues,
    scenes: alignedScenes,
  };
}

export function syncScene0WithSelectedHook(blueprint: MBScriptBlueprint): MBScriptBlueprint {
  const hooks = blueprint.hooks || [];
  const scenes = blueprint.scenes || [];
  if (hooks.length === 0 || scenes.length === 0) return blueprint;

  const idx = Math.max(0, Math.min(hooks.length - 1, blueprint.selectedHookIndex || 0));
  const activeHook = hooks[idx];
  const nextScenes = scenes.map((sc, sIdx) => {
    if (sIdx !== 0) return sc;
    return {
      ...sc,
      narrationLine: activeHook.spokenLine || sc.narrationLine,
      narrationDevanagari: activeHook.spokenDevanagari || sc.narrationDevanagari,
      onScreenCaption: activeHook.onScreenText || sc.onScreenCaption,
      captionHighlightWords: activeHook.highlightWords?.length
        ? activeHook.highlightWords
        : sc.captionHighlightWords,
    };
  });

  return {
    ...blueprint,
    scenes: nextScenes,
  };
}

export function rebalanceSceneDurationsToSpeech(
  blueprint: MBScriptBlueprint,
  measuredScenes?: Record<number, SceneMeasuredTiming>
): MBScriptBlueprint {
  const scenes = blueprint.scenes || [];
  if (scenes.length === 0) return blueprint;

  const activeHook = blueprint.hooks?.[blueprint.selectedHookIndex] || blueprint.hooks?.[0];
  let totalSec = 0;

  const nextScenes = scenes.map((sc, idx) => {
    const spoken =
      idx === 0
        ? (activeHook?.spokenDevanagari || sc.narrationDevanagari || activeHook?.spokenLine || sc.narrationLine || '').trim()
        : (sc.narrationDevanagari || sc.narrationLine || '').trim();
    const measured = measuredScenes?.[idx]?.measuredDurationSec;
    const targetSec =
      measured && measured > 0
        ? Number(Math.max(3, measured).toFixed(1))
        : Number(Math.max(3, estimateSceneSpeechSeconds(spoken, sc.role, idx === scenes.length - 1)).toFixed(1));
    totalSec += targetSec;
    return {
      ...sc,
      durationSec: Math.round(targetSec * 10) / 10,
    };
  });

  const targets: MBDurationSec[] = [30, 45, 60, 90, 120];
  const snappedDuration = targets.reduce((best, cand) =>
    Math.abs(cand - totalSec) < Math.abs(best - totalSec) ? cand : best
  );

  return {
    ...blueprint,
    durationSec: snappedDuration,
    scenes: nextScenes,
  };
}
