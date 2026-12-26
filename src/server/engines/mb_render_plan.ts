import type { MBCameraMotion, MBTransition } from '../../shared/mbRahasyaTypes';

export interface RenderDimensions {
  width: number;
  height: number;
}

/**
 * Cosine-eased (easeInOutSine) 2.5D Ken Burns camera filter.
 * Appends `trim=end_frame=${frames},setpts=PTS-STARTPTS` and is designed to pair
 * with a SINGLE-FRAME PNG input (NO `-loop 1`), preventing FFmpeg's `zoompan`
 * frame multiplication hang (d output frames per input frame).
 */
export function buildEasedKenBurnsFilter(
  motion: MBCameraMotion,
  durationSec: number,
  fps: number,
  depthFactor = 1.0,
  outputSize: RenderDimensions = { width: 1080, height: 1920 }
): string {
  const frames = Math.max(fps * 2, Math.round(durationSec * fps));
  const e = `(0.5-0.5*cos(PI*min(1,on/${frames})))`;
  const zAmp = (v: number) => (v * depthFactor).toFixed(4);
  const sizeStr = `${Math.round(outputSize.width)}x${Math.round(outputSize.height)}`;
  const tail = `d=${frames}:s=${sizeStr}:fps=${fps},trim=end_frame=${frames},setpts=PTS-STARTPTS`;

  switch (motion) {
    case 'zoom_in_punch':
      return `zoompan=z='1.0+${zAmp(0.12)}*${e}':x='iw/2-(iw/zoom/2)':y='ih*0.44-(ih/zoom*0.44)':${tail}`;
    case 'pull_out_reveal':
      return `zoompan=z='${(1.0 + 0.12 * depthFactor).toFixed(4)}-${zAmp(0.11)}*${e}':x='iw/2-(iw/zoom/2)':y='ih*0.44-(ih/zoom*0.44)':${tail}`;
    case 'pan_left':
      return `zoompan=z='${(1.0 + 0.095 * depthFactor).toFixed(4)}':x='max(0,(iw-iw/zoom)*(1-${e}))':y='ih*0.45-(ih/zoom*0.45)':${tail}`;
    case 'pan_right':
      return `zoompan=z='${(1.0 + 0.095 * depthFactor).toFixed(4)}':x='min(iw-iw/zoom,(iw-iw/zoom)*${e})':y='ih*0.45-(ih/zoom*0.45)':${tail}`;
    case 'drift_up':
      return `zoompan=z='${(1.0 + 0.09 * depthFactor).toFixed(4)}':x='iw/2-(iw/zoom/2)':y='max(0,(ih-ih/zoom)*(1-${e}))':${tail}`;
    case 'slow_push':
    default:
      return `zoompan=z='1.0+${zAmp(0.085)}*${e}':x='iw/2-(iw/zoom/2)':y='ih*0.44-(ih/zoom*0.44)':${tail}`;
  }
}

/**
 * Broadcast-grade jitter-free Ken Burns motion using FFmpeg's `perspective` filter
 * (`sense=source:interpolation=cubic:eval=frame` with frame counter `in`).
 * Unlike `zoompan` (which truncates coordinates to whole integers and visibly shakes),
 * `perspective` performs TRUE floating-point sub-pixel cubic interpolation on every frame.
 * Pairs with a single-frame PNG input looped via `buildStaticLoopFilter(frames, fps)`.
 */
export function buildSmoothSubpixelKenBurnsFilter(
  motion: MBCameraMotion,
  durationSec: number,
  fps: number,
  outputSize: RenderDimensions = { width: 1080, height: 1920 }
): string {
  const frames = Math.max(fps * 2, Math.round(durationSec * fps));
  const denom = Math.max(1, frames - 1);
  const w = Math.round(outputSize.width);
  const h = Math.round(outputSize.height);
  // Gentle 70% linear + 30% easeInOutSine velocity curve: silky continuous motion without sluggish start/stop stall
  const u = `min(1,max(0,in/${denom}))`;
  const p = `(0.70*${u}+0.30*(0.5-0.5*cos(PI*${u})))`;

  // Returns exact aspect-locked source rectangle [xL, xR, yT, yB] expressions in [0..W, 0..H]
  let xL: string;
  let xR: string;
  let yT: string;
  let yB: string;

  switch (motion) {
    case 'zoom_in_punch': {
      // Zoom 1.00 -> 1.11 anchored at (0.50W, 0.42H) to keep faces & crowns framed cleanly
      const mx = `(0.050*${p})`;
      xL = `W*${mx}`;
      xR = `W*(1-${mx})`;
      yT = `H*(0.042*${p})`;
      yB = `H*(1-0.058*${p})`;
      break;
    }
    case 'pull_out_reveal': {
      // Zoom 1.11 -> 1.00 anchored at (0.50W, 0.42H)
      const q = `(1-${p})`;
      const mx = `(0.050*${q})`;
      xL = `W*${mx}`;
      xR = `W*(1-${mx})`;
      yT = `H*(0.042*${q})`;
      yB = `H*(1-0.058*${q})`;
      break;
    }
    case 'pan_left': {
      // Constant ~1.095x zoom, glide smoothly right -> left
      xL = `W*(0.086*(1-${p}))`;
      xR = `W*(1-0.086*${p})`;
      yT = `H*0.036`;
      yB = `H*0.950`;
      break;
    }
    case 'pan_right': {
      // Constant ~1.095x zoom, glide smoothly left -> right
      xL = `W*(0.086*${p})`;
      xR = `W*(1-0.086*(1-${p}))`;
      yT = `H*0.036`;
      yB = `H*0.950`;
      break;
    }
    case 'drift_up': {
      // Constant ~1.09x zoom, glide smoothly bottom -> top
      xL = `W*0.042`;
      xR = `W*0.958`;
      yT = `H*(0.084*(1-${p}))`;
      yB = `H*(1-0.084*${p})`;
      break;
    }
    case 'slow_push':
    default: {
      // Gentle zoom 1.00 -> 1.08 anchored at (0.50W, 0.43H)
      const mx = `(0.037*${p})`;
      xL = `W*${mx}`;
      xR = `W*(1-${mx})`;
      yT = `H*(0.032*${p})`;
      yB = `H*(1-0.042*${p})`;
      break;
    }
  }

  return (
    `${buildStaticLoopFilter(frames, fps)},` +
    `perspective=x0='${xL}':y0='${yT}':x1='${xR}':y1='${yT}':x2='${xL}':y2='${yB}':x3='${xR}':y3='${yB}':sense=source:interpolation=cubic:eval=frame,` +
    `scale=${w}:${h}:flags=lanczos,trim=end_frame=${frames},setpts=PTS-STARTPTS`
  );
}

export function buildStaticLoopFilter(frameCount: number, fps: number): string {
  const safeFrames = Math.max(1, Math.round(frameCount));
  const safeFps = Math.max(1, Math.round(fps));
  return `loop=loop=${safeFrames - 1}:size=1:start=0,setpts=N/(${safeFps}*TB)`;
}

export function mapToXfadeTransition(t: MBTransition | undefined, hookShift: boolean): string {
  if (t === 'wipeleft' || t === 'smoothleft') return 'smoothleft';
  if (t === 'fadeblack' || hookShift) return 'fadeblack';
  return 'fade';
}

/**
 * Cinema-grade transition mapper for rendered videos: eliminates harsh near-black dips
 * (fadeblack) while giving hook/reveal shifts crisp directional or dissolve energy.
 */
export function mapToCinemaXfadeTransition(
  t: MBTransition | undefined,
  hookShift: boolean,
  sceneIdx = 0
): string {
  if (t === 'wipeleft' || t === 'smoothleft') return 'smoothleft';
  if (hookShift) return sceneIdx % 2 === 0 ? 'dissolve' : 'smoothleft';
  return sceneIdx % 3 === 0 ? 'dissolve' : 'fade';
}

export interface SceneXfadeScheduleItem {
  sceneIndex: number;
  clipDurSec: number;
  xfadeOffsetSec: number;
  voiceStartGlobalSec: number;
  voiceEndGlobalSec: number;
  visibleWindowEndSec: number;
  textStartSec: number;
  textEndSec: number;
}

/**
 * Computes exact, zero-drift FFmpeg xfade clip durations and overlay windows.
 *
 * Audio track timeline (`voice_full.wav`):
 *   vox_0 (D0) + pad_0 (P0) + vox_1 (D1) + pad_1 (P1) + ...
 *   So vox_i starts globally at T_i = sum_{k<i} (D_k + P_k).
 *
 * Video xfade timeline:
 *   - Scene 0 has NO leading xfade: dur_0 = D0 + P0, offset_0 = 0, textStart_0 = 0.
 *   - Scene i > 0 starts fading in xfadeDur seconds BEFORE T_i:
 *       offset_i = T_i - xfadeDur
 *       dur_i    = xfadeDur + D_i + P_i
 *       textStart_i = xfadeDur   (so global T = offset_i + textStart_i === T_i EXACTLY!)
 *
 * Provided non-final P_i >= xfadeDur, the next xfade never begins before vox_i finishes
 * speaking, guaranteeing clean syllable endings and zero caption ghosting.
 */
export function computeSceneXfadeSchedule(params: {
  voiceDurationsSec: number[];
  tailPadsSec: number[];
  xfadeDur: number;
  minClipDurSec?: number;
}): {
  items: SceneXfadeScheduleItem[];
  totalVisualDurSec: number;
} {
  const count = Math.min(params.voiceDurationsSec.length, params.tailPadsSec.length);
  if (count === 0) {
    return { items: [], totalVisualDurSec: 0 };
  }
  const safeXfade = Math.max(0, Number(params.xfadeDur.toFixed(3)));
  const minClip = Math.max(0.5, params.minClipDurSec ?? 1.5);
  const roundMs = (n: number) => Math.round(n * 1000) / 1000;

  const items: SceneXfadeScheduleItem[] = [];
  let globalVoiceCursor = 0;
  let runningXfadeCursor = 0;

  for (let i = 0; i < count; i++) {
    const isFirst = i === 0;
    const isLast = i === count - 1;
    const voiceDur = Math.max(0.1, Number(params.voiceDurationsSec[i]) || 0.1);
    const padDur = Math.max(0, Number(params.tailPadsSec[i]) || 0);
    const leadXfade = isFirst ? 0 : safeXfade;

    const rawClipDur = leadXfade + voiceDur + padDur;
    const clipDurSec = roundMs(Math.max(minClip, rawClipDur));
    const xfadeOffsetSec = isFirst ? 0 : roundMs(Math.max(0, runningXfadeCursor - safeXfade));
    const voiceStartGlobalSec = roundMs(globalVoiceCursor);
    const voiceEndGlobalSec = roundMs(globalVoiceCursor + voiceDur);

    const visibleWindowEndSec = roundMs(
      isLast ? clipDurSec : Math.max(leadXfade + 0.4, clipDurSec - safeXfade)
    );
    const textStartSec = isFirst ? 0 : safeXfade;
    const textEndSec = roundMs(
      isLast ? clipDurSec : Math.max(textStartSec + 0.4, visibleWindowEndSec - 0.02)
    );

    items.push({
      sceneIndex: i,
      clipDurSec,
      xfadeOffsetSec,
      voiceStartGlobalSec,
      voiceEndGlobalSec,
      visibleWindowEndSec,
      textStartSec,
      textEndSec,
    });

    globalVoiceCursor = roundMs(globalVoiceCursor + voiceDur + padDur);
    runningXfadeCursor = isFirst ? clipDurSec : roundMs(xfadeOffsetSec + clipDurSec);
  }

  const totalVisualDurSec = roundMs(runningXfadeCursor);
  return { items, totalVisualDurSec };
}

export function computeRenderJobProgress(
  phase: 'queued' | 'voice' | 'scene' | 'mux' | 'done',
  completedCount = 0,
  totalCount = 1
): number {
  const safeTotal = Math.max(1, totalCount);
  const ratio = Math.max(0, Math.min(1, completedCount / safeTotal));
  switch (phase) {
    case 'queued':
      return 2;
    case 'voice':
      return Math.min(35, Math.round(6 + ratio * 29));
    case 'scene':
      return Math.min(84, Math.round(36 + ratio * 48));
    case 'mux':
      return 90;
    case 'done':
      return 100;
  }
}

/**
 * Translates upstream proxy-style codes (502/503/504) into 424 (Failed Dependency)
 * so reverse proxies/Cloud Run never intercept JSON error bodies with HTML 502 pages.
 */
export function sanitizeHttpErrorStatus(rawStatus: number | undefined | null): number {
  if (!rawStatus || !Number.isFinite(rawStatus) || rawStatus < 400 || rawStatus > 599) {
    return 500;
  }
  if (rawStatus === 502 || rawStatus === 503 || rawStatus === 504) {
    return 424;
  }
  return Math.floor(rawStatus);
}

export function isAuthFailureError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const status = (err as { statusCode?: number; status?: number }).statusCode ?? (err as { status?: number }).status;
  if (status === 401 || status === 403) return true;
  const msg = err instanceof Error ? err.message : String(err);
  return /\b(401|403|unauthorized|forbidden|invalid api key)\b/i.test(msg);
}

export function isRetryableTtsError(err: unknown, httpStatus?: number | null): boolean {
  if (isAuthFailureError(err)) return false;
  if (typeof httpStatus === 'number') {
    if (httpStatus === 408 || httpStatus === 429 || httpStatus >= 500) return true;
    if (httpStatus >= 400 && httpStatus < 500) return false;
  }
  const causeCode = (err as { cause?: { code?: string }; code?: string } | null)?.cause?.code
    || (err as { code?: string } | null)?.code
    || '';
  const msg = err instanceof Error ? err.message : String(err);
  if (/^(ENOTFOUND|ERR_INVALID_URL)$/i.test(causeCode) || /ENOTFOUND|getaddrinfo/i.test(msg)) {
    return false;
  }
  if (/timed? out|abort|econnreset|econnrefused|etimedout|socket|fetch failed|network|502|503|504|429/i.test(msg)) {
    return true;
  }
  return false;
}
