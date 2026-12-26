/**
 * Zero-AI deterministic CLI validator for the MB Rahasya Story Vault & Character Paintings.
 *
 * Usage:
 *   npx tsx scripts/validate-mb-vault.ts
 *   npx tsx scripts/validate-mb-vault.ts --strict
 *   npx tsx scripts/validate-mb-vault.ts --batch=p4_mh_01 --strict
 */
import fs from 'fs';
import path from 'path';
import { MB_CHARACTER_BIBLE } from '../src/shared/mbRahasyaTypes';
import {
  computeCharacterPaintingCoverage,
  countHindiWords,
  validateMbStory,
} from '../src/shared/mbVaultQuality';
import { CURATED_MB_STORIES } from '../src/server/services/mb_story_seed';
import { BUILTIN_ASSET_SPECS } from '../src/server/services/mb_visual_service';
import { PHASE4_BATCHES, PHASE4_BATCH_SLOTS } from '../src/server/services/seeds/phase4_registry';

function parseArgs(argv: string[]): { strict: boolean; batchFilter: string | null } {
  let strict = false;
  let batchFilter: string | null = null;
  for (const arg of argv) {
    if (arg === '--strict') strict = true;
    else if (arg.startsWith('--batch=')) batchFilter = arg.slice('--batch='.length).trim() || null;
  }
  return { strict, batchFilter };
}

function pct(num: number, den: number): string {
  if (den <= 0) return '0.0%';
  return `${((num / den) * 100).toFixed(1)}%`;
}

function main() {
  const { strict, batchFilter } = parseArgs(process.argv.slice(2));
  const imagesDir = path.resolve(process.cwd(), 'src/assets/images');
  const files = fs.existsSync(imagesDir) ? fs.readdirSync(imagesDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)) : [];

  // Use the EXACT real BUILTIN_ASSET_SPECS ownership (never credits fallback portraits!)
  const assets = BUILTIN_ASSET_SPECS.filter((spec) =>
    files.some((f) => f.startsWith(spec.filePrefix))
  ).map((spec) => ({
    assetKey: spec.assetKey,
    characters: spec.characters,
  }));

  const validKeys = new Set(assets.map((a) => a.assetKey));
  const targetStories = batchFilter
    ? CURATED_MB_STORIES.filter((s) => s.storyKey.startsWith(batchFilter))
    : CURATED_MB_STORIES;

  if (batchFilter && targetStories.length === 0) {
    console.error(`No stories found matching batch prefix "${batchFilter}".`);
    if (strict) process.exit(1);
    return;
  }

  // Always check duplicate keys & titles across the ENTIRE vault so Phase 4 packs stay globally unique
  const seenStoryKeys = new Set<string>();
  const seenTitles = new Set<string>();
  let dupKeys = 0;
  let dupTitles = 0;
  for (const s of CURATED_MB_STORIES) {
    if (seenStoryKeys.has(s.storyKey)) dupKeys++;
    seenStoryKeys.add(s.storyKey);
    const normTitle = s.title.trim();
    if (seenTitles.has(normTitle)) dupTitles++;
    seenTitles.add(normTitle);
  }

  const epicCounts: Record<string, number> = {};
  let inRange60_120 = 0;
  let under60 = 0;
  let over120 = 0;
  let totalErrors = 0;
  let totalScenes = 0;
  let pinnedScenes = 0;
  let alignedHooks = 0;
  let sourceRefsOk = 0;
  let totalWords = 0;
  let storiesWith8PlusScenes = 0;
  const issueCounts: Record<string, number> = {};
  const errorSamples: string[] = [];

  for (const s of targetStories) {
    epicCounts[s.epic] = (epicCounts[s.epic] || 0) + 1;
    if (String(s.sourceRef || '').trim().length > 0) sourceRefsOk++;
    if (s.scenes.length >= 8) storiesWith8PlusScenes++;
    totalScenes += s.scenes.length;
    pinnedScenes += s.scenes.filter((sc) => Boolean(sc.imageAssetKey && validKeys.has(sc.imageAssetKey))).length;
    totalWords += s.scenes.reduce((acc, sc) => acc + countHindiWords(sc.narrationLine), 0);

    const defHook =
      s.hooks.find((h) => h.mood === s.defaultHookMood) || s.hooks[0];
    if (defHook?.spokenLine?.trim() === s.scenes[0]?.narrationLine?.trim()) {
      alignedHooks++;
    }

    const rep = validateMbStory(
      {
        storyKey: s.storyKey,
        title: s.title,
        epic: s.epic,
        sourceRef: s.sourceRef,
        characters: s.characters,
        ctaLoopLine: s.ctaLoopLine,
        defaultHookMood: s.defaultHookMood,
        hooks: s.hooks,
        scenes: s.scenes,
      },
      validKeys
    );

    if (rep.durationStatus === 'in_range_60_120s') inRange60_120++;
    else if (rep.durationStatus === 'short_under_60s') under60++;
    else over120++;

    totalErrors += rep.errorCount;
    for (const iss of rep.issues) {
      issueCounts[iss.code] = (issueCounts[iss.code] || 0) + 1;
      if (iss.severity === 'error' && errorSamples.length < 10) {
        errorSamples.push(`${s.storyKey}: [${iss.code}] ${iss.message}`);
      }
    }
  }

  const coverage = computeCharacterPaintingCoverage(MB_CHARACTER_BIBLE, CURATED_MB_STORIES, assets);
  const avgWords = targetStories.length ? (totalWords / targetStories.length).toFixed(1) : '0';
  const avgScenes = targetStories.length ? (totalScenes / targetStories.length).toFixed(1) : '0';

  console.log('=== MB RAHASYA ZERO-AI VAULT VALIDATOR ===');
  if (batchFilter) console.log(`Batch filter:               ${batchFilter}`);
  console.log(`Built-in paintings on disk: ${assets.length}`);
  console.log(`Stories checked:            ${targetStories.length} ${JSON.stringify(epicCounts)}`);
  console.log(`Global duplicate storyKeys: ${dupKeys}`);
  console.log(`Global duplicate titles:    ${dupTitles}`);
  console.log(`Average words / scenes:     ${avgWords} words · ${avgScenes} scenes`);
  console.log(`Stories with 8+ scenes:     ${storiesWith8PlusScenes} / ${targetStories.length} (${pct(storiesWith8PlusScenes, targetStories.length)})`);
  console.log(`Duration 60–120s ready:     ${inRange60_120} / ${targetStories.length} (${pct(inRange60_120, targetStories.length)})`);
  console.log(`Duration < 60s:             ${under60}`);
  console.log(`Duration > 120s:            ${over120}`);
  console.log(`Pinned valid assetKeys:     ${pinnedScenes} / ${totalScenes} (${pct(pinnedScenes, totalScenes)})`);
  console.log(`Hook ↔ Scene[0] aligned:    ${alignedHooks} / ${targetStories.length} (${pct(alignedHooks, targetStories.length)})`);
  console.log(`Source refs populated:      ${sourceRefsOk} / ${targetStories.length} (${pct(sourceRefsOk, targetStories.length)})`);
  console.log(`Structural errors:          ${totalErrors}`);
  console.log('Issue breakdown:', JSON.stringify(issueCounts, null, 2));
  if (errorSamples.length > 0) {
    console.log('Sample errors:');
    errorSamples.forEach((e) => console.log(`  ! ${e}`));
  }
  console.log('--- Phase 4 Batch Registry ---');
  console.log(`Registered batches:         ${PHASE4_BATCHES.length} / ${PHASE4_BATCH_SLOTS.length} (${PHASE4_BATCHES.reduce((a, b) => a + b.stories.length, 0)} stories added)`);
  console.log('--- Honest Character Painting Coverage ---');
  console.log(`Total characters:           ${coverage.totalCharacters}`);
  console.log(`Dedicated paintings:        ${coverage.dedicatedCount}`);
  console.log(`Missing own painting:       ${coverage.missingCount}`, JSON.stringify(coverage.missingByEpic));
  console.log('Top 10 remaining missing characters:');
  coverage.missing.slice(0, 10).forEach((m) => {
    console.log(`  - ${m.id} (${m.hindiName}) [${m.epic}] · ${m.storyCount} stories`);
  });

  if (strict && (totalErrors > 0 || dupKeys > 0 || dupTitles > 0)) {
    console.error('STRICT VALIDATION FAILED.');
    process.exit(1);
  }
}

main();
