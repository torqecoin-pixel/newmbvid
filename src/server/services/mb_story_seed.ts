import crypto from 'crypto';
import type { AppDb } from '../db/app_db';
import {
  MB_BRAND_DEFAULTS,
  applyVisualMatchingToScenes,
  buildCharacterStyleLock,
  buildMultiPlatformSeoPack,
  estimateHindiSpeechDurationSec,
  isAssetSemanticallyAllowedForScene,
  isRiverSaraswatiContext,
  matchAssetForScene,
  normalizeCharacterId,
  normalizeHindiTypos,
  roundDurationBucket,
  type MBCropPreset,
  type MBEpic,
  type MBHookMood,
  type MBMoodThemeId,
  type MBPillar,
  type MBSceneBeat,
  type MBScriptBlueprint,
  type MBSourceType,
  type MBVisualAssetRecord,
} from '../../shared/mbRahasyaTypes';
import { BUILTIN_ASSET_SPECS, listMbVisualAssets } from './mb_visual_service';
import { MB_DESIGN_CATALOG, MB_HOOK_CATALOG } from '../../shared/mbDesignsCatalog';
import { MB_MH_1A_STORIES } from './seeds/mb_mh_1a';
import { MB_MH_1B_STORIES } from './seeds/mb_mh_1b';
import { MB_MH_1C_STORIES } from './seeds/mb_mh_1c';
import { MB_MH_2A_STORIES } from './seeds/mb_mh_2a';
import { MB_MH_2B_STORIES } from './seeds/mb_mh_2b';
import { MB_RM_1A_STORIES } from './seeds/mb_rm_1a';
import { MB_RM_1B_STORIES } from './seeds/mb_rm_1b';
import { MB_RM_2A_STORIES } from './seeds/mb_rm_2a';
import { MB_RM_CONN_2B_STORIES } from './seeds/mb_rm_conn_2b';
import { MB_V2_MH_1_STORIES } from './seeds/mb_v2_mh_1';
import { MB_V2_MH_2_STORIES } from './seeds/mb_v2_mh_2';
import { MB_V2_MH_3_STORIES } from './seeds/mb_v2_mh_3';
import { MB_V2_MH_4_STORIES } from './seeds/mb_v2_mh_4';
import { MB_V2_MH_5_STORIES } from './seeds/mb_v2_mh_5';
import { MB_V2_RM_1_STORIES } from './seeds/mb_v2_rm_1';
import { MB_V2_RM_2_STORIES } from './seeds/mb_v2_rm_2';
import { MB_V2_RM_3_STORIES } from './seeds/mb_v2_rm_3';
import { MB_V2_CONN_1_STORIES } from './seeds/mb_v2_conn_1';
import { MB_V2_CONN_2_STORIES } from './seeds/mb_v2_conn_2';
import { PHASE4_STORIES } from './seeds/phase4_registry';

export interface CuratedStorySeed {
  storyKey: string;
  epic: MBEpic;
  pillar: MBPillar;
  sourceType: MBSourceType;
  sourceRef: string;
  title: string;
  summary: string;
  characters: string[];
  defaultHookMood: MBHookMood;
  defaultTheme: MBMoodThemeId;
  hooks: Array<{ mood: MBHookMood; label: string; spokenLine: string; onScreenText: string; highlightWords: string[] }>;
  ctaLoopLine: string;
  hashtags: string[];
  scenes: Array<{
    label: string;
    role: MBSceneBeat['role'];
    hookShift: boolean;
    durationSec: number;
    narrationLine: string;
    onScreenCaption: string;
    captionHighlightWords: string[];
    characters: string[];
    shotType: MBSceneBeat['shotType'];
    cameraMotion: MBSceneBeat['cameraMotion'];
    transition: MBSceneBeat['transition'];
    moodTheme?: MBMoodThemeId;
    cropPreset: MBSceneBeat['cropPreset'];
    imageAssetKey?: string;
    visualFocus: string;
  }>;
}

const RAW_CURATED_MB_STORIES: CuratedStorySeed[] = [
  {
    storyKey: 'krishna_arjun_hanuman_ratha_explode',
    epic: 'mahabharata',
    pillar: 'secret_event',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'महाभारत, शल्य पर्व (अध्याय 62)',
    title: 'श्री कृष्ण ने अर्जुन को रथ से पहले क्यों उतारा?',
    summary: 'युद्ध ख़त्म होते ही जैसे ही श्री कृष्ण और अर्जुन रथ से उतरे, अर्जुन का दिव्य रथ आग का गोला बनकर राख हो गया। क्यों?',
    characters: ['krishna', 'arjun', 'hanuman', 'bhishma', 'drona', 'karna'],
    defaultHookMood: 'question',
    defaultTheme: 'kurukshetra_ember',
    hooks: [
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'युद्ध जीतने के बाद श्री कृष्ण ने अर्जुन को रथ से पहले क्यों उतारा? जब अर्जुन उतरे, अगले ही पल कुछ ऐसा हुआ जो आपके होश उड़ा देगा!',
        onScreenText: 'श्री कृष्ण ने अर्जुन को पहले क्यों उतारा?',
        highlightWords: ['क्यों', 'उतारा'],
      },
      {
        mood: 'strange',
        label: 'Strange Hook',
        spokenLine: 'कुरुक्षेत्र के 18 दिन तक जो रथ सबसे ख़तरनाक अस्त्रों से नहीं टूटा... वो बिना किसी के छुए एक सेकंड में राख हो गया!',
        onScreenText: 'बिना छुए राख हो गया अर्जुन का रथ!',
        highlightWords: ['राख', 'रथ'],
      },
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'अर्जुन को लगा था वो अपनी ताक़त से युद्ध जीते हैं... पर उस आख़िरी शाम श्री कृष्ण की ख़ामोशी ने सारा सच कह दिया।',
        onScreenText: 'उस आख़िरी शाम का असली सच',
        highlightWords: ['असली', 'सच'],
      },
    ],
    ctaLoopLine: 'ऐसे ही श्री कृष्ण और अर्जुन के अनसुने रहस्यों के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#KrishnaArjun', '#Mahabharata', '#Kurukshetra', '#UntoldStory'],
    scenes: [
      {
        label: 'Hook — The Last Evening',
        role: 'hook',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'युद्ध जीतने के बाद श्री कृष्ण ने अर्जुन को रथ से पहले क्यों उतारा? जब अर्जुन उतरे, अगले ही पल कुछ ऐसा हुआ जो आपके होश उड़ा देगा!',
        onScreenCaption: 'श्री कृष्ण ने अर्जुन को रथ से पहले क्यों उतारा?',
        captionHighlightWords: ['पहले', 'क्यों'],
        characters: ['krishna', 'arjun'],
        shotType: 'duo_confrontation',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_krishna_arjun',
        visualFocus: 'Golden war chariot of Krishna and Arjun at smoky fiery Kurukshetra sunset',
      },
      {
        label: 'Setup — 18 Days of Fierce War',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'अट्ठारह दिन के भीषण महायुद्ध की आख़िरी शाम थी। पूरा कुरुक्षेत्र धुएँ, शंखों की गूँज और विजय के जयकारों से शांत पड़ने लगा था।',
        onScreenCaption: 'अट्ठारह दिन के महायुद्ध की आख़िरी शाम',
        captionHighlightWords: ['अट्ठारह', 'शाम'],
        characters: ['arjun'],
        shotType: 'action_midshot',
        cameraMotion: 'pan_right',
        transition: 'dissolve',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_arjun_warrior',
        visualFocus: 'Arjun gripping Gandiva bow amidst golden arrows and swirling battlefield dust',
      },
      {
        label: 'Setup — Bhishma & Drona Strikes',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'इसी दिव्य रथ ने पितामह भीष्म के असंख्य बाणों और आचार्य द्रोण के भयंकर ब्रह्मास्त्रों की प्रचंड अग्नि को सीधे अपनी छाती पर झेला था।',
        onScreenCaption: 'भीष्म और द्रोण के अस्त्र भी इसे न तोड़ सके!',
        captionHighlightWords: ['भीष्म', 'द्रोण'],
        characters: ['bhishma', 'drona'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'smoothleft',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_bhishma_arrows',
        visualFocus: 'Bhishma Pitamaha unleashing blazing celestial arrows across twilight battlefield',
      },
      {
        label: 'Setup — Karna Divine Weapons',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'यहाँ तक कि जब दानवीर कर्ण के दिव्य अस्त्रों से धरती काँप उठी, तब भी अर्जुन का यह कपिध्वज रथ केवल थोड़ा पीछे खिसका — टूटा नहीं।',
        onScreenCaption: 'कर्ण के प्रहारों के बाद भी रथ अडिग रहा',
        captionHighlightWords: ['कर्ण', 'अडिग'],
        characters: ['karna'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_left',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_karna_surya',
        visualFocus: 'Karna firing blazing solar arrows from dusk ridge',
      },
      {
        label: 'Mystery — Krishna Breaks Tradition',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'परंपरा कहती थी कि सारथी पहले उतरता है। जब अर्जुन ने माधव से पहले उतरने का आग्रह किया, तो श्री कृष्ण गंभीर होकर बोले — नहीं पार्थ, आज पहले तुम नीचे जाओ।',
        onScreenCaption: '"नहीं पार्थ, आज पहले तुम नीचे उतरो!"',
        captionHighlightWords: ['पहले', 'पार्थ'],
        characters: ['krishna'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_krishna_portrait',
        visualFocus: 'Close-up of Lord Krishna serene knowing smile with peacock crown in indigo twilight',
      },
      {
        label: 'Reveal — Hanuman Leaves the Banner',
        role: 'reveal',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'अर्जुन ने जैसे ही गांडीव लेकर धरती पर क़दम रखा और श्री कृष्ण ने लगाम छोड़ी — ध्वजा पर विराजमान स्वयं पवनपुत्र हनुमान जी ने आकाश में उड़ान भर ली।',
        onScreenCaption: 'ध्वजा से उड़ते ही हनुमान जी ने सुरक्षा छोड़ी!',
        captionHighlightWords: ['हनुमान', 'सुरक्षा'],
        characters: ['hanuman'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_hanuman_epic',
        visualFocus: 'Mighty Lord Hanuman ascending from golden chariot banner amidst twilight embers',
      },
      {
        label: 'Twist — Instant Ashes',
        role: 'twist',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'पलक झपकते ही पूरा दिव्य रथ धधकती ज्वाला बनकर राख का ढेर बन गया! श्री कृष्ण ने बताया — यह रथ तो द्रोण और कर्ण के अस्त्रों से पहले ही भस्म हो चुका था, इसे केवल मेरी और हनुमान की शक्ति ने थामे रखा था!',
        onScreenCaption: 'यह रथ पहले ही भस्म हो चुका था!',
        captionHighlightWords: ['पहले', 'भस्म'],
        characters: ['krishna'],
        shotType: 'divine_reveal',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_krishna_chakra',
        visualFocus: 'Cosmic radiance of Lord Krishna revealing divine protection over fiery ashes',
      },
      {
        label: 'CTA — Loop',
        role: 'cta',
        hookShift: false,
        durationSec: 8,
        narrationLine: 'अहंकार हमेशा युद्ध समाप्त होने के बाद टूटता है। ऐसे ही श्री कृष्ण और अर्जुन के अनसुने रहस्यों के लिए फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — रोज़ नया रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['drona', 'arjun'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'pan_frame_right',
        imageAssetKey: 'mb_builtin_drona_acharya',
        visualFocus: 'Wide twilight vista of battlefield embers receding into golden calm',
      },
    ],
  },
  {
    storyKey: 'krishna_arjun_surya_eclipse_secret',
    epic: 'mahabharata',
    pillar: 'mystery',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'महाभारत, द्रोण पर्व (अध्याय 146)',
    title: '14वें दिन सूर्य को किसने छुपाया था?',
    summary: 'क्या सच में श्री कृष्ण ने सुदर्शन चक्र से सूरज छुपाया था? जानिए व्यास महाभारत में लिखा असली रहस्य!',
    characters: ['krishna', 'arjun', 'abhimanyu', 'vyasa', 'surya', 'drona'],
    defaultHookMood: 'twist',
    defaultTheme: 'dwarka_sapphire',
    hooks: [
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'आपने सुना होगा कि श्री कृष्ण ने सुदर्शन चक्र से सूरज छुपा दिया था... पर असली महाभारत में कुछ और ही लिखा है!',
        onScreenText: 'सुदर्शन से सूरज? असली सच देखें!',
        highlightWords: ['असली', 'सच'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'अभिमन्यु की मौत के बाद अर्जुन ने आग में कूदने की क़सम खाई... फिर दोपहर में ही रात कैसे हो गई?',
        onScreenText: 'दोपहर में रात कैसे हो गई?',
        highlightWords: ['रात', 'कैसे'],
      },
      {
        mood: 'enthusiastic',
        label: 'Enthusiastic Hook',
        spokenLine: 'अर्जुन की सबसे ख़तरनाक क़सम और श्री कृष्ण की सबसे तेज़ चाल — जिसे सुनकर पूरी कौरव सेना जाल में फँस गई!',
        onScreenText: 'श्री कृष्ण की सबसे ख़तरनाक चाल!',
        highlightWords: ['सबसे', 'ख़तरनाक'],
      },
    ],
    ctaLoopLine: 'क्या आप यह सच जानते थे? कमेंट में "जय श्री कृष्ण" लिखें और फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Krishna', '#Arjun', '#Jayadratha', '#MahabharataFacts'],
    scenes: [
      {
        label: 'Hook — The Myth vs Text',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'आपने सुना होगा कि श्री कृष्ण ने सुदर्शन चक्र से सूरज छुपा दिया था... पर असली महाभारत में कुछ और ही लिखा है!',
        onScreenCaption: 'सुदर्शन से सूरज? असली सच अलग है!',
        captionHighlightWords: ['असली', 'सच'],
        characters: ['krishna'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_krishna_portrait',
        visualFocus: 'Intense cosmic portrait of Lord Krishna with glowing eyes in indigo eclipse light',
      },
      {
        label: 'Setup — Abhimanyu Tragedy',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'तेरहवें दिन चक्रव्यूह के द्वार पर जयद्रथ ने पांडवों को रोक दिया था, जिसके कारण वीर बालक अभिमन्यु अकेला ही वीरगति को प्राप्त हुआ।',
        onScreenCaption: 'चक्रव्यूह के द्वार पर अभिमन्यु का बलिदान',
        captionHighlightWords: ['चक्रव्यूह', 'अभिमन्यु'],
        characters: ['abhimanyu'],
        shotType: 'action_midshot',
        cameraMotion: 'pan_right',
        transition: 'dissolve',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_abhimanyu_chakravyuha',
        visualFocus: 'Young Abhimanyu standing courageously inside golden Chakravyuha ring',
      },
      {
        label: 'Setup — Arjun Dread Oath',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'शोक और क्रोध में अर्जुन ने कठोर प्रतिज्ञा ली — कल सूर्यास्त से पहले मैं जयद्रथ का वध कर दूँगा, वरना स्वयं प्रज्वलित अग्नि में प्रवेश कर जाऊँगा!',
        onScreenCaption: 'सूर्यास्त से पहले जयद्रथ, वरना अग्नि समाधि',
        captionHighlightWords: ['अग्नि', 'समाधि'],
        characters: ['arjun'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'smoothleft',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_arjun_warrior',
        visualFocus: 'Fierce Arjun drawing Gandiva bow with burning resolve at fiery dusk',
      },
      {
        label: 'Mystery — Drona Shield',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'कौरव सेनापति आचार्य द्रोण ने जयद्रथ को सेना के सबसे भीतरी व्यूह में छिपा दिया ताकि पूरा दिन केवल समय बिताने में निकल जाए।',
        onScreenCaption: 'द्रोणाचार्य ने जयद्रथ को व्यूह में छिपाया',
        captionHighlightWords: ['द्रोणाचार्य', 'छिपाया'],
        characters: ['drona'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_left',
        transition: 'fade',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_drona_acharya',
        visualFocus: 'Acharya Drona commanding formidable defensive formation on battlefield',
      },
      {
        label: 'Mystery — Sudden Darkness',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'शाम क़रीब आते ही अचानक पूरे आकाश में घना अँधेरा छा गया। कौरव सैनिकों ने समझा सूर्यास्त हो गया और जयद्रथ निडर होकर ऊपर सूर्य को देखने लगा।',
        onScreenCaption: 'अचानक अँधेरा! जयद्रथ बाहर निकल आया',
        captionHighlightWords: ['अँधेरा', 'जयद्रथ'],
        characters: ['surya'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_surya_chariot',
        visualFocus: 'Blazing Surya chariot fading behind swirling storm clouds',
      },
      {
        label: 'Reveal — Vyasa Text Truth',
        role: 'reveal',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'महर्षि वेदव्यास के मूल द्रोण पर्व में सुदर्शन चक्र से सूर्य ढकने का उल्लेख नहीं है — श्री कृष्ण ने अपनी योगमाया से घनी धुंध और अंधकार रचकर केवल सूर्यास्त का भ्रम पैदा किया था!',
        onScreenCaption: 'चक्र नहीं — योगमाया का अंधकार था!',
        captionHighlightWords: ['योगमाया', 'अंधकार'],
        characters: ['vyasa'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_vyasa_sage',
        visualFocus: 'Maharshi Vyasa illuminating sacred palm-leaf chronicle in warm cave light',
      },
      {
        label: 'Twist — The Final Arrow',
        role: 'twist',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'तभी श्री कृष्ण ने कहा — पार्थ, सूर्य अभी डूबा नहीं है! यही क्षण है, प्रहार करो। अर्जुन के एक अचूक बाण ने जयद्रथ का अध्याय समाप्त कर दिया।',
        onScreenCaption: '"पार्थ, सूर्य अभी डूबा नहीं है!"',
        captionHighlightWords: ['डूबा', 'नहीं'],
        characters: ['krishna', 'arjun'],
        shotType: 'duo_confrontation',
        cameraMotion: 'zoom_in_punch',
        transition: 'smoothleft',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_krishna_arjun',
        visualFocus: 'Krishna signaling Arjun to loose the decisive arrow as dusk clouds part',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 8,
        narrationLine: 'क्या आप व्यास महाभारत का यह असली तथ्य जानते थे? कमेंट में "जय श्री कृष्ण" लिखें और फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — असली ग्रंथों का सच',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['krishna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_krishna_chakra',
        visualFocus: 'Krishna framed calmly beneath parting indigo-gold sky',
      },
    ],
  },
  {
    storyKey: 'krishna_arjun_shiva_pashupata',
    epic: 'mahabharata',
    pillar: 'hidden_fact',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'महाभारत, वन पर्व (कैरात पर्व, अध्याय 38–41)',
    title: 'जब अर्जुन ने शिव जी पर बाण चला दिया',
    summary: 'युद्ध से पहले अर्जुन ने एक किरात शिकारी से युद्ध किया — और हार के बाद उन्हें पता चला वो सामने महादेव थे!',
    characters: ['arjun', 'krishna', 'shiva', 'parvati', 'vyasa', 'indra'],
    defaultHookMood: 'enthusiastic',
    defaultTheme: 'kailash_silver',
    hooks: [
      {
        mood: 'enthusiastic',
        label: 'Enthusiastic Hook',
        spokenLine: 'एक बार अर्जुन ने बिना जाने ख़ुद महादेव पर बाण चला दिया था — और उनके सारे तीर हवा में ही शून्य बन गए!',
        onScreenText: 'अर्जुन ने ख़ुद महादेव पर बाण चला दिया!',
        highlightWords: ['महादेव', 'बाण'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'गांडीव धनुष दुनिया में अजेय था... फिर एक आम शिकारी ने उसे एक हाथ से कैसे रोक दिया?',
        onScreenText: 'कैसे रुक गया अजेय गांडीव?',
        highlightWords: ['रुक', 'गांडीव'],
      },
      {
        mood: 'strange',
        label: 'Strange Hook',
        spokenLine: 'अर्जुन ने मिट्टी के शिवलिंग पर फूल चढ़ाए... और वो फूल उस शिकारी के सिर पर दिखाई दिए!',
        onScreenText: 'शिवलिंग के फूल शिकारी के सिर पर!',
        highlightWords: ['शिकारी', 'फूल'],
      },
    ],
    ctaLoopLine: 'हर हर महादेव कमेंट करें और ऐसी ही वीर-गाथाओं के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Arjun', '#Mahadev', '#Pashupatastra', '#Mahabharata'],
    scenes: [
      {
        label: 'Hook — Arrows Vanish',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'एक बार अर्जुन ने बिना जाने ख़ुद महादेव पर बाण चला दिया था — और उनके सारे तीर हवा में ही शून्य बन गए!',
        onScreenCaption: 'अर्जुन के सारे तीर शून्य बन गए!',
        captionHighlightWords: ['शून्य', 'तीर'],
        characters: ['arjun'],
        shotType: 'action_midshot',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'kailash_silver',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_arjun_warrior',
        visualFocus: 'Arjun standing astonished in moonlit forest gripping Gandiva bow',
      },
      {
        label: 'Setup — Vyasa Counsel',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'वनवास में महर्षि वेदव्यास और श्री कृष्ण के मार्गदर्शन से अर्जुन हिमालय की इंद्रकील पहाड़ी पर दिव्यास्त्रों की घोर तपस्या करने पहुँचे।',
        onScreenCaption: 'व्यास और श्री कृष्ण की आज्ञा से तपस्या',
        captionHighlightWords: ['व्यास', 'तपस्या'],
        characters: ['vyasa'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'kailash_silver',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_vyasa_sage',
        visualFocus: 'Vyasa guiding Arjun calmly toward Himalayan meditation peak',
      },
      {
        label: 'Setup — Indra Test',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'उनकी परीक्षा लेने पहले देवराज इंद्र साधु वेश में आए, पर अर्जुन के अटूट संकल्प को देखकर बोले — पहले महादेव को प्रसन्न करो!',
        onScreenCaption: 'इंद्र ने कहा: "पहले महादेव को प्रसन्न करें!"',
        captionHighlightWords: ['इंद्र', 'महादेव'],
        characters: ['indra'],
        shotType: 'divine_reveal',
        cameraMotion: 'pan_right',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_indra_thunder',
        visualFocus: 'Indra radiating stormlight above misty Himalayan valley',
      },
      {
        label: 'Mystery — Kirata Hunter Appears',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'एक दिन मूक नामक दैत्य सूअर बनकर आया। अर्जुन और एक साधारण किरात शिकारी — दोनों के बाण एक साथ उस पर लगे और विवाद छिड़ गया।',
        onScreenCaption: 'एक शिकार और रहस्यमयी किरात से टकराव',
        captionHighlightWords: ['किरात', 'टकराव'],
        characters: ['shiva'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_left',
        transition: 'smoothleft',
        moodTheme: 'kailash_silver',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_shiva_kailash',
        visualFocus: 'Mystic Himalayan silhouette of Lord Shiva veiled in silver mist',
      },
      {
        label: 'Mystery — Parvati Watches',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'अर्जुन का तरकश खाली हो गया, गांडीव छिन गया, और वे मल्लयुद्ध में भी गिर पड़े। दूर खड़ी माता पार्वती अर्जुन के इस साहस को निहार रही थीं।',
        onScreenCaption: 'माता पार्वती अर्जुन का अटूट साहस देखती रहीं',
        captionHighlightWords: ['पार्वती', 'साहस'],
        characters: ['parvati'],
        shotType: 'divine_reveal',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'kailash_silver',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_parvati_devi',
        visualFocus: 'Serene Mata Parvati glowing warmly against Himalayan snow peaks',
      },
      {
        label: 'Reveal — Flowers on Shiva Head',
        role: 'reveal',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'शक्ति जुटाने को अर्जुन ने मिट्टी का शिवलिंग बनाकर फूल अर्पित किए। अगले ही पल वे सारे फूल उस किरात शिकारी के मस्तक पर चमकते दिखाई दिए!',
        onScreenCaption: 'शिवलिंग के फूल शिकारी के सिर पर चमके!',
        captionHighlightWords: ['शिकारी', 'चमके'],
        characters: ['krishna'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_krishna_portrait',
        visualFocus: 'Luminous silver-blue aura revealing divine truth in Himalayan dawn',
      },
      {
        label: 'Twist — Pashupatastra Boon',
        role: 'twist',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'तब अर्जुन के नेत्र खुल गए — सामने स्वयं भगवान शिव थे! प्रसन्न होकर महादेव ने अर्जुन को दिया तीनों लोकों का सबसे प्रचंड अस्त्र — पाशुपतास्त्र!',
        onScreenCaption: 'प्रसन्न होकर शिव जी ने दिया पाशुपतास्त्र!',
        captionHighlightWords: ['पाशुपतास्त्र'],
        characters: ['krishna', 'arjun'],
        shotType: 'duo_confrontation',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'detail_zoom',
        imageAssetKey: 'mb_builtin_krishna_arjun',
        visualFocus: 'Divine blessing of Pashupatastra radiating cosmic golden fire',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 8,
        narrationLine: 'हर हर महादेव कमेंट करें और ऐसी ही प्रामाणिक वीर-गाथाओं के लिए फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'हर हर महादेव — फॉलो करें एमबी रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['krishna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'kailash_silver',
        cropPreset: 'pan_frame_right',
        imageAssetKey: 'mb_builtin_krishna_chakra',
        visualFocus: 'Calm twilight sky above sacred silver mountain peaks',
      },
    ],
  },
  {
    storyKey: 'karna_kavach_surya_warning',
    epic: 'mahabharata',
    pillar: 'untold_story',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'महाभारत, वन पर्व (कुंडलहरण पर्व, अध्याय 300–310)',
    title: 'रात को सूर्य देव ने कर्ण को क्या चेतावनी दी?',
    summary: 'इंद्र देव के ब्राह्मण भेष में आने से पहले रात को सूर्य देव ने कर्ण को समझाया था — फिर भी कर्ण ने कवच क्यों दिया?',
    characters: ['karna', 'surya', 'indra', 'arjun', 'ghatotkacha', 'krishna'],
    defaultHookMood: 'emotional',
    defaultTheme: 'kurukshetra_ember',
    hooks: [
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'कर्ण को पहले ही पता था कि दान देने से उसकी मौत पक्की है... फिर भी उसने अपनी छाती चीरकर कवच दे दिया!',
        onScreenText: 'मौत जानकर भी कवच क्यों दिया?',
        highlightWords: ['जानकर', 'कवच'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'जब ख़ुद सूर्य देव ने कर्ण को मना किया, तो कर्ण ने अपने पिता को क्या जवाब दिया?',
        onScreenText: 'कर्ण का वो अद्वितीय जवाब!',
        highlightWords: ['अद्वितीय', 'जवाब'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'कवच के बदले इंद्र को भी कुछ ऐसा देना पड़ा था... जिसके बाद श्री कृष्ण तक चिंता में आ गए!',
        onScreenText: 'कवच के बदले मिला ख़तरनाक वर!',
        highlightWords: ['ख़तरनाक', 'वर'],
      },
    ],
    ctaLoopLine: 'दानवीर कर्ण के लिए कमेंट में "नमन" लिखें और फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Karna', '#Suryaputra', '#Mahabharata', '#DanveerKarna'],
    scenes: [
      {
        label: 'Hook — Knowing the Cost',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'कर्ण को पहले ही पता था कि दान देने से उसकी मौत पक्की है... फिर भी उसने अपनी छाती चीरकर कवच दे दिया!',
        onScreenCaption: 'मौत जानकर भी कर्ण ने कवच दे दिया!',
        captionHighlightWords: ['कवच', 'दिया'],
        characters: ['karna'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_karna_surya',
        visualFocus: 'Karna stoic noble portrait backlit by blazing amber sunrise',
      },
      {
        label: 'Setup — Surya Dream Warning',
        role: 'setup',
        hookShift: false,
        durationSec: 11,
        narrationLine: 'उस रात स्वयं सूर्य देव ब्राह्मण रूप में कर्ण के स्वप्न में आए और बोले — पुत्र, कल देवराज इंद्र भिक्षुक बनकर तुम्हारा जन्मजात कवच और कुंडल माँगेंगे।',
        onScreenCaption: 'सूर्य देव की चेतावनी: "कल इंद्र छल करेंगे!"',
        captionHighlightWords: ['सूर्य', 'चेतावनी'],
        characters: ['surya'],
        shotType: 'divine_reveal',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_surya_chariot',
        visualFocus: 'Blazing solar chariot descending through glowing golden dawn clouds',
      },
      {
        label: 'Setup — Arjun Protection Plan',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'इंद्र जानते थे कि जब तक यह दिव्य कवच कर्ण के शरीर से जुड़ा है, तब तक रणभूमि में अर्जुन क्या, कोई देवता भी कर्ण को पराजित नहीं कर सकता।',
        onScreenCaption: 'कवच रहते कर्ण को कोई नहीं हरा सकता था!',
        captionHighlightWords: ['अर्जुन', 'कवच'],
        characters: ['arjun'],
        shotType: 'action_midshot',
        cameraMotion: 'pan_right',
        transition: 'smoothleft',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_arjun_warrior',
        visualFocus: 'Arjun tense silhouette against blazing war horizon',
      },
      {
        label: 'Mystery — Karna Immortal Reply',
        role: 'mystery',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'पर कर्ण ने शांत भाव से पिता को उत्तर दिया — जिसे दुनिया दानवीर कहती है, अगर वही प्राणों के भय से दान ठुकरा दे, तो ऐसे जीवन से मृत्यु और यश कहीं श्रेष्ठ है!',
        onScreenCaption: '"प्राणों से बढ़कर दान और यश होता है!"',
        captionHighlightWords: ['यश', 'दान'],
        characters: ['karna', 'surya'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_karna_surya',
        visualFocus: 'Noble heroic resolve of Karna glowing at golden dawn',
      },
      {
        label: 'Reveal — Indra Grants Vasavi Shakti',
        role: 'reveal',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'अगली सुबह स्नान के बाद कर्ण ने ख़ुशी-ख़ुशी शरीर से कवच और कुंडल काटकर सौंप दिए। कर्ण के इस त्याग से लज्जित होकर इंद्र को अपनी अमोघ वासवी शक्ति देनी पड़ी!',
        onScreenCaption: 'त्याग से लज्जित इंद्र ने दी वासवी शक्ति!',
        captionHighlightWords: ['वासवी', 'शक्ति'],
        characters: ['indra'],
        shotType: 'divine_reveal',
        cameraMotion: 'pan_left',
        transition: 'fadeblack',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_indra_thunder',
        visualFocus: 'Indra raising glowing golden Vasavi lightning spear amidst storm clouds',
      },
      {
        label: 'Twist — Krishna Strategic Relief',
        role: 'twist',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'वह एक बार चलने वाली वासवी शक्ति अर्जुन के लिए सबसे बड़ा खतरा थी — इसीलिए महाभारत के रात्रि युद्ध में श्री कृष्ण ने भीमपुत्र घटोत्कच को आगे भेजा।',
        onScreenCaption: 'अर्जुन को बचाने के लिए घटोत्कच की भूमिका',
        captionHighlightWords: ['घटोत्कच', 'वासवी'],
        characters: ['ghatotkacha'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fade',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_ghatotkacha_warrior',
        visualFocus: 'Towering Ghatotkacha standing heroically atop midnight Kurukshetra ridge',
      },
      {
        label: 'Reveal — Destiny Sealed',
        role: 'reveal',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'कर्ण को विवश होकर वही शक्ति घटोत्कच पर चलानी पड़ी — और तभी अर्जुन सुरक्षित बचे, जबकि कर्ण के दान की गाथा युगों के लिए अमर हो गई।',
        onScreenCaption: 'त्याग जिसने कर्ण को युगों तक अमर कर दिया!',
        captionHighlightWords: ['अमर', 'त्याग'],
        characters: ['krishna'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'pull_out_reveal',
        transition: 'dissolve',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_krishna_portrait',
        visualFocus: 'Lord Krishna bowing solemnly in quiet respect beneath starry sky',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 8,
        narrationLine: 'क्या इतिहास में दानवीर कर्ण जैसा कोई दूसरा दानी हुआ है? कमेंट में "नमन" लिखें और फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — अनसुना महाभारत',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['krishna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'pan_frame_left',
        imageAssetKey: 'mb_builtin_krishna_chakra',
        visualFocus: 'Golden sunrise breaking across ancient battlefield horizon',
      },
    ],
  },
  {
    storyKey: 'barbarika_three_arrows_mystery',
    epic: 'mahabharata',
    pillar: 'forgotten_character',
    sourceType: 'puranic',
    sourceRef: 'Skanda Purana, Maheswara Khanda (Kaumarika Khanda)',
    title: 'बर्बरीक के 3 बाण जो पल भर में महाभारत ख़त्म कर देते',
    summary: 'भीम के पौत्र बर्बरीक को मिले 3 अमोघ बाण, पीपल के पत्ते की परीक्षा, और श्री कृष्ण को शीश दान की असली कथा — स्कंद पुराण परंपरा से।',
    characters: ['barbarika', 'krishna', 'adi_shakti'],
    defaultHookMood: 'strange',
    defaultTheme: 'dwarka_sapphire',
    hooks: [
      {
        mood: 'strange',
        label: 'Strange Hook',
        spokenLine: 'एक कटा हुआ सिर… जिसने पहाड़ की चोटी से 18 दिन तक पूरा महाभारत अपनी आँखों से देखा!',
        onScreenText: 'एक कटा हुआ सिर… जिसने 18 दिन युद्ध देखा!',
        highlightWords: ['कटा', 'सिर', '18'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'सिर्फ़ 3 बाणों में पूरा युद्ध ख़त्म! तो फिर श्री कृष्ण ने बर्बरीक को लड़ने से क्यों रोका?',
        onScreenText: 'सिर्फ़ 3 बाणों में पूरा महाभारत ख़त्म?',
        highlightWords: ['3', 'बाणों', 'ख़त्म'],
      },
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'जब श्री कृष्ण ने एक वीर योद्धा से उसका शीश माँगा, तो बदले में उसे मिला पूरे कलयुग का वरदान!',
        onScreenText: 'कैसे बने बर्बरीक… खाटू श्याम?',
        highlightWords: ['बर्बरीक', 'खाटू', 'श्याम'],
      },
    ],
    ctaLoopLine: 'कमेंट में "जय श्री श्याम" लिखें और ऐसे ही प्रामाणिक रहस्यों के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Barbarika', '#KhatuShyam', '#SkandaPurana', '#Mahabharata'],
    scenes: [
      {
        label: 'Hook — Reverent Sheesh Daan Overlooking War',
        role: 'hook',
        hookShift: true,
        durationSec: 7,
        narrationLine: 'एक कटा हुआ सिर… जिसने पहाड़ की चोटी से 18 दिन तक पूरा महाभारत अपनी आँखों से देखा!',
        onScreenCaption: 'एक कटा हुआ सिर… जिसने 18 दिन युद्ध देखा!',
        captionHighlightWords: ['कटा', 'सिर', '18'],
        characters: ['barbarika'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_barbarika_hilltop',
        visualFocus: 'Reverent divine visage of Barbarika crowned on hilltop altar overlooking twilight Kurukshetra torches',
      },
      {
        label: 'Setup — Three Divine Arrows',
        role: 'setup',
        hookShift: false,
        durationSec: 9,
        narrationLine: 'घटोत्कच के वीर पुत्र बर्बरीक को 3 दिव्य बाण मिले थे — पहला लक्ष्य चिह्नित करता, दूसरा रक्षितों को बचाता, और तीसरा पल भर में सबका अंत कर देता!',
        onScreenCaption: '3 दिव्य बाण — पल भर में पूरा युद्ध समाप्त!',
        captionHighlightWords: ['3', 'दिव्य', 'बाण'],
        characters: ['barbarika'],
        shotType: 'action_midshot',
        cameraMotion: 'slow_push',
        transition: 'smoothleft',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_barbarika_arrows',
        visualFocus: 'Young armored warrior Barbarika holding three glowing golden arrows under silver moonlight',
      },
      {
        label: 'Mystery — Peepal Tree Leaf Test',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'ब्राह्मण रूप में श्री कृष्ण ने परीक्षा ली और एक पीपल का पत्ता अपने पाँव के नीचे छिपा लिया — पर बर्बरीक का बाण हर पत्ते को भेदकर सीधे कृष्ण के पाँव पर मंडराने लगा!',
        onScreenCaption: 'पीपल के पत्ते की परीक्षा — बाण पाँव पर आ रुका!',
        captionHighlightWords: ['पीपल', 'पत्ते', 'बाण'],
        characters: ['krishna', 'barbarika'],
        shotType: 'duo_confrontation',
        cameraMotion: 'pan_right',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_krishna_peepal',
        visualFocus: 'Shri Krishna in Brahmin disguise hiding one peepal leaf beneath his foot while golden pierced arrow hovers above',
      },
      {
        label: 'Twist — The Losing Side Vow & Sheesh Daan',
        role: 'twist',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'बर्बरीक का अपनी माँ को वचन था कि वो हमेशा हारने वाली तरफ़ से लड़ेगा। श्री कृष्ण समझ गए — इससे दोनों सेनाएँ नष्ट हो जाएँगी! धर्म बचाने को उन्होंने उसका शीश दान माँगा।',
        onScreenCaption: '"हारने वाली तरफ़" का वचन — इसलिए माँगा शीश दान!',
        captionHighlightWords: ['हारने', 'शीश', 'दान'],
        characters: ['krishna'],
        shotType: 'divine_reveal',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_krishna_chakra',
        visualFocus: 'Parthasarathi Shri Krishna raising blazing Sudarshan Chakra above dark Kurukshetra storm clouds',
      },
      {
        label: 'Reveal — Skanda Purana Vision of Chakra & Shakti',
        role: 'reveal',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'युद्ध के बाद जब बर्बरीक से पूछा गया कि किसने विजय पाई, तो स्कंद पुराण परंपरा के अनुसार उसने कहा — मैंने सिर्फ़ श्री कृष्ण का सुदर्शन चक्र और आदिशक्ति को युद्ध करते देखा!',
        onScreenCaption: 'सिर्फ़ सुदर्शन चक्र और आदिशक्ति का युद्ध देखा!',
        captionHighlightWords: ['सुदर्शन', 'चक्र', 'आदिशक्ति'],
        characters: ['adi_shakti'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_shakti_vision',
        visualFocus: 'Awe-inspiring cosmic vision of Adi Shakti radiating golden-crimson light over distant Kurukshetra chariots',
      },
      {
        label: 'CTA — Khatu Shyam Blessing',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'इसी अद्वितीय बलिदान से बर्बरीक बने कलयुग में हारे का सहारा — खाटू श्याम! कमेंट में लिखें "जय श्री श्याम" और फॉलो करें एमबी रहस्य।',
        onScreenCaption: 'हारे का सहारा — जय श्री श्याम!',
        captionHighlightWords: ['हारे', 'श्याम'],
        characters: ['barbarika'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'kailash_silver',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_khatu_temple',
        visualFocus: 'Serene pre-dawn sandstone hilltop temple inspired by Khatu Shyam Ji lined with golden diyas',
      },
    ],
  },
  {
    storyKey: 'hanuman_surya_ram_sun_ring_mystery',
    epic: 'ramayana',
    pillar: 'mystery',
    sourceType: 'regional_folk',
    sourceRef: 'लोकप्रचलित रामायण एवं पौराणिक परंपरा',
    title: 'जब हनुमान जी को राम के बारे में सबसे बड़ा सच पता चला',
    summary: 'राम की अँगूठी पाताल में गिरी तो हज़ारों अँगूठियों का ढेर मिला! वासुकी ने हनुमान जी को जो बताया उसने वक़्त का रहस्य खोल दिया।',
    characters: ['hanuman', 'ram', 'yama', 'lakshman', 'sita', 'vishnu'],
    defaultHookMood: 'strange',
    defaultTheme: 'lanka_obsidian',
    hooks: [
      {
        mood: 'strange',
        label: 'Strange Hook',
        spokenLine: 'पाताल लोक में जब हनुमान जी ने श्री राम की अँगूठी ढूँढ़ी... वहाँ एक नहीं, हज़ारों बिल्कुल एक जैसी अँगूठियाँ थीं!',
        onScreenText: 'पाताल में हज़ारों राम की अँगूठियाँ?',
        highlightWords: ['हज़ारों', 'अँगूठियाँ'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'क्या रामायण सिर्फ़ एक बार हुई थी? हनुमान जी को जो सच पता चला, वो दिमाग़ हिला देगा!',
        onScreenText: 'क्या रामायण सिर्फ़ एक बार हुई?',
        highlightWords: ['सिर्फ़', 'एक'],
      },
      {
        mood: 'connection',
        label: 'Epic Connection',
        spokenLine: 'हर युग में वही कहानी, वही राम, वही हनुमान — समय चक्र का सबसे प्राचीन रहस्य!',
        onScreenText: 'प्राचीन भारत का समय चक्र रहस्य!',
        highlightWords: ['समय', 'चक्र'],
      },
    ],
    ctaLoopLine: 'जय श्री राम कमेंट करें और ऐसे ही अनसुने रहस्यों के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Hanuman', '#ShriRam', '#Ramayana', '#TimeLoop'],
    scenes: [
      {
        label: 'Hook — Thousands of Rings',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'पाताल लोक में जब हनुमान जी ने श्री राम की अँगूठी ढूँढ़ी... वहाँ एक नहीं, हज़ारों बिल्कुल एक जैसी अँगूठियाँ थीं!',
        onScreenCaption: 'पाताल में हज़ारों एक जैसी अँगूठियाँ!',
        captionHighlightWords: ['हज़ारों', 'अँगूठियाँ'],
        characters: ['hanuman'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_hanuman_epic',
        visualFocus: 'Epic radiant Lord Hanuman gazing downward in awe against dark amber twilight',
      },
      {
        label: 'Setup — Yama Arrives in Ayodhya',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'जब प्रभु श्री राम का धरती से लौटने का समय निकट आया, तब काल रूपी यमराज अयोध्या के द्वार पर पहुँचे — पर द्वार पर हनुमान जी खड़े थे।',
        onScreenCaption: 'अयोध्या के द्वार पर स्वयं यमराज आए',
        captionHighlightWords: ['यमराज', 'द्वार'],
        characters: ['yama'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_yama_dharmaraj',
        visualFocus: 'Solemn Yama Dharmaraj approaching golden palace gate at dusk',
      },
      {
        label: 'Setup — The Fallen Ring',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'यमराज को एकांत में बुलाने के लिए श्री राम ने चुपके से अपनी मुद्रिका ज़मीन की एक पतली दरार में गिरा दी और हनुमान जी को उसे ढूँढ़ने भेजा।',
        onScreenCaption: 'श्री राम ने अपनी अँगूठी दरार में गिरा दी',
        captionHighlightWords: ['अँगूठी', 'दरार'],
        characters: ['ram'],
        shotType: 'establishing_wide',
        cameraMotion: 'pan_right',
        transition: 'smoothleft',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_ram_ayodhya',
        visualFocus: 'Serene Lord Ram standing in misty golden dawn palace courtyard',
      },
      {
        label: 'Mystery — Journey to Patala',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'प्रभु की आज्ञा मानकर हनुमान जी ने सूक्ष्म रूप धारण किया और उस अँधेरी दरार से होते हुए सीधे रहस्यमयी पाताल लोक में प्रवेश कर गए।',
        onScreenCaption: 'सूक्ष्म रूप में हनुमान जी पहुँचे पाताल लोक',
        captionHighlightWords: ['सूक्ष्म', 'पाताल'],
        characters: ['hanuman'],
        shotType: 'action_midshot',
        cameraMotion: 'pan_left',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_deity_hanuman',
        visualFocus: 'Radiant Lord Hanuman descending calmly into deep mystical cavern',
      },
      {
        label: 'Mystery — The Silent Warning',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'उधर ऊपर अयोध्या में समय थमा हुआ था। श्री राम जानते थे कि जब तक हनुमान जी अँगूठी ढूँढ़ते रहेंगे, तब तक वे किसी भी प्रश्न से मुक्त रहकर लीला पूर्ण करेंगे।',
        onScreenCaption: 'समय चक्र की सबसे बड़ी दिव्य लीला',
        captionHighlightWords: ['समय', 'लीला'],
        characters: ['sita'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_sita_ashoka',
        visualFocus: 'Calm luminous vision symbolizing timeless grace of Ram and Sita',
      },
      {
        label: 'Reveal — Vasuki Speaks',
        role: 'reveal',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'पाताल में नागराज वासुकी ने हनुमान जी के सामने हज़ारों समान अँगूठियों का विशाल ढेर दिखाते हुए कहा — इसमें से अपने राम की अँगूठी स्वयं चुन लीजिए।',
        onScreenCaption: '"इन हज़ारों में अपने राम की अँगूठी चुन लीजिए"',
        captionHighlightWords: ['हज़ारों', 'चुन'],
        characters: ['lakshman'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'detail_zoom',
        imageAssetKey: 'mb_builtin_lakshman_rekha',
        visualFocus: 'Glowing mystical emblems echoing across dark ancient chamber',
      },
      {
        label: 'Twist — Eternal Cycle of Yugas',
        role: 'twist',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'वासुकी मुस्कुराए और बोले — ये सभी अँगूठियाँ पिछले कल्पों के श्री राम की हैं! जब भी एक युग का अंत होता है, समय फिर लौटता है और एक हनुमान यहाँ अवश्य आते हैं।',
        onScreenCaption: 'हर कल्प में फिर लौटते हैं राम और हनुमान!',
        captionHighlightWords: ['कल्प', 'लौटते'],
        characters: ['vishnu'],
        shotType: 'divine_reveal',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_deity_vishnu',
        visualFocus: 'Cosmic Lord Vishnu presiding serenely over eternal wheel of time',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 8,
        narrationLine: 'वक़्त एक सीधी रेखा नहीं, बल्कि एक अनंत चक्र है! जय श्री राम कमेंट करें और ऐसे ही अनसुने रहस्यों के लिए फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'जय श्री राम — फॉलो करें एमबी रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['ram', 'vibhishan'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'pan_frame_right',
        imageAssetKey: 'mb_builtin_ram_coronation_ocean',
        visualFocus: 'Golden dawn glow over serene ocean temple horizon',
      },
    ],
  },
  {
    storyKey: 'urmila_14_years_sleep_sacrifice',
    epic: 'ramayana',
    pillar: 'forgotten_character',
    sourceType: 'regional_folk',
    sourceRef: 'रामायण लोकपरंपरा एवं अवधी साहित्य',
    title: 'उर्मिला का 14 साल का सबसे बड़ा बलिदान',
    summary: 'लक्ष्मण 14 साल तक जाग सके क्योंकि अयोध्या में एक ऐसी स्त्री थीं जिसने उनके हिस्से की पूरी नींद अपने ऊपर ले ली थी।',
    characters: ['urmila', 'lakshman', 'ram', 'sita', 'kaushalya', 'indrajit', 'dasharatha'],
    defaultHookMood: 'emotional',
    defaultTheme: 'ayodhya_dawn',
    hooks: [
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'लक्ष्मण के त्याग को पूरी दुनिया जानती है... पर जिसने 14 साल तक उनके हिस्से की नींद अपने ऊपर ले ली, उसे सब भूल गए।',
        onScreenText: '14 साल की नींद का भुला हुआ बलिदान!',
        highlightWords: ['भुला', 'बलिदान'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'मेघनाद को वही मार सकता था जो 14 साल तक न सोया हो... पर यह इंसान के लिए कैसे मुमकिन हुआ?',
        onScreenText: '14 साल बिना सोए? कैसे हुआ?',
        highlightWords: ['कैसे', 'हुआ'],
      },
      {
        mood: 'twist',
        label: 'Hidden Fact',
        spokenLine: 'रामायण की सबसे कम चर्चा होने वाली वीरांगना ने अकेले लंका युद्ध जीतने की चाबी दी थी!',
        onScreenText: 'लंका जीतने की असली चाबी थीं उर्मिला!',
        highlightWords: ['असली', 'उर्मिला'],
      },
    ],
    ctaLoopLine: 'उर्मिला के इस बलिदान को नमन करने के लिए वीडियो सेव करें और फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Urmila', '#Lakshman', '#Ramayana', '#ForgottenHero'],
    scenes: [
      {
        label: 'Hook — The Forgotten Sacrifice',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'लक्ष्मण के त्याग को पूरी दुनिया जानती है... पर जिसने 14 साल तक उनके हिस्से की नींद अपने ऊपर ले ली, उसे सब भूल गए।',
        onScreenCaption: '14 साल की नींद — उर्मिला का अनसुना त्याग!',
        captionHighlightWords: ['अनसुना', 'त्याग'],
        characters: ['urmila', 'sita'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_sita_ashoka',
        visualFocus: 'Quiet golden dawn sandstone palace chamber bathed in warm soft light',
      },
      {
        label: 'Setup — Ayodhya Departure',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'जिस दिन श्री राम, माता सीता और लक्ष्मण चौदह वर्ष के वनवास पर चले, उस दिन पूरी अयोध्या के साथ राजा दशरथ और माताएँ शोक में डूब गईं।',
        onScreenCaption: 'वनवास के दिन मौन खड़ी रहीं राजवधू उर्मिला',
        captionHighlightWords: ['वनवास', 'अयोध्या'],
        characters: ['dasharatha'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_right',
        transition: 'dissolve',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_dasharatha_king',
        visualFocus: 'King Dasharatha seated heavily inside lamp-lit Ayodhya hall',
      },
      {
        label: 'Setup — Lakshman Requests Guard Duty',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'जब लक्ष्मण ने साथ चलने का अनुरोध किया, तो उर्मिला ने उन्हें रोकने के बजाय हँसकर विदा किया और स्वयं अयोध्या में सबकी सेवा का दायित्व सँभाला।',
        onScreenCaption: 'रोकने के बजाय कर्तव्य पथ पर विदा किया',
        captionHighlightWords: ['कर्तव्य', 'विदा'],
        characters: ['kaushalya'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'smoothleft',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_kaushalya_ayodhya',
        visualFocus: 'Gentle radiant Mata Kaushalya standing serenely in palace corridor',
      },
      {
        label: 'Mystery — Nidra Devi Arrives',
        role: 'mystery',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'वनवास की पहली ही रात जब निद्रा देवी लक्ष्मण के पास आईं, तो उन्होंने हाथ जोड़कर कहा — मुझे प्रभु की रक्षा हेतु चौदह साल जागना है, कृपया मेरी नींद मेरी पत्नी उर्मिला को सौंप दें।',
        onScreenCaption: '"मेरी 14 साल की नींद उर्मिला को दे दें"',
        captionHighlightWords: ['उर्मिला', 'नींद'],
        characters: ['lakshman'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_left',
        transition: 'fade',
        moodTheme: 'dandaka_mist',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_lakshman_rekha',
        visualFocus: 'Steadfast Lakshman standing watch outside quiet forest hut under moonlight',
      },
      {
        label: 'Mystery — Silent 14 Years',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'निद्रा देवी अयोध्या पहुँचीं और उर्मिला ने बिना एक भी प्रश्न किए चौदह वर्षों की गहरी नींद का वह कठिन वरदान शांत मन से स्वीकार कर लिया।',
        onScreenCaption: 'बिना शिकायत चौदह साल की गहरी निद्रा',
        captionHighlightWords: ['चौदह', 'निद्रा'],
        characters: ['ram'],
        shotType: 'establishing_wide',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'dandaka_mist',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_ram_ayodhya',
        visualFocus: 'Tranquil mist drifting over silent royal palace lamps at midnight',
      },
      {
        label: 'Reveal — Indrajit Secret Boon',
        role: 'reveal',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'उधर लंका के महाबलशाली योद्धा मेघनाद यानी इंद्रजीत को यह वरदान प्राप्त था कि उसका वध केवल वही कर सकता है जो चौदह वर्षों तक एक क्षण भी न सोया हो!',
        onScreenCaption: 'इंद्रजीत को केवल अनिद्रा विजेता मार सकता था!',
        captionHighlightWords: ['इंद्रजीत', 'वरदान'],
        characters: ['indrajit'],
        shotType: 'divine_reveal',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_indrajit_clouds',
        visualFocus: 'Fierce Indrajit emerging amidst dark lightning clouds above Lanka',
      },
      {
        label: 'Twist — Victory Key Belongs to Urmila',
        role: 'twist',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'अतः रणभूमि में बाण अवश्य लक्ष्मण के धनुष से चला, पर उस ऐतिहासिक विजय की असली शक्ति अयोध्या के मौन कक्ष में बैठी माता उर्मिला के तप में छिपी थी।',
        onScreenCaption: 'रणभूमि से बड़ी शक्ति थी उर्मिला की तपस्या!',
        captionHighlightWords: ['उर्मिला', 'तपस्या'],
        characters: ['ram', 'vibhishan'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'dissolve',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_ram_coronation_ocean',
        visualFocus: 'Golden dawn streaming brightly after triumph of dharma',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 8,
        narrationLine: 'इतिहास में कुछ बलिदान शोर नहीं मचाते, पर युग बदल देते हैं। उर्मिला को नमन करने के लिए वीडियो सेव करें और फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — अनसुनी कथाएँ',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['vasishtha'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'pan_frame_right',
        imageAssetKey: 'mb_builtin_vasishtha_guru',
        visualFocus: 'Warm serene sunrise over ancient Ayodhya ashram courtyard',
      },
    ],
  },
  {
    storyKey: 'ramayana_mahabharata_hanuman_bhima_link',
    epic: 'connection',
    pillar: 'surprising_connection',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'महाभारत, वन पर्व (अध्याय 147–151)',
    title: 'रामायण और महाभारत का वो सबसे बड़ा जुड़ाव',
    summary: 'क्या आपको पता है हनुमान जी ख़ुद महाभारत के दौरान भीम से मिले थे और अर्जुन के रथ पर बैठे थे?',
    characters: ['hanuman', 'bhima', 'vayu', 'krishna', 'arjun', 'ram'],
    defaultHookMood: 'connection',
    defaultTheme: 'kailash_silver',
    hooks: [
      {
        mood: 'connection',
        label: 'Epic Connection',
        spokenLine: 'रामायण के सबसे बड़े योद्धा हनुमान जी... महाभारत में भीम के अहंकार को तोड़ने एक बूढ़े वानर बनकर आए थे!',
        onScreenText: 'रामायण के नायक… महाभारत में!',
        highlightWords: ['महाभारत', 'नायक'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'अर्जुन के रथ पर हनुमान जी क्यों बैठे थे? इसके पीछे रामायण का एक गहरा राज़ छुपा है!',
        onScreenText: 'अर्जुन के रथ पर हनुमान क्यों थे?',
        highlightWords: ['हनुमान', 'क्यों'],
      },
      {
        mood: 'enthusiastic',
        label: 'Enthusiastic Hook',
        spokenLine: 'जब 10,000 हाथियों की ताक़त रखने वाला भीम... एक वानर की सिर्फ़ पूँछ नहीं हिला सका!',
        onScreenText: 'भीम एक पूँछ तक नहीं हिला सका!',
        highlightWords: ['पूँछ', 'हिला'],
      },
    ],
    ctaLoopLine: 'रामायण और महाभारत के ऐसे ही और रहस्य जानने के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Hanuman', '#KrishnaArjun', '#RamayanaMahabharata', '#Connection'],
    scenes: [
      {
        label: 'Hook — Two Epics Meet',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'रामायण के सबसे बड़े योद्धा हनुमान जी... महाभारत में भीम के अहंकार को तोड़ने एक बूढ़े वानर बनकर आए थे!',
        onScreenCaption: 'हनुमान और भीम की वो अनोखी मुलाक़ात!',
        captionHighlightWords: ['हनुमान', 'भीम'],
        characters: ['hanuman'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_hanuman_epic',
        visualFocus: 'Colossal divine Hanuman silhouetted in fiery golden-orange mist',
      },
      {
        label: 'Setup — Saugandhika Flower Quest',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'वनवास के समय द्रौपदी की इच्छा पर भीम दिव्य सौगंधिका पुष्प की खोज में गंधमादन पर्वत के घने जंगलों की ओर चल पड़े।',
        onScreenCaption: 'गंधमादन पर्वत पर सौगंधिका पुष्प की खोज',
        captionHighlightWords: ['गंधमादन', 'भीम'],
        characters: ['bhima'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_right',
        transition: 'dissolve',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_bhima_gada',
        visualFocus: 'Mighty Bhima striding powerfully with heavy golden gada into mountain mist',
      },
      {
        label: 'Setup — Father Vayu Connection',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'बहुत कम लोग जानते हैं कि भीम और हनुमान — दोनों ही पवन देव के पुत्र हैं। इसलिए दोनों भाइयों के बल का मूल स्रोत एक ही दिव्य वायु शक्ति थी।',
        onScreenCaption: 'दोनों ही महावीर पवन देव के पुत्र थे!',
        captionHighlightWords: ['पवन', 'भाइयों'],
        characters: ['vayu'],
        shotType: 'divine_reveal',
        cameraMotion: 'slow_push',
        transition: 'smoothleft',
        moodTheme: 'kailash_silver',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_vayu_dev',
        visualFocus: 'Luminous Vayu Dev soaring gracefully across silver-gold wind clouds',
      },
      {
        label: 'Mystery — The Tail Across the Path',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'पहाड़ी सँकरे मार्ग पर एक वृद्ध वानर अपनी लंबी पूँछ फैलाकर लेटा था। भीम ने गरजकर रास्ता छोड़ने को कहा, तो वानर ने शांति से कहा — मेरी पूँछ उठाकर आप ही पार हो जाएँ।',
        onScreenCaption: '"मेरी पूँछ हटाकर रास्ता पार कर लीजिए!"',
        captionHighlightWords: ['पूँछ', 'रास्ता'],
        characters: ['hanuman'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'pan_left',
        transition: 'fade',
        moodTheme: 'kailash_silver',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_deity_hanuman',
        visualFocus: 'Calm wise gaze of Lord Hanuman resting peacefully in misty forest',
      },
      {
        label: 'Mystery — 10,000 Elephants Fail',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'दस हज़ार हाथियों के बल वाले भीम ने पहले एक हाथ, फिर दोनों हाथों से पूरी शक्ति झोंक दी — पर उस बूढ़े वानर की पूँछ तिल भर भी न हिली!',
        onScreenCaption: '10,000 हाथियों की ताक़त — पूँछ नहीं हिली!',
        captionHighlightWords: ['ताक़त', 'पूँछ'],
        characters: ['bhima', 'hanuman'],
        shotType: 'action_midshot',
        cameraMotion: 'zoom_in_punch',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_deity_hanuman',
        visualFocus: 'Dramatic mountain mist swirling around humbled warrior',
      },
      {
        label: 'Reveal — True Form & Treta Wisdom',
        role: 'reveal',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'तब भीम का अहंकार चूर हो गया। हनुमान जी ने अपना विशाल त्रेतायुगीन स्वरूप दिखाकर समझाया कि सत्ययुग, त्रेता और द्वापर — हर युग में धर्म की सेवा ही सबसे बड़ा बल है।',
        onScreenCaption: 'हनुमान जी ने दिखाया त्रेता युग का विशाल रूप!',
        captionHighlightWords: ['त्रेता', 'धर्म'],
        characters: ['ram'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_ram_ayodhya',
        visualFocus: 'Sacred golden aura of Lord Ram shining across two cosmic epochs',
      },
      {
        label: 'Twist — The Banner Promise',
        role: 'twist',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'विदा होते समय हनुमान जी ने बड़ा भाई होने के नाते वचन दिया कि कुरुक्षेत्र युद्ध में वे स्वयं अर्जुन के रथ की ध्वजा पर विराजकर भयंकर गर्जना से शत्रुओं का मनोबल तोड़ेंगे!',
        onScreenCaption: 'वादा: अर्जुन के रथ की ध्वजा पर विराजमान रहेंगे!',
        captionHighlightWords: ['ध्वजा', 'कुरुक्षेत्र'],
        characters: ['krishna', 'arjun'],
        shotType: 'duo_confrontation',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_krishna_arjun',
        visualFocus: 'Krishna and Arjun on majestic golden Kurukshetra chariot at sunset',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 8,
        narrationLine: 'त्रेता युग और द्वापर युग एक ही पवित्र सूत्र से जुड़े हैं! ऐसे ही ऐतिहासिक जुड़ावों के लिए फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — दो युगों का संगम',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['krishna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'kailash_silver',
        cropPreset: 'pan_frame_left',
        imageAssetKey: 'mb_builtin_krishna_portrait',
        visualFocus: 'Mystic twilight connection scene across epic golden skies',
      },
    ],
  },
  {
    storyKey: 'ravana_three_dreams_lanka_secret',
    epic: 'ramayana',
    pillar: 'ancient_knowledge',
    sourceType: 'regional_folk',
    sourceRef: 'लंका लोकपरंपरा एवं शास्त्रीय रामायण आख्यान',
    title: 'रावण के 3 अधूरे सपने जो दुनिया बदल देते',
    summary: 'मरते वक़्त रावण ने लक्ष्मण को वो 3 अधूरे काम बताए जो अगर वो पूरा कर लेता, तो ज़िंदगी के नियम ही बदल जाते!',
    characters: ['ravana', 'ram', 'lakshman', 'vibhishan', 'hanuman', 'valmiki'],
    defaultHookMood: 'twist',
    defaultTheme: 'lanka_obsidian',
    hooks: [
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'मरते वक़्त रावण ने लक्ष्मण को ऐसी 3 बातें बताईं जो इंसान की सोच और ज़िंदगी बदल सकती हैं!',
        onScreenText: 'रावण के 3 अधूरे सपने!',
        highlightWords: ['3', 'अधूरे'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'क्या आप जानते हैं श्री राम ने ख़ुद लक्ष्मण को रावण से ज्ञान लेने क्यों भेजा था?',
        onScreenText: 'राम ने रावण से ज्ञान लेने क्यों भेजा?',
        highlightWords: ['ज्ञान', 'रावण'],
      },
      {
        mood: 'strange',
        label: 'Strange Hook',
        spokenLine: 'रावण समुद्र के पानी को मीठा करना चाहता था और स्वर्ग तक सीढ़ी बनाना चाहता था... पर क्यों?',
        onScreenText: 'स्वर्ग तक सीढ़ी बनाना चाहता था रावण!',
        highlightWords: ['सीढ़ी', 'स्वर्ग'],
      },
    ],
    ctaLoopLine: 'रावण की सबसे बड़ी सीख: अच्छे काम को कल पर मत टालें। फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Ravana', '#ShriRam', '#Ramayana', '#AncientWisdom'],
    scenes: [
      {
        label: 'Hook — Last Words on Battlefield',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'मरते वक़्त रावण ने लक्ष्मण को ऐसी 3 बातें बताईं जो इंसान की सोच और ज़िंदगी बदल सकती हैं!',
        onScreenCaption: 'मरते वक़्त रावण का आख़िरी ज्ञान!',
        captionHighlightWords: ['आख़िरी', 'ज्ञान'],
        characters: ['ravana'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_ravana_lanka',
        visualFocus: 'Volcanic twilight silhouette above Lanka fortress cliffs and glowing smoke',
      },
      {
        label: 'Setup — Ram Recognizes Scholar',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'लंका युद्ध के अंत में जब रावण अंतिम साँसें गिन रहा था, तब श्री राम ने लक्ष्मण से कहा — वेदों का यह महान विद्वान संसार छोड़कर जा रहा है, जाओ और इससे नीति का ज्ञान लो।',
        onScreenCaption: 'श्री राम: "जाओ और रावण से नीति ज्ञान लो"',
        captionHighlightWords: ['नीति', 'ज्ञान'],
        characters: ['ram'],
        shotType: 'establishing_wide',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_ram_ayodhya',
        visualFocus: 'Serene noble Lord Ram at golden twilight dusk holding Kodanda bow',
      },
      {
        label: 'Setup — Lesson of Humility',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'लक्ष्मण पहले रावण के सिरहाने खड़े हुए तो रावण चुप रहा। श्री राम ने फिर समझाया — गुरु से ज्ञान लेने के लिए सदा उसके चरणों की ओर विनम्र होकर खड़े होते हैं।',
        onScreenCaption: 'ज्ञान लेने के लिए सदा चरणों में खड़े हों',
        captionHighlightWords: ['चरणों', 'विनम्र'],
        characters: ['lakshman'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_right',
        transition: 'smoothleft',
        moodTheme: 'dandaka_mist',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_lakshman_rekha',
        visualFocus: 'Humble Lakshman bowing calmly in twilight battlefield light',
      },
      {
        label: 'Mystery — Three Unfinished Dreams',
        role: 'mystery',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'तब रावण ने धीरे से तीन बातें बताईं — वह पृथ्वी से स्वर्ग तक सीढ़ी बनाना चाहता था, समुद्र के खारे पानी को मीठा करना चाहता था और सोने में मधुर सुगंध भरना चाहता था।',
        onScreenCaption: 'स्वर्ग की सीढ़ी, मीठा समुद्र और सुगंधित सोना!',
        captionHighlightWords: ['सीढ़ी', 'सोना'],
        characters: ['vibhishan'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_left',
        transition: 'fade',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_vibhishan_lanka',
        visualFocus: 'Solemn Vibhishan listening quietly inside golden Lanka shadows',
      },
      {
        label: 'Mystery — Power Over Good',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'लक्ष्मण ने पूछा कि यह अधूरा क्यों रह गया? तो रावण ने कहा — इन शुभ कार्यों को मैं बार-बार कल पर टालता रहा और अहंकार में बुरे कार्य तुरंत करता गया!',
        onScreenCaption: '"शुभ काम टालता रहा, बुरे काम तुरंत किए!"',
        captionHighlightWords: ['शुभ', 'टालता'],
        characters: ['hanuman'],
        shotType: 'action_midshot',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_hanuman_epic',
        visualFocus: 'Contemplative twilight sky glowing amber above burning Lanka embers',
      },
      {
        label: 'Reveal — Shubhasya Shighram',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'रावण का अंतिम मंत्र था — शुभस्य शीघ्रम! अर्थात् अच्छा काम जितनी जल्दी हो सके आज ही करें, और गलत काम को सदा अगले दिन पर टालते जाएँ।',
        onScreenCaption: 'मंत्र: "शुभस्य शीघ्रम — अच्छा काम तुरंत करें!"',
        captionHighlightWords: ['शुभस्य', 'शीघ्रम'],
        characters: ['ram', 'vibhishan'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_ram_coronation_ocean',
        visualFocus: 'Calm dawn breaking serenely over peaceful ocean horizon',
      },
      {
        label: 'Twist — Small Warning Never Ignore',
        role: 'twist',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'उसने यह भी जोड़ा कि अपने शत्रु या सारथी को कभी छोटा नहीं समझना चाहिए — क्योंकि अहंकार मनुष्य के भीतर के सबसे महान ज्ञान को भी ढक देता है।',
        onScreenCaption: 'अहंकार बड़े से बड़े ज्ञान को ढक देता है',
        captionHighlightWords: ['अहंकार', 'ज्ञान'],
        characters: ['valmiki'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_valmiki_sage',
        visualFocus: 'Serene Adikavi Valmiki recording timeless moral lessons beside Tamasa river',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 8,
        narrationLine: 'ज्ञान जहाँ से मिले, विनम्रता से ग्रहण करना चाहिए। रावण की इस सीख को याद रखें और फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — रोज़ नया रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['ram'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'pan_frame_left',
        imageAssetKey: 'mb_builtin_ram_setu_ocean',
        visualFocus: 'Wide golden horizon symbolizing timeless dharma wisdom',
      },
    ],
  },
  {
    storyKey: 'ashwatthama_immortal_curse_secret',
    epic: 'mahabharata',
    pillar: 'mystery',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'महाभारत, सौप्तिक पर्व (अध्याय 16)',
    title: 'श्री कृष्ण ने अश्वत्थामा को मौत क्यों नहीं दी?',
    summary: 'सबसे बड़ा पाप करने के बाद भी श्री कृष्ण ने अश्वत्थामा को मौत के बजाय 3,000 साल अकेले भटकने का श्राप क्यों दिया?',
    characters: ['ashwatthama', 'krishna', 'arjun', 'drona', 'parikshit', 'vyasa'],
    defaultHookMood: 'strange',
    defaultTheme: 'lanka_obsidian',
    hooks: [
      {
        mood: 'strange',
        label: 'Strange Hook',
        spokenLine: 'मौत देने के बजाय श्री कृष्ण ने अश्वत्थामा के माथे की मणि निकालकर उसे 3,000 साल का सबसे दर्दनाक श्राप क्यों दिया?',
        onScreenText: 'मौत नहीं — 3,000 साल का ज़िंदा श्राप!',
        highlightWords: ['3,000', 'श्राप'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'क्या महाभारत का सबसे श्रापित योद्धा आज भी किसी जंगल के अँधेरे में घूम रहा है?',
        onScreenText: 'क्या अश्वत्थामा आज भी ज़िंदा है?',
        highlightWords: ['अश्वत्थामा', 'ज़िंदा'],
      },
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'उस आख़िरी रात जब पांडवों के सोते हुए पुत्रों की हत्या हुई — तब श्री कृष्ण ने अपनी सारी दया छोड़ दी।',
        onScreenText: 'जब श्री कृष्ण ने अपनी दया छोड़ दी!',
        highlightWords: ['दया', 'छोड़'],
      },
    ],
    ctaLoopLine: 'धर्म की सबसे बड़ी सीख — फॉलो करें एमबी रहस्य ऐसे ही अनसुने रहस्यों के लिए!',
    hashtags: ['#MBRahasya', '#Ashwatthama', '#Krishna', '#Chiranjeevi', '#Mahabharata'],
    scenes: [
      {
        label: 'Hook — The Living Curse',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'मौत देने के बजाय श्री कृष्ण ने अश्वत्थामा के माथे की मणि निकालकर उसे 3,000 साल का सबसे दर्दनाक श्राप क्यों दिया?',
        onScreenCaption: 'मौत नहीं — 3,000 साल का दर्दनाक श्राप!',
        captionHighlightWords: ['3,000', 'श्राप'],
        characters: ['ashwatthama'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_ashwatthama_night',
        visualFocus: 'Storm-lit fierce warrior face framed by glowing crimson ember scar',
      },
      {
        label: 'Setup — Drona Son Revenge',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'आचार्य द्रोण के छलपूर्ण वध से क्रोधित अश्वत्थामा ने अठारहवें दिन की अँधेरी रात में युद्ध के सारे नियमों को रौंद डाला।',
        onScreenCaption: 'द्रोण के वध का प्रतिशोध — नियम टूटे!',
        captionHighlightWords: ['द्रोण', 'प्रतिशोध'],
        characters: ['drona'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_right',
        transition: 'dissolve',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_drona_acharya',
        visualFocus: 'Shadowed portrait of Acharya Drona amidst fading battlefield smoke',
      },
      {
        label: 'Setup — Midnight Camp Attack',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'उसने सोते हुए पांडव शिविर पर आक्रमण कर द्रौपदी के पाँचों निर्दोष पुत्रों और अनेक सोते सैनिकों का वध कर दिया।',
        onScreenCaption: 'अँधेरी रात में सोते शिविर पर प्रहार',
        captionHighlightWords: ['शिविर', 'निर्दोष'],
        characters: ['arjun'],
        shotType: 'action_midshot',
        cameraMotion: 'pan_left',
        transition: 'smoothleft',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_arjun_warrior',
        visualFocus: 'Arjun furious stance holding Gandiva bow amidst fiery ash storm',
      },
      {
        label: 'Mystery — Brahmashira vs Parikshit',
        role: 'mystery',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'अर्जुन द्वारा घिर जाने पर अश्वत्थामा ने अस्त्र वापस लेना न जानने के कारण महाभयंकर ब्रह्मशिरा अस्त्र सीधे उत्तरा के गर्भ में पल रहे नन्हे परीक्षित पर छोड़ दिया!',
        onScreenCaption: 'गर्भस्थ शिशु परीक्षित पर ब्रह्मशिरा अस्त्र!',
        captionHighlightWords: ['परीक्षित', 'ब्रह्मशिरा'],
        characters: ['parikshit'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_parikshit_king',
        visualFocus: 'Serene radiant King Parikshit bathed in calm Ganges sunrise protection',
      },
      {
        label: 'Mystery — Vyasa Intervenes',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'महर्षि वेदव्यास ने दोनों के अस्त्रों का टकराव रोककर संपूर्ण सृष्टि को भस्म होने से बचाया और दंड स्वरूप अश्वत्थामा से उसकी जन्मजात दिव्य मणि ले ली।',
        onScreenCaption: 'वेदव्यास ने सृष्टि बचाई — मणि छिनी!',
        captionHighlightWords: ['वेदव्यास', 'मणि'],
        characters: ['vyasa'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'kailash_silver',
        cropPreset: 'closeup_top',
        imageAssetKey: 'mb_builtin_vyasa_sage',
        visualFocus: 'Commanding sage Vyasa standing calmly between colliding cosmic fires',
      },
      {
        label: 'Reveal — Krishna Pronounces the Curse',
        role: 'reveal',
        hookShift: true,
        durationSec: 11,
        narrationLine: 'तब श्री कृष्ण ने कहा — मृत्यु तो तेरे इस जघन्य पाप के लिए बहुत सरल दंड होगी! तू तीन हज़ार वर्षों तक बिना सहारे, दुर्गंधित घावों और अकेलेपन के साथ घोर वनों में भटकता रहेगा।',
        onScreenCaption: 'श्री कृष्ण: "3,000 साल अकेला भटकता रहेगा!"',
        captionHighlightWords: ['3,000', 'अकेला'],
        characters: ['krishna'],
        shotType: 'hero_portrait',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_center',
        imageAssetKey: 'mb_builtin_krishna_portrait',
        visualFocus: 'Stern righteous gaze of Lord Krishna radiating celestial thunder light',
      },
      {
        label: 'Twist — Worse Than Death',
        role: 'twist',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'मणि निकल जाने से अश्वत्थामा के पास न शक्ति बची, न मान और न ही मोक्ष — क्योंकि चिरंजीवी होना भी तभी वरदान है जब जीवन धर्म के साथ जुड़ा हो!',
        onScreenCaption: 'अधर्म के बिना अमरत्व भी सबसे बड़ा श्राप!',
        captionHighlightWords: ['अमरत्व', 'श्राप'],
        characters: ['krishna', 'arjun'],
        shotType: 'duo_confrontation',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_krishna_arjun',
        visualFocus: 'Krishna reassuring Arjun as dawn clears battlefield darkness',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 8,
        narrationLine: 'हर कर्म का न्याय इसी धरती पर होता है। धर्म की ऐसी ही गहरी सीख के लिए फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — रोज़ नया रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['krishna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'full',
        imageAssetKey: 'mb_builtin_krishna_chakra',
        visualFocus: 'Wide twilight battlefield drifting into quiet dusk embers',
      },
    ],
  },
  {
    storyKey: 'hanuman_sun_fruit_story_fact',
    epic: 'ramayana',
    pillar: 'hidden_fact',
    sourceType: 'valmiki_ramayana',
    sourceRef: 'Valmiki Ramayana, Kishkindha & Sundara Kanda',
    title: 'हनुमानजी के नाम का असली रहस्य — आप नहीं जानते!',
    summary: 'बाल हनुमान का असली नाम हनुमान नहीं था! इंद्र के वज्र और सूर्य की कहानी ने कैसे दिया उन्हें यह नाम?',
    characters: ['hanuman', 'surya', 'indra'],
    defaultHookMood: 'question',
    defaultTheme: 'ayodhya_dawn',
    hooks: [
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'क्या आपको पता है बचपन में हनुमानजी का नाम हनुमान नहीं था? उनका असली नाम सुनकर हैरान रह जाओगे!',
        onScreenText: 'हनुमानजी का असली नाम क्या था?',
        highlightWords: ['असली', 'नाम'],
      },
      {
        mood: 'enthusiastic',
        label: 'Enthusiastic Hook',
        spokenLine: 'एक छोटा बालक सीधा सूरज निगलने उड़ चला — और घबराकर देवराज इंद्र को वज्र चलाना पड़ा!',
        onScreenText: 'सूरज निगलने उड़ चले बाल हनुमान!',
        highlightWords: ['सूरज', 'निगलने'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'एक चोट से उन्हें नाम मिला हनुमान — और उसी दिन सभी देवताओं ने उन्हें वो शक्तियाँ दीं जो रावण से भी बड़ी थीं!',
        onScreenText: 'एक चोट ने दिया उनका नाम और शक्तियाँ!',
        highlightWords: ['नाम', 'शक्तियाँ'],
      },
    ],
    ctaLoopLine: 'जय बजरंगबली कमेंट करें और ऐसे ही शुद्ध वाल्मीकि तथ्यों के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Hanuman', '#Bajrangbali', '#ValmikiRamayana', '#HiddenFact'],
    scenes: [
      {
        label: 'Hook',
        role: 'hook',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'क्या आपको पता है बचपन में हनुमानजी का नाम हनुमान नहीं था? उनका असली नाम था — मारुति!',
        onScreenCaption: 'बचपन में उनका नाम था — मारुति!',
        captionHighlightWords: ['मारुति', 'नाम'],
        characters: ['hanuman'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'closeup_top',
        visualFocus: 'Radiant Lord Hanuman hovering gloriously against blazing sunrise clouds',
      },
      {
        label: 'Setup',
        role: 'setup',
        hookShift: false,
        durationSec: 11,
        narrationLine: 'एक सुबह उगते लाल सूरज को मीठा फल समझकर वो आसमान में उड़ गए! जब वो सूरज तक पहुँचे तो घबराकर इंद्र ने अपना वज्र उनकी ठोड़ी पर दे मारा।',
        onScreenCaption: 'इंद्र के वज्र से उनकी हनु (ठोड़ी) टूट गई',
        captionHighlightWords: ['हनु', 'वज्र'],
        characters: ['hanuman', 'indra'],
        shotType: 'action_midshot',
        cameraMotion: 'pan_right',
        transition: 'dissolve',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_center',
        visualFocus: 'Dramatic golden lightning glowing beside towering silhouette of Hanuman',
      },
      {
        label: 'Reveal',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'संस्कृत में "हनु" का मतलब होता है ठोड़ी! उसी दिन से मारुति कहलाए "हनुमान", और पवन देव की नाराज़गी दूर करने सभी देवताओं ने उन्हें असीमित वरदान दिए।',
        onScreenCaption: '"हनु" = ठोड़ी! उसी दिन से कहलाए हनुमान',
        captionHighlightWords: ['हनुमान', 'हनु'],
        characters: ['hanuman'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        visualFocus: 'Colossal gleaming golden Hanuman radiating calm invincible divine strength',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'जय बजरंगबली कमेंट करें और रोज़ नए तथ्यों के लिए फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'जय बजरंगबली — फॉलो करें एमबी रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['hanuman'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'pan_frame_left',
        visualFocus: 'Majestic twilight horizon with glowing saffron sky',
      },
    ],
  },
  {
    storyKey: 'vibhishan_golden_lanka_secret',
    epic: 'ramayana',
    pillar: 'hidden_fact',
    sourceType: 'valmiki_ramayana',
    sourceRef: 'Valmiki Ramayana, Yuddha Kanda (Ch. 18)',
    title: 'विभीषण को श्री राम ने युद्ध से पहले ही राजा क्यों बनाया?',
    summary: 'रावण अभी ज़िंदा था और युद्ध शुरू भी नहीं हुआ था — फिर भी श्री राम ने समुद्र किनारे विभीषण का राज्याभिषेक कर दिया था!',
    characters: ['ram', 'vibhishan', 'hanuman'],
    defaultHookMood: 'question',
    defaultTheme: 'dandaka_mist',
    hooks: [
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'रावण अभी ज़िंदा था और युद्ध शुरू भी नहीं हुआ था... फिर भी श्री राम ने विभीषण को लंका का राजा क्यों घोषित कर दिया?',
        onScreenText: 'युद्ध से पहले ही विभीषण राजा कैसे?',
        highlightWords: ['पहले', 'राजा'],
      },
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'हर कोई विभीषण को गद्दार कहता है... पर श्री राम ने उसी के लिए इतना बड़ा वादा क्यों किया?',
        onScreenText: 'विभीषण गद्दार था या धर्म-रक्षक?',
        highlightWords: ['धर्म-रक्षक', 'विभीषण'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'श्री राम ने सबसे पहले विभीषण को वो सच बोला था जो उनका नेतृत्व स्तर दिखाता है!',
        onScreenText: 'श्री राम का बड़ा निर्णय समुद्र किनारे!',
        highlightWords: ['बड़ा', 'निर्णय'],
      },
    ],
    ctaLoopLine: 'धर्म और नेतृत्व के ऐसे ही अनसुने रहस्यों के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Vibhishan', '#ShriRam', '#Ramayana', '#Dharma'],
    scenes: [
      {
        label: 'Hook',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'रावण अभी ज़िंदा था और युद्ध शुरू भी नहीं हुआ था... फिर भी श्री राम ने समुद्र किनारे विभीषण को लंका का राजा क्यों बना दिया?',
        onScreenCaption: 'युद्ध से पहले ही विभीषण का राज्याभिषेक!',
        captionHighlightWords: ['पहले', 'राज्याभिषेक'],
        characters: ['ram', 'vibhishan'],
        shotType: 'establishing_wide',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'dandaka_mist',
        cropPreset: 'full',
        visualFocus: 'Noble Lord Ram standing at dawn ocean mist with radiant quiet authority',
      },
      {
        label: 'Setup',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'सुग्रीव को शंका थी कि विभीषण जासूस हो सकता है। पर हनुमानजी ने समझाया कि वो धर्म के लिए आया है, लालच के लिए नहीं।',
        onScreenCaption: 'हनुमानजी ने दिया विभीषण का साथ!',
        captionHighlightWords: ['साथ', 'हनुमानजी'],
        characters: ['hanuman'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_top',
        visualFocus: 'Calm wise expression of Lord Hanuman overlooking turbulent twilight sea',
      },
      {
        label: 'Reveal',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'तभी श्री राम ने लक्ष्मण से समुद्र का जल मँगवाया और कहा — अगर रावण आज शरण में आ भी जाए, तो भी मैंने विभीषण को लंका दे दी, उसे मैं अयोध्या का राजा बना दूँगा!',
        onScreenCaption: '"मेरे लिए शरण और धर्म सबसे ऊपर हैं!"',
        captionHighlightWords: ['शरण', 'धर्म'],
        characters: ['ram'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'pull_out_reveal',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'closeup_center',
        visualFocus: 'Radiant serene portrait of Lord Ram in glowing sunrise light',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'ऐसे ही सच्चे नेतृत्व क्षणों के लिए फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — रामायण ज्ञान',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['ram'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'dandaka_mist',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Golden forest horizon with calm morning rays',
      },
    ],
  },
  {
    storyKey: 'abhimanyu_chakravyuha_unfair_death',
    epic: 'mahabharata',
    pillar: 'untold_story',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'Mahabharata, Drona Parva (Ch. 35–49)',
    title: 'अभिमन्यु को अकेला 7 महारथियों ने क्यों मारा?',
    summary: '16 साल के अभिमन्यु ने अकेले चक्रव्यूह के 6 द्वार तोड़ दिए थे — फिर युद्ध के सारे नियम तोड़कर उसकी हत्या कैसे हुई?',
    characters: ['abhimanyu', 'arjun', 'krishna'],
    defaultHookMood: 'emotional',
    defaultTheme: 'kurukshetra_ember',
    hooks: [
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: '16 साल का एक योद्धा जिसने 7 महारथियों के पसीने छुड़ा दिए... और जब उन्हें हार दिखी तो उन्होंने सारे धर्म तोड़ दिए!',
        onScreenText: '16 साल का योद्धा बनाम 7 महारथी!',
        highlightWords: ['16', 'महारथी'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'क्या आपको पता है अभिमन्यु चक्रव्यूह से बाहर निकलने का रास्ता नहीं जानता था... पर फिर भी उसने अंदर घुसने का फैसला क्यों लिया?',
        onScreenText: 'बाहर निकलना नहीं आता था — फिर भी क्यों घुसा?',
        highlightWords: ['क्यों', 'घुसा'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'चक्रव्यूह में अभिमन्यु के पीछे-पीछे पांडव क्यों नहीं जा पाए? किसने रोक दिया था उन्हें?',
        onScreenText: 'पांडवों को दरवाज़े पर किसने रोका?',
        highlightWords: ['किसने', 'रोका'],
      },
    ],
    ctaLoopLine: 'वीर अभिमन्यु को नमन करने के लिए कमेंट में "नमन" लिखें और फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Abhimanyu', '#Chakravyuha', '#Mahabharata', '#Kurukshetra'],
    scenes: [
      {
        label: 'Hook — The Teen Warrior',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: '16 साल का एक योद्धा जिसने 7 महारथियों के पसीने छुड़ा दिए... और जब उन्हें हार दिखी तो उन्होंने सारे धर्म तोड़ दिए!',
        onScreenCaption: '16 साल का अभिमन्यु बनाम 7 महारथी!',
        captionHighlightWords: ['अभिमन्यु', 'महारथी'],
        characters: ['abhimanyu'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_top',
        visualFocus: 'Fearless young armored warrior Abhimanyu encircled by swirling golden battlefield dust',
      },
      {
        label: 'Setup — Trapped Inside',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: '13वें दिन कृष्ण और अर्जुन को दूर ले जाया गया था। युधिष्ठिर की इज़्ज़त बचाने के लिए अभिमन्यु अकेले ही चक्रव्यूह में कूद पड़ा — पर जयद्रथ ने दरवाज़ा बंद कर दिया!',
        onScreenCaption: 'जयद्रथ ने बंद कर दिया चक्रव्यूह का द्वार!',
        captionHighlightWords: ['जयद्रथ', 'द्वार'],
        characters: ['abhimanyu', 'arjun'],
        shotType: 'action_midshot',
        cameraMotion: 'pan_right',
        transition: 'dissolve',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_center',
        visualFocus: 'Concentric formation of shadows closing around young bronze-armored archer',
      },
      {
        label: 'Mystery — Breaking All Rules',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'द्रोण, कर्ण, दुर्योधन और शकुनि तक अभिमन्यु के बाणों से घबरा गए। तब द्रोण ने कहा — इसका धनुष पीछे से काट दो, सीधी लड़ाई में कोई इसे नहीं हरा सकता!',
        onScreenCaption: 'सीधी लड़ाई में नहीं हरा सके — पीछे से वार!',
        captionHighlightWords: ['नहीं', 'पीछे'],
        characters: ['abhimanyu'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'detail_zoom',
        visualFocus: 'Glowing broken chariot wheel raised like a fierce shield amidst swirling embers',
      },
      {
        label: 'Reveal — The Final Stand',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'रथ टूटा, धनुष टूटा, फिर भी अभिमन्यु ने रथ का पहिया उठाकर आखिरी साँस तक युद्ध किया। इसी एक अधर्म ने महाभारत के सारे नियम हमेशा के लिए खत्म कर दिए!',
        onScreenCaption: 'अभिमन्यु की मौत ने बदल दिया पूरा युद्ध!',
        captionHighlightWords: ['पूरा', 'युद्ध'],
        characters: ['abhimanyu', 'krishna'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'full',
        visualFocus: 'Dramatic fiery sunset silhouette of fallen chariot wheel and mourning sky',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 8,
        narrationLine: 'अभिमन्यु की वीरता को नमन! ऐसी ही अनसुनी कथाओं के लिए फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — रोज़ नया रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['arjun', 'krishna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Wide somber twilight Kurukshetra battlefield with golden embers drifting',
      },
    ],
  },
  {
    storyKey: 'bhishma_58_days_bed_of_arrows',
    epic: 'mahabharata',
    pillar: 'secret_event',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'Mahabharata, Bhishma & Anushasana Parva',
    title: 'भीष्म पितामह 58 दिन तक बाणों की सेज पर क्यों ज़िंदा रहे?',
    summary: 'इच्छा मृत्यु के वरदान के बावजूद भीष्म ने 58 दिन तक दर्द में जीना क्यों चुना? उनका आखिरी कर्म क्या था?',
    characters: ['bhishma', 'arjun', 'krishna'],
    defaultHookMood: 'strange',
    defaultTheme: 'kailash_silver',
    hooks: [
      {
        mood: 'strange',
        label: 'Strange Hook',
        spokenLine: 'पूरा शरीर तीरों से छलनी था, फिर भी भीष्म पितामह 58 दिन तक ज़िंदा रहे... आखिर वो किस दिन का इंतज़ार कर रहे थे?',
        onScreenText: '58 दिन बाणों की सेज पर ज़िंदा!',
        highlightWords: ['58', 'बाणों'],
      },
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'जब अर्जुन ने भीष्म पर आखिरी बाण चलाकर उन्हें गिराया, तो पूरे कुरुक्षेत्र में शांति छा गई — दोनों सेनाएँ रोने लगी थीं।',
        onScreenText: 'जब दोनों सेनाएँ रोने लगी थीं!',
        highlightWords: ['दोनों', 'रोने'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'भीष्म के पास इच्छा मृत्यु का वरदान था... फिर उन्होंने तुरंत प्राण क्यों नहीं त्यागे?',
        onScreenText: 'इच्छा मृत्यु थी — फिर भी दर्द क्यों चुना?',
        highlightWords: ['दर्द', 'चुना'],
      },
    ],
    ctaLoopLine: 'भीष्म पितामह की निष्ठा को नमन। फॉलो करें एमबी रहस्य रोज़ नए महाभारत तथ्यों के लिए!',
    hashtags: ['#MBRahasya', '#BhishmaPitamah', '#Mahabharata', '#IchhaMrityu', '#Kurukshetra'],
    scenes: [
      {
        label: 'Hook — Bed of Arrows',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'पूरा शरीर तीरों से छलनी था, फिर भी भीष्म पितामह 58 दिन तक ज़िंदा रहे... आखिर वो किस दिन का इंतज़ार कर रहे थे?',
        onScreenCaption: '58 दिन तक बाणों की सेज पर क्यों रहे?',
        captionHighlightWords: ['58', 'बाणों'],
        characters: ['bhishma'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'kailash_silver',
        cropPreset: 'closeup_top',
        visualFocus: 'Elder silver-bearded warrior Bhishma resting serenely under pale moonlight and silver aura',
      },
      {
        label: 'Setup — Arjun Pillow of Arrows',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: '10वें दिन शिखंडी के पीछे से अर्जुन के बाणों ने पितामह को धरती से ऊपर तीरों पर टिका दिया। उनका सिर झुका तो अर्जुन ने तुरंत 3 बाण मारकर तकिया बना दिया।',
        onScreenCaption: 'अर्जुन ने 3 बाणों से बनाया पितामह का तकिया!',
        captionHighlightWords: ['3', 'तकिया'],
        characters: ['bhishma', 'arjun'],
        shotType: 'duo_confrontation',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_center',
        visualFocus: 'Arjun bowing reverently beside fallen elder warrior amidst twilight dust',
      },
      {
        label: 'Mystery — Why Wait 58 Days',
        role: 'mystery',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'पितामह के पास इच्छा मृत्यु का वरदान था, पर दक्षिणायन में वो शरीर नहीं छोड़ना चाहते थे। वो उत्तरायण के पहले सूर्योदय की प्रतीक्षा कर रहे थे।',
        onScreenCaption: 'इंतज़ार था उत्तरायण के पहले सूर्योदय का!',
        captionHighlightWords: ['उत्तरायण', 'सूर्योदय'],
        characters: ['bhishma'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'pan_left',
        transition: 'fade',
        moodTheme: 'kailash_silver',
        cropPreset: 'closeup_top',
        visualFocus: 'Calm radiant gaze of Bhishma illuminated by silver dawn rays',
      },
      {
        label: 'Reveal — The Final Wisdom',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'इन्हीं 58 दिनों में भीष्म ने युधिष्ठिर और कृष्ण की मौजूदगी में राजधर्म, मोक्ष और विष्णुसहस्रनाम का ज्ञान दिया — और हस्तिनापुर को सुरक्षित देखकर ही प्राण त्यागे।',
        onScreenCaption: 'यहीं दिया था विष्णुसहस्रनाम का ज्ञान!',
        captionHighlightWords: ['विष्णुसहस्रनाम', 'ज्ञान'],
        characters: ['bhishma', 'krishna'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        visualFocus: 'Krishna standing softly beside wise elder Bhishma as golden sunrise breaks clouds',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'अपने वचन के लिए आखिरी साँस तक डटने वाले पितामह को नमन! फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — असली महाभारत',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['bhishma'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'kailash_silver',
        cropPreset: 'pan_frame_left',
        visualFocus: 'Peaceful silver-gold sunrise horizon above quiet sacred battlefield',
      },
    ],
  },
  {
    storyKey: 'kunti_karna_secret_river_meeting',
    epic: 'mahabharata',
    pillar: 'untold_story',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'Mahabharata, Udyoga Parva (Ch. 144–146)',
    title: 'युद्ध से पहले कुंती ने कर्ण से क्या भीख माँगी?',
    summary: 'जब कुंती पहली बार गंगा किनारे अपने बड़े बेटे कर्ण के पास गईं — तो कर्ण ने उन्हें ऐसा क्या वचन दिया जिसने युद्ध का फैसला कर दिया?',
    characters: ['karna', 'arjun', 'krishna'],
    defaultHookMood: 'emotional',
    defaultTheme: 'kurukshetra_ember',
    hooks: [
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'पूरी ज़िंदगी जिस माँ ने कर्ण को अपनाया नहीं... युद्ध से ठीक पहले वही गंगा किनारे उससे अपने 5 बेटों की भीख माँगने आई थी!',
        onScreenText: 'गंगा किनारे कुंती की सबसे बड़ी भीख!',
        highlightWords: ['सबसे', 'भीख'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'कर्ण के एक वचन ने चारों पांडवों — युधिष्ठिर, भीम, नकुल और सहदेव — को युद्ध में ज़िंदा छोड़ दिया था!',
        onScreenText: 'कर्ण ने 4 पांडवों की जान क्यों बख्शी?',
        highlightWords: ['4', 'जान'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'अगर कर्ण जानता था कि अर्जुन उसका छोटा भाई है... तो फिर वो उससे मरने-मारने पर क्यों उतर आया?',
        onScreenText: 'भाई जानकर भी अर्जुन से युद्ध क्यों?',
        highlightWords: ['अर्जुन', 'युद्ध'],
      },
    ],
    ctaLoopLine: 'दानवीर कर्ण के इस दर्द और वचन के लिए कमेंट में "नमन" लिखें और फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Karna', '#Kunti', '#Mahabharata', '#Suryaputra'],
    scenes: [
      {
        label: 'Hook — Riverbank Meeting',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'पूरी ज़िंदगी जिस माँ ने कर्ण को अपनाया नहीं... युद्ध से ठीक पहले वही गंगा किनारे उससे अपने 5 बेटों की भीख माँगने आई थी!',
        onScreenCaption: 'युद्ध से पहले गंगा किनारे अनोखी मुलाक़ात!',
        captionHighlightWords: ['गंगा', 'अनोखी'],
        characters: ['karna'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_top',
        visualFocus: 'Emotional stoic Karna praying beside blazing amber sunrise river',
      },
      {
        label: 'Setup — Mother Reveal',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'कुंती ने रोते हुए कहा — पुत्र, तू राधा का नहीं, मेरा बेटा है! मेरे साथ आजा, तुझे हस्तिनापुर का सम्राट बनाया जाएगा।',
        onScreenCaption: '"तू मेरा बेटा है — मेरे साथ आजा!"',
        captionHighlightWords: ['मेरे', 'बेटा'],
        characters: ['karna', 'krishna'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_center',
        visualFocus: 'Karna noble tearful composure bathed in deep crimson dawn glow',
      },
      {
        label: 'Reveal — Karna Reply',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'कर्ण ने दुर्योधन की दोस्ती को माँ के रक्त से ऊपर रखा। पर उसने एक वचन दिया — माँ, मैं अर्जुन के सिवा तेरे किसी और बेटे को नहीं मारूँगा!',
        onScreenCaption: 'वचन: "अर्जुन के सिवा किसी बेटे को नहीं मारूँगा"',
        captionHighlightWords: ['किसी', 'वचन'],
        characters: ['karna', 'arjun'],
        shotType: 'duo_confrontation',
        cameraMotion: 'pan_right',
        transition: 'fade',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'pan_frame_left',
        visualFocus: 'Silhouette of Karna and Arjun poised across stormy golden horizon',
      },
      {
        label: 'Twist — Always 5 Sons',
        role: 'twist',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'कर्ण मुस्कुराकर बोला — आज से या तो अर्जुन बचेगा या मैं। चाहे जो भी हो, तेरे 5 पुत्र हमेशा ज़िंदा रहेंगे!',
        onScreenCaption: '"तेरे 5 पुत्र हमेशा ज़िंदा रहेंगे!"',
        captionHighlightWords: ['5', 'हमेशा'],
        characters: ['karna'],
        shotType: 'hero_portrait',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'full',
        visualFocus: 'Suryaputra Karna illuminated by blazing solar halo against river mist',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'दोस्ती और दान का सबसे बड़ा प्रतीक — कर्ण! फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — अनसुनी कथाएँ',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['karna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Wide glowing orange sunrise reflecting on tranquil sacred river',
      },
    ],
  },
  {
    storyKey: 'draupadi_akshay_patra_durvasa_test',
    epic: 'mahabharata',
    pillar: 'hidden_fact',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'Mahabharata, Vana Parva (Ch. 262–263)',
    title: 'चावल के 1 दाने से कृष्ण ने पांडवों को कैसे बचाया?',
    summary: 'जब दुर्योधन ने दुर्वासा ऋषि को 10,000 शिष्यों के साथ भेज दिया — तब कृष्ण ने सिर्फ एक चावल के दाने से पूरा श्राप रोक दिया!',
    characters: ['draupadi', 'krishna'],
    defaultHookMood: 'question',
    defaultTheme: 'dwarka_sapphire',
    hooks: [
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: '10,000 भूखे ऋषि और रसोई में सिर्फ 1 चावल का दाना... कृष्ण ने एक मिनट में पांडवों को श्राप से कैसे बचाया?',
        onScreenText: 'सिर्फ 1 दाने से 10,000 ऋषि तृप्त!',
        highlightWords: ['1', 'दाने'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'दुर्योधन की वो सबसे चालाक योजना जिसमें बिना हथियार उठाए पांडवों को खत्म करने की साज़िश थी!',
        onScreenText: 'बिना हथियार के पांडवों पर हमला!',
        highlightWords: ['पांडवों', 'हमला'],
      },
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'हर मुश्किल में जब सारे रास्ते बंद हो गए, तब द्रौपदी की एक पुकार पर श्री कृष्ण खुद चले आए।',
        onScreenText: 'द्रौपदी की एक पुकार पर आए कृष्ण!',
        highlightWords: ['पुकार', 'कृष्ण'],
      },
    ],
    ctaLoopLine: 'जय श्री कृष्ण कमेंट करें और रोज़ ऐसे ही चमत्कारी रहस्यों के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Krishna', '#Draupadi', '#AkshayPatra', '#Mahabharata'],
    scenes: [
      {
        label: 'Hook — One Grain',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: '10,000 भूखे ऋषि और रसोई में सिर्फ 1 चावल का दाना... कृष्ण ने एक मिनट में पांडवों को श्राप से कैसे बचाया?',
        onScreenCaption: '1 चावल के दाने का चमत्कार!',
        captionHighlightWords: ['दाने', 'चमत्कार'],
        characters: ['draupadi', 'krishna'],
        shotType: 'duo_confrontation',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_top',
        visualFocus: 'Radiant Lord Krishna calmly comforting distressed Queen Draupadi in cosmic blue firelight',
      },
      {
        label: 'Setup — Durvasa Trap',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'वनवास में पांडवों के पास अक्षय पात्र था, जो द्रौपदी के खाने के बाद खाली हो जाता था। दुर्योधन ने जान-बूझकर तभी दुर्वासा ऋषि को 10,000 शिष्यों के साथ भोज पर भेज दिया!',
        onScreenCaption: 'अक्षय पात्र खाली — और 10,000 ऋषि द्वार पर!',
        captionHighlightWords: ['खाली', '10,000'],
        characters: ['draupadi'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_center',
        visualFocus: 'Regal Draupadi framed by glowing ember shadows beside sacred empty brass vessel',
      },
      {
        label: 'Reveal — Krishna Eats One Grain',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'द्रौपदी ने कृष्ण को पुकारा। कृष्ण ने कहा मुझे बहुत भूख लगी है! बर्तन के किनारे चिपका सिर्फ एक साग का दाना खाकर उन्होंने कहा — विश्व तृप्त हो!',
        onScreenCaption: '1 दाना खाकर बोले: "विश्व तृप्त हो!"',
        captionHighlightWords: ['विश्व', 'तृप्त'],
        characters: ['krishna'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        visualFocus: 'Luminous blue cosmic aura of Lord Krishna radiating peaceful golden ripples',
      },
      {
        label: 'Twist — The Rishis Flee',
        role: 'twist',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'अगले ही पल नदी में स्नान करते 10,000 ऋषियों का पेट इतना भर गया कि वो डरकर बिना कुछ कहे वापस भाग गए!',
        onScreenCaption: 'सारे 10,000 ऋषियों का पेट भर गया!',
        captionHighlightWords: ['10,000', 'भर'],
        characters: ['krishna', 'draupadi'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_right',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'pan_frame_left',
        visualFocus: 'Lord Krishna serene knowing smile beneath starry sapphire night sky',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'भक्ति और प्रेम का एक दाना पूरे ब्रह्मांड से बड़ा है! फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'जय श्री कृष्ण — फॉलो करें एमबी रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['krishna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Peaceful twilight forest glowing with sacred fireflies and indigo dusk',
      },
    ],
  },
  {
    storyKey: 'krishna_duryodhana_narayani_sena_choice',
    epic: 'mahabharata',
    pillar: 'ancient_knowledge',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'Mahabharata, Udyoga Parva (Ch. 7)',
    title: 'अर्जुन ने कृष्ण की 10,000 सेना क्यों नहीं चुनी?',
    summary: 'द्वारका में जब दुर्योधन और अर्जुन दोनों मदद माँगने पहुँचे — तो एक ने सेना माँगी और दूसरे ने निहत्थे कृष्ण। इसी एक फैसले ने युद्ध लिख दिया!',
    characters: ['krishna', 'arjun', 'duryodhana'],
    defaultHookMood: 'twist',
    defaultTheme: 'dwarka_sapphire',
    hooks: [
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'एक तरफ थी दुनिया की सबसे खतरनाक नारायणी सेना... और दूसरी तरफ निहत्थे कृष्ण! दुर्योधन खुश होकर सेना ले गया — पर उसकी सबसे बड़ी गलती वहीं थी!',
        onScreenText: 'दुर्योधन की सबसे बड़ी गलती द्वारका में!',
        highlightWords: ['सबसे', 'गलती'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'दुर्योधन पहले पहुँचा था, फिर भी कृष्ण ने अर्जुन को पहले क्यों चुना?',
        onScreenText: 'पहले दुर्योधन आया — चुना अर्जुन को क्यों?',
        highlightWords: ['अर्जुन', 'क्यों'],
      },
      {
        mood: 'enthusiastic',
        label: 'Enthusiastic Hook',
        spokenLine: 'जीवन की सबसे बड़ी सीख — दुर्योधन ने संसाधन चुने और अर्जुन ने मार्गदर्शक!',
        onScreenText: 'संसाधन बनाम मार्गदर्शक — जीत किसकी है?',
        highlightWords: ['मार्गदर्शक', 'जीत'],
      },
    ],
    ctaLoopLine: 'आप किसको चुनते — सेना या सारथी? कमेंट में लिखें और फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Krishna', '#Arjun', '#Duryodhana', '#MindsetLesson'],
    scenes: [
      {
        label: 'Hook — The Choice',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'एक तरफ थी दुनिया की सबसे खतरनाक नारायणी सेना... और दूसरी तरफ निहत्थे कृष्ण! दुर्योधन खुश होकर सेना ले गया — पर उसकी सबसे बड़ी गलती वहीं थी!',
        onScreenCaption: 'नारायणी सेना बनाम निहत्थे कृष्ण!',
        captionHighlightWords: ['निहत्थे', 'कृष्ण'],
        characters: ['krishna', 'duryodhana'],
        shotType: 'duo_confrontation',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_top',
        visualFocus: 'Imperial Dwarka chamber with Krishna serene beside shadow-lit ambitious Duryodhana',
      },
      {
        label: 'Setup — Head vs Feet',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'कृष्ण सो रहे थे। दुर्योधन घमंड से उनके सिरहाने बैठा, और अर्जुन हाथ जोड़कर उनके पैरों के पास। आँख खुलते ही कृष्ण की पहली नज़र अर्जुन पर पड़ी!',
        onScreenCaption: 'पहली नज़र अर्जुन पर — अहंकार हार गया!',
        captionHighlightWords: ['अर्जुन', 'अहंकार'],
        characters: ['krishna', 'arjun'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_center',
        visualFocus: 'Cosmic portrait of Lord Krishna awakening with warm golden knowing eyes',
      },
      {
        label: 'Reveal — The Offer',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'कृष्ण ने कहा — एक तरफ मेरी नारायणी सेना, दूसरी तरफ मैं अकेला बिना हथियार उठाए। छोटा होने के नाते अर्जुन ने पहले माँगा — मुझे सिर्फ आप चाहिए केशव!',
        onScreenCaption: '"मुझे सेना नहीं — सिर्फ आप चाहिए केशव!"',
        captionHighlightWords: ['आप', 'केशव'],
        characters: ['krishna', 'arjun'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_right',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'pan_frame_left',
        visualFocus: 'Arjun bowing humbly before Krishna amidst glowing golden chariot light',
      },
      {
        label: 'Twist — The Real Lesson',
        role: 'twist',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'दुर्योधन मन ही मन हँसा कि अर्जुन बेवकूफ है। पर उसे नहीं पता था — जिसके पास सही दिशा दिखाने वाला गुरु हो, वो बड़ी से बड़ी सेना को हरा देता है!',
        onScreenCaption: 'जहाँ कृष्ण हैं, वहीं जीत है!',
        captionHighlightWords: ['कृष्ण', 'जीत'],
        characters: ['krishna', 'arjun'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        visualFocus: 'Golden chariot bathed in celestial sapphire rays overlooking epic dusk sky',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'ऐसे ही शक्तिशाली महाभारत पाठों के लिए फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — महाकाव्य ज्ञान',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['krishna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Serene moonlit ocean skyline glowing behind Dwarka golden silhouettes',
      },
    ],
  },
  {
    storyKey: 'ekalavya_thumb_drona_real_reason',
    epic: 'mahabharata',
    pillar: 'mystery',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'Mahabharata, Adi Parva (Ch. 131–132)',
    title: 'द्रोणाचार्य ने एकलव्य का अंगूठा क्यों माँगा?',
    summary: 'क्या द्रोण ने सिर्फ भेदभाव से एकलव्य का अंगूठा माँगा था — या इसके पीछे एक राजनीतिक और सुरक्षा का बड़ा राज़ था?',
    characters: ['arjun', 'krishna'],
    defaultHookMood: 'question',
    defaultTheme: 'dandaka_mist',
    hooks: [
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'जिस एकलव्य ने बिना गुरु के सिर्फ मिट्टी की मूर्ति देखकर अर्जुन को पीछे छोड़ दिया... द्रोण ने उसका अंगूठा सिर्फ पक्षपात में माँगा या कोई और राज़ था?',
        onScreenText: 'एकलव्य का अंगूठा — असली वजह क्या थी?',
        highlightWords: ['असली', 'वजह'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'बहुत कम लोग जानते हैं कि एकलव्य का पिता निषादराज जरासंध का सेनापति था — और इसलिए हस्तिनापुर को सबसे बड़ा खतरा था!',
        onScreenText: 'एकलव्य जरासंध के सेनापति का बेटा था!',
        highlightWords: ['सेनापति', 'एकलव्य'],
      },
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'एक ऐसा शिष्य जिसने एक पल में अपना अंगूठा काटकर दे दिया — और फिर भी इतिहास में महान धनुर्धर कहलाया।',
        onScreenText: 'एक पल में अंगूठा काट दिया!',
        highlightWords: ['अंगूठा', 'काट'],
      },
    ],
    ctaLoopLine: 'आपकी राय क्या है — द्रोण सही थे या गलत? कमेंट करें और फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Ekalavya', '#Dronacharya', '#Arjun', '#MahabharataFacts'],
    scenes: [
      {
        label: 'Hook — Silent Archer',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'जिस एकलव्य ने बिना गुरु के सिर्फ मिट्टी की मूर्ति देखकर अर्जुन को पीछे छोड़ दिया... द्रोण ने उसका अंगूठा सिर्फ पक्षपात में माँगा या कोई और राज़ था?',
        onScreenCaption: 'एकलव्य का अंगूठा — असली सच सुनो!',
        captionHighlightWords: ['असली', 'सच'],
        characters: ['arjun'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'dandaka_mist',
        cropPreset: 'closeup_top',
        visualFocus: 'Solemn archer silhouette inside misty emerald ancient forest clearing',
      },
      {
        label: 'Setup — Seven Arrows',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'जब अर्जुन ने देखा कि एक कुत्ते का मुँह बिना चोट पहुँचाए 7 तीरों से बंद कर दिया गया है, तो अर्जुन चौंक गए — ऐसी विद्या तो मुझे भी नहीं आती!',
        onScreenCaption: 'बिना चोट दिए 7 तीरों का चमत्कार!',
        captionHighlightWords: ['7', 'तीरों'],
        characters: ['arjun'],
        shotType: 'action_midshot',
        cameraMotion: 'pan_right',
        transition: 'dissolve',
        moodTheme: 'dandaka_mist',
        cropPreset: 'closeup_center',
        visualFocus: 'Focused warrior archer drawing bowstring through shimmering golden forest mist',
      },
      {
        label: 'Reveal — Political Threat',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'व्यास महाभारत में लिखा है कि एकलव्य के पिता हिरण्यधनु दुश्मन जरासंध के सेनापति थे। द्रोण को डर था कि यह शक्ति हस्तिनापुर के खिलाफ इस्तेमाल होगी — और उनका अर्जुन को दिया वचन भी टूट जाएगा!',
        onScreenCaption: 'दुश्मन जरासंध का सेनापति था उसका पिता!',
        captionHighlightWords: ['जरासंध', 'सेनापति'],
        characters: ['arjun', 'krishna'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'pan_frame_left',
        visualFocus: 'Intense dusk lighting illuminating warrior bow and shadowy forest pillars',
      },
      {
        label: 'Twist — Still Greater',
        role: 'twist',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'गुरुदक्षिणा के बाद भी एकलव्य ने अपनी दो उंगलियों से तीर चलाना सीखा — और आगे चलकर श्री कृष्ण के हाथ से ही उसे वीरगति मिली!',
        onScreenCaption: 'अंगूठा नहीं रहा — पर हिम्मत नहीं हारी!',
        captionHighlightWords: ['हिम्मत', 'नहीं'],
        characters: ['krishna'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        visualFocus: 'Cosmic calm portrait of Lord Krishna radiating timeless justice in indigo light',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'कर्म और पक्षपात की इस कहानी पर अपनी राय कमेंट करें और फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — ग्रंथों का सच',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['arjun'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'dandaka_mist',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Misty sunrise over quiet ancient forest valley',
      },
    ],
  },
  {
    storyKey: 'gandhari_curse_krishna_dwarka_end',
    epic: 'mahabharata',
    pillar: 'secret_event',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'Mahabharata, Stri Parva (Ch. 25) & Mausala Parva',
    title: 'गांधारी के श्राप को कृष्ण ने मुस्कुराकर क्यों स्वीकार किया?',
    summary: 'युद्ध के 36 साल बाद आखिर द्वारका समुद्र में कैसे डूबी और कृष्ण के अपने कुल का अंत कैसे हुआ?',
    characters: ['krishna', 'duryodhana'],
    defaultHookMood: 'emotional',
    defaultTheme: 'lanka_obsidian',
    hooks: [
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: '100 बेटों की लाशों के बीच खड़ी माँ गांधारी ने जब कृष्ण को श्राप दिया... तो कृष्ण ने उसे रोका नहीं, मुस्कुराकर स्वीकार कर लिया!',
        onScreenText: 'गांधारी का श्राप — कृष्ण मुस्कुरा पड़े!',
        highlightWords: ['श्राप', 'मुस्कुरा'],
      },
      {
        mood: 'strange',
        label: 'Strange Hook',
        spokenLine: 'युद्ध के ठीक 36वें साल में सोने की द्वारका समुद्र में समा गई — और कोई दुश्मन नहीं, खुद यादव एक दूसरे से लड़ पड़े!',
        onScreenText: '36वें साल में डूब गई सोने की द्वारका!',
        highlightWords: ['36वें', 'डूब'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'भगवान कृष्ण चाहते तो अपना वंश बचा सकते थे... फिर उन्होंने गांधारी का श्राप क्यों पूरा होने दिया?',
        onScreenText: 'कृष्ण ने अपना वंश क्यों नहीं बचाया?',
        highlightWords: ['वंश', 'बचाया'],
      },
    ],
    ctaLoopLine: 'धर्म सबके लिए बराबर होता है — चाहे स्वयं भगवान ही क्यों न हों। फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Krishna', '#Dwarka', '#Gandhari', '#Mahabharata'],
    scenes: [
      {
        label: 'Hook — The Curse',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: '100 बेटों की लाशों के बीच खड़ी माँ गांधारी ने जब कृष्ण को श्राप दिया... तो कृष्ण ने उसे रोका नहीं, मुस्कुराकर स्वीकार कर लिया!',
        onScreenCaption: 'गांधारी का श्राप — 36 साल बाद अंत!',
        captionHighlightWords: ['36', 'अंत'],
        characters: ['krishna'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_top',
        visualFocus: 'Solemn compassionate Lord Krishna bathed in smoky crimson dusk embers',
      },
      {
        label: 'Setup — Mother Grief',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'गांधारी ने कहा — कृष्ण, तुम चाहते तो युद्ध रोक सकते थे! इसलिए जैसे मेरा कुल आपस में लड़कर खत्म हुआ, ठीक 36 साल बाद तुम्हारा यादव कुल भी खत्म हो जाएगा!',
        onScreenCaption: '"36 साल बाद तुम्हारा कुल भी खत्म होगा!"',
        captionHighlightWords: ['36', 'कुल'],
        characters: ['duryodhana', 'krishna'],
        shotType: 'duo_confrontation',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_center',
        visualFocus: 'Dark tragic battlefield haze glowing softly under storm clouds',
      },
      {
        label: 'Reveal — Krishna Accepts',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'कृष्ण शांत रहे और बोले — देवी, यह तो पहले से ही तय था। कलियुग में बढ़ते अहंकार और मदिरा से मेरा वंश किसी और के हाथ नहीं, खुद अपने ही अहंकार से टूटेगा।',
        onScreenCaption: '"मेरा वंश खुद अपने अहंकार से टूटेगा!"',
        captionHighlightWords: ['अहंकार', 'टूटेगा'],
        characters: ['krishna'],
        shotType: 'hero_portrait',
        cameraMotion: 'pull_out_reveal',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'full',
        visualFocus: 'Divine peaceful portrait of Lord Krishna glowing against midnight sapphire sea',
      },
      {
        label: 'Twist — Dwarka Submerges',
        role: 'twist',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'ठीक 36वें साल में प्रभास क्षेत्र में यादव एक दूसरे से लड़ पड़े — और जैसे ही कृष्ण ने धरती छोड़ी, पूरी सोने की द्वारका समुद्र में हमेशा के लिए समा गई!',
        onScreenCaption: 'आज भी समुद्र के नीचे है द्वारका!',
        captionHighlightWords: ['द्वारका', 'समुद्र'],
        characters: ['krishna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'pan_frame_left',
        visualFocus: 'Mystic dark ocean waves enveloping ancient golden city horizon at twilight',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'कर्म का कानून सब पर लागू होता है! फॉलो करें एमबी रहस्य ऐसे ही अनसुने रहस्यों के लिए!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — रोज़ नया रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['krishna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Serene moonlit ocean horizon fading into sacred blue silence',
      },
    ],
  },
  {
    storyKey: 'lakshman_rekha_valmiki_truth',
    epic: 'ramayana',
    pillar: 'hidden_fact',
    sourceType: 'valmiki_ramayana',
    sourceRef: 'Valmiki Ramayana (Aranya Kanda) vs Ramcharitmanas',
    title: 'क्या वाल्मीकि रामायण में लक्ष्मण रेखा थी?',
    summary: 'जो लक्ष्मण रेखा हम बचपन से टीवी पर देखते आए हैं — क्या वो सच में वाल्मीकि रामायण में लिखी है? असली सच आपको चौंका देगा!',
    characters: ['lakshman', 'sita', 'ravana'],
    defaultHookMood: 'twist',
    defaultTheme: 'dandaka_mist',
    hooks: [
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'आपको लगता है माता सीता ने लक्ष्मण रेखा पार की थी... पर असली वाल्मीकि रामायण में लक्ष्मण रेखा का कोई ज़िक्र ही नहीं है!',
        onScreenText: 'वाल्मीकि रामायण में लक्ष्मण रेखा नहीं थी?',
        highlightWords: ['लक्ष्मण', 'रेखा'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'तो फिर लक्ष्मण रेखा की कहानी कहाँ से आई? 16वीं सदी के किस ग्रंथ ने इसे अमर कर दिया?',
        onScreenText: 'लक्ष्मण रेखा कहाँ से आई?',
        highlightWords: ['कहाँ', 'आई'],
      },
      {
        mood: 'strange',
        label: 'Strange Hook',
        spokenLine: 'एक ऐसी रेखा जो सबसे ज़्यादा प्रसिद्ध है — पर सबसे प्राचीन रामायण में उसका एक श्लोक तक नहीं मिलता!',
        onScreenText: 'सबसे प्रसिद्ध रेखा — पर मूल ग्रंथ में गायब!',
        highlightWords: ['गायब', 'रेखा'],
      },
    ],
    ctaLoopLine: 'ऐसे ही प्रामाणिक वाल्मीकि तथ्य जानने के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#LakshmanRekha', '#ValmikiRamayana', '#MataSita', '#HiddenFact'],
    scenes: [
      {
        label: 'Hook — The Shocking Fact',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'आपको लगता है माता सीता ने लक्ष्मण रेखा पार की थी... पर असली वाल्मीकि रामायण में लक्ष्मण रेखा का कोई ज़िक्र ही नहीं है!',
        onScreenCaption: 'वाल्मीकि रामायण में लक्ष्मण रेखा नहीं!',
        captionHighlightWords: ['लक्ष्मण', 'रेखा'],
        characters: ['lakshman', 'sita'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'dandaka_mist',
        cropPreset: 'closeup_top',
        visualFocus: 'Misty emerald forest cottage at twilight with subtle golden glowing arc',
      },
      {
        label: 'Setup — What Valmiki Wrote',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'वाल्मीकि रामायण के अरण्य कांड में लक्ष्मण सिर्फ वन देवताओं से माता सीता की रक्षा की प्रार्थना करके दौड़ते हैं — ज़मीन पर कोई रेखा नहीं खींचते!',
        onScreenCaption: 'सिर्फ वन देवताओं से रक्षा की प्रार्थना!',
        captionHighlightWords: ['वन', 'रक्षा'],
        characters: ['lakshman'],
        shotType: 'action_midshot',
        cameraMotion: 'pan_right',
        transition: 'dissolve',
        moodTheme: 'dandaka_mist',
        cropPreset: 'closeup_center',
        visualFocus: 'Vigilant Lakshman gripping bow in deep misty emerald forest at dusk',
      },
      {
        label: 'Reveal — Where It Came From',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'लक्ष्मण रेखा का सबसे पहला प्रसिद्ध वर्णन तुलसीदास जी के रामचरितमानस के लंका कांड में मंदोदरी की ज़ुबानी और बांग्ला कृत्तिवासी रामायण में मिलता है!',
        onScreenCaption: 'रामचरितमानस और कृत्तिवासी रामायण में ज़िक्र!',
        captionHighlightWords: ['कृत्तिवासी', 'रामचरितमानस'],
        characters: ['sita', 'ravana'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'slow_push',
        transition: 'fade',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'pan_frame_left',
        visualFocus: 'Dramatic shadow of ancient golden Lanka palace arches at storm dusk',
      },
      {
        label: 'Twist — Deeper Meaning',
        role: 'twist',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'रेखा ज़मीन पर हो या न हो — असली संदेश हमेशा मर्यादा और विवेक का था, जिसे लोग आज भी याद रखते हैं!',
        onScreenCaption: 'असली संदेश था — मर्यादा और विवेक!',
        captionHighlightWords: ['मर्यादा', 'विवेक'],
        characters: ['sita', 'lakshman'],
        shotType: 'establishing_wide',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        visualFocus: 'Golden dawn rays piercing quiet misty Dandaka forest canopy',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'सही ग्रंथ और सही इतिहास के लिए फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — असली रामायण',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['ram', 'lakshman'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'dandaka_mist',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Serene sunrise mist illuminating ancient temple trees',
      },
    ],
  },
  {
    storyKey: 'shabri_ber_matang_rishi_prophecy',
    epic: 'ramayana',
    pillar: 'untold_story',
    sourceType: 'valmiki_ramayana',
    sourceRef: 'Valmiki Ramayana, Aranya Kanda (Ch. 74)',
    title: 'शबरी ने ज़िंदगी भर श्री राम का इंतज़ार क्यों किया?',
    summary: 'क्या आप जानते हैं मतंग ऋषि ने शबरी को क्या भविष्यवाणी दी थी — और वाल्मीकि रामायण में जूठे बेरों का असली सच क्या है?',
    characters: ['ram', 'lakshman'],
    defaultHookMood: 'emotional',
    defaultTheme: 'ayodhya_dawn',
    hooks: [
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'हर सुबह एक बूढ़ी भक्त आश्रम का रास्ता साफ़ करती रही... क्योंकि उसके गुरु ने कहा था — एक दिन श्री राम खुद तुम्हारे द्वार आएँगे!',
        onScreenText: 'ज़िंदगी भर का इंतज़ार — जब राम खुद आए!',
        highlightWords: ['इंतज़ार', 'राम'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'सबने जूठे बेर की कहानी सुनी है — पर वाल्मीकि रामायण में शबरी के आश्रम की एक और अद्भुत बात लिखी है!',
        onScreenText: 'शबरी के बेर का वाल्मीकि सच सुनो!',
        highlightWords: ['वाल्मीकि', 'सच'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'इतने बड़े-बड़े राजा और ऋषि छोड़कर श्री राम सबसे पहले शबरी की झोपड़ी में क्यों गए?',
        onScreenText: 'सबसे पहले शबरी के घर क्यों गए राम?',
        highlightWords: ['शबरी', 'राम'],
      },
    ],
    ctaLoopLine: 'जय श्री राम कमेंट में लिखें और भक्ति की ऐसी ही कथाओं के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Shabri', '#ShriRam', '#Ramayana', '#Bhakti'],
    scenes: [
      {
        label: 'Hook — Daily Wait',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'हर सुबह एक बूढ़ी भक्त आश्रम का रास्ता साफ़ करती रही... क्योंकि उसके गुरु ने कहा था — एक दिन श्री राम खुद तुम्हारे द्वार आएँगे!',
        onScreenCaption: 'रोज़ रास्ता साफ़ किया — एक विश्वास के साथ!',
        captionHighlightWords: ['विश्वास', 'साथ'],
        characters: ['ram'],
        shotType: 'establishing_wide',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        visualFocus: 'Warm saffron dawn light filtering onto serene forest hermitage pathway',
      },
      {
        label: 'Setup — Guru Prophecy',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'मतंग ऋषि ने देह त्यागने से पहले कहा था — शबरी, जब तक श्री राम यहाँ न आएँ, यहीं रहना। उनके दर्शन के बाद ही तुम्हें परम गति मिलेगी।',
        onScreenCaption: 'मतंग ऋषि का वादा: "राम खुद आएँगे!"',
        captionHighlightWords: ['राम', 'खुद'],
        characters: ['ram', 'lakshman'],
        shotType: 'duo_confrontation',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'dandaka_mist',
        cropPreset: 'closeup_center',
        visualFocus: 'Ram and Lakshman walking calmly through emerald sunlit Pampa lake grove',
      },
      {
        label: 'Reveal — Sweetest Offering',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'जब श्री राम आए, तो लोक-कथाओं के मुताबिक शबरी ने हर बेर चखकर सिर्फ मीठा बेर ही दिया — और राम ने प्रेम से उन्हें स्वीकार कर लिया। उनके लिए भक्ति से बड़ा कुछ नहीं था!',
        onScreenCaption: 'जूठे बेर नहीं — शुद्ध भक्ति का प्रेम!',
        captionHighlightWords: ['शुद्ध', 'भक्ति'],
        characters: ['ram'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'pull_out_reveal',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'closeup_top',
        visualFocus: 'Gentle compassionate smile of Lord Ram bathed in golden sunrise warmth',
      },
      {
        label: 'Twist — Direction to Kishkindha',
        role: 'twist',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'वाल्मीकि रामायण के मुताबिक शबरी ने ही श्री राम को किष्किंधा और सुग्रीव का रास्ता दिखाया — जहाँ से हनुमानजी की मुलाक़ात हुई!',
        onScreenCaption: 'शबरी ने ही दिया था हनुमान तक का रास्ता!',
        captionHighlightWords: ['हनुमान', 'रास्ता'],
        characters: ['ram', 'lakshman'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_right',
        transition: 'fadeblack',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'pan_frame_left',
        visualFocus: 'Golden forest clearing leading toward misty distant peaks at sunrise',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'प्रेम और श्रद्धा जात-पात नहीं देखती! जय श्री राम कमेंट करें और फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'जय श्री राम — फॉलो करें एमबी रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['ram'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Tranquil saffron sunrise glow above sacred lotus lake',
      },
    ],
  },
  {
    storyKey: 'jatayu_dasharatha_friendship_last_stand',
    epic: 'ramayana',
    pillar: 'forgotten_character',
    sourceType: 'valmiki_ramayana',
    sourceRef: 'Valmiki Ramayana, Aranya Kanda (Ch. 50–68)',
    title: 'जटायु ने अपनी जान माता सीता के लिए क्यों दी?',
    summary: 'जब पूरा जंगल खामोश था, एक बूढ़े पक्षी ने रावण का सोने का रथ तोड़ दिया — आखिर दशरथ और जटायु का क्या रिश्ता था?',
    characters: ['ram', 'sita', 'ravana'],
    defaultHookMood: 'emotional',
    defaultTheme: 'lanka_obsidian',
    hooks: [
      {
        mood: 'emotional',
        label: 'Emotional Hook',
        spokenLine: 'जटायु जानता था वो रावण से नहीं जीत सकता... फिर भी उसने आसमान में अकेले 10 सिर वाले राजा का रथ तोड़ दिया!',
        onScreenText: 'जान दे दी — पर सीता के लिए अकेला लड़ा!',
        highlightWords: ['सीता', 'अकेला'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'आखिर जटायु को वो कौन सा अधिकार मिला था जो अयोध्या के राजा दशरथ को भी नहीं मिला?',
        onScreenText: 'जो दशरथ को नहीं मिला — वो जटायु को मिला!',
        highlightWords: ['नहीं', 'जटायु'],
      },
      {
        mood: 'enthusiastic',
        label: 'Enthusiastic Hook',
        spokenLine: 'रामायण का सबसे पहला बलिदान — जिसने अकेले रावण को धरती पर गिरने पर मजबूर कर दिया था!',
        onScreenText: 'रामायण का सबसे पहला महा-योद्धा!',
        highlightWords: ['सबसे', 'पहला'],
      },
    ],
    ctaLoopLine: 'दोस्ती और वीरता के प्रतीक जटायु को नमन! फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Jatayu', '#ShriRam', '#Ramayana', '#ForgottenHero'],
    scenes: [
      {
        label: 'Hook — First Martyr',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'जटायु जानता था वो रावण से नहीं जीत सकता... फिर भी उसने आसमान में अकेले 10 सिर वाले राजा का रथ तोड़ दिया!',
        onScreenCaption: 'अकेले ही तोड़ दिया रावण का रथ!',
        captionHighlightWords: ['तोड़', 'रावण'],
        characters: ['ravana', 'sita'],
        shotType: 'action_midshot',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_top',
        visualFocus: 'Stormy volcanic twilight sky pierced by fiery golden sparks above forest',
      },
      {
        label: 'Setup — Dasharatha Friend',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'जटायु कोई आम पक्षी नहीं, राजा दशरथ के सबसे घनिष्ठ मित्र थे। जब माता सीता ने रोते हुए मदद पुकारी, तो बूढ़ा जटायु तुरंत रावण से भिड़ गया!',
        onScreenCaption: 'राजा दशरथ के सच्चे मित्र थे जटायु!',
        captionHighlightWords: ['सच्चे', 'मित्र'],
        characters: ['sita'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'dandaka_mist',
        cropPreset: 'closeup_center',
        visualFocus: 'Radiant serene Mata Sita backlit by dramatic storm clouds and golden rays',
      },
      {
        label: 'Reveal — Last Words to Ram',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'रावण ने चंद्रहास तलवार से उनके पंख काट दिए। फिर भी जटायु ने तब तक साँस रोकी जब तक श्री राम को बता न दिया कि रावण दक्षिण दिशा की तरफ गया है!',
        onScreenCaption: 'राम को बताया: "रावण दक्षिण की तरफ गया!"',
        captionHighlightWords: ['दक्षिण', 'गया'],
        characters: ['ram'],
        shotType: 'hero_portrait',
        cameraMotion: 'pull_out_reveal',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        visualFocus: 'Grieving compassionate Lord Ram kneeling in gentle golden forest light',
      },
      {
        label: 'Twist — Greater Than Father',
        role: 'twist',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'श्री राम खुद पिता दशरथ का अंतिम संस्कार नहीं कर पाए थे — पर जटायु का अंतिम संस्कार खुद उन्होंने अपनी गोद में रखकर किया!',
        onScreenCaption: 'श्री राम की गोद में मिला अंतिम संस्कार!',
        captionHighlightWords: ['गोद', 'संस्कार'],
        characters: ['ram'],
        shotType: 'divine_reveal',
        cameraMotion: 'pan_left',
        transition: 'fadeblack',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'pan_frame_left',
        visualFocus: 'Sacred warm sunrise beams shining on serene forested horizon',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'सही वक्त पर आवाज़ उठाना ही असली धर्म है! फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — रामायण के वीर',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['ram'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Peaceful golden twilight forest opening into vast sky',
      },
    ],
  },
  {
    storyKey: 'hanuman_lanka_dahan_true_reason',
    epic: 'ramayana',
    pillar: 'secret_event',
    sourceType: 'valmiki_ramayana',
    sourceRef: 'Valmiki Ramayana, Sundara Kanda (Ch. 54–55)',
    title: 'हनुमानजी ने पूरी लंका जलाई — पर 1 घर छोड़ दिया! क्यों?',
    summary: 'सोने की लंका को आग लगाने के पीछे सिर्फ गुस्सा नहीं था — जानिए हनुमानजी ने विभीषण का घर क्यों बचाया और बाद में पछताए क्यों?',
    characters: ['hanuman', 'ravana', 'vibhishan'],
    defaultHookMood: 'enthusiastic',
    defaultTheme: 'lanka_obsidian',
    hooks: [
      {
        mood: 'enthusiastic',
        label: 'Enthusiastic Hook',
        spokenLine: 'रावण ने हनुमानजी की पूँछ जलाने का आदेश दिया था... पर अगले ही घंटे पूरी सोने की लंका ही राख हो गई!',
        onScreenText: '1 चिंगारी से पूरी लंका राख!',
        highlightWords: ['पूरी', 'लंका'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'जब पूरी लंका आग में जल रही थी, तब सिर्फ एक घर बिल्कुल सुरक्षित कैसे बच गया?',
        onScreenText: 'आग में सिर्फ 1 घर कैसे बच गया?',
        highlightWords: ['1', 'घर'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'लंका जलाने के बाद खुद हनुमानजी घबरा गए थे! ऐसा क्या खयाल आया था उनके मन में?',
        onScreenText: 'लंका जलाने के बाद घबरा क्यों गए हनुमान?',
        highlightWords: ['घबरा', 'हनुमान'],
      },
    ],
    ctaLoopLine: 'जय बजरंगबली कमेंट करें और ऐसे ही सुंदर कांड रहस्यों के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Hanuman', '#LankaDahan', '#SundaraKanda', '#Ramayana'],
    scenes: [
      {
        label: 'Hook — Golden Lanka Burns',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'रावण ने हनुमानजी की पूँछ जलाने का आदेश दिया था... पर अगले ही घंटे पूरी सोने की लंका ही राख हो गई!',
        onScreenCaption: 'रावण का अहंकार — पूरी लंका जल गई!',
        captionHighlightWords: ['पूरी', 'लंका'],
        characters: ['hanuman', 'ravana'],
        shotType: 'divine_reveal',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_top',
        visualFocus: 'Colossal Lord Hanuman towering over fiery glowing golden Lanka cliffs',
      },
      {
        label: 'Setup — One Safe Home',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'हर महल पर आग की लपटें थीं, पर एक घर सुरक्षित था — विभीषण का! जहाँ श्री राम का नाम और तुलसी का पौधा लगा था।',
        onScreenCaption: 'सुरक्षित रहा सिर्फ विभीषण का घर!',
        captionHighlightWords: ['विभीषण', 'घर'],
        characters: ['vibhishan', 'hanuman'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_center',
        visualFocus: 'Contemplative noble Vibhishan lit softly by single calm diya amidst dark smoky sky',
      },
      {
        label: 'Reveal — Hanuman Fear',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'वाल्मीकि रामायण के मुताबिक आग लगाने के बाद हनुमानजी घबराकर समुद्र के पास बैठे — कहीं मेरी जल्दबाज़ी से अशोक वाटिका में माता सीता को कोई चोट तो नहीं लगी!',
        onScreenCaption: 'कहीं माता सीता को चोट तो नहीं लगी?',
        captionHighlightWords: ['माता', 'सीता'],
        characters: ['hanuman'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_left',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'full',
        visualFocus: 'Devotional protective gaze of Lord Hanuman overlooking glowing dark ocean waves',
      },
      {
        label: 'Twist — Sita Blessing',
        role: 'twist',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'तभी उन्हें खबर मिली कि अग्नि देव ने माता सीता की प्रार्थना से उन्हें एक खरोंच तक नहीं आने दी — और वो वापस श्री राम के पास जीत का संदेश लेकर उड़े!',
        onScreenCaption: 'अग्नि देव ने रखी पूरी सुरक्षा!',
        captionHighlightWords: ['पूरी', 'सुरक्षा'],
        characters: ['hanuman'],
        shotType: 'action_midshot',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'pan_frame_left',
        visualFocus: 'Radiant golden Lord Hanuman rising triumphantly toward bright morning clouds',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'जहाँ राम नाम है वहाँ आग भी शीतल है! जय बजरंगबली — फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'जय बजरंगबली — फॉलो करें एमबी रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['hanuman'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Dramatic glowing horizon over ocean separating dark Lanka from dawn light',
      },
    ],
  },
  {
    storyKey: 'ram_setu_nal_neel_curse_boon',
    epic: 'ramayana',
    pillar: 'mystery',
    sourceType: 'valmiki_ramayana',
    sourceRef: 'Valmiki Ramayana, Yuddha Kanda (Ch. 22)',
    title: 'राम सेतु के पत्थर पानी पर कैसे तैरे?',
    summary: 'सिर्फ "श्री राम" लिखने से नहीं — वाल्मीकि रामायण में राम सेतु बनाने वाले 2 महान शिल्पकारों नल और नील का असली राज़ जानिए!',
    characters: ['ram', 'hanuman', 'lakshman'],
    defaultHookMood: 'question',
    defaultTheme: 'dandaka_mist',
    hooks: [
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'क्या राम सेतु के पत्थर सिर्फ नाम लिखने से तैर गए थे... या इसके पीछे 2 प्राचीन शिल्पकारों का अद्भुत विज्ञान और वरदान था?',
        onScreenText: 'राम सेतु के पत्थर कैसे तैरे?',
        highlightWords: ['कैसे', 'तैरे'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'वाल्मीकि रामायण के मुताबिक राम सेतु सिर्फ 5 दिन में तैयार हुआ था — और उसके मुख्य शिल्पकार थे विश्वकर्मा के बेटे नल!',
        onScreenText: 'सिर्फ 5 दिन में बना राम सेतु!',
        highlightWords: ['5', 'दिन'],
      },
      {
        mood: 'enthusiastic',
        label: 'Enthusiastic Hook',
        spokenLine: 'जब समुद्र ने रास्ता नहीं दिया तो श्री राम ने अपना ब्रह्मास्त्र चढ़ाया — और समुद्र देव खुद हाथ जोड़कर आए!',
        onScreenText: 'जब समुद्र देव खुद माफ़ी माँगने आए!',
        highlightWords: ['समुद्र', 'देव'],
      },
    ],
    ctaLoopLine: 'जय श्री राम कमेंट करें और ऐसे ही प्राचीन विज्ञान तथ्यों के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#RamSetu', '#ShriRam', '#Hanuman', '#ValmikiRamayana'],
    scenes: [
      {
        label: 'Hook — Floating Stones',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'क्या राम सेतु के पत्थर सिर्फ नाम लिखने से तैर गए थे... या इसके पीछे 2 प्राचीन शिल्पकारों का अद्भुत विज्ञान और वरदान था?',
        onScreenCaption: 'राम सेतु के पत्थर — असली विज्ञान क्या था?',
        captionHighlightWords: ['असली', 'विज्ञान'],
        characters: ['ram', 'hanuman'],
        shotType: 'establishing_wide',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'dandaka_mist',
        cropPreset: 'full',
        visualFocus: 'Epic ocean mist horizon with Lord Ram standing calmly near stone bridge shore',
      },
      {
        label: 'Setup — 3 Days Waiting',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: '3 दिन तक श्री राम ने समुद्र से विनती की। जब रास्ता नहीं मिला तो उन्होंने धनुष पर अग्नि-बाण चढ़ाया — तभी समुद्र देव प्रकट होकर बोले: मुझ पर सेतु बनाइए!',
        onScreenCaption: '3 दिन विनती के बाद — राम का अग्नि-बाण!',
        captionHighlightWords: ['3', 'अग्नि-बाण'],
        characters: ['ram', 'lakshman'],
        shotType: 'action_midshot',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'closeup_center',
        visualFocus: 'Noble Lord Ram gripping glowing Kodanda bow beside golden waves at sunrise',
      },
      {
        label: 'Reveal — Nal the Architect',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'समुद्र देव ने बताया कि वानर सेना में विश्वकर्मा के पुत्र नल को वरदान है — उसके हाथों से रखी हर चीज़ पानी पर टिक जाएगी!',
        onScreenCaption: 'मुख्य शिल्पकार नल — विश्वकर्मा के पुत्र!',
        captionHighlightWords: ['नल', 'विश्वकर्मा'],
        characters: ['hanuman'],
        shotType: 'hero_portrait',
        cameraMotion: 'pan_right',
        transition: 'fade',
        moodTheme: 'lanka_obsidian',
        cropPreset: 'closeup_top',
        visualFocus: 'Powerful Hanuman guiding floating ocean rocks amidst rising spray and dawn rays',
      },
      {
        label: 'Twist — 5 Days Miracle',
        role: 'twist',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'पहले दिन 14 योजन, दूसरे दिन 20 योजन... और सिर्फ 5 दिन में 100 योजन लंबा राम सेतु तैयार हो गया!',
        onScreenCaption: 'सिर्फ 5 दिन में 100 योजन का सेतु!',
        captionHighlightWords: ['5', '100'],
        characters: ['ram', 'hanuman'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        visualFocus: 'Golden sunrise beaming across calm ancient ocean path toward misty island',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'विश्वास और कला मिलकर असंभव को संभव बनाते हैं! फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'जय श्री राम — फॉलो करें एमबी रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['ram'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'dandaka_mist',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Tranquil emerald-gold ocean dawn shimmering softly',
      },
    ],
  },
  {
    storyKey: 'sita_swayamvar_shiva_bow_secret',
    epic: 'ramayana',
    pillar: 'hidden_fact',
    sourceType: 'valmiki_ramayana',
    sourceRef: 'Valmiki Ramayana, Bala Kanda (Ch. 67–75)',
    title: 'श्री राम ने शिव धनुष क्यों तोड़ा — सिर्फ सीता के लिए नहीं!',
    summary: 'शिवजी का पिनाक धनुष इतना भारी था कि 1000 योद्धा उसे हिला नहीं सके — फिर उसके टूटने पर परशुराम इतने क्रोधित क्यों हुए?',
    characters: ['ram', 'sita', 'lakshman'],
    defaultHookMood: 'enthusiastic',
    defaultTheme: 'ayodhya_dawn',
    hooks: [
      {
        mood: 'enthusiastic',
        label: 'Enthusiastic Hook',
        spokenLine: 'जिस शिव धनुष को रावण तक हिला नहीं सका... श्री राम ने उसे सिर्फ एक फूल की तरह उठाकर दो टुकड़े कर दिए!',
        onScreenText: 'रावण से नहीं हिला — राम ने तोड़ दिया!',
        highlightWords: ['नहीं', 'राम'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'पर क्या आपको पता है पिनाक धनुष के दो टुकड़े होते ही उसकी आवाज़ सुनकर परशुराम भागे-भागे क्यों आए?',
        onScreenText: 'धनुष टूटने पर परशुराम क्यों भड़के?',
        highlightWords: ['परशुराम', 'भड़के'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'धनुष टूटने के बाद असली परीक्षा शादी नहीं थी — श्री राम की असली परीक्षा परशुराम के विष्णु धनुष ने ली थी!',
        onScreenText: 'असली परीक्षा विष्णु धनुष ने ली!',
        highlightWords: ['विष्णु', 'धनुष'],
      },
    ],
    ctaLoopLine: 'जय श्री राम कमेंट करें और ऐसे ही अद्भुत रामायण रहस्यों के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#ShriRam', '#SitaSwayamvar', '#Parashuram', '#Ramayana'],
    scenes: [
      {
        label: 'Hook — Breaking Pinaka',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'जिस शिव धनुष को रावण तक हिला नहीं सका... श्री राम ने उसे सिर्फ एक फूल की तरह उठाकर दो टुकड़े कर दिए!',
        onScreenCaption: 'अकेले ही तोड़ दिया शिवजी का पिनाक!',
        captionHighlightWords: ['तोड़', 'पिनाक'],
        characters: ['ram'],
        shotType: 'hero_portrait',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'closeup_top',
        visualFocus: 'Serene youthful Lord Ram lifting radiant glowing celestial bow in golden light',
      },
      {
        label: 'Setup — Two Equal Bows',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'विश्वकर्मा ने दो दिव्य धनुष बनाए थे — एक शिवजी का पिनाक और एक विष्णु जी का शारंग। दोनों का मुक़ाबला आज तक अधूरा था!',
        onScreenCaption: 'दो दिव्य धनुष — पिनाक और शारंग!',
        captionHighlightWords: ['पिनाक', 'शारंग'],
        characters: ['ram', 'sita'],
        shotType: 'artifact_detail',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'kailash_silver',
        cropPreset: 'detail_zoom',
        visualFocus: 'Glowing cosmic energy cracking along ancient carved gold sacred bow',
      },
      {
        label: 'Reveal — Parashuram Arrives',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'जैसे ही पिनाक टूटा, परशुराम क्रोध में आए और विष्णु का शारंग धनुष राम को देकर बोले — अगर तुम असली योद्धा हो, तो इस पर तीर चढ़ाकर दिखाओ!',
        onScreenCaption: 'परशुराम की चुनौती: "शारंग उठाकर दिखाओ!"',
        captionHighlightWords: ['शारंग', 'चुनौती'],
        characters: ['ram', 'lakshman'],
        shotType: 'duo_confrontation',
        cameraMotion: 'pan_right',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_center',
        visualFocus: 'Lord Ram calm fearless posture facing storm of sparks with resolute eyes',
      },
      {
        label: 'Twist — The Avatar Recognized',
        role: 'twist',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'जैसे ही श्री राम ने बिना किसी मेहनत शारंग पर प्रत्यंचा चढ़ाई, परशुराम की सारी शक्ति उनमें समा गई — वो समझ गए कि ये स्वयं विष्णु हैं!',
        onScreenCaption: 'तभी पहचाना — ये स्वयं विष्णु हैं!',
        captionHighlightWords: ['विष्णु', 'पहचाना'],
        characters: ['ram'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'full',
        visualFocus: 'Divine golden aura blazing behind serene Lord Ram beneath dawn sky',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'जय श्री राम कमेंट करें और रोज़ नए महाकाव्य रहस्यों के लिए फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'जय श्री राम — फॉलो करें एमबी रहस्य',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['ram', 'sita'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Golden palace dawn mist radiating peaceful divine light',
      },
    ],
  },
  {
    storyKey: 'parashuram_ram_to_karna_curse_link',
    epic: 'connection',
    pillar: 'surprising_connection',
    sourceType: 'vyasa_mahabharata',
    sourceRef: 'Valmiki Ramayana & Mahabharata (Shanti Parva)',
    title: 'परशुराम: एक ही गुरु जो राम से भी मिले और कर्ण के गुरु भी बने!',
    summary: 'त्रेता युग में श्री राम से हार मानने वाले परशुराम ने द्वापर युग में कर्ण को सबसे दर्दनाक श्राप क्यों दिया?',
    characters: ['karna', 'ram', 'arjun'],
    defaultHookMood: 'connection',
    defaultTheme: 'kailash_silver',
    hooks: [
      {
        mood: 'connection',
        label: 'Epic Connection',
        spokenLine: 'एक ऐसा चिरंजीवी गुरु जिसने रामायण में श्री राम की परीक्षा ली... और हज़ारों साल बाद महाभारत में कर्ण को श्राप दे दिया!',
        onScreenText: 'रामायण और महाभारत का एक गुरु!',
        highlightWords: ['एक', 'गुरु'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'बिच्छू के दर्द में खून बहने पर भी कर्ण हिला क्यों नहीं — और परशुराम को गुस्सा क्यों आ गया?',
        onScreenText: 'दर्द सहता रहा कर्ण — फिर भी श्राप क्यों?',
        highlightWords: ['कर्ण', 'श्राप'],
      },
      {
        mood: 'twist',
        label: 'Plot Twist Hook',
        spokenLine: 'अगर परशुराम ने कर्ण को श्राप न दिया होता, तो शायद कुरुक्षेत्र के 17वें दिन अर्जुन का बचना मुश्किल था!',
        onScreenText: 'उस श्राप ने बचा ली अर्जुन की जान!',
        highlightWords: ['अर्जुन', 'श्राप'],
      },
    ],
    ctaLoopLine: 'त्रेता और द्वापर के ऐसे ही गहरे संबंधों के लिए फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#Parashuram', '#Karna', '#ShriRam', '#EpicConnection'],
    scenes: [
      {
        label: 'Hook — One Immortal Guru',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'एक ऐसा चिरंजीवी गुरु जिसने रामायण में श्री राम की परीक्षा ली... और हज़ारों साल बाद महाभारत में कर्ण को श्राप दे दिया!',
        onScreenCaption: '1 गुरु — दोनों युगों का सबसे बड़ा संबंध!',
        captionHighlightWords: ['युगों', 'संबंध'],
        characters: ['ram', 'karna'],
        shotType: 'duo_confrontation',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'kailash_silver',
        cropPreset: 'closeup_top',
        visualFocus: 'Mystic Himalayan silver mist linking blazing Ram dawn and golden Karna dusk',
      },
      {
        label: 'Setup — Treta Yug Test',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'त्रेता युग में परशुराम ने श्री राम को पहचानकर तपस्या का रास्ता चुना। पर उन्होंने एक शपथ ली — अब वो सिर्फ ब्राह्मण को ही अस्त्रों की विद्या देंगे!',
        onScreenCaption: 'शपथ: अब सिर्फ ब्राह्मण को मिलेगी विद्या!',
        captionHighlightWords: ['ब्राह्मण', 'विद्या'],
        characters: ['ram'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'ayodhya_dawn',
        cropPreset: 'closeup_center',
        visualFocus: 'Serene Lord Ram bathed in golden saffron sunrise light',
      },
      {
        label: 'Reveal — Karna Sacrifice & Curse',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'द्वापर युग में कर्ण उनके पास गए। एक दिन एक कीड़े ने कर्ण की जाँघ काट दी, खून बह गया — पर गुरु की नींद न टूटे इसलिए कर्ण हिला नहीं! परशुराम समझ गए यह सहनशीलता सिर्फ क्षत्रिय में होती है!',
        onScreenCaption: 'दर्द सहता रहा — फिर भी मिला श्राप!',
        captionHighlightWords: ['श्राप', 'दर्द'],
        characters: ['karna'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'pan_left',
        transition: 'fade',
        moodTheme: 'kurukshetra_ember',
        cropPreset: 'closeup_top',
        visualFocus: 'Noble Karna enduring quiet sorrowful pain backlit by blazing amber dusk',
      },
      {
        label: 'Twist — The 17th Day',
        role: 'twist',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'परशुराम ने श्राप दिया — जब सबसे ज़्यादा ज़रूरत होगी, तू ब्रह्मास्त्र का मंत्र भूल जाएगा! और ठीक 17वें दिन अर्जुन के सामने वही हुआ!',
        onScreenCaption: '17वें दिन अर्जुन के सामने भूल गया मंत्र!',
        captionHighlightWords: ['17वें', 'भूल'],
        characters: ['karna', 'arjun'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'kailash_silver',
        cropPreset: 'full',
        visualFocus: 'Fiery Kurukshetra clash between golden Karna chariot and Arjun silhouette',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'एक ही गुरु ने दोनों युगों का इतिहास मोड़ दिया! फॉलो करें एमबी रहस्य!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — महाकाव्य संबंध',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['karna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'kailash_silver',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Wide twilight mountain horizon bridging glowing orange and indigo sky',
      },
    ],
  },
  {
    storyKey: 'bali_karma_krishna_jara_hunter_link',
    epic: 'connection',
    pillar: 'surprising_connection',
    sourceType: 'puranic',
    sourceRef: 'Puranic Tradition & Mahabharata (Mausala Parva)',
    title: 'त्रेता युग के 1 बाण का हिसाब... द्वापर युग में कृष्ण ने कैसे चुकाया?',
    summary: 'क्या आपको पता है कि जिस शिकारी जरा के तीर से श्री कृष्ण ने धरती छोड़ी, वो पिछले जन्म में कौन था?',
    characters: ['krishna', 'ram'],
    defaultHookMood: 'connection',
    defaultTheme: 'dwarka_sapphire',
    hooks: [
      {
        mood: 'connection',
        label: 'Epic Connection',
        spokenLine: 'त्रेता युग में श्री राम ने पेड़ के पीछे से बालि को बाण मारा था... और हज़ारों साल बाद द्वापर युग में खुद कृष्ण को उसी कर्म का हिसाब देना पड़ा!',
        onScreenText: 'रामायण के 1 बाण का हिसाब महाभारत में!',
        highlightWords: ['बाण', 'हिसाब'],
      },
      {
        mood: 'strange',
        label: 'Strange Hook',
        spokenLine: 'एक आम शिकारी के सिर्फ एक तीर ने स्वयं भगवान कृष्ण के अवतार का समय समाप्त कर दिया — पर वो शिकारी आखिर था कौन?',
        onScreenText: 'वो शिकारी जरा पिछले जन्म में कौन था?',
        highlightWords: ['जरा', 'कौन'],
      },
      {
        mood: 'question',
        label: 'Question Hook',
        spokenLine: 'जरा का तीर लगने के बाद कृष्ण रोए नहीं — उन्होंने शिकारी को गले लगाया और उसे सीधा शांति क्यों दी?',
        onScreenText: 'शिकारी को सज़ा नहीं — गले क्यों लगाया?',
        highlightWords: ['सज़ा', 'गले'],
      },
    ],
    ctaLoopLine: 'कर्म कभी किसी को नहीं छोड़ता — न मनुष्य न भगवान! फॉलो करें एमबी रहस्य!',
    hashtags: ['#MBRahasya', '#ShriRam', '#Krishna', '#Vali', '#Karma'],
    scenes: [
      {
        label: 'Hook — Karma Across Yugas',
        role: 'hook',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'त्रेता युग में श्री राम ने पेड़ के पीछे से बालि को बाण मारा था... और हज़ारों साल बाद द्वापर युग में खुद कृष्ण को उसी कर्म का हिसाब देना पड़ा!',
        onScreenCaption: 'त्रेता का कर्म — द्वापर में पूरा!',
        captionHighlightWords: ['त्रेता', 'द्वापर'],
        characters: ['ram', 'krishna'],
        shotType: 'duo_confrontation',
        cameraMotion: 'zoom_in_punch',
        transition: 'fadeblack',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_top',
        visualFocus: 'Mystic cosmic bridge glowing between saffron Lord Ram and sapphire Lord Krishna',
      },
      {
        label: 'Setup — Vali in Treta',
        role: 'setup',
        hookShift: false,
        durationSec: 10,
        narrationLine: 'रामायण में जब श्री राम ने पेड़ के पीछे छुपकर बालि का वध किया, तो बालि ने पूछा — प्रभु, आपने सामने आकर युद्ध क्यों नहीं किया?',
        onScreenCaption: 'बालि का सवाल: "छुपकर बाण क्यों मारा?"',
        captionHighlightWords: ['क्यों', 'बाण'],
        characters: ['ram'],
        shotType: 'hero_portrait',
        cameraMotion: 'slow_push',
        transition: 'dissolve',
        moodTheme: 'dandaka_mist',
        cropPreset: 'closeup_center',
        visualFocus: 'Serene dignified Lord Ram standing amidst quiet misty forest trees',
      },
      {
        label: 'Reveal — Jara the Hunter',
        role: 'reveal',
        hookShift: true,
        durationSec: 10,
        narrationLine: 'पौराणिक कथाओं के मुताबिक अगले युग में वही बालि शिकारी जरा बना! प्रभास के जंगल में उसने पेड़ के नीचे विश्राम करते श्री कृष्ण के पैर को हिरण समझकर छुपकर तीर चला दिया!',
        onScreenCaption: 'अगले युग में बालि बना शिकारी जरा!',
        captionHighlightWords: ['शिकारी', 'जरा'],
        characters: ['krishna'],
        shotType: 'dramatic_closeup',
        cameraMotion: 'pan_left',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'closeup_top',
        visualFocus: 'Peaceful twilight forest clearing where Lord Krishna rests beneath sacred tree',
      },
      {
        label: 'Twist — Karma Complete',
        role: 'twist',
        hookShift: true,
        durationSec: 9,
        narrationLine: 'जब जरा रोकर माफ़ी माँगने लगा, कृष्ण मुस्कुराकर बोले — डरो मत, मैंने जो वचन तुम्हें त्रेता में दिया था, आज वो पूरा हो गया!',
        onScreenCaption: '"आज त्रेता का वचन पूरा हुआ!"',
        captionHighlightWords: ['त्रेता', 'वचन'],
        characters: ['krishna', 'ram'],
        shotType: 'divine_reveal',
        cameraMotion: 'pull_out_reveal',
        transition: 'fadeblack',
        moodTheme: 'kailash_silver',
        cropPreset: 'full',
        visualFocus: 'Radiant divine golden-blue aura rising calmly into starry night sky',
      },
      {
        label: 'CTA',
        role: 'cta',
        hookShift: false,
        durationSec: 7,
        narrationLine: 'भगवान ने खुद कर्म के नियम का सम्मान किया! फॉलो करें एमबी रहस्य ऐसे ही ब्रह्मांडीय संबंधों के लिए!',
        onScreenCaption: 'फॉलो करें एमबी रहस्य — महाकाव्य संबंध',
        captionHighlightWords: ['एमबी', 'रहस्य'],
        characters: ['krishna'],
        shotType: 'establishing_wide',
        cameraMotion: 'drift_up',
        transition: 'fade',
        moodTheme: 'dwarka_sapphire',
        cropPreset: 'pan_frame_right',
        visualFocus: 'Tranquil glowing night horizon over sacred temple grove',
      },
    ],
  },
  ...MB_MH_1A_STORIES,
  ...MB_MH_1B_STORIES,
  ...MB_MH_1C_STORIES,
  ...MB_MH_2A_STORIES,
  ...MB_MH_2B_STORIES,
  ...MB_RM_1A_STORIES,
  ...MB_RM_1B_STORIES,
  ...MB_RM_2A_STORIES,
  ...MB_RM_CONN_2B_STORIES,
  ...MB_V2_MH_1_STORIES,
  ...MB_V2_MH_2_STORIES,
  ...MB_V2_MH_3_STORIES,
  ...MB_V2_MH_4_STORIES,
  ...MB_V2_MH_5_STORIES,
  ...MB_V2_RM_1_STORIES,
  ...MB_V2_RM_2_STORIES,
  ...MB_V2_RM_3_STORIES,
  ...MB_V2_CONN_1_STORIES,
  ...MB_V2_CONN_2_STORIES,
  ...PHASE4_STORIES,
];

const BUILTIN_MATCH_ASSETS = BUILTIN_ASSET_SPECS.map((spec, idx) => ({
  id: idx + 1,
  assetKey: spec.assetKey,
  title: spec.title,
  epic: spec.epic,
  characters: spec.characters,
  moodTags: spec.moodTags,
  shotType: spec.shotType,
  source: 'builtin' as const,
  mimeType: 'image/jpeg',
  width: 768,
  height: 1376,
  imageUrl: '',
  createdAt: '',
}));

/**
 * Deterministic Zero-AI normalization applied to every curated seed story:
 * - Unions all scene.characters into story.characters (0 missing_story_character errors)
 * - Syncs scene[0].narrationLine to defaultHook.spokenLine (0 hook_scene0_mismatch errors)
 * - Pins a real valid imageAssetKey from BUILTIN_ASSET_SPECS on any unpinned scene
 */
const BUILTIN_MATCH_ASSET_MAP = new Map(BUILTIN_MATCH_ASSETS.map((a) => [a.assetKey, a]));

const SEMANTIC_CHAR_HINDI_PATTERNS: Array<{ id: string; epic: MBEpic; re: RegExp }> = [
  { id: 'vyasa', epic: 'mahabharata', re: /(?<!\p{L})(वेद\s*व्यास|वेदव्यास|व्यास\s*जी|महर्षि\s*व्यास|कृष्ण\s*द्वैपायन|व्यास)(?!\p{L})/iu },
  { id: 'valmiki', epic: 'ramayana', re: /(?<!\p{L})(वाल्मीकि|आदिकवि)(?!\p{L})/iu },
  { id: 'vasishtha', epic: 'ramayana', re: /(?<!\p{L})(वशिष्ठ|वसिष्ठ)(?!\p{L})/iu },
  { id: 'vishwamitra', epic: 'ramayana', re: /(?<!\p{L})(विश्वामित्र)(?!\p{L})/iu },
  { id: 'agastya', epic: 'connection', re: /(?<!\p{L})(अगस्त्य)(?!\p{L})/iu },
  { id: 'parashuram', epic: 'connection', re: /(?<!\p{L})(परशुराम|भार्गव)(?!\p{L})/iu },
  { id: 'balarama', epic: 'mahabharata', re: /(?<!\p{L})(बलराम|हलधर)(?!\p{L})/iu },
  { id: 'ashwini', epic: 'mahabharata', re: /(?<!\p{L})(अश्विनी\s*कुमार)(?!\p{L})/iu },
  { id: 'ram', epic: 'ramayana', re: /(?<!\p{L})(श्री\s*राम|राम\s*जी|प्रभु\s*राम|राघव|रघुनंदन|राम)(?!\p{L})/iu },
  { id: 'sita', epic: 'ramayana', re: /(?<!\p{L})(सीता|जानकी|वैदेही|मैथिली|जनकनंदिनी)(?!\p{L})/iu },
  { id: 'lakshman', epic: 'ramayana', re: /(?<!\p{L})(लक्ष्मण|सुमित्रानंदन)(?!\p{L})/iu },
  { id: 'hanuman', epic: 'connection', re: /(?<!\p{L})(हनुमान|बजरंगबली|पवनपुत्र|मारुति|अंजनीपुत्र)(?!\p{L})/iu },
  { id: 'ravana', epic: 'ramayana', re: /(?<!\p{L})(रावण|दशानन|लंकेश|लंकपति)(?!\p{L})/iu },
  { id: 'vibhishan', epic: 'ramayana', re: /(?<!\p{L})(विभीषण)(?!\p{L})/iu },
  { id: 'kumbhakarna', epic: 'ramayana', re: /(?<!\p{L})(कुंभकर्ण|कुम्भकर्ण)(?!\p{L})/iu },
  { id: 'indrajit', epic: 'ramayana', re: /(?<!\p{L})(इंद्रजीत|मेघनाद|मेघनाथ)(?!\p{L})/iu },
  { id: 'sugriva', epic: 'ramayana', re: /(?<!\p{L})(सुग्रीव)(?!\p{L})/iu },
  { id: 'bali', epic: 'ramayana', re: /(?<!\p{L})(बालि|बाली)(?!\p{L})/iu },
  { id: 'angada', epic: 'ramayana', re: /(?<!\p{L})(अंगद)(?!\p{L})/iu },
  { id: 'jambavan', epic: 'ramayana', re: /(?<!\p{L})(जाम्बवान|जांबवान)(?!\p{L})/iu },
  { id: 'bharata', epic: 'ramayana', re: /(?<!\p{L})(भरत|नंदीग्राम|पादुका)(?!\p{L})/iu },
  { id: 'shatrughna', epic: 'ramayana', re: /(?<!\p{L})(शत्रुघ्न)(?!\p{L})/iu },
  { id: 'dasharatha', epic: 'ramayana', re: /(?<!\p{L})(दशरथ)(?!\p{L})/iu },
  { id: 'kaushalya', epic: 'ramayana', re: /(?<!\p{L})(कौशल्या)(?!\p{L})/iu },
  { id: 'kaikeyi', epic: 'ramayana', re: /(?<!\p{L})(कैकेयी|कैकेई)(?!\p{L})/iu },
  { id: 'sumitra', epic: 'ramayana', re: /(?<!\p{L})(सुमित्रा)(?!\p{L})/iu },
  { id: 'sumantra', epic: 'ramayana', re: /(?<!\p{L})(सुमंत्र)(?!\p{L})/iu },
  { id: 'manthara', epic: 'ramayana', re: /(?<!\p{L})(मंथरा)(?!\p{L})/iu },
  { id: 'guha', epic: 'ramayana', re: /(?<!\p{L})(गुह|निषादराज)(?!\p{L})/iu },
  { id: 'urmila', epic: 'ramayana', re: /(?<!\p{L})(उर्मिला)(?!\p{L})/iu },
  { id: 'shabri', epic: 'ramayana', re: /(?<!\p{L})(शबरी)(?!\p{L})/iu },
  { id: 'jatayu', epic: 'ramayana', re: /(?<!\p{L})(जटायु)(?!\p{L})/iu },
  { id: 'sampati', epic: 'ramayana', re: /(?<!\p{L})(संपाति|सम्पाति)(?!\p{L})/iu },
  { id: 'janaka', epic: 'ramayana', re: /(?<!\p{L})(जनक)(?!\p{L})/iu },
  { id: 'mandodari', epic: 'ramayana', re: /(?<!\p{L})(मंदोदरी)(?!\p{L})/iu },
  { id: 'maricha', epic: 'ramayana', re: /(?<!\p{L})(मारीच)(?!\p{L})/iu },
  { id: 'surpanakha', epic: 'ramayana', re: /(?<!\p{L})(शूर्पणखा)(?!\p{L})/iu },
  { id: 'tadaka', epic: 'ramayana', re: /(?<!\p{L})(ताड़का|ताडका)(?!\p{L})/iu },
  { id: 'kabandha', epic: 'ramayana', re: /(?<!\p{L})(कबंध)(?!\p{L})/iu },
  { id: 'trijata', epic: 'ramayana', re: /(?<!\p{L})(त्रिजटा)(?!\p{L})/iu },
  { id: 'lav_kush', epic: 'ramayana', re: /(?<!\p{L})(लव\s*कुश|लव|कुश)(?!\p{L})/iu },
  { id: 'tara', epic: 'ramayana', re: /(?<!\p{L})(तारा)(?!\p{L})/iu },
  { id: 'krishna', epic: 'mahabharata', re: /(?<!\p{L})(श्री\s*कृष्ण|कृष्ण|माधव|वासुदेव|कान्हा|गोविंद)(?!\p{L})/iu },
  { id: 'arjun', epic: 'mahabharata', re: /(?<!\p{L})(अर्जुन|पार्थ|गांडीव)(?!\p{L})/iu },
  { id: 'karna', epic: 'mahabharata', re: /(?<!\p{L})(कर्ण|राधेय|अंगराज|सूर्यपुत्र)(?!\p{L})/iu },
  { id: 'bhishma', epic: 'mahabharata', re: /(?<!\p{L})(भीष्म|पितामह|देवव्रत)(?!\p{L})/iu },
  { id: 'yudhishthira', epic: 'mahabharata', re: /(?<!\p{L})(युधिष्ठिर)(?!\p{L})/iu },
  { id: 'bhima', epic: 'mahabharata', re: /(?<!\p{L})(भीम|भीमसेन)(?!\p{L})/iu },
  { id: 'nakula', epic: 'mahabharata', re: /(?<!\p{L})(नकुल)(?!\p{L})/iu },
  { id: 'sahadeva', epic: 'mahabharata', re: /(?<!\p{L})(सहदेव)(?!\p{L})/iu },
  { id: 'duryodhana', epic: 'mahabharata', re: /(?<!\p{L})(दुर्योधन)(?!\p{L})/iu },
  { id: 'duhsasana', epic: 'mahabharata', re: /(?<!\p{L})(दुःशासन|दुशासन)(?!\p{L})/iu },
  { id: 'shakuni', epic: 'mahabharata', re: /(?<!\p{L})(शकुनि)(?!\p{L})/iu },
  { id: 'drona', epic: 'mahabharata', re: /(?<!\p{L})(द्रोणाचार्य|द्रोण)(?!\p{L})/iu },
  { id: 'kripacharya', epic: 'mahabharata', re: /(?<!\p{L})(कृपाचार्य)(?!\p{L})/iu },
  { id: 'ekalavya', epic: 'mahabharata', re: /(?<!\p{L})(एकलव्य)(?!\p{L})/iu },
  { id: 'abhimanyu', epic: 'mahabharata', re: /(?<!\p{L})(अभिमन्यु)(?!\p{L})/iu },
  { id: 'ashwatthama', epic: 'mahabharata', re: /(?<!\p{L})(अश्वत्थामा)(?!\p{L})/iu },
  { id: 'ghatotkacha', epic: 'mahabharata', re: /(?<!\p{L})(घटोत्कच)(?!\p{L})/iu },
  { id: 'hidimba', epic: 'mahabharata', re: /(?<!\p{L})(हिडिम्बा|हिडिंबा)(?!\p{L})/iu },
  { id: 'barbarika', epic: 'mahabharata', re: /(?<!\p{L})(बर्बरीक|खाटू\s*श्याम)(?!\p{L})/iu },
  { id: 'draupadi', epic: 'mahabharata', re: /(?<!\p{L})(द्रौपदी|पांचाली|याज्ञसेनी)(?!\p{L})/iu },
  { id: 'kunti', epic: 'mahabharata', re: /(?<!\p{L})(कुंती|पृथा)(?!\p{L})/iu },
  { id: 'gandhari', epic: 'mahabharata', re: /(?<!\p{L})(गांधारी)(?!\p{L})/iu },
  { id: 'dhritarashtra', epic: 'mahabharata', re: /(?<!\p{L})(धृतराष्ट्र)(?!\p{L})/iu },
  { id: 'vidura', epic: 'mahabharata', re: /(?<!\p{L})(विदुर)(?!\p{L})/iu },
  { id: 'vikarna', epic: 'mahabharata', re: /(?<!\p{L})(विकर्ण)(?!\p{L})/iu },
  { id: 'yuyutsu', epic: 'mahabharata', re: /(?<!\p{L})(युयुत्सु)(?!\p{L})/iu },
  { id: 'pandu', epic: 'mahabharata', re: /(?<!\p{L})(पांडु)(?!\p{L})/iu },
  { id: 'shantanu', epic: 'mahabharata', re: /(?<!\p{L})(शांतनु)(?!\p{L})/iu },
  { id: 'satyavati', epic: 'mahabharata', re: /(?<!\p{L})(सत्यवती)(?!\p{L})/iu },
  { id: 'amba', epic: 'mahabharata', re: /(?<!\p{L})(अंबा|अम्बा)(?!\p{L})/iu },
  { id: 'shikhandi', epic: 'mahabharata', re: /(?<!\p{L})(शिखंडी)(?!\p{L})/iu },
  { id: 'parikshit', epic: 'mahabharata', re: /(?<!\p{L})(परीक्षित)(?!\p{L})/iu },
  { id: 'janamejaya', epic: 'mahabharata', re: /(?<!\p{L})(जनमेजय)(?!\p{L})/iu },
  { id: 'shishupala', epic: 'mahabharata', re: /(?<!\p{L})(शिशुपाल)(?!\p{L})/iu },
  { id: 'jayadratha', epic: 'mahabharata', re: /(?<!\p{L})(जयद्रथ)(?!\p{L})/iu },
  { id: 'jarasandha', epic: 'mahabharata', re: /(?<!\p{L})(जरासंध)(?!\p{L})/iu },
  { id: 'kamsa', epic: 'mahabharata', re: /(?<!\p{L})(कंस)(?!\p{L})/iu },
  { id: 'radha', epic: 'mahabharata', re: /(?<!\p{L})(राधा)(?!\p{L})/iu },
  { id: 'rukmini', epic: 'mahabharata', re: /(?<!\p{L})(रुक्मिणी)(?!\p{L})/iu },
  { id: 'subhadra', epic: 'mahabharata', re: /(?<!\p{L})(सुभद्रा)(?!\p{L})/iu },
  { id: 'sanjaya', epic: 'mahabharata', re: /(?<!\p{L})(संजय)(?!\p{L})/iu },
  { id: 'shalya', epic: 'mahabharata', re: /(?<!\p{L})(शल्य)(?!\p{L})/iu },
  { id: 'satyaki', epic: 'mahabharata', re: /(?<!\p{L})(सात्यकि)(?!\p{L})/iu },
  { id: 'drupada', epic: 'mahabharata', re: /(?<!\p{L})(द्रुपद)(?!\p{L})/iu },
  { id: 'dhrishtadyumna', epic: 'mahabharata', re: /(?<!\p{L})(धृष्टद्युम्न)(?!\p{L})/iu },
  { id: 'shiva', epic: 'connection', re: /(?<!\p{L})(भगवान\s*शिव|महादेव|शंकर|भोलेनाथ|शिव|कैलाश)(?!\p{L})/iu },
  { id: 'vishnu', epic: 'connection', re: /(?<!\p{L})(भगवान\s*विष्णु|विष्णु|नारायण)(?!\p{L})/iu },
  { id: 'brahma', epic: 'connection', re: /(?<!\p{L})(ब्रह्मा|ब्रह्मदेव)(?!\p{L})/iu },
  { id: 'ganesha', epic: 'connection', re: /(?<!\p{L})(गणेश|गजानन|गणपति|विघ्नहर्ता)(?!\p{L})/iu },
  { id: 'parvati', epic: 'connection', re: /(?<!\p{L})(पार्वती|गौरी)(?!\p{L})/iu },
  { id: 'narada', epic: 'connection', re: /(?<!\p{L})(नारद|देवर्षि)(?!\p{L})/iu },
  { id: 'surya', epic: 'connection', re: /(?<!\p{L})(सूर्य\s*देव|सूर्यदेव|भास्कर|आदित्य\s*हृदय|सूर्य)(?!\p{L})/iu },
  { id: 'indra', epic: 'connection', re: /(?<!\p{L})(देवराज\s*इंद्र|इंद्र\s*देव|इंद्रदेव|इंद्र)(?!\p{L})/iu },
  { id: 'yama', epic: 'connection', re: /(?<!\p{L})(यमराज|यमदेव)(?!\p{L})/iu },
  { id: 'agni', epic: 'connection', re: /(?<!\p{L})(अग्नि\s*देव|अग्निदेव)(?!\p{L})/iu },
  { id: 'vayu', epic: 'connection', re: /(?<!\p{L})(वायु\s*देव|वायुदेव|पवन\s*देव|पवनदेव)(?!\p{L})/iu },
  { id: 'varuna', epic: 'connection', re: /(?<!\p{L})(वरुण\s*देव|वरुणदेव)(?!\p{L})/iu },
  { id: 'kubera', epic: 'connection', re: /(?<!\p{L})(कुबेर|धनपति)(?!\p{L})/iu },
  { id: 'saraswati', epic: 'connection', re: /(?<!\p{L})(सरस्वती|वाग्देवी)(?!\p{L})/iu },
];

const REPAIR_CROP_CYCLE: MBCropPreset[] = [
  'full',
  'closeup_top',
  'detail_zoom',
  'pan_frame_left',
  'pan_frame_right',
  'closeup_center',
];

function extractSafeHindiCharacters(rawText: string): string[] {
  const sanitized = rawText
    .replace(/(बलराम|परशुराम|आराम|विश्राम|प्रणाम|अभिराम|कृष्ण\s*द्वैपायन)/gu, ' ')
    .trim();
  const riverSaraswati = isRiverSaraswatiContext(rawText);
  const found: string[] = [];
  for (const entry of SEMANTIC_CHAR_HINDI_PATTERNS) {
    if (entry.id === 'saraswati' && riverSaraswati) continue;
    if (entry.re.test(sanitized)) found.push(entry.id);
  }
  // If rawText specifically had Krishna Dvaipayana, credit vyasa
  if (/कृष्ण\s*द्वैपायन/u.test(rawText) && !found.includes('vyasa')) {
    found.unshift('vyasa');
  }
  if (/बलराम/u.test(rawText) && !found.includes('balarama')) found.push('balarama');
  if (/परशुराम/u.test(rawText) && !found.includes('parashuram')) found.push('parashuram');
  return found;
}

/**
 * Deterministic semantic repair pass applied to both curated seed normalization and DB migration V5:
 * 1) Surya-only scenes never display Karna's painting (mb_builtin_karna_surya -> mb_builtin_surya_chariot).
 * 2) Multi-character / event-specific Ram paintings (coronation ocean, Shabari, Ram Setu) never leak onto unrelated Ram scenes.
 * 3) Opposite-epic paintings whose character is absent from Hindi narration are re-linked when the text names an explicit
 *    character from the story's own epic or connection deities (fixing Draupadi->Sita, Shiva->Ram Setu, Vyasa->Vasishtha, Sita->Kunti/Krishna, etc.).
 * 4) Eliminates consecutive identical (imageAssetKey, cropPreset) pairs and keeps imageAssetId synced with live DB asset ID.
 */
function repairSemanticSceneLinkage(
  scenes: MBSceneBeat[],
  storyEpic: MBEpic,
  assets: MBVisualAssetRecord[]
): { scenes: MBSceneBeat[]; changedCount: number } {
  const assetByKey = new Map(assets.map((a) => [a.assetKey, a]));
  const hasAsset = (key: string) => assetByKey.has(key);
  let changedCount = 0;

  const repaired = scenes.map((sc, idx) => {
    const rawText = `${sc.onScreenCaption || ''} ${sc.narrationDevanagari || ''} ${sc.narrationLine || ''}`.trim();
    const mentionsKarna = /(कर्ण|राधेय|अंगराज|सूर्यपुत्र|karna)/i.test(rawText);
    const mentionsCoronation = /(राज्याभिषेक|अभिषेक|विभीषण|मुकुट|तिलक|समुद्र)/i.test(rawText);
    const mentionsVibhishan = /विभीषण/i.test(rawText);
    const mentionsShabri = /(शबरी|बेर|मतंग|कुटिया)/i.test(rawText);
    const mentionsSetu = /(सेतु|समुद्र|पत्थर|लंका|पुल|नल|नील|सागर|वरुण)/i.test(rawText);
    const mentionsNal = /(राम\s*सेतु|नल|नील)/i.test(rawText);
    const mentionsBharata = /(भरत|पादुका|नंदीग्राम)/i.test(rawText);
    const mentionedSafe = extractSafeHindiCharacters(rawText);

    let nextChars = (sc.characters || []).map((c) => normalizeCharacterId(c) || c.toLowerCase()).filter(Boolean);
    let nextKey = (sc.imageAssetKey || '').trim();
    let changed = false;

    // 1) Surya-only scenes must use Surya's chariot painting, never Karna
    if (nextKey === 'mb_builtin_karna_surya' && !nextChars.includes('karna') && !mentionsKarna && hasAsset('mb_builtin_surya_chariot')) {
      nextKey = 'mb_builtin_surya_chariot';
      changed = true;
    }

    // 2) Event-specific Ram paintings must match their event or secondary hero
    if (nextKey === 'mb_builtin_ram_coronation_ocean' && !mentionsCoronation && hasAsset('mb_builtin_ram_ayodhya')) {
      nextKey = 'mb_builtin_ram_ayodhya';
      if (!mentionsVibhishan) nextChars = nextChars.filter((c) => c !== 'vibhishan');
      if (nextChars.length === 0) nextChars = ['ram'];
      changed = true;
    } else if (nextKey === 'mb_builtin_shabri_ram' && !mentionsShabri && hasAsset('mb_builtin_ram_ayodhya')) {
      nextKey = 'mb_builtin_ram_ayodhya';
      if (!/शबरी/i.test(rawText)) nextChars = nextChars.filter((c) => c !== 'shabri');
      if (nextChars.length === 0) nextChars = ['ram'];
      changed = true;
    } else if (nextKey === 'mb_builtin_ram_setu_ocean' && !mentionsSetu && hasAsset('mb_builtin_ram_ayodhya')) {
      nextKey = 'mb_builtin_ram_ayodhya';
      if (!mentionsNal) nextChars = nextChars.filter((c) => c !== 'nal' && c !== 'neel');
      if (nextChars.length === 0) nextChars = ['ram'];
      changed = true;
    } else if (nextKey === 'mb_builtin_bharata_paduka' && !mentionsBharata && storyEpic === 'ramayana' && hasAsset('mb_builtin_ram_ayodhya')) {
      const altMatch = matchAssetForScene(
        {
          characters: mentionedSafe.length > 0 ? mentionedSafe : ['ram'],
          epic: storyEpic,
          moodTheme: sc.moodTheme,
          shotType: sc.shotType,
          sceneIndex: idx,
          textContext: rawText,
        },
        assets
      );
      if (altMatch && !altMatch.isFallback && altMatch.asset.assetKey !== 'mb_builtin_bharata_paduka') {
        nextKey = altMatch.asset.assetKey;
        const altAssetChars = new Set(altMatch.asset.characters.map((c) => normalizeCharacterId(c) || c.toLowerCase()));
        const overlapping = mentionedSafe.filter((c) => altAssetChars.has(c));
        nextChars = overlapping.length > 0 ? overlapping : Array.from(altAssetChars).slice(0, 1);
        changed = true;
      }
    }

    // 3) Cross-epic contradiction repair: opposite-epic asset whose character is NOT mentioned in Hindi text
    const currentAsset = nextKey ? assetByKey.get(nextKey) : undefined;
    if (
      storyEpic !== 'connection' &&
      currentAsset &&
      currentAsset.epic !== 'connection' &&
      currentAsset.epic !== storyEpic
    ) {
      const currentChars = new Set(currentAsset.characters.map((c) => normalizeCharacterId(c) || c.toLowerCase()));
      const assetIsMentioned = mentionedSafe.some((m) => currentChars.has(m));
      if (!assetIsMentioned && mentionedSafe.length > 0) {
        const preferred = mentionedSafe.filter((id) => {
          const entry = SEMANTIC_CHAR_HINDI_PATTERNS.find((p) => p.id === id);
          if (!entry) return false;
          // Exclude King Bharata of Shakuntala from matching Ram's brother Bharata in Mahabharata
          if (storyEpic === 'mahabharata' && id === 'bharata') return false;
          return entry.epic === storyEpic || entry.epic === 'connection';
        });
        if (preferred.length > 0) {
          const reMatch = matchAssetForScene(
            {
              characters: preferred,
              epic: storyEpic,
              moodTheme: sc.moodTheme,
              shotType: sc.shotType,
              sceneIndex: idx,
              textContext: rawText,
            },
            assets
          );
          if (
            reMatch &&
            !reMatch.isFallback &&
            (reMatch.asset.epic === storyEpic || reMatch.asset.epic === 'connection') &&
            reMatch.asset.assetKey !== nextKey
          ) {
            nextKey = reMatch.asset.assetKey;
            nextChars = Array.from(new Set(reMatch.asset.characters.filter((c) => preferred.includes(c))));
            if (nextChars.length === 0) nextChars = [preferred[0]];
            changed = true;
          }
        }
      }
    }

    // 3b) Generic stand-in upgrade pass: when a story scene sits on a generic stand-in painting
    // (like bhishma_arrows on Vyasa/Vidura/Yudhishthira, draupadi_fire on Kunti/Bhima/Savitri,
    // ram_ayodhya on Dasharatha/Kaikeyi/Vishwamitra, indra_thunder on Agastya/Nahusha),
    // and its Hindi narration explicitly names a dedicated painted hero NOT in the current painting,
    // upgrade BOTH imageAssetKey and characters to the exact hero painting!
    const GENERIC_STANDINS = new Set([
      'mb_builtin_ram_ayodhya',
      'mb_builtin_bhishma_arrows',
      'mb_builtin_draupadi_fire',
      'mb_builtin_indra_thunder',
      'mb_builtin_krishna_portrait',
      'mb_builtin_ravana_lanka',
    ]);
    const latestAsset = nextKey ? assetByKey.get(nextKey) : undefined;
    if (
      sc.role !== 'cta' &&
      latestAsset &&
      GENERIC_STANDINS.has(latestAsset.assetKey) &&
      mentionedSafe.length > 0
    ) {
      const currCharSet = new Set(latestAsset.characters.map((c) => normalizeCharacterId(c) || c.toLowerCase()));
      const currentExplicitlyMentioned = mentionedSafe.some((m) => currCharSet.has(m));
      if (!currentExplicitlyMentioned) {
        const dedicatedMatches = mentionedSafe.filter((id) => {
          const entry = SEMANTIC_CHAR_HINDI_PATTERNS.find((p) => p.id === id);
          if (!entry) return false;
          if (storyEpic === 'mahabharata' && id === 'bharata') return false;
          if (storyEpic !== 'connection' && entry.epic !== storyEpic && entry.epic !== 'connection') return false;
          return assets.some(
            (a) =>
              a.characters.includes(id) &&
              (storyEpic === 'connection' || a.epic === storyEpic || a.epic === 'connection') &&
              isAssetSemanticallyAllowedForScene(a, [id], rawText)
          );
        });
        if (dedicatedMatches.length > 0) {
          const upgradeMatch = matchAssetForScene(
            {
              characters: dedicatedMatches,
              epic: storyEpic,
              moodTheme: sc.moodTheme,
              shotType: sc.shotType,
              sceneIndex: idx,
              textContext: rawText,
            },
            assets.filter((a) => isAssetSemanticallyAllowedForScene(a, dedicatedMatches, rawText))
          );
          if (
            upgradeMatch &&
            !upgradeMatch.isFallback &&
            upgradeMatch.score >= 0 &&
            upgradeMatch.asset.assetKey !== nextKey &&
            isAssetSemanticallyAllowedForScene(upgradeMatch.asset, dedicatedMatches, rawText)
          ) {
            nextKey = upgradeMatch.asset.assetKey;
            const upChars = new Set(upgradeMatch.asset.characters.map((c) => normalizeCharacterId(c) || c.toLowerCase()));
            nextChars = dedicatedMatches.filter((id) => upChars.has(id));
            if (nextChars.length === 0) nextChars = [Array.from(upChars)[0]];
            changed = true;
          }
        }
      }
    }

    // Also guard semantic rules (e.g. Laxmi, calm-mood Chakra incl. शांत/समझाकर, Saraswati river)
    const preGuardAsset = nextKey ? assetByKey.get(nextKey) : undefined;
    if (preGuardAsset && !isAssetSemanticallyAllowedForScene(preGuardAsset, nextChars, rawText)) {
      const safeChars = mentionedSafe.length > 0 ? mentionedSafe : nextChars.filter((c) => c !== 'lakshmi');
      const allowedAssets = assets.filter(
        (a) =>
          a.assetKey !== nextKey &&
          isAssetSemanticallyAllowedForScene(a, safeChars, rawText)
      );
      const reMatch =
        allowedAssets.length > 0
          ? matchAssetForScene(
              {
                characters: safeChars,
                epic: storyEpic,
                moodTheme: sc.moodTheme,
                shotType: sc.shotType,
                sceneIndex: idx,
                textContext: rawText,
              },
              allowedAssets
            )
          : null;
      if (reMatch && !reMatch.isFallback) {
        nextKey = reMatch.asset.assetKey;
        const reAssetChars = new Set(reMatch.asset.characters.map((c) => normalizeCharacterId(c) || c.toLowerCase()));
        const overlapping = safeChars.filter((c) => reAssetChars.has(c));
        nextChars = overlapping.length > 0 ? overlapping : Array.from(reAssetChars).slice(0, 1);
        changed = true;
      }
    }

    const fixedNarration = normalizeHindiTypos(sc.narrationLine || '');
    const fixedDev = sc.narrationDevanagari ? normalizeHindiTypos(sc.narrationDevanagari) : sc.narrationDevanagari;
    const fixedCaption = normalizeHindiTypos(sc.onScreenCaption || '');
    if (
      fixedNarration !== (sc.narrationLine || '') ||
      fixedDev !== sc.narrationDevanagari ||
      fixedCaption !== (sc.onScreenCaption || '')
    ) {
      changed = true;
    }

    const resolvedAsset = nextKey ? assetByKey.get(nextKey) : undefined;
    if (changed) changedCount += 1;

    return {
      ...sc,
      narrationLine: fixedNarration,
      narrationDevanagari: fixedDev,
      onScreenCaption: fixedCaption,
      characters: nextChars.length > 0 ? nextChars : sc.characters,
      imageAssetKey: resolvedAsset?.assetKey || nextKey,
      imageAssetId: resolvedAsset ? resolvedAsset.id : sc.imageAssetId,
      imageTitle: resolvedAsset ? resolvedAsset.title : sc.imageTitle,
    };
  });

  // 4) Guarantee zero consecutive identical (imageAssetKey, cropPreset) pairs
  const deduped = repaired.map((sc, idx) => {
    if (idx === 0) return sc;
    const prev = repaired[idx - 1];
    const currCrop = sc.cropPreset || 'full';
    const prevCrop = prev.cropPreset || 'full';
    if (prev.imageAssetKey && prev.imageAssetKey === sc.imageAssetKey && prevCrop === currCrop) {
      const nextCrop =
        REPAIR_CROP_CYCLE.find((c) => c !== prevCrop) || (idx % 2 === 0 ? 'closeup_top' : 'pan_frame_right');
      changedCount += 1;
      return { ...sc, cropPreset: nextCrop };
    }
    return sc;
  });

  return { scenes: deduped, changedCount };
}

function normalizeCuratedStorySeed(seed: CuratedStorySeed): CuratedStorySeed {
  const { characters, defaultHook } = normalizeStoryCharactersAndHooks(seed);
  const baseScenes: MBSceneBeat[] = seed.scenes.map((sc, idx) => {
    const rawKey = (sc.imageAssetKey || '').trim();
    const pinnedAsset = rawKey ? BUILTIN_MATCH_ASSET_MAP.get(rawKey) : undefined;
    const scChars = (sc.characters || []).map((c) => normalizeCharacterId(c) || c.toLowerCase()).filter(Boolean);
    const assetChars = new Set(
      (pinnedAsset?.characters || []).map((c) => normalizeCharacterId(c) || c.toLowerCase())
    );
    const keepPinned = Boolean(
      pinnedAsset && (scChars.length === 0 || scChars.some((c) => assetChars.has(c)))
    );

    return {
      sceneIndex: idx,
      label: sc.label,
      role: sc.role,
      hookShift: sc.hookShift,
      durationSec: sc.durationSec,
      narrationLine: idx === 0 && defaultHook?.spokenLine ? defaultHook.spokenLine : sc.narrationLine,
      onScreenCaption: sc.onScreenCaption,
      captionHighlightWords: sc.captionHighlightWords,
      characters: sc.characters,
      shotType: sc.shotType,
      cameraMotion: sc.cameraMotion,
      transition: sc.transition,
      moodTheme: sc.moodTheme || seed.defaultTheme,
      cropPreset: sc.cropPreset,
      imageAssetKey: keepPinned ? rawKey : '',
      imagePrompt: sc.visualFocus,
    };
  });

  const matched = applyVisualMatchingToScenes(baseScenes, seed.epic, BUILTIN_MATCH_ASSETS, {
    preserveAssigned: true,
  });
  const { scenes: semanticallyFixed } = repairSemanticSceneLinkage(matched, seed.epic, BUILTIN_MATCH_ASSETS);

  const unionChars = new Set<string>(characters);
  for (const sc of semanticallyFixed) {
    for (const c of sc.characters || []) {
      const clean = String(c || '').trim();
      if (clean) unionChars.add(clean);
    }
  }

  return {
    ...seed,
    title: normalizeHindiTypos(seed.title),
    summary: normalizeHindiTypos(seed.summary),
    ctaLoopLine: normalizeHindiTypos(seed.ctaLoopLine),
    hooks: seed.hooks.map((h) => ({
      ...h,
      spokenLine: normalizeHindiTypos(h.spokenLine),
      onScreenText: normalizeHindiTypos(h.onScreenText),
      highlightWords: (h.highlightWords || []).map((w) => normalizeHindiTypos(w)),
    })),
    characters: Array.from(unionChars),
    scenes: seed.scenes.map((sc, idx) => ({
      ...sc,
      characters: semanticallyFixed[idx]?.characters || sc.characters,
      narrationLine: normalizeHindiTypos(idx === 0 && defaultHook?.spokenLine ? defaultHook.spokenLine : sc.narrationLine),
      onScreenCaption: normalizeHindiTypos(sc.onScreenCaption),
      captionHighlightWords: (sc.captionHighlightWords || []).map((w) => normalizeHindiTypos(w)),
      imageAssetKey: semanticallyFixed[idx]?.imageAssetKey || undefined,
      cropPreset: semanticallyFixed[idx]?.cropPreset || sc.cropPreset,
    })),
  };
}

export const CURATED_MB_STORIES: CuratedStorySeed[] = RAW_CURATED_MB_STORIES.map(normalizeCuratedStorySeed);

function normalizeStoryCharactersAndHooks(seed: CuratedStorySeed): {
  characters: string[];
  defaultHookIndex: number;
  defaultHook: CuratedStorySeed['hooks'][number] | undefined;
} {
  const charSet = new Set<string>();
  for (const c of seed.characters || []) {
    const clean = String(c || '').trim();
    if (clean) charSet.add(clean);
  }
  for (const sc of seed.scenes || []) {
    for (const c of sc.characters || []) {
      const clean = String(c || '').trim();
      if (clean) charSet.add(clean);
    }
  }
  const foundIdx = seed.hooks.findIndex((h) => h.mood === seed.defaultHookMood);
  const defaultHookIndex = foundIdx >= 0 ? foundIdx : 0;
  return {
    characters: Array.from(charSet),
    defaultHookIndex,
    defaultHook: seed.hooks[defaultHookIndex] || seed.hooks[0],
  };
}

function buildBlueprintFromSeed(
  seed: CuratedStorySeed,
  assets?: Awaited<ReturnType<typeof listMbVisualAssets>>
): MBScriptBlueprint {
  const { characters, defaultHookIndex, defaultHook } = normalizeStoryCharactersAndHooks(seed);
  const honestEstSec = estimateHindiSpeechDurationSec(
    seed.scenes.map((s, idx) => ({
      narrationLine: idx === 0 && defaultHook?.spokenLine ? defaultHook.spokenLine : s.narrationLine,
      onScreenCaption: s.onScreenCaption,
    }))
  );
  const roundedDur = roundDurationBucket(honestEstSec);
  const seoPack = buildMultiPlatformSeoPack({
    title: seed.title,
    summary: seed.summary,
    epic: seed.epic,
    pillar: seed.pillar,
    sourceType: seed.sourceType,
    sourceRef: seed.sourceRef,
    characters,
    hookLine: defaultHook?.spokenLine,
    ctaLoopLine: seed.ctaLoopLine,
    hashtags: seed.hashtags,
  });

  const baseScenes: MBSceneBeat[] = seed.scenes.map((s, idx) => {
    // Guarantee exact Hook <-> Scene 1 parity for every curated story
    const syncedNarration = idx === 0 && defaultHook?.spokenLine ? defaultHook.spokenLine.trim() : s.narrationLine;
    const syncedCaption = idx === 0 && defaultHook?.onScreenText ? defaultHook.onScreenText.trim() : s.onScreenCaption;
    const syncedHighlights =
      idx === 0 && defaultHook?.highlightWords?.length ? defaultHook.highlightWords : s.captionHighlightWords;
    return {
      sceneIndex: idx,
      label: s.label,
      role: s.role,
      hookShift: s.hookShift,
      durationSec: s.durationSec,
      narrationLine: syncedNarration,
      narrationDevanagari: syncedNarration,
      onScreenCaption: syncedCaption,
      captionHighlightWords: syncedHighlights,
      characters: s.characters,
      shotType: s.shotType,
      cameraMotion: s.cameraMotion,
      transition: s.transition,
      moodTheme: s.moodTheme || seed.defaultTheme,
      cropPreset: s.cropPreset,
      imageAssetKey: s.imageAssetKey || '',
      imagePrompt: `${s.visualFocus}. ${buildCharacterStyleLock(s.characters)}`,
    };
  });

  const matchedScenes =
    assets && assets.length > 0
      ? applyVisualMatchingToScenes(baseScenes, seed.epic, assets, { preserveAssigned: true })
      : baseScenes;

  return {
    title: seed.title,
    epic: seed.epic,
    pillar: seed.pillar,
    sourceType: seed.sourceType,
    sourceRef: seed.sourceRef,
    language: 'hi',
    artStyle: 'cinematic_realistic_painting',
    durationSec: roundedDur as 45 | 60 | 90 | 120,
    hookMood: seed.defaultHookMood,
    selectedHookIndex: defaultHookIndex,
    themeId: seed.defaultTheme,
    characters,
    hooks: seed.hooks.map((h, i) => ({
      index: i,
      mood: h.mood,
      label: h.label,
      spokenLine: h.spokenLine,
      spokenDevanagari: h.spokenLine,
      onScreenText: h.onScreenText,
      highlightWords: h.highlightWords,
    })),
    ctaLoopLine: seed.ctaLoopLine,
    seoTitle: seoPack.seoTitle,
    seoDescription: seoPack.seoDescription,
    hashtags: seoPack.hashtags,
    youtubeTags: seoPack.youtubeTags,
    socialSeo: seoPack.socialSeo,
    scenes: matchedScenes,
    generator: 'curated_vault',
  };
}

function computeStorySeedBundleHash(): string {
  const hash = crypto.createHash('sha256');
  hash.update('mb_seed_quality_v2:');
  hash.update(String(CURATED_MB_STORIES.length));
  for (const s of CURATED_MB_STORIES) {
    hash.update('|');
    hash.update(s.storyKey);
    hash.update(':');
    hash.update(s.title);
    hash.update(':');
    hash.update(s.sourceRef);
    hash.update(':');
    hash.update(s.ctaLoopLine);
    hash.update(':');
    hash.update(String(s.scenes.length));
    for (const sc of s.scenes) {
      hash.update('~');
      hash.update(sc.narrationLine);
      hash.update('@');
      hash.update(sc.imageAssetKey || '');
    }
  }
  return hash.digest('hex');
}

export async function seedMbRahasyaStories(db: AppDb): Promise<{ seededCount: number; updatedCount?: number; skipped?: boolean }> {
  const seedHash = computeStorySeedBundleHash();
  const prevHashRow = await db.get<{ value: unknown }>(
    `SELECT value FROM app_settings WHERE key = 'mb_story_seed_hash_v1' LIMIT 1`
  );
  const prevHash = (() => {
    const v = prevHashRow?.value;
    if (!v) return '';
    if (typeof v === 'object' && v !== null && 'hash' in v) return String((v as { hash: unknown }).hash || '');
    if (typeof v === 'string') {
      try {
        const parsed = JSON.parse(v) as { hash?: string };
        return parsed.hash || '';
      } catch {
        return v;
      }
    }
    return '';
  })();
  const countRow = await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM mb_stories`);
  const dbCount = Number(countRow?.c || 0);

  // Fast incremental boot path: skip scanning 400–2,400 rows if bundle hash and count are unchanged
  if (prevHash === seedHash && dbCount >= CURATED_MB_STORIES.length) {
    return { seededCount: 0, updatedCount: 0, skipped: true };
  }

  const assets = await listMbVisualAssets(db);
  const existingRows = await db.all<{ id: number; story_key: string }>(`SELECT id, story_key FROM mb_stories`);
  const existingIdByKey = new Map<string, number>(existingRows.map((r) => [r.story_key, Number(r.id)]));

  let seededCount = 0;
  let updatedCount = 0;
  const syncMarker = await db.get<{ value: unknown }>(
    `SELECT value FROM app_settings WHERE key = 'mb_vault_quality_sync_v1' LIMIT 1`
  );
  const shouldRepairExisting = !syncMarker || prevHash !== seedHash;

  for (const seed of CURATED_MB_STORIES) {
    const existingId = existingIdByKey.get(seed.storyKey);
    const { characters } = normalizeStoryCharactersAndHooks(seed);
    if (existingId) {
      if (shouldRepairExisting) {
        const blueprint = buildBlueprintFromSeed(seed, assets);
        await db.run(
          `UPDATE mb_stories
           SET source_ref = ?, title = ?, summary = ?, characters_json = ?::jsonb, script_json = ?::jsonb, updated_at = NOW()
           WHERE id = ?`,
          seed.sourceRef,
          seed.title,
          seed.summary,
          JSON.stringify(characters),
          JSON.stringify(blueprint),
          existingId
        );
        updatedCount += 1;
      }
      continue;
    }

    const blueprint = buildBlueprintFromSeed(seed, assets);
    await db.run(
      `INSERT INTO mb_stories (
         story_key, epic, pillar, source_type, source_ref,
         title, summary, characters_json, default_hook_mood, default_theme,
         script_json, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?, ?, ?::jsonb, 'ready')
       ON CONFLICT (story_key) DO NOTHING`,
      seed.storyKey,
      seed.epic,
      seed.pillar,
      seed.sourceType,
      seed.sourceRef,
      seed.title,
      seed.summary,
      JSON.stringify(characters),
      seed.defaultHookMood,
      seed.defaultTheme,
      JSON.stringify(blueprint)
    );
    seededCount += 1;
  }

  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('mb_vault_quality_sync_v1', ?::jsonb, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify({ syncedAt: new Date().toISOString(), updatedCount, seededCount })
  );
  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('mb_story_seed_hash_v1', ?::jsonb, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify({ hash: seedHash, storyCount: CURATED_MB_STORIES.length })
  );

  return { seededCount, updatedCount, skipped: false };
}

/**
 * Rebrands the existing single `brand_rashifal` row to MB Rahasya once (idempotent).
 * Respects any future user edits made in Brand Settings.
 */
export async function ensureMbRahasyaRebrand(db: AppDb): Promise<void> {
  const marker = await db.get<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'mb_rahasya_rebrand_v1' LIMIT 1`
  );
  if (marker) return;

  await db.run(
    `UPDATE brand_groups
     SET name = ?,
         brand_wordmark = ?,
         handle_label = ?,
         website_label = ?,
         cta_tagline = ?,
         cta_subscribe_label = ?,
         cta_subscribe_sub = ?,
         hashtag_base = ?,
         notes = ?,
         voice_provider = 'edge_neural_madhur',
         updated_at = NOW()
     WHERE group_key = 'brand_rashifal' OR LOWER(name) = 'rashifal'`,
    MB_BRAND_DEFAULTS.name,
    MB_BRAND_DEFAULTS.wordmark,
    MB_BRAND_DEFAULTS.handle,
    MB_BRAND_DEFAULTS.website,
    MB_BRAND_DEFAULTS.tagline,
    MB_BRAND_DEFAULTS.ctaSubscribeLabel,
    MB_BRAND_DEFAULTS.ctaSubscribeSub,
    MB_BRAND_DEFAULTS.hashtags.slice(0, 3).join(' '),
    'MB Rahasya — Hidden facts, untold stories & mysteries from Ramayana and Mahabharata (Hindi Devanagari short videos).'
  );

  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('mb_rahasya_rebrand_v1', ?, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify({ rebrandedAt: new Date().toISOString(), brand: MB_BRAND_DEFAULTS.name })
  );
}

/**
 * Removes ALL astrology, Rashifal, Panchang, and Numerology data from the database
 * and replaces designs & hooks exclusively with MB Rahasya (Ramayana, Mahabharata & Epic Connection).
 */
export async function purgeAstrologyAndSeedMbRahasya(db: AppDb): Promise<{
  brandId: number;
  designsSeeded: number;
  hooksSeeded: number;
}> {
  // 1. Delete ALL non-MB-Rahasya / astrology records across content & media tables
  await db.exec(`
    DELETE FROM phrase_history;
    DELETE FROM prediction_history;
    DELETE FROM daily_astronomy;
    DELETE FROM daily_content;
    DELETE FROM content_versions;
    DELETE FROM knowledge_entries;
    DELETE FROM category_designs;
    DELETE FROM brand_designs WHERE template_id NOT LIKE 'mb_%';
    DELETE FROM phrases WHERE phrase_key NOT LIKE 'MB_%';
    DELETE FROM social_publish_queue
      WHERE LOWER(COALESCE(content_type, '')) IN ('rashifal', 'panchang', 'numerology', 'astrology')
         OR LOWER(COALESCE(title, '')) LIKE '%rashifal%'
         OR LOWER(COALESCE(title, '')) LIKE '%panchang%'
         OR LOWER(COALESCE(title, '')) LIKE '%numerology%';
    DELETE FROM image_carousels WHERE deck_key NOT LIKE 'mb_%';
    DELETE FROM render_jobs WHERE job_id NOT LIKE 'mb_%' AND job_type != 'mb_rahasya_video';
  `);

  // 2. Ensure single brand_groups row is strictly MB Rahasya (zero Rashifal / astrology)
  let brandRow = await db.get<{ id: number }>(
    `SELECT id FROM brand_groups ORDER BY id ASC LIMIT 1`
  );
  if (!brandRow) {
    const inserted = await db.get<{ id: number }>(
      `INSERT INTO brand_groups (
         group_key, name, language_scope, content_types_json, sign_mode, video_format,
         voice_provider, include_videos, include_carousels, include_images, is_enabled,
         notes, auto_generate_enabled, auto_post_enabled,
         brand_wordmark, handle_label, website_label, cta_tagline, cta_subscribe_label,
         cta_subscribe_sub, hashtag_base, rotation_pool, rotation_lord_key,
         avoid_same_day_repeats, avoid_prev_day_streak
       ) VALUES (
         'brand_mb_rahasya', 'MB Rahasya', 'hi', '["mahabharata","ramayana","connection"]', 'none', 'vertical',
         'edge_neural_madhur', TRUE, TRUE, TRUE, TRUE,
         'MB Rahasya — Hidden facts, untold stories & mysteries from Ramayana, Mahabharata & Epic Connections (Hindi).', FALSE, FALSE,
         'MB RAHASYA', '@mbrahasya', 'mbrahasya.com', 'रामायण और महाभारत के अनसुने रहस्य', 'FOLLOW',
         'रोज़ नया रहस्य', '#MBRahasya #Mahabharata #Ramayana', 'all', 'all', TRUE, TRUE
       )
       RETURNING id`
    );
    brandRow = { id: Number(inserted!.id) };
  }
  const brandId = Number(brandRow.id);

  // Clean obsolete brand groups if more than 1 exist
  await db.run(`DELETE FROM brand_groups WHERE id != ?`, brandId);

  // Clear old astrology category links before deleting astrology categories
  await db.run(`UPDATE brand_groups SET category_id = NULL WHERE id = ?`, brandId);
  await db.run(
    `DELETE FROM content_categories WHERE slug IN ('rashifal', 'panchang', 'numerology', 'dosh_upay', 'vastu', 'palmistry')`
  );

  // Seed MB Rahasya categories
  const epicCategories = [
    ['mahabharata', 'Mahabharata', 'knowledge', 'Untold stories, hidden facts & Kurukshetra mysteries from Vyasa Mahabharata.'],
    ['ramayana', 'Ramayana', 'knowledge', 'Lesser-known secrets, forgotten heroes & wisdom from Valmiki Ramayana.'],
    ['connection', 'Epic Connection', 'knowledge', 'Surprising links connecting Treta Yug (Ramayana) and Dwapar Yug (Mahabharata).'],
  ] as const;
  for (const [slug, name, source, desc] of epicCategories) {
    await db.run(
      `INSERT INTO content_categories (slug, name, content_source, description, is_active)
       VALUES (?, ?, ?, ?, TRUE)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, content_source = EXCLUDED.content_source, description = EXCLUDED.description, is_active = TRUE`,
      slug,
      name,
      source,
      desc
    );
  }
  const primaryCat = await db.get<{ id: number }>(
    `SELECT id FROM content_categories WHERE slug = 'mahabharata' LIMIT 1`
  );
  if (primaryCat) {
    await db.run(
      `UPDATE content_categories SET assigned_brand_id = ? WHERE slug = 'mahabharata'`,
      brandId
    );
  }

  // Update brand_groups metadata cleanly to MB Rahasya
  await db.run(
    `UPDATE brand_groups
     SET group_key = 'brand_mb_rahasya',
         name = ?,
         language_scope = 'hi',
         content_types_json = '["mahabharata","ramayana","connection"]'::jsonb,
         sign_mode = 'none',
         category_id = ?,
         brand_wordmark = ?,
         handle_label = ?,
         website_label = ?,
         cta_tagline = ?,
         cta_subscribe_label = ?,
         cta_subscribe_sub = ?,
         hashtag_base = ?,
         notes = 'MB Rahasya — Ramayana, Mahabharata & Epic Connection short videos, carousels, hooks & scripts (Hindi).',
         voice_provider = 'edge_neural_madhur',
         updated_at = NOW()
     WHERE id = ?`,
    MB_BRAND_DEFAULTS.name,
    primaryCat?.id ?? null,
    MB_BRAND_DEFAULTS.wordmark,
    MB_BRAND_DEFAULTS.handle,
    MB_BRAND_DEFAULTS.website,
    MB_BRAND_DEFAULTS.tagline,
    MB_BRAND_DEFAULTS.ctaSubscribeLabel,
    MB_BRAND_DEFAULTS.ctaSubscribeSub,
    MB_BRAND_DEFAULTS.hashtags.slice(0, 3).join(' '),
    brandId
  );

  // 3. Seed 36 Brand-New MB Rahasya Designs into brand_designs
  let designsSeeded = 0;
  for (const d of MB_DESIGN_CATALOG) {
    await db.run(
      `INSERT INTO brand_designs (
         design_key, brand_group_id, template_id, display_name, deity_key, is_light_theme, is_active
       ) VALUES (?, ?, ?, ?, ?, ?, TRUE)
       ON CONFLICT (design_key) DO UPDATE
       SET brand_group_id = EXCLUDED.brand_group_id,
           display_name = EXCLUDED.display_name,
           deity_key = EXCLUDED.deity_key,
           is_light_theme = EXCLUDED.is_light_theme,
           is_active = TRUE,
           updated_at = NOW()`,
      d.designKey,
      brandId,
      d.templateId,
      d.displayName,
      d.epic,
      d.isLightTheme
    );
    designsSeeded += 1;
  }

  // 4. Seed 60 Brand-New MB Rahasya Hindi Viral Hooks into phrases
  let hooksSeeded = 0;
  for (const h of MB_HOOK_CATALOG) {
    const sentiment =
      h.mood === 'strange'
        ? 'cautious'
        : h.mood === 'question' || h.mood === 'twist'
          ? 'neutral'
          : 'positive';
    await db.run(
      `INSERT INTO phrases (
         phrase_key, language, category, sentiment, text, tags, cooldown_days, is_active,
         brand_group_id, brand_category_id
       ) VALUES (?, 'hi', ?, ?, ?, ?::jsonb, 14, TRUE, ?, ?)
       ON CONFLICT (phrase_key) DO UPDATE
       SET language = EXCLUDED.language,
           category = EXCLUDED.category,
           sentiment = EXCLUDED.sentiment,
           text = EXCLUDED.text,
           tags = EXCLUDED.tags,
           is_active = TRUE,
           brand_group_id = EXCLUDED.brand_group_id,
           brand_category_id = EXCLUDED.brand_category_id`,
      h.phraseKey,
      `mb_hook_${h.mood}`,
      sentiment,
      h.text,
      JSON.stringify([h.epic, h.mood, 'mb_rahasya', 'hindi']),
      brandId,
      primaryCat?.id ?? null
    );
    hooksSeeded += 1;
  }

  // 5. Update app_settings brand defaults away from Dashamarg/Astrology
  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('brand', ?::jsonb, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify({
      name: MB_BRAND_DEFAULTS.name,
      website: `https://${MB_BRAND_DEFAULTS.website}`,
      tagline: MB_BRAND_DEFAULTS.tagline,
      defaultLanguage: 'hi',
      logoAssetId: null,
      watermarkEnabled: false,
      watermarkPosition: 'top_right',
      watermarkOpacity: 0.85,
      watermarkScale: 'medium',
      frameStyle: 'cinematic_painting',
    })
  );

  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('mb_rahasya_astrology_purged_v1', ?, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify({
      purgedAt: new Date().toISOString(),
      brand: MB_BRAND_DEFAULTS.name,
      designsSeeded,
      hooksSeeded,
    })
  );

  return { brandId, designsSeeded, hooksSeeded };
}

/**
 * Idempotent migration that converts all existing seeded MB Rahasya stories,
 * catalog hooks, and linked scripts in the database from Hinglish to pure Devanagari Hindi.
 * Preserves user-chosen themes, hook index, voice provider, render state, and scene image assignments.
 */
export async function migrateMbRahasyaToHindi(db: AppDb): Promise<{
  skipped: boolean;
  storiesUpdated: number;
  hooksUpdated: number;
  scriptsUpdated: number;
  customScriptsRemaining: number;
}> {
  const marker = await db.get<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'mb_rahasya_hindi_v1' LIMIT 1`
  );
  if (marker) {
    return {
      skipped: true,
      storiesUpdated: 0,
      hooksUpdated: 0,
      scriptsUpdated: 0,
      customScriptsRemaining: 0,
    };
  }

  let storiesUpdated = 0;
  let hooksUpdated = 0;
  let scriptsUpdated = 0;

  const storyIdToSeed = new Map<number, CuratedStorySeed>();
  const storyIdToBlueprint = new Map<number, MBScriptBlueprint>();

  // 1. Update all curated stories in mb_stories
  for (const seed of CURATED_MB_STORIES) {
    const blueprint = buildBlueprintFromSeed(seed);
    const existing = await db.get<{ id: number }>(
      `SELECT id FROM mb_stories WHERE story_key = ? LIMIT 1`,
      seed.storyKey
    );
    if (!existing) continue;
    await db.run(
      `UPDATE mb_stories
       SET title = ?,
           summary = ?,
           script_json = ?::jsonb,
           updated_at = NOW()
       WHERE id = ?`,
      seed.title,
      seed.summary,
      JSON.stringify(blueprint),
      existing.id
    );
    storyIdToSeed.set(Number(existing.id), seed);
    storyIdToBlueprint.set(Number(existing.id), blueprint);
    storiesUpdated += 1;
  }

  // 2. Update all 60 MB_* hooks in phrases
  for (const h of MB_HOOK_CATALOG) {
    const sentiment =
      h.mood === 'strange'
        ? 'cautious'
        : h.mood === 'question' || h.mood === 'twist'
          ? 'neutral'
          : 'positive';
    const res = await db.run(
      `UPDATE phrases
       SET language = 'hi',
           category = ?,
           sentiment = ?,
           text = ?,
           tags = ?::jsonb,
           is_active = TRUE
       WHERE phrase_key = ?`,
      `mb_hook_${h.mood}`,
      sentiment,
      h.text,
      JSON.stringify([h.epic, h.mood, 'mb_rahasya', 'hindi']),
      h.phraseKey
    );
    if (res.changes > 0) hooksUpdated += 1;
  }

  // 3. Update existing mb_scripts linked to curated stories (preserving user choices & image keys)
  const existingScripts = await db.all<{
    id: number;
    story_id: number | null;
    selected_hook_index: number;
    theme_id: string;
    hook_mood: string;
    script_json: string | Record<string, unknown>;
  }>(`SELECT id, story_id, selected_hook_index, theme_id, hook_mood, script_json FROM mb_scripts`);

  let customScriptsRemaining = 0;

  for (const row of existingScripts) {
    const sid = row.story_id != null ? Number(row.story_id) : null;
    const blueprintTemplate = sid != null ? storyIdToBlueprint.get(sid) : undefined;
    if (!blueprintTemplate) {
      customScriptsRemaining += 1;
      continue;
    }

    let oldJson: Partial<MBScriptBlueprint> = {};
    try {
      oldJson =
        typeof row.script_json === 'string'
          ? (JSON.parse(row.script_json) as Partial<MBScriptBlueprint>)
          : ((row.script_json as Partial<MBScriptBlueprint>) || {});
    } catch {
      oldJson = {};
    }

    const hookIdx =
      Number.isInteger(row.selected_hook_index) &&
      row.selected_hook_index >= 0 &&
      row.selected_hook_index < blueprintTemplate.hooks.length
        ? row.selected_hook_index
        : 0;
    const selectedHook = blueprintTemplate.hooks[hookIdx] || blueprintTemplate.hooks[0];

    const updatedScenes = blueprintTemplate.scenes.map((scene, idx) => {
      const prevScene = Array.isArray(oldJson.scenes) ? oldJson.scenes[idx] : undefined;
      const baseScene = {
        ...scene,
        imageAssetKey: prevScene?.imageAssetKey || scene.imageAssetKey || '',
      };
      if (idx === 0 && selectedHook) {
        return {
          ...baseScene,
          narrationLine: selectedHook.spokenLine,
          narrationDevanagari: selectedHook.spokenLine,
          onScreenCaption: selectedHook.onScreenText,
          captionHighlightWords: selectedHook.highlightWords,
        };
      }
      return baseScene;
    });

    const updatedBlueprint: MBScriptBlueprint = {
      ...blueprintTemplate,
      language: 'hi',
      hookMood: (row.hook_mood as MBScriptBlueprint['hookMood']) || selectedHook?.mood || blueprintTemplate.hookMood,
      selectedHookIndex: hookIdx,
      themeId: (row.theme_id as MBScriptBlueprint['themeId']) || blueprintTemplate.themeId,
      scenes: updatedScenes,
    };

    await db.run(
      `UPDATE mb_scripts
       SET title = ?,
           script_json = ?::jsonb,
           updated_at = NOW()
       WHERE id = ?`,
      updatedBlueprint.title,
      JSON.stringify(updatedBlueprint),
      row.id
    );
    scriptsUpdated += 1;
  }

  // 4. Mark migration complete
  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('mb_rahasya_hindi_v1', ?, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify({
      migratedAt: new Date().toISOString(),
      storiesUpdated,
      hooksUpdated,
      scriptsUpdated,
      customScriptsRemaining,
    })
  );

  return {
    skipped: false,
    storiesUpdated,
    hooksUpdated,
    scriptsUpdated,
    customScriptsRemaining,
  };
}

/**
 * Idempotent v2 upgrade:
 * Updates barbarika_three_arrows_mystery in mb_stories and any linked mb_scripts
 * with the scripturally authentic 6-scene Skanda Purana script (including the Peepal tree test)
 * and exact 1-to-1 pinned paintings.
 */
export async function migrateMbRahasyaVisualUpgradeV2(db: AppDb): Promise<{
  skipped: boolean;
  scriptsUpdated: number;
}> {
  const marker = await db.get<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'mb_rahasya_visual_v2' LIMIT 1`
  );
  if (marker) {
    return { skipped: true, scriptsUpdated: 0 };
  }

  const barbarikaSeed = CURATED_MB_STORIES.find((s) => s.storyKey === 'barbarika_three_arrows_mystery');
  let scriptsUpdated = 0;

  if (barbarikaSeed) {
    const blueprint = buildBlueprintFromSeed(barbarikaSeed);
    const storyRow = await db.get<{ id: number }>(
      `SELECT id FROM mb_stories WHERE story_key = 'barbarika_three_arrows_mystery' LIMIT 1`
    );
    if (storyRow) {
      await db.run(
        `UPDATE mb_stories
         SET title = ?, summary = ?, source_ref = ?, characters_json = ?::jsonb,
             script_json = ?::jsonb, updated_at = NOW()
         WHERE id = ?`,
        barbarikaSeed.title,
        barbarikaSeed.summary,
        barbarikaSeed.sourceRef,
        JSON.stringify(barbarikaSeed.characters),
        JSON.stringify(blueprint),
        storyRow.id
      );

      const linkedScripts = await db.all<{ id: number; selected_hook_index: number }>(
        `SELECT id, selected_hook_index FROM mb_scripts WHERE story_id = ?`,
        storyRow.id
      );
      for (const sc of linkedScripts) {
        const hookIdx =
          Number.isInteger(sc.selected_hook_index) &&
          sc.selected_hook_index >= 0 &&
          sc.selected_hook_index < blueprint.hooks.length
            ? sc.selected_hook_index
            : 0;
        const selectedHook = blueprint.hooks[hookIdx] || blueprint.hooks[0];
        const scenesWithHook = blueprint.scenes.map((scene, idx) =>
          idx === 0 && selectedHook
            ? {
                ...scene,
                narrationLine: selectedHook.spokenLine,
                narrationDevanagari: selectedHook.spokenLine,
                onScreenCaption: selectedHook.onScreenText,
                captionHighlightWords: selectedHook.highlightWords,
              }
            : scene
        );
        const updatedBp: MBScriptBlueprint = {
          ...blueprint,
          selectedHookIndex: hookIdx,
          scenes: scenesWithHook,
        };
        await db.run(
          `UPDATE mb_scripts
           SET title = ?, duration_sec = ?, script_json = ?::jsonb, updated_at = NOW()
           WHERE id = ?`,
          updatedBp.title,
          updatedBp.durationSec,
          JSON.stringify(updatedBp),
          sc.id
        );
        scriptsUpdated += 1;
      }
    }
  }

  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('mb_rahasya_visual_v2', ?, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify({ migratedAt: new Date().toISOString(), scriptsUpdated })
  );

  return { skipped: false, scriptsUpdated };
}

/**
 * Idempotent v3 SEO & 36-painting visual vault upgrade:
 * - Upgrades all curated stories in mb_stories with multi-platform bilingual SEO packs (YT/IG/FB/X),
 *   Hindi BORI cleanup, and matched scene paintings including the 7 newly registered hero artworks.
 * - Backfills socialSeo + youtubeTags on existing mb_scripts and replaces any stale deity_laxmi assignments.
 */
export async function migrateMbRahasyaSeoV3(db: AppDb): Promise<{
  skipped: boolean;
  storiesUpdated: number;
  scriptsUpdated: number;
}> {
  const marker = await db.get<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'mb_rahasya_seo_v3' LIMIT 1`
  );
  if (marker) {
    return { skipped: true, storiesUpdated: 0, scriptsUpdated: 0 };
  }

  const assets = await listMbVisualAssets(db);
  const seedByKey = new Map(CURATED_MB_STORIES.map((s) => [s.storyKey, s]));
  let storiesUpdated = 0;
  let scriptsUpdated = 0;

  for (const seed of CURATED_MB_STORIES) {
    const row = await db.get<{ id: number }>(
      `SELECT id FROM mb_stories WHERE story_key = ? LIMIT 1`,
      seed.storyKey
    );
    if (!row) continue;
    const blueprint = buildBlueprintFromSeed(seed);
    const matchedScenes = applyVisualMatchingToScenes(blueprint.scenes, seed.epic, assets, {
      preserveAssigned: true,
    });
    const nextBlueprint: MBScriptBlueprint = {
      ...blueprint,
      scenes: matchedScenes,
    };
    await db.run(
      `UPDATE mb_stories
       SET title = ?, summary = ?, source_ref = ?, characters_json = ?::jsonb,
           script_json = ?::jsonb, updated_at = NOW()
       WHERE id = ?`,
      seed.title,
      seed.summary,
      seed.sourceRef,
      JSON.stringify(seed.characters),
      JSON.stringify(nextBlueprint),
      row.id
    );
    storiesUpdated += 1;
  }

  const scriptRows = await db.all<{
    id: number;
    story_id: number | null;
    title: string;
    epic: MBEpic;
    pillar: MBPillar;
    script_json: unknown;
  }>(`SELECT id, story_id, title, epic, pillar, script_json FROM mb_scripts`);

  const storySummaryById = new Map<number, { summary: string; storyKey: string }>();
  const storyRows = await db.all<{ id: number; story_key: string; summary: string }>(
    `SELECT id, story_key, summary FROM mb_stories`
  );
  for (const sr of storyRows) {
    storySummaryById.set(Number(sr.id), { summary: sr.summary, storyKey: sr.story_key });
  }

  const newHeroChars = new Set(['duryodhana', 'sita', 'kunti', 'vibhishan', 'vyasa', 'vidura', 'ganesha', 'brahma']);

  for (const row of scriptRows) {
    let bp: MBScriptBlueprint | null = null;
    if (row.script_json && typeof row.script_json === 'object') {
      bp = row.script_json as MBScriptBlueprint;
    } else if (typeof row.script_json === 'string') {
      try {
        bp = JSON.parse(row.script_json) as MBScriptBlueprint;
      } catch {
        bp = null;
      }
    }
    if (!bp) continue;

    const storyMeta = row.story_id ? storySummaryById.get(Number(row.story_id)) : undefined;
    const seed = storyMeta ? seedByKey.get(storyMeta.storyKey) : undefined;
    const seoPack = buildMultiPlatformSeoPack({
      title: bp.title || row.title,
      summary: seed?.summary || storyMeta?.summary || bp.hooks?.[bp.selectedHookIndex || 0]?.spokenLine || bp.title,
      epic: bp.epic || row.epic || 'mahabharata',
      pillar: bp.pillar || row.pillar || 'hidden_fact',
      sourceType: bp.sourceType,
      sourceRef: bp.sourceRef,
      characters: bp.characters,
      hookLine: bp.hooks?.[bp.selectedHookIndex || 0]?.spokenLine,
      ctaLoopLine: bp.ctaLoopLine,
      hashtags: bp.hashtags,
    });

    // Clear stale fallback keys on non-pinned hero scenes so they pick up newly painted portraits
    const cleanedScenes = (bp.scenes || []).map((sc) => {
      const textCleaned = (sc.narrationLine || '').replace(/मूल BORI संस्करण/g, 'मूल प्रामाणिक पुणे संस्करण');
      const hasNewHero = (sc.characters || []).some((c) => newHeroChars.has(c));
      const isBadLakshmi = sc.imageAssetKey === 'mb_builtin_deity_laxmi';
      const needsRematch = isBadLakshmi || (hasNewHero && !sc.imageAssetKey.includes(sc.characters[0] || ''));
      return {
        ...sc,
        narrationLine: textCleaned,
        narrationDevanagari: sc.narrationDevanagari
          ? sc.narrationDevanagari.replace(/मूल BORI संस्करण/g, 'मूल प्रामाणिक पुणे संस्करण')
          : textCleaned,
        imageAssetKey: needsRematch ? '' : sc.imageAssetKey,
        imageAssetId: needsRematch ? null : sc.imageAssetId,
      };
    });

    const rematchedScenes = applyVisualMatchingToScenes(cleanedScenes, bp.epic || row.epic, assets, {
      preserveAssigned: true,
    });

    const nextBp: MBScriptBlueprint = {
      ...bp,
      seoTitle: seoPack.seoTitle,
      seoDescription: seoPack.seoDescription,
      hashtags: seoPack.hashtags,
      youtubeTags: seoPack.youtubeTags,
      socialSeo: seoPack.socialSeo,
      scenes: rematchedScenes,
    };

    await db.run(
      `UPDATE mb_scripts SET script_json = ?::jsonb, updated_at = NOW() WHERE id = ?`,
      JSON.stringify(nextBp),
      row.id
    );
    scriptsUpdated += 1;
  }

  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('mb_rahasya_seo_v3', ?, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify({ migratedAt: new Date().toISOString(), storiesUpdated, scriptsUpdated })
  );

  return { skipped: false, storiesUpdated, scriptsUpdated };
}

/**
 * Idempotent v4 scene-to-character painting repair:
 * - Preserves every scene whose current imageAssetKey already matches at least one scene character.
 * - Re-links any stale or cross-character spillover scene across all mb_stories & mb_scripts
 *   to a painting featuring the scene's actual character(s), varying cropPreset when needed.
 */
export async function migrateMbRahasyaSceneLinkageV4(db: AppDb): Promise<{
  skipped: boolean;
  storiesUpdated: number;
  storyScenesFixed: number;
  scriptsUpdated: number;
  scriptScenesFixed: number;
}> {
  const marker = await db.get<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'mb_rahasya_scene_linkage_v4' LIMIT 1`
  );
  if (marker) {
    return {
      skipped: true,
      storiesUpdated: 0,
      storyScenesFixed: 0,
      scriptsUpdated: 0,
      scriptScenesFixed: 0,
    };
  }

  const assets = await listMbVisualAssets(db);
  const assetByKey = new Map(assets.map((a) => [a.assetKey, a]));

  const isSceneCharMatched = (sc: MBSceneBeat): boolean => {
    const key = (sc.imageAssetKey || '').trim();
    const asset = key ? assetByKey.get(key) : undefined;
    if (!asset) return false;
    const scChars = (sc.characters || [])
      .map((c) => normalizeCharacterId(c) || c.trim().toLowerCase())
      .filter(Boolean);
    if (scChars.length === 0) return true;
    const assetChars = new Set(
      (asset.characters || []).map((c) => normalizeCharacterId(c) || c.trim().toLowerCase())
    );
    return scChars.some((c) => assetChars.has(c));
  };

  let storiesUpdated = 0;
  let storyScenesFixed = 0;
  const storyRows = await db.all<{ id: number; epic: MBEpic; script_json: unknown }>(
    `SELECT id, epic, script_json FROM mb_stories`
  );

  for (const row of storyRows) {
    let bp: MBScriptBlueprint | null = null;
    if (row.script_json && typeof row.script_json === 'object') {
      bp = row.script_json as MBScriptBlueprint;
    } else if (typeof row.script_json === 'string') {
      try {
        bp = JSON.parse(row.script_json) as MBScriptBlueprint;
      } catch {
        bp = null;
      }
    }
    if (!bp || !Array.isArray(bp.scenes) || bp.scenes.length === 0) continue;

    let mismatchCount = 0;
    const cleanedScenes = bp.scenes.map((sc) => {
      if (isSceneCharMatched(sc)) return sc;
      mismatchCount += 1;
      return {
        ...sc,
        imageAssetKey: '',
        imageAssetId: null,
      };
    });
    if (mismatchCount === 0) continue;

    const rematchedScenes = applyVisualMatchingToScenes(cleanedScenes, bp.epic || row.epic, assets, {
      preserveAssigned: true,
    });
    const nextBp: MBScriptBlueprint = {
      ...bp,
      scenes: rematchedScenes,
    };
    await db.run(
      `UPDATE mb_stories SET script_json = ?::jsonb, updated_at = NOW() WHERE id = ?`,
      JSON.stringify(nextBp),
      row.id
    );
    storiesUpdated += 1;
    storyScenesFixed += mismatchCount;
  }

  let scriptsUpdated = 0;
  let scriptScenesFixed = 0;
  const scriptRows = await db.all<{ id: number; epic: MBEpic; script_json: unknown }>(
    `SELECT id, epic, script_json FROM mb_scripts`
  );

  for (const row of scriptRows) {
    let bp: MBScriptBlueprint | null = null;
    if (row.script_json && typeof row.script_json === 'object') {
      bp = row.script_json as MBScriptBlueprint;
    } else if (typeof row.script_json === 'string') {
      try {
        bp = JSON.parse(row.script_json) as MBScriptBlueprint;
      } catch {
        bp = null;
      }
    }
    if (!bp || !Array.isArray(bp.scenes) || bp.scenes.length === 0) continue;

    let mismatchCount = 0;
    const cleanedScenes = bp.scenes.map((sc) => {
      if (isSceneCharMatched(sc)) return sc;
      mismatchCount += 1;
      return {
        ...sc,
        imageAssetKey: '',
        imageAssetId: null,
      };
    });
    if (mismatchCount === 0) continue;

    const rematchedScenes = applyVisualMatchingToScenes(cleanedScenes, bp.epic || row.epic, assets, {
      preserveAssigned: true,
    });
    const nextBp: MBScriptBlueprint = {
      ...bp,
      scenes: rematchedScenes,
    };
    await db.run(
      `UPDATE mb_scripts SET script_json = ?::jsonb, updated_at = NOW() WHERE id = ?`,
      JSON.stringify(nextBp),
      row.id
    );
    scriptsUpdated += 1;
    scriptScenesFixed += mismatchCount;
  }

  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('mb_rahasya_scene_linkage_v4', ?, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify({
      migratedAt: new Date().toISOString(),
      storiesUpdated,
      storyScenesFixed,
      scriptsUpdated,
      scriptScenesFixed,
    })
  );

  return {
    skipped: false,
    storiesUpdated,
    storyScenesFixed,
    scriptsUpdated,
    scriptScenesFixed,
  };
}

/**
 * Idempotent V5 migration repairing semantic mismatches across ALL live mb_stories & mb_scripts:
 * - Surya-only scenes switched from mb_builtin_karna_surya -> mb_builtin_surya_chariot
 * - Event-specific Ram paintings (coronation ocean, Shabari, Ram Setu) replaced with mb_builtin_ram_ayodhya on unrelated Ram beats
 * - Cross-epic character contradictions in p4_* expansion stories re-linked to the explicitly mentioned character in the Hindi narration
 * - Consecutive duplicate (imageAssetKey, cropPreset) eliminated and imageAssetId synced with live DB IDs
 */
export async function migrateMbRahasyaSemanticLinkageV5(db: AppDb): Promise<{
  skipped: boolean;
  storiesUpdated: number;
  storyScenesFixed: number;
  scriptsUpdated: number;
  scriptScenesFixed: number;
}> {
  const marker = await db.get<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'mb_rahasya_semantic_linkage_v5' LIMIT 1`
  );
  if (marker) {
    return {
      skipped: true,
      storiesUpdated: 0,
      storyScenesFixed: 0,
      scriptsUpdated: 0,
      scriptScenesFixed: 0,
    };
  }

  const assets = await listMbVisualAssets(db);
  const parseBp = (raw: unknown): MBScriptBlueprint | null => {
    if (raw && typeof raw === 'object') return raw as MBScriptBlueprint;
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw) as MBScriptBlueprint;
      } catch {
        return null;
      }
    }
    return null;
  };

  let storiesUpdated = 0;
  let storyScenesFixed = 0;
  const storyRows = await db.all<{ id: number; epic: MBEpic; script_json: unknown }>(
    `SELECT id, epic, script_json FROM mb_stories`
  );

  for (const row of storyRows) {
    const bp = parseBp(row.script_json);
    if (!bp || !Array.isArray(bp.scenes) || bp.scenes.length === 0) continue;
    const { scenes: fixedScenes, changedCount } = repairSemanticSceneLinkage(
      bp.scenes,
      bp.epic || row.epic,
      assets
    );
    if (changedCount === 0) continue;

    const unionChars = new Set<string>(bp.characters || []);
    for (const sc of fixedScenes) {
      for (const c of sc.characters || []) {
        if (c) unionChars.add(c);
      }
    }
    const nextBp: MBScriptBlueprint = {
      ...bp,
      characters: Array.from(unionChars),
      scenes: fixedScenes,
    };
    await db.run(
      `UPDATE mb_stories SET script_json = ?::jsonb, characters_json = ?::jsonb, updated_at = NOW() WHERE id = ?`,
      JSON.stringify(nextBp),
      JSON.stringify(Array.from(unionChars)),
      row.id
    );
    storiesUpdated += 1;
    storyScenesFixed += changedCount;
  }

  let scriptsUpdated = 0;
  let scriptScenesFixed = 0;
  const scriptRows = await db.all<{ id: number; epic: MBEpic; script_json: unknown }>(
    `SELECT id, epic, script_json FROM mb_scripts`
  );

  for (const row of scriptRows) {
    const bp = parseBp(row.script_json);
    if (!bp || !Array.isArray(bp.scenes) || bp.scenes.length === 0) continue;
    const { scenes: fixedScenes, changedCount } = repairSemanticSceneLinkage(
      bp.scenes,
      bp.epic || row.epic,
      assets
    );
    if (changedCount === 0) continue;

    const nextBp: MBScriptBlueprint = {
      ...bp,
      scenes: fixedScenes,
    };
    await db.run(
      `UPDATE mb_scripts SET script_json = ?::jsonb, updated_at = NOW() WHERE id = ?`,
      JSON.stringify(nextBp),
      row.id
    );
    scriptsUpdated += 1;
    scriptScenesFixed += changedCount;
  }

  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('mb_rahasya_semantic_linkage_v5', ?, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify({
      migratedAt: new Date().toISOString(),
      storiesUpdated,
      storyScenesFixed,
      scriptsUpdated,
      scriptScenesFixed,
    })
  );

  return {
    skipped: false,
    storiesUpdated,
    storyScenesFixed,
    scriptsUpdated,
    scriptScenesFixed,
  };
}

/**
 * V6 Accuracy Migration:
 * - Upgrades stale generic stand-in paintings across ALL 700 stories (e.g. Dasharatha/Shravan Kumar,
 *   Vyasa/Ganesha, Vidura/Dhritarashtra, Kaikeyi, Kunti, Bhima, Yudhishthira, Ravana/Shiva)
 *   to exact dedicated hero paintings matching each scene's Hindi narration.
 * - Updates rm_dasharatha_shravana_kumar_curse story & existing saved scripts (including Script #34)
 *   with accurate tags, full 45s pacing, and zero event leaks.
 */
export async function migrateMbRahasyaAccuracyV6(db: AppDb): Promise<{
  skipped: boolean;
  storiesUpdated: number;
  storyScenesFixed: number;
  scriptsUpdated: number;
  scriptScenesFixed: number;
}> {
  const marker = await db.get<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'mb_rahasya_accuracy_v6' LIMIT 1`
  );
  if (marker) {
    return {
      skipped: true,
      storiesUpdated: 0,
      storyScenesFixed: 0,
      scriptsUpdated: 0,
      scriptScenesFixed: 0,
    };
  }

  const assets = await listMbVisualAssets(db);
  const parseBp = (raw: unknown): MBScriptBlueprint | null => {
    if (raw && typeof raw === 'object') return raw as MBScriptBlueprint;
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw) as MBScriptBlueprint;
      } catch {
        return null;
      }
    }
    return null;
  };

  let storiesUpdated = 0;
  let storyScenesFixed = 0;
  const seedByKey = new Map(CURATED_MB_STORIES.map((s) => [s.storyKey, s]));
  const storyRows = await db.all<{ id: number; story_key: string; epic: MBEpic; script_json: unknown }>(
    `SELECT id, story_key, epic, script_json FROM mb_stories`
  );

  for (const row of storyRows) {
    const bp = parseBp(row.script_json);
    if (!bp || !Array.isArray(bp.scenes) || bp.scenes.length === 0) continue;

    // For rm_dasharatha_shravana_kumar_curse, refresh full seed blueprint so 45s narration + Dasharatha paintings sync
    if (row.story_key === 'rm_dasharatha_shravana_kumar_curse') {
      const freshSeed = seedByKey.get(row.story_key);
      if (freshSeed) {
        const freshBp = buildBlueprintFromSeed(freshSeed, assets);
        await db.run(
          `UPDATE mb_stories SET script_json = ?::jsonb, characters_json = ?::jsonb, updated_at = NOW() WHERE id = ?`,
          JSON.stringify(freshBp),
          JSON.stringify(freshBp.characters || []),
          row.id
        );
        storiesUpdated += 1;
        storyScenesFixed += freshBp.scenes.length;
        continue;
      }
    }

    const { scenes: fixedScenes, changedCount } = repairSemanticSceneLinkage(
      bp.scenes,
      bp.epic || row.epic,
      assets
    );
    if (changedCount === 0) continue;

    const unionChars = new Set<string>(bp.characters || []);
    for (const sc of fixedScenes) {
      for (const c of sc.characters || []) {
        if (c) unionChars.add(c);
      }
    }
    const nextBp: MBScriptBlueprint = {
      ...bp,
      characters: Array.from(unionChars),
      scenes: fixedScenes,
    };
    await db.run(
      `UPDATE mb_stories SET script_json = ?::jsonb, characters_json = ?::jsonb, updated_at = NOW() WHERE id = ?`,
      JSON.stringify(nextBp),
      JSON.stringify(Array.from(unionChars)),
      row.id
    );
    storiesUpdated += 1;
    storyScenesFixed += changedCount;
  }

  let scriptsUpdated = 0;
  let scriptScenesFixed = 0;
  const scriptRows = await db.all<{ id: number; story_id: number | null; epic: MBEpic; script_json: unknown }>(
    `SELECT id, story_id, epic, script_json FROM mb_scripts`
  );
  const storyKeyById = new Map(storyRows.map((r) => [r.id, r.story_key]));

  for (const row of scriptRows) {
    const bp = parseBp(row.script_json);
    if (!bp || !Array.isArray(bp.scenes) || bp.scenes.length === 0) continue;

    const stKey = row.story_id ? storyKeyById.get(row.story_id) : undefined;
    if (stKey === 'rm_dasharatha_shravana_kumar_curse') {
      const freshSeed = seedByKey.get(stKey);
      if (freshSeed) {
        const freshBp = buildBlueprintFromSeed(freshSeed, assets);
        const safeHookIdx = Math.max(0, Math.min(freshBp.hooks.length - 1, bp.selectedHookIndex ?? 0));
        const activeHook = freshBp.hooks[safeHookIdx] || freshBp.hooks[0];
        if (activeHook && freshBp.scenes[0]) {
          freshBp.selectedHookIndex = safeHookIdx;
          freshBp.hookMood = activeHook.mood;
          freshBp.scenes[0].narrationLine = activeHook.spokenLine;
          freshBp.scenes[0].narrationDevanagari = activeHook.spokenDevanagari || activeHook.spokenLine;
          freshBp.scenes[0].onScreenCaption = activeHook.onScreenText;
          freshBp.scenes[0].captionHighlightWords = activeHook.highlightWords;
        }
        await db.run(
          `UPDATE mb_scripts SET script_json = ?::jsonb, duration_sec = ?, updated_at = NOW() WHERE id = ?`,
          JSON.stringify(freshBp),
          freshBp.durationSec,
          row.id
        );
        scriptsUpdated += 1;
        scriptScenesFixed += freshBp.scenes.length;
        continue;
      }
    }

    const { scenes: fixedScenes, changedCount } = repairSemanticSceneLinkage(
      bp.scenes,
      bp.epic || row.epic,
      assets
    );
    if (changedCount === 0) continue;

    const nextBp: MBScriptBlueprint = {
      ...bp,
      scenes: fixedScenes,
    };
    await db.run(
      `UPDATE mb_scripts SET script_json = ?::jsonb, updated_at = NOW() WHERE id = ?`,
      JSON.stringify(nextBp),
      row.id
    );
    scriptsUpdated += 1;
    scriptScenesFixed += changedCount;
  }

  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('mb_rahasya_accuracy_v6', ?, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify({
      migratedAt: new Date().toISOString(),
      storiesUpdated,
      storyScenesFixed,
      scriptsUpdated,
      scriptScenesFixed,
    })
  );

  return {
    skipped: false,
    storiesUpdated,
    storyScenesFixed,
    scriptsUpdated,
    scriptScenesFixed,
  };
}

/**
 * V7 Zero-Cost Automated QA Migration:
 * - Normalizes Devanagari typos across all 700 mb_stories & all saved mb_scripts (title, summary, hooks, CTA, scenes).
 * - Repairs semantic mismatches using expanded mood/river guards (calm/शांत Chakra & Saraswati river contexts).
 * - Recalculates honest durationSec bucket (30 | 45 | 60 | 90 | 120) from actual Hindi narration word count (~2.6 wps).
 * - Preserves all existing user scripts without deletion.
 */
export async function migrateMbRahasyaAutoQaV7(db: AppDb): Promise<{
  skipped: boolean;
  storiesUpdated: number;
  storyScenesFixed: number;
  storyDurationUpdated: number;
  scriptsUpdated: number;
  scriptScenesFixed: number;
  typosFixed: number;
}> {
  const marker = await db.get<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'mb_rahasya_auto_qa_v7b' LIMIT 1`
  );
  if (marker) {
    return {
      skipped: true,
      storiesUpdated: 0,
      storyScenesFixed: 0,
      storyDurationUpdated: 0,
      scriptsUpdated: 0,
      scriptScenesFixed: 0,
      typosFixed: 0,
    };
  }

  const assets = await listMbVisualAssets(db);
  const parseBp = (raw: unknown): MBScriptBlueprint | null => {
    if (raw && typeof raw === 'object') return raw as MBScriptBlueprint;
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw) as MBScriptBlueprint;
      } catch {
        return null;
      }
    }
    return null;
  };

  let typosFixed = 0;
  const cleanStr = (val: string | undefined): string | undefined => {
    if (typeof val !== 'string' || !val) return val;
    const next = normalizeHindiTypos(val);
    if (next !== val) typosFixed += 1;
    return next;
  };

  const upgradeBlueprint = (bp: MBScriptBlueprint, fallbackEpic: MBEpic) => {
    let changed = false;
    const nextTitle = cleanStr(bp.title) || bp.title;
    if (nextTitle !== bp.title) changed = true;
    const nextCta = cleanStr(bp.ctaLoopLine) || bp.ctaLoopLine;
    if (nextCta !== bp.ctaLoopLine) changed = true;

    const nextHooks = (bp.hooks || []).map((h) => {
      const spokenLine = cleanStr(h.spokenLine) || h.spokenLine;
      const spokenDevanagari = cleanStr(h.spokenDevanagari);
      const onScreenText = cleanStr(h.onScreenText) || h.onScreenText;
      const highlightWords = (h.highlightWords || []).map((w) => cleanStr(w) || w);
      if (
        spokenLine !== h.spokenLine ||
        spokenDevanagari !== h.spokenDevanagari ||
        onScreenText !== h.onScreenText
      ) {
        changed = true;
      }
      return { ...h, spokenLine, spokenDevanagari, onScreenText, highlightWords };
    });

    const safeHookIdx =
      nextHooks.length > 0
        ? Math.max(0, Math.min(nextHooks.length - 1, bp.selectedHookIndex ?? 0))
        : 0;
    const activeHook = nextHooks[safeHookIdx];

    const preScenes = (bp.scenes || []).map((sc, idx) => {
      const nLine = cleanStr(sc.narrationLine) || sc.narrationLine;
      const nDev = cleanStr(sc.narrationDevanagari);
      const cap = cleanStr(sc.onScreenCaption) || sc.onScreenCaption;
      const syncedLine = idx === 0 && activeHook?.spokenLine ? activeHook.spokenLine : nLine;
      const syncedDev = idx === 0 && (activeHook?.spokenDevanagari || activeHook?.spokenLine)
        ? (activeHook.spokenDevanagari || activeHook.spokenLine)
        : nDev;
      const syncedCap = idx === 0 && activeHook?.onScreenText ? activeHook.onScreenText : cap;
      if (syncedLine !== sc.narrationLine || syncedDev !== sc.narrationDevanagari || syncedCap !== sc.onScreenCaption) {
        changed = true;
      }
      return {
        ...sc,
        narrationLine: syncedLine,
        narrationDevanagari: syncedDev,
        onScreenCaption: syncedCap,
        captionHighlightWords: (sc.captionHighlightWords || []).map((w) => cleanStr(w) || w),
      };
    });

    const { scenes: fixedScenes, changedCount } = repairSemanticSceneLinkage(
      preScenes,
      bp.epic || fallbackEpic,
      assets
    );
    if (changedCount > 0) changed = true;

    const estSec = estimateHindiSpeechDurationSec(fixedScenes);
    const honestDur = roundDurationBucket(estSec);
    const durationChanged = bp.durationSec !== honestDur;
    if (durationChanged) changed = true;

    const nextSeoTitle = cleanStr(bp.seoTitle) || bp.seoTitle;
    const nextSeoDescription = cleanStr(bp.seoDescription) || bp.seoDescription;
    if (nextSeoTitle !== bp.seoTitle || nextSeoDescription !== bp.seoDescription) changed = true;
    const nextSocialSeo = bp.socialSeo
      ? {
          youtube: {
            ...bp.socialSeo.youtube,
            title: cleanStr(bp.socialSeo.youtube.title) || bp.socialSeo.youtube.title,
            description: cleanStr(bp.socialSeo.youtube.description) || bp.socialSeo.youtube.description,
          },
          instagram: {
            ...bp.socialSeo.instagram,
            caption: cleanStr(bp.socialSeo.instagram.caption) || bp.socialSeo.instagram.caption,
          },
          facebook: {
            ...bp.socialSeo.facebook,
            title: cleanStr(bp.socialSeo.facebook.title) || bp.socialSeo.facebook.title,
            description: cleanStr(bp.socialSeo.facebook.description) || bp.socialSeo.facebook.description,
          },
          twitter: {
            ...bp.socialSeo.twitter,
            text: cleanStr(bp.socialSeo.twitter.text) || bp.socialSeo.twitter.text,
          },
        }
      : bp.socialSeo;
    if (JSON.stringify(nextSocialSeo) !== JSON.stringify(bp.socialSeo)) changed = true;

    const nextBp: MBScriptBlueprint = {
      ...bp,
      title: nextTitle,
      ctaLoopLine: nextCta,
      seoTitle: nextSeoTitle,
      seoDescription: nextSeoDescription,
      socialSeo: nextSocialSeo,
      hooks: nextHooks,
      selectedHookIndex: safeHookIdx,
      durationSec: honestDur,
      scenes: fixedScenes,
    };

    return { nextBp, changed, changedCount, durationChanged };
  };

  let storiesUpdated = 0;
  let storyScenesFixed = 0;
  let storyDurationUpdated = 0;
  const storyRows = await db.all<{
    id: number;
    epic: MBEpic;
    title: string;
    summary: string;
    script_json: unknown;
  }>(`SELECT id, epic, title, summary, script_json FROM mb_stories`);

  for (const row of storyRows) {
    const bp = parseBp(row.script_json);
    if (!bp || !Array.isArray(bp.scenes) || bp.scenes.length === 0) continue;
    const nextStoryTitle = cleanStr(row.title) || row.title;
    const nextStorySummary = cleanStr(row.summary) || row.summary;
    const { nextBp, changed, changedCount, durationChanged } = upgradeBlueprint(bp, row.epic);

    if (changed || nextStoryTitle !== row.title || nextStorySummary !== row.summary) {
      await db.run(
        `UPDATE mb_stories
         SET title = ?, summary = ?, script_json = ?::jsonb, updated_at = NOW()
         WHERE id = ?`,
        nextStoryTitle,
        nextStorySummary,
        JSON.stringify(nextBp),
        row.id
      );
      storiesUpdated += 1;
      storyScenesFixed += changedCount;
      if (durationChanged) storyDurationUpdated += 1;
    }
  }

  let scriptsUpdated = 0;
  let scriptScenesFixed = 0;
  const scriptRows = await db.all<{
    id: number;
    epic: MBEpic;
    title: string;
    duration_sec: number;
    script_json: unknown;
  }>(`SELECT id, epic, title, duration_sec, script_json FROM mb_scripts`);

  for (const row of scriptRows) {
    const bp = parseBp(row.script_json);
    if (!bp || !Array.isArray(bp.scenes) || bp.scenes.length === 0) continue;
    const nextScriptTitle = cleanStr(row.title) || row.title;
    const { nextBp, changed, changedCount } = upgradeBlueprint(bp, row.epic);

    if (changed || nextScriptTitle !== row.title || Number(row.duration_sec) !== nextBp.durationSec) {
      await db.run(
        `UPDATE mb_scripts
         SET title = ?, duration_sec = ?, script_json = ?::jsonb, updated_at = NOW()
         WHERE id = ?`,
        nextScriptTitle,
        nextBp.durationSec,
        JSON.stringify(nextBp),
        row.id
      );
      scriptsUpdated += 1;
      scriptScenesFixed += changedCount;
    }
  }

  const summary = {
    migratedAt: new Date().toISOString(),
    storiesUpdated,
    storyScenesFixed,
    storyDurationUpdated,
    scriptsUpdated,
    scriptScenesFixed,
    typosFixed,
  };
  await db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('mb_rahasya_auto_qa_v7b', ?, NOW())
     ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    JSON.stringify(summary)
  );
  console.log('[migration:v7]', JSON.stringify(summary));

  return { skipped: false, ...summary };
}
