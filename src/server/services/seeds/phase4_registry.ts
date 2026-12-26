import type { CuratedStorySeed } from '../mb_story_seed';
import type { MBEpic } from '../../../shared/mbRahasyaTypes';
import { P4_MH_01A_STORIES } from './p4_mh_01a';
import { P4_MH_01B_STORIES } from './p4_mh_01b';
import { P4_MH_01C_STORIES } from './p4_mh_01c';
import { P4_MH_01D_STORIES } from './p4_mh_01d';
import { P4_MH_01E_STORIES } from './p4_mh_01e';
import { P4_MH_01F_STORIES } from './p4_mh_01f';
import { P4_MH_01G_STORIES } from './p4_mh_01g';
import { P4_MH_01H_STORIES } from './p4_mh_01h';
import { P4_MH_01I_STORIES } from './p4_mh_01i';
import { P4_MH_01J_STORIES } from './p4_mh_01j';
import { P4_MH_02A_STORIES } from './p4_mh_02a';
import { P4_MH_02B_STORIES } from './p4_mh_02b';
import { P4_MH_02C_STORIES } from './p4_mh_02c';
import { P4_MH_02D_STORIES } from './p4_mh_02d';
import { P4_MH_02E_STORIES } from './p4_mh_02e';
import { P4_MH_02F_STORIES } from './p4_mh_02f';
import { P4_MH_02G_STORIES } from './p4_mh_02g';
import { P4_MH_02H_STORIES } from './p4_mh_02h';
import { P4_MH_02I_STORIES } from './p4_mh_02i';
import { P4_MH_02J_STORIES } from './p4_mh_02j';
import { P4_RM_01A_STORIES } from './p4_rm_01a';
import { P4_RM_01B_STORIES } from './p4_rm_01b';
import { P4_RM_01C_STORIES } from './p4_rm_01c';
import { P4_RM_01D_STORIES } from './p4_rm_01d';
import { P4_RM_01E_STORIES } from './p4_rm_01e';
import { P4_RM_01F_STORIES } from './p4_rm_01f';
import { P4_RM_01G_STORIES } from './p4_rm_01g';
import { P4_RM_01H_STORIES } from './p4_rm_01h';
import { P4_RM_01I_STORIES } from './p4_rm_01i';
import { P4_RM_01J_STORIES } from './p4_rm_01j';

export interface Phase4BatchDefinition {
  id: string;
  epic: Extract<MBEpic, 'mahabharata' | 'ramayana'>;
  batchNumber: number;
  label: string;
  targetCount: number;
  stories: CuratedStorySeed[];
}

/**
 * Planned 20-batch architecture for Phase 4 (1,000 Mahabharata + 1,000 Ramayana).
 * Every batch added here is automatically checked for zero duplicate keys/titles,
 * 60–120s duration (145–265 Hindi words / 8–12 scenes), authentic sourceRef citations,
 * aligned scene[0] hooks, and pinned imageAssetKeys via:
 *   npx tsx scripts/validate-mb-vault.ts --strict --batch=<batchId>
 */
export const PHASE4_BATCH_SLOTS: ReadonlyArray<{
  id: string;
  epic: Extract<MBEpic, 'mahabharata' | 'ramayana'>;
  batchNumber: number;
  label: string;
  targetCount: number;
}> = [
  ...Array.from({ length: 10 }, (_, idx) => ({
    id: `p4_mh_${String(idx + 1).padStart(2, '0')}`,
    epic: 'mahabharata' as const,
    batchNumber: idx + 1,
    label: `Mahabharata Pack ${idx + 1}`,
    targetCount: 100,
  })),
  ...Array.from({ length: 10 }, (_, idx) => ({
    id: `p4_rm_${String(idx + 1).padStart(2, '0')}`,
    epic: 'ramayana' as const,
    batchNumber: idx + 1,
    label: `Ramayana Pack ${idx + 1}`,
    targetCount: 100,
  })),
];

/**
 * Registered verified Phase 4 batches (populate strictly with authored, non-repetitive Hindi packs).
 */
export const PHASE4_BATCHES: Phase4BatchDefinition[] = [
  {
    id: 'p4_mh_01',
    epic: 'mahabharata',
    batchNumber: 1,
    label: 'Mahabharata Pack 1 (100 / 100 stories)',
    targetCount: 100,
    stories: [
      ...P4_MH_01A_STORIES,
      ...P4_MH_01B_STORIES,
      ...P4_MH_01C_STORIES,
      ...P4_MH_01D_STORIES,
      ...P4_MH_01E_STORIES,
      ...P4_MH_01F_STORIES,
      ...P4_MH_01G_STORIES,
      ...P4_MH_01H_STORIES,
      ...P4_MH_01I_STORIES,
      ...P4_MH_01J_STORIES,
    ],
  },
  {
    id: 'p4_mh_02',
    epic: 'mahabharata',
    batchNumber: 2,
    label: 'Mahabharata Pack 2 (100 / 100 stories)',
    targetCount: 100,
    stories: [
      ...P4_MH_02A_STORIES,
      ...P4_MH_02B_STORIES,
      ...P4_MH_02C_STORIES,
      ...P4_MH_02D_STORIES,
      ...P4_MH_02E_STORIES,
      ...P4_MH_02F_STORIES,
      ...P4_MH_02G_STORIES,
      ...P4_MH_02H_STORIES,
      ...P4_MH_02I_STORIES,
      ...P4_MH_02J_STORIES,
    ],
  },
  {
    id: 'p4_rm_01',
    epic: 'ramayana',
    batchNumber: 1,
    label: 'Ramayana Pack 1 (100 / 100 stories)',
    targetCount: 100,
    stories: [
      ...P4_RM_01A_STORIES,
      ...P4_RM_01B_STORIES,
      ...P4_RM_01C_STORIES,
      ...P4_RM_01D_STORIES,
      ...P4_RM_01E_STORIES,
      ...P4_RM_01F_STORIES,
      ...P4_RM_01G_STORIES,
      ...P4_RM_01H_STORIES,
      ...P4_RM_01I_STORIES,
      ...P4_RM_01J_STORIES,
    ],
  },
];

export const PHASE4_STORIES: CuratedStorySeed[] = PHASE4_BATCHES.flatMap((batch) => batch.stories);
