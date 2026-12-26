import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  alignCaptionBeatsToWordBoundaries,
  computeCharacterPaintingCoverage,
  inferSceneMoodAndSetting,
  validateMbStory,
} from './mbVaultQuality';
import { MB_CHARACTER_BIBLE } from './mbRahasyaTypes';

describe('mbVaultQuality', () => {
  it('aligns caption beats to real Edge TTS WordBoundary timestamps and trims leading silence', () => {
    const beats = ['एक दो', 'तीन चार'];
    const boundaries = [
      { text: 'एक', offsetSec: 0.24, durationSec: 0.3 },
      { text: 'दो', offsetSec: 0.56, durationSec: 0.3 },
      { text: 'तीन', offsetSec: 1.14, durationSec: 0.4 },
      { text: 'चार', offsetSec: 1.56, durationSec: 0.4 },
    ];
    const aligned = alignCaptionBeatsToWordBoundaries(beats, boundaries, 0.0, 2.2, 0.2);
    assert.equal(aligned.length, 2);
    assert.equal(aligned[0].startSec, 0.0);
    // Second beat should start right at 1.14 - 0.20 = 0.94s
    assert.ok(Math.abs(aligned[1].startSec - 0.94) < 0.02, `expected ~0.94, got ${aligned[1].startSec}`);
    assert.equal(aligned[1].endSec, 2.2);
  });

  it('falls back cleanly to proportional timing when boundaries are absent', () => {
    const aligned = alignCaptionBeatsToWordBoundaries(['एक दो', 'तीन चार'], [], 0, 4);
    assert.equal(aligned.length, 2);
    assert.equal(aligned[0].startSec, 0);
    assert.equal(aligned[0].endSec, 2);
    assert.equal(aligned[1].startSec, 2);
    assert.equal(aligned[1].endSec, 4);
  });

  it('flags hook mismatch, informal CTA, missing story character, and short duration', () => {
    const rep = validateMbStory(
      {
        storyKey: 'test_short',
        title: 'टेस्ट कथा',
        epic: 'mahabharata',
        sourceRef: '',
        characters: ['krishna'],
        ctaLoopLine: 'फॉलो करो',
        defaultHookMood: 'question',
        hooks: [{ mood: 'question', spokenLine: 'क्या श्री कृष्ण जानते थे?' }],
        scenes: [
          {
            role: 'hook',
            narrationLine: 'अलग वाक्य है।',
            characters: ['krishna', 'arjun'],
            imageAssetKey: '',
          },
        ],
      },
      new Set(['mb_builtin_krishna_portrait'])
    );
    const codes = new Set(rep.issues.map((i) => i.code));
    assert.ok(codes.has('empty_source_ref'));
    assert.ok(codes.has('informal_cta'));
    assert.ok(codes.has('hook_scene0_mismatch'));
    assert.ok(codes.has('missing_story_character'));
    assert.ok(codes.has('unpinned_scene_asset'));
    assert.ok(codes.has('duration_under_60s'));
  });

  it('detects mood and setting tags accurately from Hindi narration', () => {
    const calm = inferSceneMoodAndSetting('अर्जुन ने विनम्र प्रणाम किया और राह दिखाने की प्रार्थना की', 'setup');
    assert.ok(calm.moods.includes('calm'));
    assert.ok(calm.moods.includes('devotional'));

    const war = inferSceneMoodAndSetting('कुरुक्षेत्र की रणभूमि में दिव्य अस्त्र और बाण चले', 'reveal');
    assert.ok(war.moods.includes('fierce'));
    assert.ok(war.settings.includes('battlefield'));
  });

  it('counts dedicated paintings accurately for Batch 1 and Batches 4–13 characters', () => {
    const assets = [
      { assetKey: 'mb_builtin_kubera_treasurer', characters: ['kubera'] },
      { assetKey: 'mb_builtin_saraswati_wisdom', characters: ['saraswati'] },
      { assetKey: 'mb_builtin_hidimba_forest', characters: ['hidimba'] },
      { assetKey: 'mb_builtin_kaushalya_ayodhya', characters: ['kaushalya'] },
      { assetKey: 'mb_builtin_kaikeyi_palace', characters: ['kaikeyi'] },
      { assetKey: 'mb_builtin_vishwamitra_sage', characters: ['vishwamitra'] },
      { assetKey: 'mb_builtin_angada_envoy', characters: ['angada'] },
      { assetKey: 'mb_builtin_shatrughna_guardian', characters: ['shatrughna'] },
      { assetKey: 'mb_builtin_jambavan_sage', characters: ['jambavan'] },
      { assetKey: 'mb_builtin_janaka_videha', characters: ['janaka'] },
      { assetKey: 'mb_builtin_uttara_matsya', characters: ['uttara'] },
      { assetKey: 'mb_builtin_nakula_swordsman', characters: ['nakula'] },
      { assetKey: 'mb_builtin_satyaki_yadava', characters: ['satyaki'] },
      { assetKey: 'mb_builtin_subhadra_dwarka', characters: ['subhadra'] },
      { assetKey: 'mb_builtin_agastya_sage', characters: ['agastya'] },
      { assetKey: 'mb_builtin_drupada_panchala', characters: ['drupada'] },
      { assetKey: 'mb_builtin_sanjaya_vision', characters: ['sanjaya'] },
      { assetKey: 'mb_builtin_dhrishtadyumna_hero', characters: ['dhrishtadyumna'] },
      { assetKey: 'mb_builtin_guha_nishadraj', characters: ['guha'] },
      { assetKey: 'mb_builtin_mandodari_lanka', characters: ['mandodari'] },
      { assetKey: 'mb_builtin_sahadeva_pandava', characters: ['sahadeva'] },
      { assetKey: 'mb_builtin_sampati_vulture', characters: ['sampati'] },
      { assetKey: 'mb_builtin_satyavati_hastinapur', characters: ['satyavati'] },
      { assetKey: 'mb_builtin_tara_kishkindha', characters: ['tara'] },
      { assetKey: 'mb_builtin_varuna_ocean', characters: ['varuna'] },
      { assetKey: 'mb_builtin_amba_vow', characters: ['amba'] },
      { assetKey: 'mb_builtin_lankini_gate', characters: ['lankini'] },
      { assetKey: 'mb_builtin_lav_kush', characters: ['lav_kush'] },
      { assetKey: 'mb_builtin_madri_madra', characters: ['madri'] },
      { assetKey: 'mb_builtin_pandu_forest', characters: ['pandu'] },
      { assetKey: 'mb_builtin_shantanu_ganga', characters: ['shantanu'] },
      { assetKey: 'mb_builtin_shikhandi_warrior', characters: ['shikhandi'] },
      { assetKey: 'mb_builtin_sumitra_ayodhya', characters: ['sumitra'] },
      { assetKey: 'mb_builtin_surpanakha_forest', characters: ['surpanakha'] },
      { assetKey: 'mb_builtin_susharma_trigarta', characters: ['susharma'] },
      { assetKey: 'mb_builtin_trijata_ashoka', characters: ['trijata'] },
      { assetKey: 'mb_builtin_urmila_vigil', characters: ['urmila'] },
      { assetKey: 'mb_builtin_adhiratha_chariot', characters: ['adhiratha'] },
      { assetKey: 'mb_builtin_ahiravana_patala', characters: ['ahiravana'] },
      { assetKey: 'mb_builtin_aksha_lanka', characters: ['aksha_kumar'] },
      { assetKey: 'mb_builtin_chandra_moon', characters: ['chandra'] },
      { assetKey: 'mb_builtin_jarasandha_magadha', characters: ['jarasandha'] },
      { assetKey: 'mb_builtin_jayadratha_sindhu', characters: ['jayadratha'] },
      { assetKey: 'mb_builtin_kartikeya_vel', characters: ['kartikeya'] },
      { assetKey: 'mb_builtin_manthara_shadow', characters: ['manthara'] },
      { assetKey: 'mb_builtin_maricha_deer', characters: ['maricha'] },
      { assetKey: 'mb_builtin_rukmini_letter', characters: ['rukmini'] },
      { assetKey: 'mb_builtin_shalya_chariot', characters: ['shalya'] },
      { assetKey: 'mb_builtin_sumantra_sarayu', characters: ['sumantra'] },
      { assetKey: 'mb_builtin_yuyutsu_dharma', characters: ['yuyutsu'] },
      { assetKey: 'mb_builtin_ambika_palace', characters: ['ambika'] },
      { assetKey: 'mb_builtin_babruvahana_manipur', characters: ['babruvahana'] },
      { assetKey: 'mb_builtin_bhurishrava_meditation', characters: ['bhurishrava'] },
      { assetKey: 'mb_builtin_duhsasana_sabha', characters: ['duhsasana'] },
      { assetKey: 'mb_builtin_janamejaya_yajna', characters: ['janamejaya'] },
      { assetKey: 'mb_builtin_kalanemi_pond', characters: ['kalanemi'] },
      { assetKey: 'mb_builtin_makaradhwaja_gate', characters: ['makaradhwaja'] },
      { assetKey: 'mb_builtin_radha_cottage', characters: ['radha'] },
      { assetKey: 'mb_builtin_tadaka_forest', characters: ['tadaka'] },
      { assetKey: 'mb_builtin_vikarna_sabha', characters: ['vikarna'] },
      { assetKey: 'mb_builtin_iravan_naga', characters: ['iravan'] },
      { assetKey: 'mb_builtin_kabandha_mukti', characters: ['kabandha'] },
      { assetKey: 'mb_builtin_kamsa_mathura', characters: ['kamsa'] },
    ];
    const cov = computeCharacterPaintingCoverage(MB_CHARACTER_BIBLE, [], assets);
    assert.equal(cov.dedicatedCount, 63);
    assert.equal(cov.missingCount, MB_CHARACTER_BIBLE.length - 63);
  });
});
