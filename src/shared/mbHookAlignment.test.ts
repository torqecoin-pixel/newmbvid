import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  analyzeScriptVoiceHookAlignment,
  normalizeHindiForSyncCompare,
  rebalanceSceneDurationsToSpeech,
  syncScene0WithSelectedHook,
} from './mbHookAlignment';
import type { MBScriptBlueprint } from './mbRahasyaTypes';

function makeSampleBlueprint(): MBScriptBlueprint {
  return {
    title: 'Sample Dharma Rahasya',
    epic: 'mahabharata',
    pillar: 'secret_event',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'Vyasa Mahabharata, Adi Parva',
    language: 'hi',
    artStyle: 'cinematic_realistic_painting',
    durationSec: 60,
    hookMood: 'question',
    selectedHookIndex: 0,
    themeId: 'kurukshetra_ember',
    characters: ['krishna', 'arjun'],
    hooks: [
      {
        index: 0,
        mood: 'question',
        label: 'Mystery Question',
        spokenLine: 'क्या आप जानते हैं कृष्ण ने युद्ध के बाद पहले अर्जुन को रथ से क्यों उतारा?',
        spokenDevanagari: 'क्या आप जानते हैं कृष्ण ने युद्ध के बाद पहले अर्जुन को रथ से क्यों उतारा?',
        onScreenText: 'कृष्ण ने पहले अर्जुन को क्यों उतारा?',
        highlightWords: ['कृष्ण', 'अर्जुन'],
      },
      {
        index: 1,
        mood: 'twist',
        label: 'Twist Hook',
        spokenLine: 'युद्ध खत्म होते ही रथ जलकर राख क्यों हो गया? कारण चौंका देगा।',
        spokenDevanagari: 'युद्ध खत्म होते ही रथ जलकर राख क्यों हो गया? कारण चौंका देगा।',
        onScreenText: 'रथ जलकर राख क्यों हुआ?',
        highlightWords: ['रथ', 'राख'],
      },
    ],
    scenes: [
      {
        sceneIndex: 0,
        role: 'hook',
        label: 'Opening Hook',
        durationSec: 5,
        narrationLine: 'क्या आप जानते हैं कृष्ण ने युद्ध के बाद पहले अर्जुन को रथ से क्यों उतारा?',
        narrationDevanagari: 'क्या आप जानते हैं कृष्ण ने युद्ध के बाद पहले अर्जुन को रथ से क्यों उतारा?',
        onScreenCaption: 'कृष्ण ने पहले अर्जुन को क्यों उतारा?',
        captionHighlightWords: ['कृष्ण', 'अर्जुन'],
        characters: ['krishna', 'arjun'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'smoothleft',
        cropPreset: 'closeup_center',
        moodTheme: 'kurukshetra_ember',
        imageAssetKey: 'krishna_chariot_sunlight',
        imagePrompt: 'Krishna and Arjun on chariot',
        hookShift: true,
      },
      {
        sceneIndex: 1,
        role: 'mystery',
        label: 'Sacred Secret',
        durationSec: 4, // deliberately short compared to 24 Hindi words (~11.1s)
        narrationLine:
          'महाभारत के अंतिम दिन जब शस्त्र शांत हुए, तब भी कुरुक्षेत्र की भूमि पर अदृश्य दिव्यास्त्रों की ज्वाला इस रथ के भीतर भरी हुई थी और श्रीकृष्ण यह जानते थे।',
        onScreenCaption: 'रथ के भीतर दिव्यास्त्रों की ज्वाला थी',
        captionHighlightWords: ['दिव्यास्त्रों', 'ज्वाला'],
        characters: ['krishna', 'arjun'],
        shotType: 'establishing_wide',
        cameraMotion: 'slow_push',
        transition: 'smoothleft',
        cropPreset: 'full',
        moodTheme: 'kurukshetra_ember',
        imageAssetKey: 'krishna_chariot_sunlight',
        imagePrompt: 'Chariot burning in twilight',
        hookShift: false,
      },
      {
        sceneIndex: 2,
        role: 'reveal',
        label: 'Ending Reveal',
        durationSec: 6,
        narrationLine: 'जैसे ही भगवान कृष्ण नीचे उतरे, वह रथ तुरंत भस्म हो गया। ऐसे ही अनसुने प्रसंगों के लिए चैनल को सब्सक्राइब करें।',
        onScreenCaption: 'कृष्ण के उतरते ही रथ भस्म हुआ',
        captionHighlightWords: ['कृष्ण', 'भस्म'],
        characters: ['krishna'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'dissolve',
        cropPreset: 'closeup_center',
        moodTheme: 'ayodhya_dawn',
        imageAssetKey: 'krishna_cosmic_vishwaroopa',
        imagePrompt: 'Divine reveal',
        hookShift: true,
      },
    ],
    ctaLoopLine: 'ऐसे ही अनसुने प्रसंगों के लिए चैनल को सब्सक्राइब करें।',
    seoTitle: 'Sample Dharma Rahasya #Shorts',
    seoDescription: 'Mahabharata secret',
    hashtags: ['#Mahabharata'],
    youtubeTags: ['Mahabharata'],
    generator: 'curated_vault',
  };
}

describe('mbHookAlignment', () => {
  it('detects exact hook sync, SFX cues, and duration drift alerts', () => {
    const bp = makeSampleBlueprint();
    const rep = analyzeScriptVoiceHookAlignment({ blueprint: bp });

    assert.equal(rep.hookSyncStatus, 'exact_match');
    assert.equal(rep.devanagariSyncStatus, 'synced');
    assert.equal(rep.sfxCues.length, 2);
    assert.equal(rep.sfxCues[0].kind, 'boom');
    assert.equal(rep.sfxCues[1].kind, 'whoosh');
    assert.ok(rep.driftAlertCount >= 1);
    assert.equal(rep.scenes[1].driftSeverity, 'drift_alert');
    assert.ok(rep.scenes[1].beats.length >= 2);
  });

  it('detects hook mismatch when selectedHookIndex changes and syncs scene 0 cleanly', () => {
    const bp = { ...makeSampleBlueprint(), selectedHookIndex: 1 };
    const mismatchRep = analyzeScriptVoiceHookAlignment({ blueprint: bp });
    assert.equal(mismatchRep.hookSyncStatus, 'mismatch');
    assert.equal(mismatchRep.overallStatus, 'mismatch_error');

    const syncedBp = syncScene0WithSelectedHook(bp);
    const syncedRep = analyzeScriptVoiceHookAlignment({ blueprint: syncedBp });
    assert.equal(syncedRep.hookSyncStatus, 'exact_match');
    assert.equal(syncedRep.scene0Line, syncedBp.hooks[1].spokenLine);
  });

  it('uses measured WordBoundary timestamps when provided and rebalances durations', () => {
    const bp = makeSampleBlueprint();
    const rep = analyzeScriptVoiceHookAlignment({
      blueprint: bp,
      measuredScenes: {
        0: {
          sceneIndex: 0,
          measuredDurationSec: 7.4,
          leadingTrimSec: 0,
          wordBoundaries: Array.from({ length: 16 }, (_, i) => ({
            text: `w${i}`,
            offsetSec: i * 0.42,
            durationSec: 0.35,
          })),
        },
      },
    });
    assert.equal(rep.scenes[0].measuredAudioSec, 7.4);
    assert.ok(rep.scenes[0].beats.every((b) => b.source === 'word_boundary'));

    const balanced = rebalanceSceneDurationsToSpeech(bp, {
      0: { sceneIndex: 0, measuredDurationSec: 7.4 },
    });
    assert.equal(balanced.scenes[0].durationSec, 7.4);
    assert.ok(balanced.scenes[1].durationSec >= 10);
    assert.equal(normalizeHindiForSyncCompare('कृष्ण! क्या सच?'), normalizeHindiForSyncCompare('कृष्ण क्या सच'));
  });
});
