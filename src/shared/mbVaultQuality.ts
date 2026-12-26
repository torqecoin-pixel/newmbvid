import type {
  MBCharacterProfile,
  MBSceneBeat,
  MBScriptBlueprint,
  MBVisualAssetRecord,
} from './mbRahasyaTypes';

export const MB_TARGET_MIN_WORDS_60S = 145;
export const MB_TARGET_MAX_WORDS_120S = 265;
export const MB_AVG_HINDI_WORDS_PER_SEC = 2.2;

export type MBVisualMoodTag = 'calm' | 'fierce' | 'devotional' | 'mystery' | 'tragic' | 'epic';
export type MBVisualSettingTag = 'battlefield' | 'palace' | 'forest' | 'ocean' | 'sky' | 'ashram' | 'night' | 'dawn';

export interface EdgeWordBoundary {
  text: string;
  offsetSec: number;
  durationSec: number;
}

export interface MBStoryQualityIssue {
  code:
    | 'empty_source_ref'
    | 'non_hindi_narration'
    | 'informal_cta'
    | 'hook_scene0_mismatch'
    | 'missing_story_character'
    | 'unpinned_scene_asset'
    | 'invalid_scene_asset'
    | 'duplicate_scene_asset'
    | 'duration_under_60s'
    | 'duration_over_120s'
    | 'empty_scene_characters';
  severity: 'error' | 'warning';
  message: string;
  sceneIndex?: number;
}

export interface MBStoryQualityReport {
  storyKey: string;
  title: string;
  epic: string;
  wordCount: number;
  sceneCount: number;
  estimatedSec: number;
  durationStatus: 'in_range_60_120s' | 'short_under_60s' | 'long_over_120s';
  issues: MBStoryQualityIssue[];
  errorCount: number;
  warningCount: number;
}

export interface MBCharacterCoverageItem {
  id: string;
  name: string;
  hindiName: string;
  epic: string;
  storyCount: number;
  hasDedicatedPainting: boolean;
  dedicatedAssetKey: string | null;
  fallbackPrefix: string;
}

export interface MBCharacterCoverageReport {
  totalCharacters: number;
  dedicatedCount: number;
  missingCount: number;
  missingByEpic: Record<string, number>;
  missing: MBCharacterCoverageItem[];
  dedicated: MBCharacterCoverageItem[];
}

export function countHindiWords(text: string): number {
  return String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function estimateHindiNarrationSeconds(
  scenes: Array<{ narrationLine?: string; narrationDevanagari?: string; role?: MBSceneBeat['role'] }>
): number {
  if (!scenes || scenes.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < scenes.length; i++) {
    const text = (scenes[i].narrationDevanagari || scenes[i].narrationLine || '').trim();
    const words = countHindiWords(text);
    const voiceSec = words / MB_AVG_HINDI_WORDS_PER_SEC;
    const pauseSec = i === scenes.length - 1 ? 0.28 : scenes[i].role === 'reveal' || scenes[i].role === 'twist' ? 0.34 : 0.22;
    total += voiceSec + pauseSec;
  }
  return Number(total.toFixed(1));
}

export function inferSceneMoodAndSetting(
  text: string,
  role?: MBSceneBeat['role']
): { moods: MBVisualMoodTag[]; settings: MBVisualSettingTag[] } {
  const s = String(text || '');
  const moods = new Set<MBVisualMoodTag>();
  const settings = new Set<MBVisualSettingTag>();

  if (/(युद्ध|बाण|अस्त्र|तलवार|गदा|क्रोध|प्रहार|संहार|ललकार|वध|रक्त|चक्रव्यूह)/i.test(s)) moods.add('fierce');
  if (/(विनम्र|शिष्य|समर्पण|प्रणाम|शांति|भक्ति|राह\s*दिखा|क्षमा|नमस्कार|आशीर्वाद|प्रार्थना|तपस्या)/i.test(s)) {
    moods.add('calm');
    moods.add('devotional');
  }
  if (/(रहस्य|अँधेरा|छिपा|राज़|संदेह|जादुई|माया|अनसुना|कैसे|क्यों)/i.test(s)) moods.add('mystery');
  if (/(आँसू|शोक|त्याग|बलिदान|दुःख|अंतिम|मृत्यु|वियोग|शाप|पीड़ा)/i.test(s)) moods.add('tragic');
  if (/(दिव्य|प्रकट|विराट|चमत्कार|वरदान|अवतार|स्वर्ग|सिंहासन|विजय|राज्याभिषेक)/i.test(s)) moods.add('epic');
  if (moods.size === 0) {
    if (role === 'mystery') moods.add('mystery');
    else if (role === 'reveal' || role === 'twist') moods.add('epic');
    else moods.add('calm');
  }

  if (/(कुरुक्षेत्र|रणभूमि|युद्धभूमि|मैदान|सेना|रथ)/i.test(s)) settings.add('battlefield');
  if (/(सभा|दरबार|महल|सिंहासन|राजभवन|अयोध्या|हस्तिनापुर|लंका)/i.test(s)) settings.add('palace');
  if (/(वन|जंगल|दंडकारण्य|पेड़|वृक्ष|वाटिका|पर्वत|हिमालय|किष्किंधा)/i.test(s)) settings.add('forest');
  if (/(समुद्र|सागर|तट|किनारे|लहर|नदी|गंगा|सेतु|पुल)/i.test(s)) settings.add('ocean');
  if (/(आकाश|बादल|स्वर्ग|अंतरिक्ष|बिजली|सूर्य|चंद्र|तारे)/i.test(s)) settings.add('sky');
  if (/(आश्रम|कुटिया|ऋषि|मुनि|यज्ञ|तप|हवन|गुरुकुल)/i.test(s)) settings.add('ashram');
  if (/(रात|रात्रि|अंधेरा|चाँद|मध्यरात्रि|सपने)/i.test(s)) settings.add('night');
  if (/(सुबह|प्रातः|सूर्योदय|भोर|उषा|किरण)/i.test(s)) settings.add('dawn');

  return { moods: Array.from(moods), settings: Array.from(settings) };
}

export interface ValidatableStoryInput {
  storyKey: string;
  title: string;
  epic: string;
  sourceRef: string;
  characters: string[];
  ctaLoopLine?: string;
  defaultHookMood?: string;
  hooks?: Array<{ mood?: string; spokenLine?: string }>;
  scenes: Array<{
    role?: MBSceneBeat['role'];
    narrationLine: string;
    narrationDevanagari?: string;
    characters: string[];
    imageAssetKey?: string;
  }>;
  script?: MBScriptBlueprint;
}

const INFORMAL_CTA_RE = /(?:^|\s)(करो|लिखो|देखो|जानो|बताओ)(?=$|[\s,!।?.])/;
const DEVANAGARI_RE = /[\u0900-\u097F]/;

export function validateMbStory(
  story: ValidatableStoryInput,
  validAssetKeys?: Set<string>
): MBStoryQualityReport {
  const issues: MBStoryQualityIssue[] = [];
  const scenes = story.scenes || [];
  const storyCharSet = new Set((story.characters || []).map((c) => c.toLowerCase()));

  if (!String(story.sourceRef || '').trim()) {
    issues.push({
      code: 'empty_source_ref',
      severity: 'error',
      message: 'Missing authentic scripture sourceRef (Parva/Kanda/Chapter).',
    });
  }

  const cta = story.ctaLoopLine || story.script?.ctaLoopLine || '';
  if (cta && INFORMAL_CTA_RE.test(cta)) {
    issues.push({
      code: 'informal_cta',
      severity: 'error',
      message: 'CTA uses informal verb (use करें/लिखें/देखें instead of करो/लिखो/देखो).',
    });
  }

  const hooks = story.hooks || story.script?.hooks || [];
  const defaultHook =
    (story.defaultHookMood ? hooks.find((h) => h.mood === story.defaultHookMood) : undefined) || hooks[0];
  if (defaultHook?.spokenLine && scenes[0]?.narrationLine) {
    if (defaultHook.spokenLine.trim() !== scenes[0].narrationLine.trim()) {
      issues.push({
        code: 'hook_scene0_mismatch',
        severity: 'error',
        message: 'Default hook spokenLine does not match scene[0].narrationLine.',
        sceneIndex: 0,
      });
    }
  }

  const seenAssets = new Set<string>();
  const missingStoryChars = new Set<string>();
  let totalWords = 0;

  scenes.forEach((sc, idx) => {
    const text = (sc.narrationDevanagari || sc.narrationLine || '').trim();
    totalWords += countHindiWords(text);

    if (!DEVANAGARI_RE.test(text)) {
      issues.push({
        code: 'non_hindi_narration',
        severity: 'error',
        message: `Scene ${idx + 1} narration does not contain Devanagari Hindi.`,
        sceneIndex: idx,
      });
    }

    if (!sc.characters || sc.characters.length === 0) {
      issues.push({
        code: 'empty_scene_characters',
        severity: 'warning',
        message: `Scene ${idx + 1} has no tagged characters.`,
        sceneIndex: idx,
      });
    } else {
      for (const ch of sc.characters) {
        if (!storyCharSet.has(ch.toLowerCase())) {
          missingStoryChars.add(ch);
        }
      }
    }

    const assetKey = (sc.imageAssetKey || '').trim();
    if (!assetKey) {
      issues.push({
        code: 'unpinned_scene_asset',
        severity: 'warning',
        message: `Scene ${idx + 1} has no pinned imageAssetKey.`,
        sceneIndex: idx,
      });
    } else {
      if (validAssetKeys && validAssetKeys.size > 0 && !validAssetKeys.has(assetKey)) {
        issues.push({
          code: 'invalid_scene_asset',
          severity: 'error',
          message: `Scene ${idx + 1} references missing asset "${assetKey}".`,
          sceneIndex: idx,
        });
      }
      if (seenAssets.has(assetKey)) {
        issues.push({
          code: 'duplicate_scene_asset',
          severity: 'warning',
          message: `Scene ${idx + 1} repeats painting "${assetKey}" inside the same story.`,
          sceneIndex: idx,
        });
      }
      seenAssets.add(assetKey);
    }
  });

  if (missingStoryChars.size > 0) {
    issues.push({
      code: 'missing_story_character',
      severity: 'error',
      message: `Scene characters missing from story.characters: ${Array.from(missingStoryChars).join(', ')}.`,
    });
  }

  const estimatedSec = estimateHindiNarrationSeconds(scenes);
  let durationStatus: MBStoryQualityReport['durationStatus'] = 'in_range_60_120s';
  if (totalWords < MB_TARGET_MIN_WORDS_60S || estimatedSec < 58) {
    durationStatus = 'short_under_60s';
    issues.push({
      code: 'duration_under_60s',
      severity: 'warning',
      message: `Story is ~${estimatedSec}s (${totalWords} words); needs ${MB_TARGET_MIN_WORDS_60S}–${MB_TARGET_MAX_WORDS_120S} words for 60–120s.`,
    });
  } else if (totalWords > MB_TARGET_MAX_WORDS_120S || estimatedSec > 122) {
    durationStatus = 'long_over_120s';
    issues.push({
      code: 'duration_over_120s',
      severity: 'warning',
      message: `Story is ~${estimatedSec}s (${totalWords} words); exceeds 120s target.`,
    });
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  return {
    storyKey: story.storyKey,
    title: story.title,
    epic: story.epic,
    wordCount: totalWords,
    sceneCount: scenes.length,
    estimatedSec,
    durationStatus,
    issues,
    errorCount,
    warningCount,
  };
}

/**
 * Checks every character in MB_CHARACTER_BIBLE to confirm whether it has a genuinely
 * dedicated painting (solo/primary asset whose file belongs uniquely to that character)
 * or is still falling back to another character's painting.
 */
export function computeCharacterPaintingCoverage(
  bible: MBCharacterProfile[],
  stories: Array<{ characters: string[]; scenes: Array<{ characters: string[] }> }>,
  assets: Array<Pick<MBVisualAssetRecord, 'assetKey' | 'characters'>>
): MBCharacterCoverageReport {
  const usage: Record<string, number> = {};
  for (const s of stories) {
    const seen = new Set<string>([...(s.characters || []), ...s.scenes.flatMap((sc) => sc.characters || [])]);
    for (const c of seen) {
      const k = c.toLowerCase();
      usage[k] = (usage[k] || 0) + 1;
    }
  }

  // Known dedicated built-in asset keys per character ID (strictly avoids false credit from shared fallbacks)
  const assetByKey = new Map<string, Pick<MBVisualAssetRecord, 'assetKey' | 'characters'>>();
  for (const a of assets) assetByKey.set(a.assetKey, a);

  const dedicated: MBCharacterCoverageItem[] = [];
  const missing: MBCharacterCoverageItem[] = [];

  for (const ch of bible) {
    const firstPref = ch.preferredBuiltinPrefixes[0] || '';
    const candidateKey = firstPref.startsWith('mb_')
      ? firstPref.replace(/^mb_/, 'mb_builtin_')
      : firstPref.startsWith('deity_')
        ? firstPref.replace(/^deity_/, 'mb_builtin_deity_').replace(/_ji$/, '')
        : firstPref === 'vedic_ganesh_centerpiece'
          ? 'mb_builtin_ganesha_vedic'
          : firstPref;

    // Direct asset ownership check: asset explicitly tags THIS character as primary (characters[0] === ch.id)
    // OR strictly matches an exact dedicated solo/primary painting in the vault.
    const directOwned = assets.find((a) => {
      const primary = (a.characters?.[0] || '').toLowerCase();
      if (primary !== ch.id.toLowerCase()) return false;
      // Exclude multi-hero generic group mismatches if character id isn't represented
      return true;
    });

    const prefMatched =
      assetByKey.get(candidateKey) &&
      (assetByKey.get(candidateKey)!.characters || []).some((c) => c.toLowerCase() === ch.id.toLowerCase())
        ? assetByKey.get(candidateKey)
        : undefined;

    const dedicatedAsset = prefMatched || directOwned || null;
    const item: MBCharacterCoverageItem = {
      id: ch.id,
      name: ch.name,
      hindiName: ch.hindiName,
      epic: ch.epic,
      storyCount: usage[ch.id.toLowerCase()] || 0,
      hasDedicatedPainting: Boolean(dedicatedAsset),
      dedicatedAssetKey: dedicatedAsset ? dedicatedAsset.assetKey : null,
      fallbackPrefix: firstPref,
    };

    if (dedicatedAsset) dedicated.push(item);
    else missing.push(item);
  }

  missing.sort((a, b) => b.storyCount - a.storyCount || a.id.localeCompare(b.id));
  dedicated.sort((a, b) => b.storyCount - a.storyCount || a.id.localeCompare(b.id));

  const missingByEpic: Record<string, number> = {};
  for (const m of missing) {
    missingByEpic[m.epic] = (missingByEpic[m.epic] || 0) + 1;
  }

  return {
    totalCharacters: bible.length,
    dedicatedCount: dedicated.length,
    missingCount: missing.length,
    missingByEpic,
    missing,
    dedicated,
  };
}

/**
 * Aligns sequential caption beats to real Edge TTS WordBoundary millisecond timestamps.
 * Falls back gracefully to proportional word-count timing when boundaries are missing or sparse.
 */
export function alignCaptionBeatsToWordBoundaries(
  beats: string[],
  boundaries: EdgeWordBoundary[] | undefined,
  capStartSec: number,
  capEndSec: number,
  leadingTrimSec = 0
): Array<{ startSec: number; endSec: number }> {
  const safeSpan = Math.max(0.5, capEndSec - capStartSec);
  const wordWeights = beats.map((b) => Math.max(1, countHindiWords(b)));
  const totalWords = wordWeights.reduce((a, b) => a + b, 0);

  const proportionalFallback = () => {
    const out: Array<{ startSec: number; endSec: number }> = [];
    let cursor = capStartSec;
    for (let i = 0; i < beats.length; i++) {
      const share = wordWeights[i] / Math.max(1, totalWords);
      const end = i === beats.length - 1 ? capEndSec : Math.min(capEndSec, cursor + safeSpan * share);
      out.push({ startSec: Number(cursor.toFixed(3)), endSec: Number(Math.max(cursor + 0.25, end).toFixed(3)) });
      cursor = end;
    }
    return out;
  };

  if (!boundaries || boundaries.length < Math.max(2, Math.floor(totalWords * 0.6))) {
    return proportionalFallback();
  }

  // Group boundary events sequentially by word count per caption beat
  const out: Array<{ startSec: number; endSec: number }> = [];
  let bIdx = 0;
  let prevEnd = capStartSec;

  for (let i = 0; i < beats.length; i++) {
    const beatWords = wordWeights[i];
    const isLast = i === beats.length - 1;
    const targetEndIdx = isLast
      ? boundaries.length - 1
      : Math.min(boundaries.length - 1, bIdx + beatWords - 1);

    const startEvt = boundaries[Math.min(bIdx, boundaries.length - 1)];
    const rawStart = startEvt ? Math.max(0, startEvt.offsetSec - leadingTrimSec) : prevEnd - capStartSec;
    const bStart = i === 0 ? capStartSec : Math.max(prevEnd, Math.min(capEndSec - 0.25, capStartSec + rawStart));

    let bEnd = capEndSec;
    if (!isLast) {
      const nextEvt = boundaries[Math.min(targetEndIdx + 1, boundaries.length - 1)];
      const curEndEvt = boundaries[targetEndIdx];
      const rawEnd = nextEvt
        ? Math.max(0, nextEvt.offsetSec - leadingTrimSec)
        : curEndEvt
          ? Math.max(0, curEndEvt.offsetSec + curEndEvt.durationSec - leadingTrimSec)
          : prevEnd - capStartSec + safeSpan * (beatWords / totalWords);
      bEnd = Math.min(capEndSec - 0.15 * (beats.length - 1 - i), Math.max(bStart + 0.28, capStartSec + rawEnd));
    }

    out.push({ startSec: Number(bStart.toFixed(3)), endSec: Number(Math.max(bStart + 0.2, bEnd).toFixed(3)) });
    prevEnd = out[out.length - 1].endSec;
    bIdx = Math.min(boundaries.length - 1, targetEndIdx + 1);
  }

  return out;
}
