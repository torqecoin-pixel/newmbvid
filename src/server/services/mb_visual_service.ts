import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { config } from '../config';
import type { AppDb } from '../db/app_db';
import {
  MB_BRAND_DEFAULTS,
  MB_CROP_PRESETS,
  MB_EPIC_LABELS,
  MB_EPIC_LABELS_HI,
  MB_MOOD_THEMES,
  MB_PILLAR_LABELS,
  MB_PILLAR_LABELS_HI,
  MB_ROLE_LABELS_HI,
  formatSourceBadgeHi,
  normalizeCharacterId,
  type MBCropPreset,
  type MBEpic,
  type MBMoodThemeId,
  type MBPillar,
  type MBSceneBeat,
  type MBShotType,
  type MBSourceType,
  type MBVisualAssetRecord,
} from '../../shared/mbRahasyaTypes';

export interface BuiltinAssetSpec {
  assetKey: string;
  filePrefix: string;
  title: string;
  epic: MBEpic;
  characters: string[];
  moodTags: MBMoodThemeId[];
  shotType: MBShotType;
}

export const BUILTIN_ASSET_SPECS: BuiltinAssetSpec[] = [
  // Dedicated Barbarika / Khatu Shyam / Kurukshetra authentic paintings
  {
    assetKey: 'mb_builtin_barbarika_hilltop',
    filePrefix: 'mb_barbarika_hilltop_',
    title: 'Barbarika — Hilltop Sheesh Daan Darshan',
    epic: 'mahabharata',
    characters: ['barbarika'],
    moodTags: ['dwarka_sapphire', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_barbarika_arrows',
    filePrefix: 'mb_barbarika_arrows_',
    title: 'Barbarika — Three Divine Arrows',
    epic: 'mahabharata',
    characters: ['barbarika'],
    moodTags: ['dwarka_sapphire', 'kurukshetra_ember'],
    shotType: 'action_midshot',
  },
  {
    assetKey: 'mb_builtin_krishna_peepal',
    filePrefix: 'mb_krishna_peepal_',
    title: 'Shri Krishna — Peepal Tree Leaf Test',
    epic: 'mahabharata',
    characters: ['krishna', 'barbarika'],
    moodTags: ['ayodhya_dawn', 'dwarka_sapphire', 'dandaka_mist'],
    shotType: 'duo_confrontation',
  },
  {
    assetKey: 'mb_builtin_krishna_chakra',
    filePrefix: 'mb_krishna_chakra_',
    title: 'Parthasarathi Krishna — Sudarshan Chakra',
    epic: 'mahabharata',
    characters: ['krishna'],
    moodTags: ['dwarka_sapphire', 'kurukshetra_ember'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_shakti_vision',
    filePrefix: 'mb_shakti_vision_',
    title: 'Adi Shakti — Divine Vision Over Kurukshetra',
    epic: 'connection',
    characters: ['adi_shakti'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian', 'dwarka_sapphire'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_khatu_temple',
    filePrefix: 'mb_khatu_temple_',
    title: 'Khatu Shyam — Hilltop Temple at Dawn',
    epic: 'mahabharata',
    characters: ['barbarika'],
    moodTags: ['kailash_silver', 'ayodhya_dawn', 'dwarka_sapphire'],
    shotType: 'establishing_wide',
  },
  // Core built-in MB Rahasya paintings (strict character tags only!)
  {
    assetKey: 'mb_builtin_krishna_arjun',
    filePrefix: 'mb_krishna_arjun_',
    title: 'Krishna & Arjun — Kurukshetra Chariot',
    epic: 'mahabharata',
    characters: ['krishna', 'arjun'],
    moodTags: ['kurukshetra_ember', 'dwarka_sapphire'],
    shotType: 'duo_confrontation',
  },
  {
    assetKey: 'mb_builtin_krishna_portrait',
    filePrefix: 'mb_krishna_portrait_',
    title: 'Lord Krishna — Cosmic Portrait',
    epic: 'mahabharata',
    characters: ['krishna'],
    moodTags: ['dwarka_sapphire', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_arjun_warrior',
    filePrefix: 'mb_arjun_warrior_',
    title: 'Arjun — Gandiva Warrior at Dusk',
    epic: 'mahabharata',
    characters: ['arjun'],
    moodTags: ['kurukshetra_ember', 'kailash_silver', 'lanka_obsidian'],
    shotType: 'action_midshot',
  },
  {
    assetKey: 'mb_builtin_karna_surya',
    filePrefix: 'mb_karna_surya_',
    title: 'Karna — Suryaputra in Golden Kavach',
    epic: 'mahabharata',
    characters: ['karna', 'surya'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_hanuman_epic',
    filePrefix: 'mb_hanuman_epic_',
    title: 'Lord Hanuman — Over Lanka Cliffs',
    epic: 'connection',
    characters: ['hanuman'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember', 'ayodhya_dawn', 'kailash_silver'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_ram_ayodhya',
    filePrefix: 'mb_ram_ayodhya_',
    title: 'Lord Ram — Dandaka Forest Dawn',
    epic: 'ramayana',
    characters: ['ram'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist', 'kailash_silver'],
    shotType: 'establishing_wide',
  },
  // Six additional dedicated hero paintings (Bhishma, Abhimanyu, Draupadi, Ravana, Ashwatthama, Lakshman)
  {
    assetKey: 'mb_builtin_bhishma_arrows',
    filePrefix: 'mb_bhishma_arrows_',
    title: 'Bhishma Pitamah — Shara-Shayya at Dusk',
    epic: 'mahabharata',
    characters: ['bhishma'],
    moodTags: ['kurukshetra_ember', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_abhimanyu_chakravyuha',
    filePrefix: 'mb_abhimanyu_chakravyuha_',
    title: 'Abhimanyu — Inside the Chakravyuha',
    epic: 'mahabharata',
    characters: ['abhimanyu'],
    moodTags: ['kurukshetra_ember'],
    shotType: 'action_midshot',
  },
  {
    assetKey: 'mb_builtin_draupadi_fire',
    filePrefix: 'mb_draupadi_fire_',
    title: 'Draupadi — Yajnaseni Born of Sacred Fire',
    epic: 'mahabharata',
    characters: ['draupadi'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_ravana_lanka',
    filePrefix: 'mb_ravana_lanka_',
    title: 'Ravana — Scholar-King of Golden Lanka',
    epic: 'ramayana',
    characters: ['ravana'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_ashwatthama_night',
    filePrefix: 'mb_ashwatthama_night_',
    title: 'Ashwatthama — The Cursed Immortal',
    epic: 'mahabharata',
    characters: ['ashwatthama'],
    moodTags: ['lanka_obsidian', 'dwarka_sapphire'],
    shotType: 'dramatic_closeup',
  },
  {
    assetKey: 'mb_builtin_lakshman_rekha',
    filePrefix: 'mb_lakshman_rekha_',
    title: 'Lakshman — Panchavati & Lakshman Rekha',
    epic: 'ramayana',
    characters: ['lakshman'],
    moodTags: ['dandaka_mist', 'ayodhya_dawn'],
    shotType: 'action_midshot',
  },
  // Six additional dedicated hero paintings (Shiva, Bhima, Yudhishthira, Drona, Shakuni, Parashurama)
  {
    assetKey: 'mb_builtin_shiva_kailash',
    filePrefix: 'mb_shiva_kailash_',
    title: 'Lord Shiva — Mahadev at Mount Kailash',
    epic: 'connection',
    characters: ['shiva'],
    moodTags: ['kailash_silver', 'dwarka_sapphire'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_bhima_gada',
    filePrefix: 'mb_bhima_gada_',
    title: 'Bhima — Vrikodara with Golden Gada',
    epic: 'mahabharata',
    characters: ['bhima'],
    moodTags: ['kurukshetra_ember'],
    shotType: 'action_midshot',
  },
  {
    assetKey: 'mb_builtin_yudhishthira_dharma',
    filePrefix: 'mb_yudhishthira_dharma_',
    title: 'Yudhishthira — Dharmaraj at Sunrise',
    epic: 'mahabharata',
    characters: ['yudhishthira'],
    moodTags: ['ayodhya_dawn', 'kurukshetra_ember', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_drona_acharya',
    filePrefix: 'mb_drona_acharya_',
    title: 'Guru Dronacharya — Master Archer',
    epic: 'mahabharata',
    characters: ['drona'],
    moodTags: ['kurukshetra_ember'],
    shotType: 'action_midshot',
  },
  {
    assetKey: 'mb_builtin_shakuni_dice',
    filePrefix: 'mb_shakuni_dice_',
    title: 'Shakuni — Dice Hall Strategist',
    epic: 'mahabharata',
    characters: ['shakuni'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember'],
    shotType: 'dramatic_closeup',
  },
  {
    assetKey: 'mb_builtin_parashuram_axe',
    filePrefix: 'mb_parashuram_axe_',
    title: 'Bhagwan Parashurama — Sahyadri Dawn',
    epic: 'connection',
    characters: ['parashuram'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  // Existing devotional deity artwork previously unregistered
  {
    assetKey: 'mb_builtin_deity_shera_wali',
    filePrefix: 'deity_shera_wali_mata_',
    title: 'Maa Shera Wali — Adi Shakti Darshan',
    epic: 'connection',
    characters: ['adi_shakti'],
    moodTags: ['kurukshetra_ember', 'ayodhya_dawn'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_deity_hanuman',
    filePrefix: 'deity_hanuman_ji_',
    title: 'Shri Hanuman Ji — Devotional Portrait',
    epic: 'connection',
    characters: ['hanuman'],
    moodTags: ['kurukshetra_ember', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_deity_vishnu',
    filePrefix: 'deity_vishnu_ji_',
    title: 'Bhagwan Shri Vishnu — Cosmic Darshan',
    epic: 'connection',
    characters: ['vishnu', 'krishna'],
    moodTags: ['dwarka_sapphire', 'kailash_silver'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_deity_brahma',
    filePrefix: 'deity_brahma_ji_',
    title: 'Bhagwan Brahma Ji — Sacred Lotus',
    epic: 'connection',
    characters: ['brahma'],
    moodTags: ['ayodhya_dawn', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_deity_laxmi',
    filePrefix: 'deity_laxmi_mata_',
    title: 'Mata Lakshmi — Sacred Grace',
    epic: 'connection',
    characters: ['lakshmi'],
    moodTags: ['ayodhya_dawn', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_duryodhana_throne',
    filePrefix: 'mb_duryodhana_throne_',
    title: 'Duryodhana — Hastinapur Imperial Throne',
    epic: 'mahabharata',
    characters: ['duryodhana'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_sita_ashoka',
    filePrefix: 'mb_sita_ashoka_',
    title: 'Mata Sita — Ashoka Vatika Serene Grace',
    epic: 'ramayana',
    characters: ['sita'],
    moodTags: ['dandaka_mist', 'ayodhya_dawn', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_kunti_dawn',
    filePrefix: 'mb_kunti_dawn_',
    title: 'Mata Kunti — Prayer at Dawn',
    epic: 'mahabharata',
    characters: ['kunti'],
    moodTags: ['ayodhya_dawn', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_vibhishan_lanka',
    filePrefix: 'mb_vibhishan_lanka_',
    title: 'Vibhishan — Dharma in Golden Lanka',
    epic: 'ramayana',
    characters: ['vibhishan'],
    moodTags: ['lanka_obsidian', 'dwarka_sapphire'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_vyasa_sage',
    filePrefix: 'mb_vyasa_sage_',
    title: 'Maharshi Vedavyasa — Himalayan Cave',
    epic: 'mahabharata',
    characters: ['vyasa'],
    moodTags: ['kailash_silver', 'dwarka_sapphire'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_vidura_sabha',
    filePrefix: 'mb_vidura_sabha_',
    title: 'Mahatma Vidura — Counsel in Sabha',
    epic: 'mahabharata',
    characters: ['vidura'],
    moodTags: ['dwarka_sapphire', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_ganesha_vedic',
    filePrefix: 'vedic_ganesh_centerpiece_',
    title: 'Shri Ganesha — Vighnaharta Scribe',
    epic: 'connection',
    characters: ['ganesha'],
    moodTags: ['ayodhya_dawn', 'kurukshetra_ember'],
    shotType: 'divine_reveal',
  },
  // 16 additional dedicated epic character & environment paintings
  {
    assetKey: 'mb_builtin_sugriva_vanara',
    filePrefix: 'mb_sugriva_vanara_',
    title: 'Sugriva — Vanara King of Kishkindha',
    epic: 'ramayana',
    characters: ['sugriva'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_ram_coronation_ocean',
    filePrefix: 'mb_ram_coronation_ocean_',
    title: 'Shri Ram & Vibhishan — Coronation by the Ocean',
    epic: 'ramayana',
    characters: ['ram', 'vibhishan'],
    moodTags: ['ayodhya_dawn', 'dwarka_sapphire', 'lanka_obsidian'],
    shotType: 'duo_confrontation',
  },
  {
    assetKey: 'mb_builtin_jatayu_flight',
    filePrefix: 'mb_jatayu_flight_',
    title: 'Jatayu — Guardian Eagle Over Dandaka',
    epic: 'ramayana',
    characters: ['jatayu'],
    moodTags: ['dandaka_mist', 'ayodhya_dawn', 'kurukshetra_ember'],
    shotType: 'action_midshot',
  },
  {
    assetKey: 'mb_builtin_ram_setu_ocean',
    filePrefix: 'mb_ram_setu_ocean_',
    title: 'Ram Setu — Floating Stone Bridge at Dawn',
    epic: 'ramayana',
    characters: ['nal', 'neel', 'ram', 'sugriva'],
    moodTags: ['dwarka_sapphire', 'ayodhya_dawn'],
    shotType: 'establishing_wide',
  },
  {
    assetKey: 'mb_builtin_kumbhakarna_lanka',
    filePrefix: 'mb_kumbhakarna_lanka_',
    title: 'Kumbhakarna — Giant Warrior of Lanka',
    epic: 'ramayana',
    characters: ['kumbhakarna'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_indrajit_clouds',
    filePrefix: 'mb_indrajit_clouds_',
    title: 'Indrajit (Meghnad) — Storm Cloud Archer',
    epic: 'ramayana',
    characters: ['indrajit'],
    moodTags: ['lanka_obsidian', 'dwarka_sapphire'],
    shotType: 'action_midshot',
  },
  {
    assetKey: 'mb_builtin_indra_thunder',
    filePrefix: 'mb_indra_thunder_',
    title: 'Lord Indra — King of Devas with Vajra',
    epic: 'connection',
    characters: ['indra'],
    moodTags: ['dwarka_sapphire', 'lanka_obsidian'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_surya_chariot',
    filePrefix: 'mb_surya_chariot_',
    title: 'Lord Surya — Solar Chariot at Dawn',
    epic: 'connection',
    characters: ['surya'],
    moodTags: ['ayodhya_dawn', 'kurukshetra_ember'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_gandhari_blindfold',
    filePrefix: 'mb_gandhari_blindfold_',
    title: 'Mata Gandhari — Queen of Hastinapur',
    epic: 'mahabharata',
    characters: ['gandhari'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_balarama_plough',
    filePrefix: 'mb_balarama_plough_',
    title: 'Lord Balarama — Haladhara at Yamuna Dawn',
    epic: 'mahabharata',
    characters: ['balarama'],
    moodTags: ['dwarka_sapphire', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_narada_veena',
    filePrefix: 'mb_narada_veena_',
    title: 'Devarshi Narada — Celestial Sage with Veena',
    epic: 'connection',
    characters: ['narada'],
    moodTags: ['dwarka_sapphire', 'kailash_silver'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_ekalavya_archery',
    filePrefix: 'mb_ekalavya_archery_',
    title: 'Ekalavya — Devotion Before Guru Statue',
    epic: 'mahabharata',
    characters: ['ekalavya'],
    moodTags: ['dandaka_mist', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_dhritarashtra_court',
    filePrefix: 'mb_dhritarashtra_court_',
    title: 'King Dhritarashtra — Hastinapur Sabha Throne',
    epic: 'mahabharata',
    characters: ['dhritarashtra'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_bharata_paduka',
    filePrefix: 'mb_bharata_paduka_',
    title: 'Prince Bharata — Devotion Before Charan Paduka',
    epic: 'ramayana',
    characters: ['bharata'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_bali_vanara_king',
    filePrefix: 'mb_bali_vanara_king_',
    title: 'King Vali (Bali) — Mighty Monarch of Kishkindha',
    epic: 'ramayana',
    characters: ['bali'],
    moodTags: ['kurukshetra_ember', 'dandaka_mist', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_yama_dharmaraj',
    filePrefix: 'mb_yama_dharmaraj_',
    title: 'Yama Dharmaraj — Cosmic Judge of Karma',
    epic: 'connection',
    characters: ['yama'],
    moodTags: ['dwarka_sapphire', 'lanka_obsidian', 'kailash_silver'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_shabri_ram',
    filePrefix: 'mb_shabri_ram_',
    title: 'Mata Shabri & Shri Ram — Forest Ashram Devotion',
    epic: 'ramayana',
    characters: ['shabri', 'ram'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist'],
    shotType: 'duo_confrontation',
  },
  // Batch 1 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_kubera_treasurer',
    filePrefix: 'mb_kubera_treasurer_',
    title: 'Lord Kubera — Treasurer of Devas & Pushpaka',
    epic: 'connection',
    characters: ['kubera'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_saraswati_wisdom',
    filePrefix: 'mb_saraswati_wisdom_',
    title: 'Mata Saraswati — Goddess of Wisdom & Veena',
    epic: 'connection',
    characters: ['saraswati'],
    moodTags: ['kailash_silver', 'dwarka_sapphire', 'ayodhya_dawn'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_hidimba_forest',
    filePrefix: 'mb_hidimba_forest_',
    title: 'Hidimba — Noble Forest Queen of Himalayas',
    epic: 'mahabharata',
    characters: ['hidimba'],
    moodTags: ['dandaka_mist', 'kailash_silver', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_kaushalya_ayodhya',
    filePrefix: 'mb_kaushalya_ayodhya_',
    title: 'Mata Kaushalya — Sunrise Prayer in Ayodhya',
    epic: 'ramayana',
    characters: ['kaushalya'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_kaikeyi_palace',
    filePrefix: 'mb_kaikeyi_palace_',
    title: 'Queen Kaikeyi — Royal Shadowed Pillar',
    epic: 'ramayana',
    characters: ['kaikeyi'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_vishwamitra_sage',
    filePrefix: 'mb_vishwamitra_sage_',
    title: 'Maharshi Vishwamitra — Sacred Yajna Ashram',
    epic: 'ramayana',
    characters: ['vishwamitra'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  // Batch 2 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_agni_dev',
    filePrefix: 'mb_agni_dev_',
    title: 'Agni Dev — Sacred Vedic Fire Altar',
    epic: 'connection',
    characters: ['agni'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_ashwini_kumaras',
    filePrefix: 'mb_ashwini_kumaras_',
    title: 'Ashwini Kumaras — Twin Celestial Physicians',
    epic: 'mahabharata',
    characters: ['ashwini'],
    moodTags: ['ayodhya_dawn', 'kailash_silver', 'dandaka_mist'],
    shotType: 'duo_confrontation',
  },
  {
    assetKey: 'mb_builtin_dasharatha_king',
    filePrefix: 'mb_dasharatha_king_',
    title: 'King Dasharatha — Monarch of Ayodhya',
    epic: 'ramayana',
    characters: ['dasharatha'],
    moodTags: ['ayodhya_dawn', 'kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_ghatotkacha_warrior',
    filePrefix: 'mb_ghatotkacha_warrior_',
    title: 'Ghatotkacha — Night Titan of Kurukshetra',
    epic: 'mahabharata',
    characters: ['ghatotkacha'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian', 'dwarka_sapphire'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_kripacharya_guru',
    filePrefix: 'mb_kripacharya_guru_',
    title: 'Acharya Kripacharya — Kulaguru of Hastinapur',
    epic: 'mahabharata',
    characters: ['kripacharya'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_parikshit_king',
    filePrefix: 'mb_parikshit_king_',
    title: 'King Parikshit — Ganges Dawn Meditation',
    epic: 'mahabharata',
    characters: ['parikshit'],
    moodTags: ['ayodhya_dawn', 'dwarka_sapphire', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  // Batch 3 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_parvati_devi',
    filePrefix: 'mb_parvati_devi_',
    title: 'Mata Parvati — Himalayan Lotus Sanctuary',
    epic: 'connection',
    characters: ['parvati'],
    moodTags: ['kailash_silver', 'ayodhya_dawn', 'dandaka_mist'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_shishupala_king',
    filePrefix: 'mb_shishupala_king_',
    title: 'King Shishupala — Indraprastha Assembly Hall',
    epic: 'mahabharata',
    characters: ['shishupala'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_valmiki_sage',
    filePrefix: 'mb_valmiki_sage_',
    title: 'Maharshi Valmiki — Tamasa River Adikavi',
    epic: 'ramayana',
    characters: ['valmiki'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_vasishtha_guru',
    filePrefix: 'mb_vasishtha_guru_',
    title: 'Maharshi Vasishtha — Kulaguru of Ayodhya',
    epic: 'ramayana',
    characters: ['vasishtha'],
    moodTags: ['ayodhya_dawn', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_vayu_dev',
    filePrefix: 'mb_vayu_dev_',
    title: 'Vayu Dev — Lord of Wind & Tempest',
    epic: 'connection',
    characters: ['vayu'],
    moodTags: ['dwarka_sapphire', 'kailash_silver', 'lanka_obsidian'],
    shotType: 'divine_reveal',
  },
  // Batch 4 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_angada_envoy',
    filePrefix: 'mb_angada_envoy_',
    title: 'Prince Angada — Unwavering Envoy in Lanka',
    epic: 'ramayana',
    characters: ['angada'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_shatrughna_guardian',
    filePrefix: 'mb_shatrughna_guardian_',
    title: 'Prince Shatrughna — Vigilant Guardian of Ayodhya',
    epic: 'ramayana',
    characters: ['shatrughna'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_jambavan_sage',
    filePrefix: 'mb_jambavan_sage_',
    title: 'Jambavan — Ancient Bear-King of Two Yugas',
    epic: 'ramayana',
    characters: ['jambavan'],
    moodTags: ['kailash_silver', 'dandaka_mist', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_janaka_videha',
    filePrefix: 'mb_janaka_videha_',
    title: 'Rajarshi Janaka — Philosopher-King of Mithila',
    epic: 'ramayana',
    characters: ['janaka'],
    moodTags: ['ayodhya_dawn', 'dwarka_sapphire'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_uttara_matsya',
    filePrefix: 'mb_uttara_matsya_',
    title: 'Princess Uttara — Divine Protection Over Cradle',
    epic: 'mahabharata',
    characters: ['uttara'],
    moodTags: ['dwarka_sapphire', 'ayodhya_dawn'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_nakula_swordsman',
    filePrefix: 'mb_nakula_swordsman_',
    title: 'Prince Nakula — Master Swordsman & Horseman',
    epic: 'mahabharata',
    characters: ['nakula'],
    moodTags: ['ayodhya_dawn', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  // Batch 5 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_satyaki_yadava',
    filePrefix: 'mb_satyaki_yadava_',
    title: 'Satyaki — Steadfast Yadava Hero of Kurukshetra',
    epic: 'mahabharata',
    characters: ['satyaki'],
    moodTags: ['kurukshetra_ember', 'dwarka_sapphire'],
    shotType: 'action_midshot',
  },
  {
    assetKey: 'mb_builtin_subhadra_dwarka',
    filePrefix: 'mb_subhadra_dwarka_',
    title: 'Princess Subhadra — Evening Diya of Dwarka',
    epic: 'mahabharata',
    characters: ['subhadra'],
    moodTags: ['dwarka_sapphire', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_agastya_sage',
    filePrefix: 'mb_agastya_sage_',
    title: 'Maharshi Agastya — Southern Sage of Ocean',
    epic: 'connection',
    characters: ['agastya'],
    moodTags: ['dwarka_sapphire', 'ayodhya_dawn', 'dandaka_mist'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_drupada_panchala',
    filePrefix: 'mb_drupada_panchala_',
    title: 'King Drupada — Sacred Fire Monarch of Panchala',
    epic: 'mahabharata',
    characters: ['drupada'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_sanjaya_vision',
    filePrefix: 'mb_sanjaya_vision_',
    title: 'Sanjaya — Divya-Drishti Narrator of Gita',
    epic: 'mahabharata',
    characters: ['sanjaya'],
    moodTags: ['dwarka_sapphire', 'kailash_silver'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_dhrishtadyumna_hero',
    filePrefix: 'mb_dhrishtadyumna_hero_',
    title: 'Dhrishtadyumna — Fire-Born Commander of Pandavas',
    epic: 'mahabharata',
    characters: ['dhrishtadyumna'],
    moodTags: ['kurukshetra_ember'],
    shotType: 'action_midshot',
  },
  // Batch 6 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_guha_nishadraj',
    filePrefix: 'mb_guha_nishadraj_',
    title: 'Nishadaraj Guha — Devoted Boatman-King of Ganga',
    epic: 'ramayana',
    characters: ['guha'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_mandodari_lanka',
    filePrefix: 'mb_mandodari_lanka_',
    title: 'Queen Mandodari — Wise Empress of Golden Lanka',
    epic: 'ramayana',
    characters: ['mandodari'],
    moodTags: ['lanka_obsidian', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_sahadeva_pandava',
    filePrefix: 'mb_sahadeva_pandava_',
    title: 'Prince Sahadeva — Seer-Warrior Under Starlight',
    epic: 'mahabharata',
    characters: ['sahadeva'],
    moodTags: ['dwarka_sapphire', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_sampati_vulture',
    filePrefix: 'mb_sampati_vulture_',
    title: 'Sampati — Far-Sighted Guardian Over Ocean Horizon',
    epic: 'ramayana',
    characters: ['sampati'],
    moodTags: ['ayodhya_dawn', 'lanka_obsidian'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_satyavati_hastinapur',
    filePrefix: 'mb_satyavati_hastinapur_',
    title: 'Queen Satyavati — Matriarch of Hastinapur Ghat',
    epic: 'mahabharata',
    characters: ['satyavati'],
    moodTags: ['ayodhya_dawn', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_tara_kishkindha',
    filePrefix: 'mb_tara_kishkindha_',
    title: 'Queen Tara — Wise Panchakanya of Kishkindha',
    epic: 'ramayana',
    characters: ['tara'],
    moodTags: ['dandaka_mist', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  // Batch 7 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_varuna_ocean',
    filePrefix: 'mb_varuna_ocean_',
    title: 'Varuna Dev — Cosmic Sovereign of Oceans',
    epic: 'connection',
    characters: ['varuna'],
    moodTags: ['dwarka_sapphire', 'lanka_obsidian'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_amba_vow',
    filePrefix: 'mb_amba_vow_',
    title: 'Princess Amba — Fiery Vow in Himalayas',
    epic: 'mahabharata',
    characters: ['amba'],
    moodTags: ['kurukshetra_ember', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_lankini_gate',
    filePrefix: 'mb_lankini_gate_',
    title: 'Lankini — Guardian Spirit of Golden Lanka Gate',
    epic: 'ramayana',
    characters: ['lankini'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_lav_kush',
    filePrefix: 'mb_lav_kush_',
    title: 'Luv & Kush — Twin Princes of Valmiki Ashram',
    epic: 'ramayana',
    characters: ['lav_kush'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_madri_madra',
    filePrefix: 'mb_madri_madra_',
    title: 'Mata Madri — Queen of Himalayan Dawn',
    epic: 'mahabharata',
    characters: ['madri'],
    moodTags: ['kailash_silver', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_pandu_forest',
    filePrefix: 'mb_pandu_forest_',
    title: 'King Pandu — Noble Exile of Cedar Woods',
    epic: 'mahabharata',
    characters: ['pandu'],
    moodTags: ['dandaka_mist', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  // Batch 8 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_shantanu_ganga',
    filePrefix: 'mb_shantanu_ganga_',
    title: 'King Shantanu — Kuru Monarch on Ganga Terrace',
    epic: 'mahabharata',
    characters: ['shantanu'],
    moodTags: ['ayodhya_dawn', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_shikhandi_warrior',
    filePrefix: 'mb_shikhandi_warrior_',
    title: 'Shikhandi — Unwavering Panchala Archer',
    epic: 'mahabharata',
    characters: ['shikhandi'],
    moodTags: ['kurukshetra_ember'],
    shotType: 'action_midshot',
  },
  {
    assetKey: 'mb_builtin_sumitra_ayodhya',
    filePrefix: 'mb_sumitra_ayodhya_',
    title: 'Mata Sumitra — Graceful Queen of Ayodhya Dawn',
    epic: 'ramayana',
    characters: ['sumitra'],
    moodTags: ['ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_surpanakha_forest',
    filePrefix: 'mb_surpanakha_forest_',
    title: 'Surpanakha — Shadow in Moonlit Dandaka Forest',
    epic: 'ramayana',
    characters: ['surpanakha'],
    moodTags: ['dandaka_mist', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_susharma_trigarta',
    filePrefix: 'mb_susharma_trigarta_',
    title: 'King Susharma — Samsaptaka Fire Oath of Trigarta',
    epic: 'mahabharata',
    characters: ['susharma'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'action_midshot',
  },
  {
    assetKey: 'mb_builtin_trijata_ashoka',
    filePrefix: 'mb_trijata_ashoka_',
    title: 'Trijata — Prophetic Dawn Beneath Ashoka Tree',
    epic: 'ramayana',
    characters: ['trijata'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist'],
    shotType: 'hero_portrait',
  },
  // Batch 9 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_urmila_vigil',
    filePrefix: 'mb_urmila_vigil_',
    title: 'Princess Urmila — Silent 14-Year Vigil of Ayodhya',
    epic: 'ramayana',
    characters: ['urmila'],
    moodTags: ['ayodhya_dawn', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_adhiratha_chariot',
    filePrefix: 'mb_adhiratha_chariot_',
    title: 'Adhiratha — Dawn Basket & Chariot on Ganga',
    epic: 'mahabharata',
    characters: ['adhiratha'],
    moodTags: ['ayodhya_dawn', 'dwarka_sapphire'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_ahiravana_patala',
    filePrefix: 'mb_ahiravana_patala_',
    title: 'Ahiravana — Sorcerer King of Patala Lanka',
    epic: 'ramayana',
    characters: ['ahiravana'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_aksha_lanka',
    filePrefix: 'mb_aksha_lanka_',
    title: 'Prince Aksha Kumar — Golden Chariot of Lanka',
    epic: 'ramayana',
    characters: ['aksha_kumar'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'action_midshot',
  },
  {
    assetKey: 'mb_builtin_chandra_moon',
    filePrefix: 'mb_chandra_moon_',
    title: 'Chandra Dev — Radiant Sovereign of Moonlit Ocean',
    epic: 'connection',
    characters: ['chandra'],
    moodTags: ['kailash_silver', 'dwarka_sapphire'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_jarasandha_magadha',
    filePrefix: 'mb_jarasandha_magadha_',
    title: 'King Jarasandha — Torchlit Arena of Girivraja',
    epic: 'mahabharata',
    characters: ['jarasandha'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  // Batch 10 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_jayadratha_sindhu',
    filePrefix: 'mb_jayadratha_sindhu_',
    title: 'Jayadratha — Crimson Dusk Watch of Sindhu',
    epic: 'mahabharata',
    characters: ['jayadratha'],
    moodTags: ['kurukshetra_ember', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_kartikeya_vel',
    filePrefix: 'mb_kartikeya_vel_',
    title: 'Lord Kartikeya — Devasenapati with Blazing Vel',
    epic: 'connection',
    characters: ['kartikeya'],
    moodTags: ['ayodhya_dawn', 'kurukshetra_ember'],
    shotType: 'divine_reveal',
  },
  {
    assetKey: 'mb_builtin_manthara_shadow',
    filePrefix: 'mb_manthara_shadow_',
    title: 'Manthara — Whisper in Ayodhya Jharokha Shadows',
    epic: 'ramayana',
    characters: ['manthara'],
    moodTags: ['lanka_obsidian', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_maricha_deer',
    filePrefix: 'mb_maricha_deer_',
    title: 'Maricha — Enchanted Golden Deer of Dandaka',
    epic: 'ramayana',
    characters: ['maricha'],
    moodTags: ['dandaka_mist', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_rukmini_letter',
    filePrefix: 'mb_rukmini_letter_',
    title: 'Mata Rukmini — Sacred Golden Letter of Dwarka',
    epic: 'mahabharata',
    characters: ['rukmini'],
    moodTags: ['ayodhya_dawn', 'dwarka_sapphire'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_shalya_chariot',
    filePrefix: 'mb_shalya_chariot_',
    title: 'King Shalya — Madra Monarch on War Chariot',
    epic: 'mahabharata',
    characters: ['shalya'],
    moodTags: ['kurukshetra_ember', 'ayodhya_dawn'],
    shotType: 'action_midshot',
  },
  // Batch 11 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_sumantra_sarayu',
    filePrefix: 'mb_sumantra_sarayu_',
    title: 'Sumantra — Empty Chariot on Sarayu Bank',
    epic: 'ramayana',
    characters: ['sumantra'],
    moodTags: ['ayodhya_dawn', 'dandaka_mist'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_yuyutsu_dharma',
    filePrefix: 'mb_yuyutsu_dharma_',
    title: 'Yuyutsu — Lone Kaurava Choosing Dharma',
    epic: 'mahabharata',
    characters: ['yuyutsu'],
    moodTags: ['ayodhya_dawn', 'dwarka_sapphire'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_ambika_palace',
    filePrefix: 'mb_ambika_palace_',
    title: 'Queen Ambika — Twilight Arch of Hastinapur',
    epic: 'mahabharata',
    characters: ['ambika'],
    moodTags: ['ayodhya_dawn', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_babruvahana_manipur',
    filePrefix: 'mb_babruvahana_manipur_',
    title: 'King Babruvahana — Emerald Crown of Manipura',
    epic: 'mahabharata',
    characters: ['babruvahana'],
    moodTags: ['dandaka_mist', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_bhurishrava_meditation',
    filePrefix: 'mb_bhurishrava_meditation_',
    title: 'Bhurishrava — Twilight Prayer on Battlefield',
    epic: 'mahabharata',
    characters: ['bhurishrava'],
    moodTags: ['kurukshetra_ember', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_duhsasana_sabha',
    filePrefix: 'mb_duhsasana_sabha_',
    title: 'Duhsasana — Fierce Sentinel of Kuru Sabha',
    epic: 'mahabharata',
    characters: ['duhsasana'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  // Batch 12 dedicated character portraits (Zero-AI Vault coverage expansion)
  {
    assetKey: 'mb_builtin_janamejaya_yajna',
    filePrefix: 'mb_janamejaya_yajna_',
    title: 'King Janamejaya — Sacred Sarpa Satra Altar',
    epic: 'mahabharata',
    characters: ['janamejaya'],
    moodTags: ['ayodhya_dawn', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_kalanemi_pond',
    filePrefix: 'mb_kalanemi_pond_',
    title: 'Kalanemi — Deceptive Hermit at Lotus Pond',
    epic: 'ramayana',
    characters: ['kalanemi'],
    moodTags: ['dandaka_mist', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_makaradhwaja_gate',
    filePrefix: 'mb_makaradhwaja_gate_',
    title: 'Makaradhwaja — Guardian of Patala Cavern Gate',
    epic: 'ramayana',
    characters: ['makaradhwaja'],
    moodTags: ['dwarka_sapphire', 'lanka_obsidian'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_radha_cottage',
    filePrefix: 'mb_radha_cottage_',
    title: 'Mata Radha — Warm Dawn Lamp of Ganga Bank',
    epic: 'mahabharata',
    characters: ['radha'],
    moodTags: ['ayodhya_dawn', 'kailash_silver'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_tadaka_forest',
    filePrefix: 'mb_tadaka_forest_',
    title: 'Tadaka — Shadowy Spirit of Dandaka Forest',
    epic: 'ramayana',
    characters: ['tadaka'],
    moodTags: ['dandaka_mist', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_vikarna_sabha',
    filePrefix: 'mb_vikarna_sabha_',
    title: 'Vikarna — Lone Voice of Dharma in Kuru Sabha',
    epic: 'mahabharata',
    characters: ['vikarna'],
    moodTags: ['kurukshetra_ember', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  // Batch 13 dedicated character portraits (100% Zero-AI Vault coverage completion)
  {
    assetKey: 'mb_builtin_iravan_naga',
    filePrefix: 'mb_iravan_naga_',
    title: 'Iravan — Naga Warrior Son of Arjun',
    epic: 'mahabharata',
    characters: ['iravan'],
    moodTags: ['kurukshetra_ember', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_kabandha_mukti',
    filePrefix: 'mb_kabandha_mukti_',
    title: 'Kabandha — Gandharva Mukti in Dandaka',
    epic: 'ramayana',
    characters: ['kabandha'],
    moodTags: ['dandaka_mist', 'ayodhya_dawn'],
    shotType: 'hero_portrait',
  },
  {
    assetKey: 'mb_builtin_kamsa_mathura',
    filePrefix: 'mb_kamsa_mathura_',
    title: 'King Kamsa — Thunderbolt Prophecy in Mathura',
    epic: 'mahabharata',
    characters: ['kamsa'],
    moodTags: ['lanka_obsidian', 'kurukshetra_ember'],
    shotType: 'hero_portrait',
  },
];

function getImagesDir(): string {
  return path.resolve(process.cwd(), 'src/assets/images');
}

function findBuiltinFileByPrefix(prefix: string): string | null {
  const dir = getImagesDir();
  if (!fs.existsSync(dir)) return null;
  const match = fs.readdirSync(dir).find((name) => name.startsWith(prefix) && /\.(jpe?g|png|webp)$/i.test(name));
  return match ? path.join(dir, match) : null;
}

export async function seedMbBuiltinVisualAssets(db: AppDb): Promise<{ registered: number; updated: number }> {
  let registered = 0;
  let updated = 0;
  for (const spec of BUILTIN_ASSET_SPECS) {
    const absPath = findBuiltinFileByPrefix(spec.filePrefix);
    if (!absPath) continue;
    const relPath = path.relative(process.cwd(), absPath).replace(/\\/g, '/');

    let width = 1080;
    let height = 1920;
    try {
      const meta = await sharp(absPath).metadata();
      width = meta.width || 1080;
      height = meta.height || 1920;
    } catch {
      // ignore metadata read fallback
    }

    const existing = await db.get<{ id: number }>(
      `SELECT id FROM mb_visual_assets WHERE asset_key = ? LIMIT 1`,
      spec.assetKey
    );
    if (existing) {
      await db.run(
        `UPDATE mb_visual_assets
         SET title = ?, epic = ?, characters_json = ?::jsonb, mood_tags_json = ?::jsonb,
             shot_type = ?, file_path = ?, width = ?, height = ?
         WHERE id = ? AND source = 'builtin'`,
        spec.title,
        spec.epic,
        JSON.stringify(spec.characters),
        JSON.stringify(spec.moodTags),
        spec.shotType,
        relPath,
        width,
        height,
        existing.id
      );
      updated += 1;
      continue;
    }

    await db.run(
      `INSERT INTO mb_visual_assets (
         asset_key, title, epic, characters_json, mood_tags_json, shot_type,
         file_path, mime_type, source, width, height
       ) VALUES (?, ?, ?, ?::jsonb, ?::jsonb, ?, ?, 'image/jpeg', 'builtin', ?, ?)
       ON CONFLICT (asset_key) DO NOTHING`,
      spec.assetKey,
      spec.title,
      spec.epic,
      JSON.stringify(spec.characters),
      JSON.stringify(spec.moodTags),
      spec.shotType,
      relPath,
      width,
      height
    );
    registered += 1;
  }
  return { registered, updated };
}

function parseJsonStringArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map((x) => String(x));
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.map((x) => String(x)) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function rowToAssetRecord(row: Record<string, unknown>): MBVisualAssetRecord {
  const id = Number(row.id);
  return {
    id,
    assetKey: String(row.asset_key || ''),
    title: String(row.title || ''),
    epic: (['mahabharata', 'ramayana', 'connection'].includes(String(row.epic))
      ? String(row.epic)
      : 'mahabharata') as MBEpic,
    characters: parseJsonStringArray(row.characters_json),
    moodTags: parseJsonStringArray(row.mood_tags_json),
    shotType: (row.shot_type || 'hero_portrait') as MBShotType,
    source: row.source === 'uploaded' ? 'uploaded' : 'builtin',
    mimeType: String(row.mime_type || 'image/jpeg'),
    width: Number(row.width || 1080),
    height: Number(row.height || 1920),
    imageUrl: `/api/v1/mb/assets/${id}/image`,
    createdAt: String(row.created_at || ''),
  };
}

export async function listMbVisualAssets(db: AppDb, characterFilter?: string): Promise<MBVisualAssetRecord[]> {
  const rows = await db.all<Record<string, unknown>>(
    `SELECT * FROM mb_visual_assets ORDER BY source DESC, id ASC`
  );
  const all = rows.map(rowToAssetRecord);
  if (!characterFilter || characterFilter === 'all') return all;
  const norm = normalizeCharacterId(characterFilter) || characterFilter.trim().toLowerCase();
  return all.filter((a) => a.characters.map((c) => c.toLowerCase()).includes(norm));
}

export async function resolveMbAssetDiskPath(
  db: AppDb,
  assetIdOrKey: number | string
): Promise<{ filePath: string; mimeType: string; record: MBVisualAssetRecord } | null> {
  const row =
    typeof assetIdOrKey === 'number'
      ? await db.get<Record<string, unknown>>(`SELECT * FROM mb_visual_assets WHERE id = ? LIMIT 1`, assetIdOrKey)
      : await db.get<Record<string, unknown>>(`SELECT * FROM mb_visual_assets WHERE asset_key = ? LIMIT 1`, assetIdOrKey);

  if (!row) return null;
  const stored = String(row.file_path || '');
  if (!stored) return null;

  const isUploaded = row.source === 'uploaded';
  const baseDir = isUploaded ? path.resolve(config.mbAssetsDir) : path.resolve(process.cwd(), 'src/assets/images');
  const candidate = path.isAbsolute(stored) ? path.resolve(stored) : path.resolve(process.cwd(), stored);

  if (!candidate.startsWith(baseDir + path.sep) && candidate !== baseDir) {
    return null;
  }
  if (!fs.existsSync(candidate)) return null;

  return {
    filePath: candidate,
    mimeType: String(row.mime_type || 'image/jpeg'),
    record: rowToAssetRecord(row),
  };
}

export async function saveUploadedMbVisualAsset(
  db: AppDb,
  params: {
    title: string;
    epic: MBEpic;
    characters: string[];
    moodTags: MBMoodThemeId[];
    shotType: MBShotType;
    dataUrl: string;
  }
): Promise<MBVisualAssetRecord> {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(params.dataUrl.trim());
  if (!match) {
    throw new Error('Only JPEG, PNG, or WebP images are supported.');
  }
  const rawMime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const ext = rawMime === 'image/png' ? 'png' : rawMime === 'image/webp' ? 'webp' : 'jpg';
  const buf = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');

  if (buf.length < 1024) {
    throw new Error('Image file is too small or corrupted.');
  }
  if (buf.length > 8 * 1024 * 1024) {
    throw new Error('Image size must be 8 MB or smaller.');
  }

  fs.mkdirSync(config.mbAssetsDir, { recursive: true });
  const assetKey = `mb_upload_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const outAbs = path.join(config.mbAssetsDir, `${assetKey}.${ext}`);

  // Re-encode safely via sharp to strip metadata & ensure valid raster image
  const img = sharp(buf).rotate();
  const meta = await img.metadata();
  const width = Math.min(2160, meta.width || 1080);
  const height = Math.min(3840, meta.height || 1920);
  if (ext === 'png') {
    await img.resize({ width: 1620, withoutEnlargement: true }).png({ quality: 90 }).toFile(outAbs);
  } else if (ext === 'webp') {
    await img.resize({ width: 1620, withoutEnlargement: true }).webp({ quality: 90 }).toFile(outAbs);
  } else {
    await img.resize({ width: 1620, withoutEnlargement: true }).jpeg({ quality: 90, mozjpeg: true }).toFile(outAbs);
  }

  const normalizedChars = Array.from(
    new Set(
      params.characters
        .map((c) => normalizeCharacterId(c) || c.trim().toLowerCase())
        .filter(Boolean)
    )
  );
  const relPath = path.relative(process.cwd(), outAbs).replace(/\\/g, '/');

  const inserted = await db.get<{ id: number }>(
    `INSERT INTO mb_visual_assets (
       asset_key, title, epic, characters_json, mood_tags_json, shot_type,
       file_path, mime_type, source, width, height
     ) VALUES (?, ?, ?, ?::jsonb, ?::jsonb, ?, ?, ?, 'uploaded', ?, ?)
     RETURNING id`,
    assetKey,
    params.title.trim(),
    params.epic,
    JSON.stringify(normalizedChars),
    JSON.stringify(params.moodTags.length > 0 ? params.moodTags : ['kurukshetra_ember']),
    params.shotType,
    relPath,
    rawMime,
    width,
    height
  );

  const row = await db.get<Record<string, unknown>>(
    `SELECT * FROM mb_visual_assets WHERE id = ? LIMIT 1`,
    inserted!.id
  );
  return rowToAssetRecord(row!);
}

export async function deleteUploadedMbVisualAsset(db: AppDb, id: number): Promise<boolean> {
  const row = await db.get<{ source: string; file_path: string }>(
    `SELECT source, file_path FROM mb_visual_assets WHERE id = ? LIMIT 1`,
    id
  );
  if (!row) return false;
  if (row.source !== 'uploaded') {
    throw new Error('Built-in paintings cannot be deleted.');
  }
  const baseDir = path.resolve(config.mbAssetsDir);
  const candidate = path.isAbsolute(row.file_path)
    ? path.resolve(row.file_path)
    : path.resolve(process.cwd(), row.file_path);
  if (candidate.startsWith(baseDir + path.sep) && fs.existsSync(candidate)) {
    fs.unlinkSync(candidate);
  }
  await db.run(`DELETE FROM mb_visual_assets WHERE id = ?`, id);
  return true;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const ORPHAN_HINDI_TAIL_WORDS = new Set([
  'लिए', 'का', 'की', 'के', 'को', 'में', 'से', 'पर', 'ने', 'था', 'थी', 'थे', 'है', 'हैं', 'हूँ', 'हो', 'भी', 'ही', 'तो', 'या', 'और',
]);

function wrapCaptionLines(text: string, maxCharsPerLine = 19): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) return [words.join(' ')].filter(Boolean);

  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if ((current + ' ' + w).length <= maxCharsPerLine) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);

  // Rebalance so short postpositions/auxiliaries ("लिए", "है", "के") are NEVER orphaned alone on the final line
  if (lines.length >= 2) {
    const lastLine = lines[lines.length - 1];
    const lastWords = lastLine.split(/\s+/).filter(Boolean);
    const prevWords = lines[lines.length - 2].split(/\s+/).filter(Boolean);
    const lastClean = lastWords[0]?.replace(/[^\p{L}\p{M}\p{N}]/gu, '') || '';
    if (
      lastWords.length === 1 &&
      prevWords.length >= 2 &&
      (lastClean.length <= 4 || ORPHAN_HINDI_TAIL_WORDS.has(lastClean))
    ) {
      const moved = prevWords.pop()!;
      lines[lines.length - 2] = prevWords.join(' ');
      lines[lines.length - 1] = `${moved} ${lastLine}`;
    }
  }

  return lines.slice(0, 4);
}

/**
 * Builds SVG <tspan> runs with explicit &#160; word separators so librsvg NEVER collapses
 * spaces between words (fixing "KrishnaneArjunko" / "AajPEHLEtumutro").
 */
function buildSpacedCaptionTspans(
  line: string,
  highlightSet: Set<string>,
  highlightColor: string,
  baseColor = '#FFFBF2'
): string {
  const words = line.trim().split(/\s+/).filter(Boolean);
  return words
    .map((word, idx) => {
      const clean = word.replace(/[^\p{L}\p{M}\p{N}]/gu, '').toLowerCase();
      const isHighlight = Boolean(clean && highlightSet.has(clean));
      const fill = isHighlight ? highlightColor : baseColor;
      const weight = isHighlight ? '800' : '700';
      const sep = idx < words.length - 1 ? `<tspan fill="${baseColor}">&#160;</tspan>` : '';
      return `<tspan fill="${fill}" font-weight="${weight}">${escapeXml(word)}</tspan>${sep}`;
    })
    .join('');
}

function estimateWordmarkBoxWidth(wordmark: string, fontSize: number): number {
  // Generous serif cap width estimate + left bar + horizontal padding
  const raw = Math.round(wordmark.length * fontSize * 0.72 + 54);
  return Math.max(190, Math.min(420, raw));
}

/**
 * Renders the crisp, filmic color-graded HERO painting plane (Layer 1 for 2.5D Ken Burns).
 */
export async function renderMbArtBackdropPng(params: {
  assetPath: string;
  cropPreset?: MBCropPreset;
  moodTheme?: MBMoodThemeId;
  width?: number;
  height?: number;
  oversample?: number; // e.g., 1.20 for ultra-smooth eased 2.5D zoompan
}): Promise<Buffer> {
  const width = params.width || 1080;
  const height = params.height || 1920;
  const targetW = Math.round(width * (params.oversample || 1));
  const targetH = Math.round(height * (params.oversample || 1));

  const theme = MB_MOOD_THEMES[params.moodTheme || 'kurukshetra_ember'] || MB_MOOD_THEMES.kurukshetra_ember;
  const cropSpec = MB_CROP_PRESETS[(params.cropPreset || 'full') as MBCropPreset] || MB_CROP_PRESETS.full;

  // Allow distinct cinematic close-ups and detail framing while staying crisp
  const scale = Math.max(1.0, Math.min(1.38, cropSpec.zoom));
  const scaledW = Math.round(targetW * scale);
  const scaledH = Math.round(targetH * scale);

  const maxLeft = Math.max(0, scaledW - targetW);
  const maxTop = Math.max(0, scaledH - targetH);
  const extractLeft = Math.max(0, Math.min(maxLeft, Math.round(maxLeft * cropSpec.gravityX)));
  const extractTop = Math.max(0, Math.min(maxTop, Math.round(maxTop * cropSpec.gravityY)));

  const artBuf = await sharp(params.assetPath)
    .resize(scaledW, scaledH, {
      fit: 'cover',
      position: 'center',
      kernel: 'lanczos3',
    })
    .extract({ left: extractLeft, top: extractTop, width: targetW, height: targetH })
    .linear(1.09, -9)
    .modulate({ saturation: 1.14, brightness: 0.98 })
    .sharpen({ sigma: 0.95, m1: 0.7, m2: 1.8 })
    .toBuffer();

  const gradeSvg = Buffer.from(`
    <svg width="${targetW}" height="${targetH}" viewBox="0 0 ${targetW} ${targetH}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="cineVig" cx="50%" cy="40%" r="74%">
          <stop offset="50%" stop-color="rgba(0,0,0,0)" />
          <stop offset="84%" stop-color="rgba(${theme.tintRgb.r},${theme.tintRgb.g},${theme.tintRgb.b},0.22)" />
          <stop offset="100%" stop-color="${theme.vignetteColor}" stop-opacity="0.72" />
        </radialGradient>
        <linearGradient id="moodGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(${theme.tintRgb.r},${theme.tintRgb.g},${theme.tintRgb.b},0.14)" />
          <stop offset="46%" stop-color="rgba(0,0,0,0)" />
          <stop offset="100%" stop-color="rgba(${Math.round(theme.tintRgb.r * 0.35)},${Math.round(theme.tintRgb.g * 0.25)},${Math.round(theme.tintRgb.b * 0.25)},0.28)" />
        </linearGradient>
      </defs>
      <rect width="${targetW}" height="${targetH}" fill="url(#moodGlow)" />
      <rect width="${targetW}" height="${targetH}" fill="url(#cineVig)" />
    </svg>
  `);

  return sharp(artBuf)
    .composite([{ input: gradeSvg, top: 0, left: 0 }])
    .png({ compressionLevel: 5 })
    .toBuffer();
}

/**
 * Generates the soft atmospheric DEPTH background plane (Layer 0 for 2.5D Ken Burns parallax).
 * Blurred + subtly darkened so the sharp foreground painting glides cleanly in depth above it.
 */
export async function renderMbParallaxBgPng(params: {
  assetPath: string;
  moodTheme?: MBMoodThemeId;
  width?: number;
  height?: number;
  oversample?: number;
}): Promise<Buffer> {
  const targetW = Math.round((params.width || 1080) * (params.oversample || 1.15));
  const targetH = Math.round((params.height || 1920) * (params.oversample || 1.15));
  return sharp(params.assetPath)
    .resize(targetW, targetH, { fit: 'cover', position: 'center', kernel: 'lanczos3' })
    .blur(18)
    .modulate({ saturation: 1.05, brightness: 0.62 })
    .png({ compressionLevel: 4 })
    .toBuffer();
}

/**
 * Generates a soft feathered elliptical focus mask (RGBA) so the sharp hero painting plane
 * blends organically with the slower-moving deep background plane for genuine 2.5D depth-of-field parallax.
 */
export async function renderMbDepthMaskPng(width = 1080, height = 1920): Promise<Buffer> {
  const svg = Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="depthAlpha" cx="50%" cy="43%" rx="56%" ry="52%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="1" />
          <stop offset="62%" stop-color="#FFFFFF" stop-opacity="1" />
          <stop offset="86%" stop-color="#FFFFFF" stop-opacity="0.72" />
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.08" />
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#depthAlpha)" />
    </svg>
  `);
  return sharp(svg).extractChannel('alpha').png().toBuffer();
}

/**
 * Generates a subtle warm volumetric god-ray corner glow overlay for animated breathing depth.
 */
export async function renderMbLightLeakPng(width = 1080, height = 1920, color = '#FBBF24'): Promise<Buffer> {
  const svg = Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="leakTop" cx="14%" cy="8%" r="58%">
          <stop offset="0%" stop-color="${color}" stop-opacity="0.34" />
          <stop offset="45%" stop-color="${color}" stop-opacity="0.10" />
          <stop offset="100%" stop-color="${color}" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="leakRight" cx="92%" cy="44%" r="44%">
          <stop offset="0%" stop-color="${color}" stop-opacity="0.18" />
          <stop offset="100%" stop-color="${color}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#leakTop)" />
      <rect width="${width}" height="${height}" fill="url(#leakRight)" />
    </svg>
  `);
  return sharp(svg).png().toBuffer();
}

/**
 * Renders ONLY the continuous dark top/bottom cinema scrims so videos can hold them steady
 * across crossfade transitions (preventing brightness flash when scene badges/text fade out).
 */
export async function renderMbScrimOverlayPng(width = 1080, height = 1920): Promise<Buffer> {
  const svg = Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="topScrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#050403" stop-opacity="0.62" />
          <stop offset="14%" stop-color="#050403" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="botScrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="56%" stop-color="#050403" stop-opacity="0" />
          <stop offset="72%" stop-color="#060403" stop-opacity="0.42" />
          <stop offset="88%" stop-color="#050403" stop-opacity="0.68" />
          <stop offset="100%" stop-color="#030202" stop-opacity="0.80" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#topScrim)" />
      <rect width="${width}" height="${height}" fill="url(#botScrim)" />
    </svg>
  `);
  return sharp(svg).png().toBuffer();
}

/**
 * Renders the LOCKED cinema chrome overlay (optional scrims + tight serif wordmark + chapter label + handle + progress bar).
 * Free of captions so kinetic phrase beats can cross-fade independently without flashing the brand header.
 */
export async function renderMbChromeOverlayPng(params: {
  sceneIndex: number;
  role: MBSceneBeat['role'];
  epic: MBEpic;
  pillar: MBPillar;
  themeId: MBMoodThemeId;
  sceneCount: number;
  language?: 'hi' | 'hinglish';
  sourceType?: MBSourceType;
  sourceRef?: string;
  width?: number;
  height?: number;
  brandWordmark?: string;
  brandHandle?: string;
  includeScrims?: boolean;
  includeProgressBar?: boolean;
}): Promise<Buffer> {
  const width = params.width || 1080;
  const height = params.height || 1920;
  const includeScrims = params.includeScrims !== false;
  const includeProgressBar = params.includeProgressBar !== false;
  const theme = MB_MOOD_THEMES[params.themeId] || MB_MOOD_THEMES.kurukshetra_ember;
  const isHindi = params.language !== 'hinglish';

  const rawWordmark = isHindi && (!params.brandWordmark || params.brandWordmark.toUpperCase() === 'MB RAHASYA')
    ? 'एमबी रहस्य'
    : (params.brandWordmark || MB_BRAND_DEFAULTS.wordmark).toUpperCase().trim();
  const wordmark = escapeXml(rawWordmark);
  const handle = escapeXml(params.brandHandle || MB_BRAND_DEFAULTS.handle);
  const epicLabel = escapeXml(
    isHindi ? MB_EPIC_LABELS_HI[params.epic] : MB_EPIC_LABELS[params.epic].toUpperCase()
  );
  const pillarLabel = escapeXml(
    isHindi ? MB_PILLAR_LABELS_HI[params.pillar] : MB_PILLAR_LABELS[params.pillar].toUpperCase()
  );
  const sourceBadgeRaw = isHindi ? formatSourceBadgeHi(params.sourceType, params.sourceRef) : '';
  const sourceCompactRaw = sourceBadgeRaw.replace(/^स्रोत:\s*/u, '').trim();
  const sourceLineText = sourceCompactRaw
    ? `${epicLabel}&#160;&#160;•&#160;&#160;${escapeXml(sourceCompactRaw)}`
    : `${epicLabel}&#160;&#160;•&#160;&#160;${pillarLabel}`;

  const isHook = params.sceneIndex === 0 || params.role === 'hook';
  const chapterNum = `${params.sceneIndex + 1}/${Math.max(1, params.sceneCount)}`;
  const roleShort = isHindi
    ? isHook
      ? MB_ROLE_LABELS_HI.hook
      : params.role === 'reveal'
        ? MB_ROLE_LABELS_HI.reveal
        : params.role === 'twist'
          ? MB_ROLE_LABELS_HI.twist
          : params.role === 'mystery'
            ? MB_ROLE_LABELS_HI.mystery
            : params.role === 'cta'
              ? MB_ROLE_LABELS_HI.cta
              : MB_ROLE_LABELS_HI.setup
    : isHook
      ? 'MYSTERY'
      : params.role === 'reveal'
        ? 'REVEAL'
        : params.role === 'twist'
          ? 'TWIST'
          : params.role === 'mystery'
            ? 'SECRET'
            : params.role === 'cta'
              ? 'FOLLOW'
              : 'CHAPTER';
  const beatLabel = `${chapterNum} • ${roleShort}`;

  const padX = Math.round(width * 0.056);
  const topY = Math.round(height * 0.044);
  const badgeH = Math.round(height * 0.031);
  const wordmarkFontSize = Math.round(width * (isHindi ? 0.025 : 0.023));
  const badgeFontSize = Math.round(width * (isHindi ? 0.0205 : 0.019));
  const wordmarkBoxW = isHindi
    ? Math.round(Math.max(185, rawWordmark.length * wordmarkFontSize * 0.66 + 52) * (width / 1080))
    : Math.round(estimateWordmarkBoxWidth(rawWordmark, wordmarkFontSize) * (width / 1080));
  const chapterBoxW = Math.round(
    Math.max(178, beatLabel.length * badgeFontSize * (isHindi ? 0.60 : 0.72) + 38) * (width / 1080)
  );
  const subFontSize = Math.round(width * (isHindi ? 0.0195 : 0.0175));
  const subY = topY + badgeH + Math.round(height * 0.020);

  // Place handle strictly inside YouTube Shorts / Reels safe zone (above bottom caption/audio bar UI)
  const footerY = Math.round(height * 0.818);
  const footerFontSize = Math.round(width * 0.0215);
  const barY = Math.round(height * 0.946);
  const barW = Math.round(width - padX * 2);
  const progress = Math.min(1, (params.sceneIndex + 1) / Math.max(1, params.sceneCount));

  const svg = Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="topScrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#050403" stop-opacity="0.62" />
          <stop offset="14%" stop-color="#050403" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="botScrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="56%" stop-color="#050403" stop-opacity="0" />
          <stop offset="72%" stop-color="#060403" stop-opacity="0.42" />
          <stop offset="88%" stop-color="#050403" stop-opacity="0.68" />
          <stop offset="100%" stop-color="#030202" stop-opacity="0.80" />
        </linearGradient>
        <linearGradient id="goldLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${theme.accentColor}" stop-opacity="0" />
          <stop offset="50%" stop-color="${theme.highlightColor}" stop-opacity="0.72" />
          <stop offset="100%" stop-color="${theme.accentColor}" stop-opacity="0" />
        </linearGradient>
        <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="#000000" flood-opacity="0.92" />
        </filter>
      </defs>

      ${includeScrims ? `
      <!-- Clean Full-Bleed Cinema Scrims -->
      <rect width="${width}" height="${height}" fill="url(#topScrim)" />
      <rect width="${width}" height="${height}" fill="url(#botScrim)" />
      ` : ''}

      <!-- Brand Wordmark Badge -->
      <rect x="${padX}" y="${topY}" rx="7" ry="7"
            width="${wordmarkBoxW}" height="${badgeH}"
            fill="rgba(8,6,5,0.62)" stroke="${theme.accentColor}" stroke-opacity="0.52" stroke-width="1.2" />
      <rect x="${padX + 12}" y="${topY + Math.round(badgeH * 0.27)}" width="3.5" height="${Math.round(badgeH * 0.46)}" rx="2" fill="${theme.highlightColor}" />
      <text x="${padX + 26}" y="${topY + Math.round(badgeH * 0.68)}"
            font-family="${isHindi ? 'Noto Sans Devanagari, Noto Serif Devanagari, Noto Sans, sans-serif' : 'Noto Serif Display, Noto Serif, Georgia, serif'}"
            font-size="${wordmarkFontSize}"
            font-weight="700" fill="#FFF8EA" letter-spacing="${isHindi ? '0' : '2.0'}">${wordmark}</text>

      <!-- Right Chapter Role Badge (consistent X/N • label) -->
      <rect x="${width - padX - chapterBoxW}" y="${topY}" rx="7" ry="7"
            width="${chapterBoxW}" height="${badgeH}"
            fill="rgba(8,6,5,0.58)" stroke="${theme.highlightColor}" stroke-opacity="0.38" stroke-width="1.1" />
      <text x="${width - padX - Math.round(chapterBoxW / 2)}" y="${topY + Math.round(badgeH * 0.67)}" text-anchor="middle"
            font-family="Noto Sans Devanagari, Noto Sans Display, Noto Sans, sans-serif" font-size="${badgeFontSize}"
            font-weight="700" fill="${theme.highlightColor}" letter-spacing="${isHindi ? '0' : '1.4'}">${escapeXml(beatLabel)}</text>

      <!-- Single concise Epic • Source Attribution Line -->
      <text x="${padX + 4}" y="${subY}"
            font-family="Noto Sans Devanagari, Noto Sans Display, Noto Sans, sans-serif"
            font-size="${subFontSize}" font-weight="600"
            fill="#F7EBD3" fill-opacity="0.92" letter-spacing="${isHindi ? '0' : '1.6'}"
            filter="url(#softGlow)">${sourceLineText}</text>

      <!-- Safe-Zone Handle Watermark -->
      <rect x="${Math.round(width * 0.40)}" y="${footerY - Math.round(height * 0.022)}"
            width="${Math.round(width * 0.20)}" height="1.2" fill="url(#goldLine)" />
      <text x="${Math.round(width * 0.50)}" y="${footerY}" text-anchor="middle"
            font-family="Noto Sans Display, Noto Sans Devanagari, Noto Sans, sans-serif"
            font-size="${footerFontSize}" font-weight="600"
            fill="#F7EFE0" fill-opacity="0.86" letter-spacing="1.8"
            filter="url(#softGlow)">${handle}</text>

      ${includeProgressBar ? `
      <rect x="${padX}" y="${barY}" width="${barW}" height="3" rx="2" fill="rgba(255,255,255,0.20)" />
      <rect x="${padX}" y="${barY}" width="${Math.max(12, Math.round(barW * progress))}" height="3" rx="2" fill="${theme.highlightColor}" />
      ` : ''}
    </svg>
  `);

  return sharp(svg).png().toBuffer();
}

/**
 * Renders ONLY a single crisp kinetic caption beat inside the YouTube Shorts / Reels safe zone.
 * Uses a clean rounded dark readability backing + dark outline stroke + exact centerX=0.50
 * so captions never collide visually with the painting or lose contrast.
 */
export async function renderMbCaptionBeatPng(params: {
  text: string;
  highlightWords: string[];
  themeId: MBMoodThemeId;
  isHook: boolean;
  width?: number;
  height?: number;
}): Promise<Buffer> {
  const width = params.width || 1080;
  const height = params.height || 1920;
  const theme = MB_MOOD_THEMES[params.themeId] || MB_MOOD_THEMES.kurukshetra_ember;

  const highlightSet = new Set(
    (params.highlightWords || []).map((w) => w.replace(/[^\p{L}\p{M}\p{N}]/gu, '').toLowerCase()).filter(Boolean)
  );
  const wordCount = (params.text || '').trim().split(/\s+/).filter(Boolean).length;
  const maxChars = width >= 1000 ? (wordCount <= 5 ? 22 : 19) : (wordCount <= 5 ? 23 : 20);
  const lines = wrapCaptionLines(params.text || '', maxChars);
  const fontSize = Math.round(width * (params.isHook ? (lines.length >= 3 ? 0.056 : 0.060) : 0.054));
  const lineHeight = Math.round(fontSize * 1.32);

  // Exact horizontal center inside safe zone; positioned cleanly above the @handle at 0.818H
  const captionCenterY = Math.round(height * 0.708);
  const captionStartY = captionCenterY - Math.round(((lines.length - 1) * lineHeight) / 2);
  const centerX = Math.round(width * 0.50);

  // Compute crisp rounded readability pill dimensions fitted tightly around wrapped Devanagari lines
  const maxLineChars = Math.max(8, ...lines.map((l) => l.length));
  const estLineWidth = Math.round(maxLineChars * fontSize * 0.49 + width * 0.068);
  const pillW = Math.max(Math.round(width * 0.34), Math.min(Math.round(width * 0.86), estLineWidth));
  const pillH = Math.round(lines.length * lineHeight + fontSize * 0.62);
  const pillX = Math.round(centerX - pillW / 2);
  const pillY = Math.round(captionStartY - fontSize * 1.02);

  const captionSvgLines = lines
    .map((line, lineIdx) => {
      const y = captionStartY + lineIdx * lineHeight;
      const tspans = buildSpacedCaptionTspans(line, highlightSet, theme.highlightColor, '#FFFBF2');
      return `
        <text x="${centerX}" y="${y}" text-anchor="middle" xml:space="preserve"
              font-family="Noto Sans Devanagari, Noto Sans Display, Noto Sans, Liberation Sans, sans-serif"
              font-size="${fontSize}" letter-spacing="0"
              stroke="rgba(4,3,2,0.88)" stroke-width="${Math.max(4, Math.round(fontSize * 0.11))}"
              stroke-linejoin="round" paint-order="stroke fill"
              filter="url(#textShadow)">${tspans}</text>
      `;
    })
    .join('\n');

  const svg = Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="textShadow" x="-15%" y="-15%" width="130%" height="145%">
          <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.90" />
        </filter>
      </defs>
      <rect x="${pillX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="20" ry="20"
            fill="rgba(7,5,4,0.56)" stroke="${theme.highlightColor}" stroke-opacity="0.24" stroke-width="1.3" />
      ${captionSvgLines}
    </svg>
  `);

  return sharp(svg).png().toBuffer();
}

/**
 * Generates a dedicated high-CTR 1080x1920 JPEG cover thumbnail for Shorts / Reels / Feed.
 * Combines the hero painting with bold hook typography and brand framing (never a dim raw frame).
 */
export async function renderMbCoverThumbnailPng(params: {
  assetPath: string;
  headline: string;
  highlightWords?: string[];
  epic: MBEpic;
  sourceType?: MBSourceType;
  sourceRef?: string;
  themeId: MBMoodThemeId;
  cropPreset?: MBCropPreset;
  language?: 'hi' | 'hinglish';
  brandWordmark?: string;
  brandHandle?: string;
  width?: number;
  height?: number;
}): Promise<Buffer> {
  const width = params.width || 1080;
  const height = params.height || 1920;
  const theme = MB_MOOD_THEMES[params.themeId] || MB_MOOD_THEMES.kurukshetra_ember;
  const isHindi = params.language !== 'hinglish';
  const rawWordmark = isHindi && (!params.brandWordmark || params.brandWordmark.toUpperCase() === 'MB RAHASYA')
    ? 'एमबी रहस्य'
    : (params.brandWordmark || MB_BRAND_DEFAULTS.wordmark).toUpperCase().trim();
  const handle = escapeXml(params.brandHandle || MB_BRAND_DEFAULTS.handle);
  const epicLabel = isHindi ? MB_EPIC_LABELS_HI[params.epic] : MB_EPIC_LABELS[params.epic].toUpperCase();
  const srcRaw = isHindi ? formatSourceBadgeHi(params.sourceType, params.sourceRef).replace(/^स्रोत:\s*/u, '').trim() : '';
  const kickerText = escapeXml(srcRaw ? `${epicLabel}  •  ${srcRaw}` : epicLabel);

  const cropSpec = MB_CROP_PRESETS[(params.cropPreset || 'full') as MBCropPreset] || MB_CROP_PRESETS.full;
  const scale = Math.max(1.0, Math.min(1.24, cropSpec.zoom));
  const scaledW = Math.round(width * scale);
  const scaledH = Math.round(height * scale);
  const left = Math.max(0, Math.min(scaledW - width, Math.round((scaledW - width) * cropSpec.gravityX)));
  const top = Math.max(0, Math.min(scaledH - height, Math.round((scaledH - height) * cropSpec.gravityY)));

  const baseBuf = await sharp(params.assetPath)
    .resize(scaledW, scaledH, { fit: 'cover', position: 'center', kernel: 'lanczos3' })
    .extract({ left, top, width, height })
    .linear(1.12, -8)
    .modulate({ saturation: 1.18, brightness: 1.0 })
    .sharpen({ sigma: 1.0, m1: 0.8, m2: 1.9 })
    .toBuffer();

  const cleanHeadline = (params.headline || '').replace(/\s+/g, ' ').trim();
  const lines = wrapCaptionLines(cleanHeadline, 16).slice(0, 3);
  const fontSize = Math.round(width * (lines.length >= 3 ? 0.072 : 0.082));
  const lineHeight = Math.round(fontSize * 1.24);
  const centerX = Math.round(width * 0.50);
  const headlineBlockH = lines.length * lineHeight;
  const headlineStartY = Math.round(height * 0.725) - Math.round((headlineBlockH - lineHeight) / 2);

  const highlightSet = new Set(
    (params.highlightWords || []).map((w) => w.replace(/[^\p{L}\p{M}\p{N}]/gu, '').toLowerCase()).filter(Boolean)
  );
  const headlineSvg = lines
    .map((line, idx) => {
      const y = headlineStartY + idx * lineHeight;
      const tspans = buildSpacedCaptionTspans(line, highlightSet, theme.highlightColor, '#FFFBF2');
      return `
        <text x="${centerX}" y="${y}" text-anchor="middle" xml:space="preserve"
              font-family="Noto Sans Devanagari, Noto Sans Display, Noto Sans, sans-serif"
              font-size="${fontSize}" letter-spacing="0"
              stroke="rgba(4,3,2,0.92)" stroke-width="${Math.max(8, Math.round(fontSize * 0.13))}"
              stroke-linejoin="round" paint-order="stroke fill"
              filter="url(#heroShadow)">${tspans}</text>
      `;
    })
    .join('\n');

  const padX = Math.round(width * 0.06);
  const topY = Math.round(height * 0.055);
  const badgeH = Math.round(height * 0.036);
  const wmFont = Math.round(width * 0.028);
  const wmBoxW = Math.round(Math.max(210, rawWordmark.length * wmFont * 0.68 + 60) * (width / 1080));
  const kickerY = headlineStartY - Math.round(fontSize * 1.18);

  const svg = Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="covTop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#050403" stop-opacity="0.65" />
          <stop offset="18%" stop-color="#050403" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="covBot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="44%" stop-color="#050403" stop-opacity="0" />
          <stop offset="68%" stop-color="#060403" stop-opacity="0.58" />
          <stop offset="100%" stop-color="#030202" stop-opacity="0.90" />
        </linearGradient>
        <filter id="heroShadow" x="-15%" y="-15%" width="130%" height="145%">
          <feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#000000" flood-opacity="0.94" />
        </filter>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#covTop)" />
      <rect width="${width}" height="${height}" fill="url(#covBot)" />

      <!-- Brand Badge -->
      <rect x="${padX}" y="${topY}" rx="9" ry="9" width="${wmBoxW}" height="${badgeH}"
            fill="rgba(8,6,5,0.68)" stroke="${theme.highlightColor}" stroke-opacity="0.60" stroke-width="1.5" />
      <rect x="${padX + 14}" y="${topY + Math.round(badgeH * 0.26)}" width="4" height="${Math.round(badgeH * 0.48)}" rx="2" fill="${theme.highlightColor}" />
      <text x="${padX + 30}" y="${topY + Math.round(badgeH * 0.68)}"
            font-family="Noto Sans Devanagari, Noto Serif Display, sans-serif"
            font-size="${wmFont}" font-weight="700" fill="#FFF8EA">${escapeXml(rawWordmark)}</text>

      <!-- Kicker -->
      <text x="${centerX}" y="${kickerY}" text-anchor="middle"
            font-family="Noto Sans Devanagari, Noto Sans Display, sans-serif"
            font-size="${Math.round(width * 0.025)}" font-weight="700"
            fill="${theme.highlightColor}" letter-spacing="0.5"
            filter="url(#heroShadow)">${kickerText}</text>

      <!-- Bold Hero Headline -->
      ${headlineSvg}

      <!-- Bottom Handle -->
      <text x="${centerX}" y="${Math.round(height * 0.875)}" text-anchor="middle"
            font-family="Noto Sans Display, Noto Sans, sans-serif"
            font-size="${Math.round(width * 0.026)}" font-weight="700"
            fill="#F7EFE0" fill-opacity="0.90" letter-spacing="2.2"
            filter="url(#heroShadow)">${handle}</text>
    </svg>
  `);

  return sharp(baseBuf)
    .composite([{ input: svg, top: 0, left: 0 }])
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer();
}

/**
 * Combined locked overlay PNG (chrome + caption) used for instant static previews.
 */
export async function renderMbCaptionOverlayPng(params: {
  scene: MBSceneBeat;
  epic: MBEpic;
  pillar: MBPillar;
  themeId: MBMoodThemeId;
  sceneCount: number;
  language?: 'hi' | 'hinglish';
  sourceType?: MBSourceType;
  sourceRef?: string;
  width?: number;
  height?: number;
  brandWordmark?: string;
  brandHandle?: string;
}): Promise<Buffer> {
  const width = params.width || 1080;
  const height = params.height || 1920;
  const resolvedTheme =
    MB_MOOD_THEMES[params.scene.moodTheme]?.id || MB_MOOD_THEMES[params.themeId]?.id || 'kurukshetra_ember';
  const isHook = params.scene.sceneIndex === 0 || params.scene.role === 'hook';

  const [chromeBuf, captionBuf] = await Promise.all([
    renderMbChromeOverlayPng({
      sceneIndex: params.scene.sceneIndex,
      role: params.scene.role,
      epic: params.epic,
      pillar: params.pillar,
      themeId: resolvedTheme,
      sceneCount: params.sceneCount,
      language: params.language,
      sourceType: params.sourceType,
      sourceRef: params.sourceRef,
      width,
      height,
      brandWordmark: params.brandWordmark,
      brandHandle: params.brandHandle,
    }),
    renderMbCaptionBeatPng({
      text: params.scene.onScreenCaption || params.scene.narrationLine || '',
      highlightWords: params.scene.captionHighlightWords || [],
      themeId: resolvedTheme,
      isHook,
      width,
      height,
    }),
  ]);

  return sharp(chromeBuf)
    .composite([{ input: captionBuf, top: 0, left: 0 }])
    .png()
    .toBuffer();
}

/**
 * Generates a VERTICALLY SEAMLESS double-height ember/dust sprite (width x 2*height)
 * so scrolling y = -mod(t*speed, height) loops forever with ZERO gap or pop seam!
 */
export async function renderMbEmberTilePng(
  width = 1080,
  height = 1920,
  color = '#FBBF24',
  seed = 7,
  layer: 'far' | 'near' = 'far'
): Promise<Buffer> {
  const count = layer === 'far' ? 30 : 14;
  const circles: string[] = [];
  for (let i = 0; i < count; i++) {
    const h = Math.sin(seed * 41.3 + i * 29.7) * 43758.5453;
    const fx = h - Math.floor(h);
    const h2 = Math.sin(seed * 23.1 + i * 53.9) * 29431.1234;
    const fy = h2 - Math.floor(h2);
    const cx = Math.round(fx * width);
    const cy = Math.round(fy * height);
    const r =
      layer === 'near'
        ? (i % 3 === 0 ? 7.5 : 4.8).toFixed(1)
        : (i % 5 === 0 ? 4.2 : i % 3 === 0 ? 2.8 : 1.7).toFixed(1);
    const opacity =
      layer === 'near'
        ? (i % 3 === 0 ? 0.24 : 0.16).toFixed(2)
        : (i % 5 === 0 ? 0.36 : i % 3 === 0 ? 0.25 : 0.16).toFixed(2);
    // Duplicate particle at y and y + height for mathematically seamless vertical wrap!
    circles.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" fill-opacity="${opacity}" />`);
    circles.push(`<circle cx="${cx}" cy="${cy + height}" r="${r}" fill="${color}" fill-opacity="${opacity}" />`);
  }
  const blurSigma = layer === 'near' ? 3.8 : 1.8;
  const svg = Buffer.from(`
    <svg width="${width}" height="${height * 2}" viewBox="0 0 ${width} ${height * 2}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="emberBlur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="${blurSigma}" />
        </filter>
      </defs>
      <g filter="url(#emberBlur)">
        ${circles.join('')}
      </g>
    </svg>
  `);
  return sharp(svg).png().toBuffer();
}

export async function renderMbEmberLayerPng(width = 1080, height = 1920, color = '#FBBF24', seed = 7): Promise<Buffer> {
  return renderMbEmberTilePng(width, height, color, seed, 'far');
}

/**
 * Renders a full-bleed 9:16 preview PNG matching the exact composited video frame (art + locked overlay).
 */
export async function renderMbSceneFramePng(params: {
  scene: MBSceneBeat;
  assetPath: string;
  epic: MBEpic;
  pillar: MBPillar;
  themeId: MBMoodThemeId;
  sceneCount: number;
  language?: 'hi' | 'hinglish';
  sourceType?: MBSourceType;
  sourceRef?: string;
  width?: number;
  height?: number;
  brandWordmark?: string;
  brandHandle?: string;
}): Promise<Buffer> {
  const width = params.width || 1080;
  const height = params.height || 1920;
  const [backdrop, overlay] = await Promise.all([
    renderMbArtBackdropPng({
      assetPath: params.assetPath,
      cropPreset: params.scene.cropPreset,
      moodTheme: params.scene.moodTheme || params.themeId,
      width,
      height,
      oversample: 1,
    }),
    renderMbCaptionOverlayPng({
      scene: params.scene,
      epic: params.epic,
      pillar: params.pillar,
      themeId: params.themeId,
      sceneCount: params.sceneCount,
      language: params.language,
      sourceType: params.sourceType,
      sourceRef: params.sourceRef,
      width,
      height,
      brandWordmark: params.brandWordmark,
      brandHandle: params.brandHandle,
    }),
  ]);

  return sharp(backdrop)
    .composite([{ input: overlay, top: 0, left: 0 }])
    .png()
    .toBuffer();
}
