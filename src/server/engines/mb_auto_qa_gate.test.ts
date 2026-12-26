import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  estimateHindiSpeechDurationSec,
  isAssetSemanticallyAllowedForScene,
  isRiverSaraswatiContext,
  normalizeHindiTypos,
  roundDurationBucket,
  splitCaptionIntoBeats,
  type MBScriptBlueprint,
  type MBVisualAssetRecord,
} from '../../shared/mbRahasyaTypes';
import { CURATED_MB_STORIES } from '../services/mb_story_seed';
import { BUILTIN_ASSET_SPECS } from '../services/mb_visual_service';
import {
  parseAudioAnalysisStderr,
  parseBlackDetectStderr,
  runPreRenderAutoQaGate,
} from './mb_auto_qa_gate';

const TEST_ASSETS: MBVisualAssetRecord[] = BUILTIN_ASSET_SPECS.map((spec, idx) => ({
  id: idx + 1,
  assetKey: spec.assetKey,
  title: spec.title,
  epic: spec.epic,
  characters: spec.characters,
  moodTags: spec.moodTags,
  shotType: spec.shotType,
  source: 'builtin',
  mimeType: 'image/jpeg',
  width: 1080,
  height: 1920,
  imageUrl: `/api/v1/mb/assets/${idx + 1}/image`,
  createdAt: '',
}));

test('isRiverSaraswatiContext distinguishes Saraswati River from Goddess Saraswati', () => {
  assert.equal(
    isRiverSaraswatiContext('बलराम बोले — और सरस्वती नदी की यात्रा पर निकल पड़े।'),
    true
  );
  assert.equal(
    isRiverSaraswatiContext('विनशन स्थल पर सरस्वती मरुभूमि के नीचे समा गई थी।'),
    true
  );
  assert.equal(
    isRiverSaraswatiContext('सरस्वती के किनारे-किनारे तीर्थयात्रा पर गए।'),
    true
  );
  assert.equal(
    isRiverSaraswatiContext('ज्ञान की देवी माता सरस्वती की वीणा से वेद गूँजे।'),
    false
  );
  assert.equal(
    isRiverSaraswatiContext('देवी सरस्वती ने विद्या का आशीर्वाद दिया।'),
    false
  );
});

test('normalizeHindiTypos fixes भारतवर्श and common Devanagari misspellings', () => {
  assert.equal(normalizeHindiTypos('जहाँ पूरा भारतवर्श दो खेमों में बँट गया'), 'जहाँ पूरा भारतवर्ष दो खेमों में बँट गया');
  assert.equal(normalizeHindiTypos('यह विशेश आशचर्य और भविश्य का रहस्य है'), 'यह विशेष आश्चर्य और भविष्य का रहस्य है');
  assert.equal(normalizeHindiTypos('नमशकार मनुश्य परशाद'), 'नमस्कार मनुष्य प्रसाद');
  assert.equal(normalizeHindiTypos('भारतवर्ष में धर्म की जय'), 'भारतवर्ष में धर्म की जय');
});

test('isAssetSemanticallyAllowedForScene blocks calm शांत Chakra and Balarama Saraswati River leaks', () => {
  assert.equal(
    isAssetSemanticallyAllowedForScene(
      { assetKey: 'mb_builtin_krishna_chakra' },
      ['krishna'],
      'पर श्री कृष्ण ने उन्हें धर्म समझाकर शांत किया।'
    ),
    false
  );
  assert.equal(
    isAssetSemanticallyAllowedForScene(
      { assetKey: 'mb_builtin_krishna_chakra' },
      ['krishna'],
      'सुदर्शन चक्र से अधर्म का अंत हुआ।'
    ),
    true
  );
  assert.equal(
    isAssetSemanticallyAllowedForScene(
      { assetKey: 'mb_builtin_saraswati_wisdom' },
      ['balarama'],
      'बलराम बोले — मैं अपने दोनों शिष्यों को लड़ते नहीं देख सकता, और सरस्वती नदी की यात्रा पर निकल पड़े।'
    ),
    false
  );
  assert.equal(
    isAssetSemanticallyAllowedForScene(
      { assetKey: 'mb_builtin_saraswati_wisdom' },
      ['saraswati'],
      'माता सरस्वती ने वीणा से ज्ञान दिया।'
    ),
    true
  );
});

test('estimateHindiSpeechDurationSec and roundDurationBucket label Balarama honestly as 30s', () => {
  const balarama = CURATED_MB_STORIES.find((s) => s.storyKey === 'v2_mh_balarama_pilgrimage_neutral_war');
  assert.ok(balarama);
  const est = estimateHindiSpeechDurationSec(balarama.scenes);
  assert.ok(est >= 25 && est <= 36, `Expected Balarama duration ~30s, got ${est}s`);
  assert.equal(roundDurationBucket(est), 30);
});

test('runPreRenderAutoQaGate locks DB paintings with zero hero hijacks and repairs bad leaks + typos', () => {
  const bp: MBScriptBlueprint = {
    title: 'भारतवर्श में बलराम की तटस्थता',
    epic: 'mahabharata',
    pillar: 'hidden_fact',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'महाभारत, शल्य पर्व',
    language: 'hi',
    artStyle: 'cinematic_realistic_painting',
    durationSec: 45,
    hookMood: 'question',
    selectedHookIndex: 0,
    themeId: 'dwarka_sapphire',
    characters: ['balarama', 'bhima', 'duryodhana'],
    hooks: [
      {
        index: 0,
        mood: 'question',
        label: 'Question',
        spokenLine: 'जहाँ पूरा भारतवर्श दो खेमों में बँट गया, वहाँ दाऊ बलराम ने मना कर दिया!',
        onScreenText: 'तटस्थ महावीर बलराम',
        highlightWords: ['बलराम'],
      },
    ],
    ctaLoopLine: 'फॉलो करें।',
    seoTitle: 'बलराम',
    seoDescription: 'बलराम',
    hashtags: ['#MBRahasya'],
    generator: 'curated_vault',
    scenes: [
      {
        sceneIndex: 0,
        label: 'Hook',
        role: 'hook',
        hookShift: true,
        durationSec: 7,
        narrationLine: 'stale text',
        onScreenCaption: 'stale cap',
        captionHighlightWords: [],
        characters: ['balarama'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_balarama_plough',
        imagePrompt: '',
      },
      {
        sceneIndex: 1,
        label: 'River leak',
        role: 'mystery',
        hookShift: false,
        durationSec: 8,
        narrationLine: 'बलराम और सरस्वती नदी की यात्रा पर निकल पड़े।',
        onScreenCaption: 'सरस्वती नदी की यात्रा',
        captionHighlightWords: [],
        characters: ['balarama'],
        shotType: 'establishing_wide',
        cameraMotion: 'pan_left',
        transition: 'dissolve',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        // Deliberately poison with Goddess Saraswati painting
        imageAssetKey: 'mb_builtin_saraswati_wisdom',
        imagePrompt: '',
      },
      {
        sceneIndex: 2,
        label: 'Calm Krishna Chakra leak',
        role: 'reveal',
        hookShift: true,
        durationSec: 8,
        narrationLine: 'पर श्री कृष्ण ने उन्हें धर्म समझाकर शांत किया।',
        onScreenCaption: 'धर्म और शांति',
        captionHighlightWords: [],
        characters: ['krishna'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_top',
        // Deliberately poison with angry blazing Chakra
        imageAssetKey: 'mb_builtin_krishna_chakra',
        imagePrompt: '',
      },
    ],
  };

  const qa = runPreRenderAutoQaGate(bp, TEST_ASSETS);
  assert.equal(qa.blueprint.title, 'भारतवर्ष में बलराम की तटस्थता');
  assert.equal(qa.blueprint.hooks[0].spokenLine.includes('भारतवर्श'), false);
  assert.equal(qa.scenes[0].imageAssetKey, 'mb_builtin_balarama_plough');
  assert.equal(qa.scenes[0].narrationLine.includes('भारतवर्ष'), true);
  assert.equal(qa.scenes[1].imageAssetKey, 'mb_builtin_balarama_plough');
  // Because scene 0 & scene 1 ended on same hero, crop preset must rotate
  assert.notEqual(qa.scenes[1].cropPreset, qa.scenes[0].cropPreset);
  assert.equal(qa.scenes[2].imageAssetKey, 'mb_builtin_krishna_portrait');
  assert.ok(qa.fixes.length >= 3);
});

test('splitCaptionIntoBeats avoids dangling के and लिए at end of beats', () => {
  const s1 = 'गदा-युद्ध के दोनों महावीर भीम और दुर्योधन स्वयं बलराम के अपने प्रिय शिष्य थे।';
  const b1 = splitCaptionIntoBeats(s1, 4, 14);
  for (let i = 0; i < b1.length - 1; i++) {
    const lastWord = b1[i].split(/\s+/).pop()?.replace(/[^\p{L}\p{M}\p{N}]/gu, '') || '';
    assert.notEqual(lastWord, 'के', `Beat "${b1[i]}" ended dangling on "के" in ${JSON.stringify(b1)}`);
    assert.notEqual(lastWord, 'लिए', `Beat "${b1[i]}" ended dangling on "लिए" in ${JSON.stringify(b1)}`);
  }

  const s2 = 'ऐसे ही सटीक महाभारत तथ्यों के लिए फॉलो करें।';
  const b2 = splitCaptionIntoBeats(s2, 4, 14);
  assert.ok(b2.some((b) => b.includes('के लिए')), `Expected "के लिए" to stay together in ${JSON.stringify(b2)}`);
  for (const beat of b2) {
    const firstWord = beat.split(/\s+/)[0]?.replace(/[^\p{L}\p{M}\p{N}]/gu, '') || '';
    assert.notEqual(firstWord, 'के', `Beat "${beat}" started with orphaned "के"`);
    assert.notEqual(firstWord, 'लिए', `Beat "${beat}" started with orphaned "लिए"`);
  }
});

test('all 700 curated stories pass V7 zero-typo, river-Saraswati, and calm-Chakra automated audit', () => {
  assert.ok(CURATED_MB_STORIES.length >= 700, `Expected 700 stories, got ${CURATED_MB_STORIES.length}`);
  const typos: string[] = [];
  const riverLeaks: string[] = [];
  const chakraLeaks: string[] = [];

  for (const st of CURATED_MB_STORIES) {
    const allMeta = `${st.title} ${st.summary} ${st.ctaLoopLine} ${st.hooks.map((h) => `${h.spokenLine} ${h.onScreenText}`).join(' ')}`;
    if (/(भारतवर्श|विशेश|आशचर्य|नमशकार|परशाद|भविश्य|मनुश्य)/.test(allMeta)) {
      typos.push(st.storyKey);
    }
    st.scenes.forEach((sc, idx) => {
      const txt = `${sc.onScreenCaption || ''} ${sc.narrationLine || ''}`;
      if (/(भारतवर्श|विशेश|आशचर्य|नमशकार|परशाद|भविश्य|मनुश्य)/.test(txt)) {
        typos.push(`${st.storyKey}#${idx}`);
      }
      if (
        sc.imageAssetKey === 'mb_builtin_saraswati_wisdom' &&
        isRiverSaraswatiContext(txt) &&
        !sc.characters.includes('saraswati')
      ) {
        riverLeaks.push(`${st.storyKey}#${idx}`);
      }
      if (
        sc.imageAssetKey === 'mb_builtin_krishna_chakra' &&
        !isAssetSemanticallyAllowedForScene({ assetKey: sc.imageAssetKey }, sc.characters, txt)
      ) {
        chakraLeaks.push(`${st.storyKey}#${idx}`);
      }
    });
  }

  assert.deepEqual(typos, [], `Hindi typos remain: ${typos.join(', ')}`);
  assert.deepEqual(riverLeaks, [], `Saraswati river goddess leaks remain: ${riverLeaks.join(', ')}`);
  assert.deepEqual(chakraLeaks, [], `Calm-mood Chakra leaks remain: ${chakraLeaks.join(', ')}`);
});

test('FFmpeg post-render stderr parsers extract loudness, peak, silence, and blackdetect accurately', () => {
  const audioStderr = `
    [silencedetect @ 0xabc] silence_duration: 0.72
    [silencedetect @ 0xabc] silence_duration: 1.45
    Summary:
      Integrated loudness:
        I:         -14.2 LUFS
        Threshold: -24.5 LUFS
      True peak:
        Peak:       -1.1 dBFS
  `;
  const a = parseAudioAnalysisStderr(audioStderr);
  assert.equal(a.integratedLufs, -14.2);
  assert.equal(a.truePeakDbtp, -1.1);
  assert.equal(a.maxSilenceSec, 1.45);
  assert.equal(a.silenceCount, 2);

  const blackStderr = `
    [blackdetect @ 0x123] black_start:1.0 black_end:1.65 black_duration:0.65
    [blackdetect @ 0x123] black_start:8.0 black_end:9.12 black_duration:1.12
  `;
  const b = parseBlackDetectStderr(blackStderr);
  assert.equal(b.maxBlackSec, 1.12);
  assert.equal(b.blackCount, 2);
});
