import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildEasedKenBurnsFilter,
  buildSmoothSubpixelKenBurnsFilter,
  buildStaticLoopFilter,
  computeRenderJobProgress,
  computeSceneXfadeSchedule,
  isAuthFailureError,
  isRetryableTtsError,
  mapToCinemaXfadeTransition,
  mapToXfadeTransition,
  sanitizeHttpErrorStatus,
} from './mb_render_plan';

test('buildEasedKenBurnsFilter clamps zoompan output to exact frame count with trim & PTS reset', () => {
  const fg = buildEasedKenBurnsFilter('zoom_in_punch', 7.5, 24, 1.0, { width: 1080, height: 1920 });
  assert.match(fg, /:d=180:s=1080x1920:fps=24,trim=end_frame=180,setpts=PTS-STARTPTS$/);

  const bg = buildEasedKenBurnsFilter('pan_left', 5, 24, 0.4, { width: 540, height: 960 });
  assert.match(bg, /:d=120:s=540x960:fps=24,trim=end_frame=120,setpts=PTS-STARTPTS$/);
  // Ensure background pan_left no longer inverts direction relative to foreground pan_left
  const fgPan = buildEasedKenBurnsFilter('pan_left', 5, 24, 1.0, { width: 1080, height: 1920 });
  assert.match(bg, /\(1-\(0\.5-0\.5\*cos/);
  assert.match(fgPan, /\(1-\(0\.5-0\.5\*cos/);
});

test('buildSmoothSubpixelKenBurnsFilter uses cubic perspective with frame counter in for all 6 motions', () => {
  const motions = ['zoom_in_punch', 'pull_out_reveal', 'pan_left', 'pan_right', 'drift_up', 'slow_push'] as const;
  for (const m of motions) {
    const f = buildSmoothSubpixelKenBurnsFilter(m, 4.0, 30, { width: 1080, height: 1920 });
    assert.ok(f.includes('perspective='), `Expected perspective filter for ${m}`);
    assert.ok(f.includes('sense=source:interpolation=cubic:eval=frame'), `Expected cubic eval=frame for ${m}`);
    assert.ok(f.includes('in/119'), `Expected frame counter denominator in/119 for 4s@30fps on ${m}`);
    assert.ok(f.includes('scale=1080:1920:flags=lanczos,trim=end_frame=120,setpts=PTS-STARTPTS'), `Expected lanczos tail on ${m}`);
  }
});

test('buildStaticLoopFilter loops 1 decoded PNG frame across exact frame count at target fps', () => {
  assert.equal(buildStaticLoopFilter(180, 24), 'loop=loop=179:size=1:start=0,setpts=N/(24*TB)');
  assert.equal(buildStaticLoopFilter(1, 24), 'loop=loop=0:size=1:start=0,setpts=N/(24*TB)');
});

test('mapToXfadeTransition preserves smoothleft, fadeblack, and hookShift transitions', () => {
  assert.equal(mapToXfadeTransition('wipeleft', false), 'smoothleft');
  assert.equal(mapToXfadeTransition('fade', true), 'fadeblack');
  assert.equal(mapToXfadeTransition('fade', false), 'fade');
});

test('mapToCinemaXfadeTransition eliminates fadeblack dips across all scenes', () => {
  for (const t of ['fade', 'fadeblack', 'wipeleft', 'smoothleft', undefined] as const) {
    for (const hs of [true, false]) {
      for (const idx of [0, 1, 2, 3, 4]) {
        const res = mapToCinemaXfadeTransition(t, hs, idx);
        assert.notEqual(res, 'fadeblack', `Expected no fadeblack for t=${t}, hs=${hs}, idx=${idx}`);
        assert.ok(['smoothleft', 'dissolve', 'fade'].includes(res));
      }
    }
  }
});

test('computeRenderJobProgress produces monotonic percentages across render stages', () => {
  assert.equal(computeRenderJobProgress('queued'), 2);
  assert.equal(computeRenderJobProgress('voice', 6, 6), 35);
  assert.ok(computeRenderJobProgress('scene', 1, 6) > 35);
  assert.equal(computeRenderJobProgress('scene', 6, 6), 84);
  assert.equal(computeRenderJobProgress('mux'), 90);
  assert.equal(computeRenderJobProgress('done'), 100);
});

test('sanitizeHttpErrorStatus maps 502/503/504 to 424 so proxy never strips JSON errors', () => {
  assert.equal(sanitizeHttpErrorStatus(502), 424);
  assert.equal(sanitizeHttpErrorStatus(503), 424);
  assert.equal(sanitizeHttpErrorStatus(504), 424);
  assert.equal(sanitizeHttpErrorStatus(401), 401);
  assert.equal(sanitizeHttpErrorStatus(404), 404);
  assert.equal(sanitizeHttpErrorStatus(undefined), 500);
});

test('isAuthFailureError and isRetryableTtsError classify TTS failures accurately', () => {
  const authErr = Object.assign(new Error('401 Unauthorized'), { statusCode: 401 });
  assert.equal(isAuthFailureError(authErr), true);
  assert.equal(isRetryableTtsError(authErr, 401), false);

  const gatewayErr = Object.assign(new Error('502 Bad Gateway'), { statusCode: 502 });
  assert.equal(isAuthFailureError(gatewayErr), false);
  assert.equal(isRetryableTtsError(gatewayErr, 502), true);

  assert.equal(isRetryableTtsError(new Error('request timed out after 45000ms')), true);

  const dnsErr = Object.assign(new TypeError('fetch failed'), {
    cause: { code: 'ENOTFOUND' },
  });
  assert.equal(isRetryableTtsError(dnsErr), false);
});

test('computeSceneXfadeSchedule maintains 0.000s A/V drift across 8 scenes and keeps speech clear of crossfades', () => {
  const voiceDurationsSec = [4.12, 6.45, 5.83, 7.21, 6.08, 4.94, 8.37, 5.15];
  const tailPadsSec = [0.38, 0.36, 0.36, 0.38, 0.36, 0.36, 0.38, 0.32];
  const xfadeDur = 0.34;
  const sched = computeSceneXfadeSchedule({ voiceDurationsSec, tailPadsSec, xfadeDur, minClipDurSec: 2.2 });

  assert.equal(sched.items.length, 8);
  assert.equal(sched.items[0].xfadeOffsetSec, 0);
  assert.equal(sched.items[0].textStartSec, 0);
  assert.equal(sched.items[0].voiceStartGlobalSec, 0);

  for (let i = 0; i < sched.items.length; i++) {
    const it = sched.items[i];
    const visualTextStartGlobal = Math.round((it.xfadeOffsetSec + it.textStartSec) * 1000) / 1000;
    assert.ok(
      Math.abs(visualTextStartGlobal - it.voiceStartGlobalSec) <= 0.002,
      `Scene ${i} A/V drift exceeded 2ms: visual=${visualTextStartGlobal}, voice=${it.voiceStartGlobalSec}`
    );
    if (i < sched.items.length - 1) {
      const nextOffset = sched.items[i + 1].xfadeOffsetSec;
      assert.ok(
        nextOffset >= it.voiceEndGlobalSec - 0.001,
        `Scene ${i} xfade (${nextOffset}) cut into speech end (${it.voiceEndGlobalSec})`
      );
      assert.ok(
        it.textEndSec >= it.textStartSec + voiceDurationsSec[i] - 0.002,
        `Scene ${i} text window ended before spoken narration finished`
      );
    }
  }

  const totalVoiceTrack = voiceDurationsSec.reduce((sum, d, i) => sum + d + tailPadsSec[i], 0);
  assert.ok(
    Math.abs(sched.totalVisualDurSec - totalVoiceTrack) <= 0.005,
    `Total visual duration ${sched.totalVisualDurSec} diverged from audio track ${totalVoiceTrack}`
  );

  // Single-scene edge case
  const single = computeSceneXfadeSchedule({ voiceDurationsSec: [4.5], tailPadsSec: [0.32], xfadeDur });
  assert.equal(single.items.length, 1);
  assert.equal(single.items[0].clipDurSec, 4.82);
  assert.equal(single.totalVisualDurSec, 4.82);
});
