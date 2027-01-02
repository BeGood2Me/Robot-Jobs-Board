#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedCompanies } from '@robot-jobs-board/db/seed-companies';
import { applyAutoAliases, AUTO_ALIAS_MIN_SCORE } from './apply-auto-aliases';
import { buildVisaBundle, countMatchedCompaniesWithFilings, type VisaAliasesFile } from './aggregate';
import { ingestDolDirectory } from './dol-ingest';
import { diceSimilarityPercent } from './fuzzy';
import { normalizeEmployerName } from './normalize';
import type { VisaFuzzyReviewCandidate } from './types';
import { VISA_MIN_MATCHED_COMPANIES } from './types';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '../../../..');

const DOL_DIR = resolve(repoRoot, 'data/dol');
const ALIASES_PATH = resolve(DOL_DIR, 'aliases.json');
const OUT_PATH = resolve(repoRoot, 'data/visa/visa-sponsors.json');
const REVIEW_PATH = resolve(DOL_DIR, 'match-review.json');

function buildFuzzyReview(
  boardCompanies: Array<{ slug: string; name: string }>,
  aliases: VisaAliasesFile,
  lcaEmployerCounts: Map<string, { name: string; h1b: number }>,
  matchedSlugs: Set<string>,
): VisaFuzzyReviewCandidate[] {
  const review: VisaFuzzyReviewCandidate[] = [];
  const aliasNorms = new Set<string>();
  for (const a of aliases.aliases) {
    for (const n of a.dolEmployerNames) aliasNorms.add(normalizeEmployerName(n));
  }

  for (const company of boardCompanies) {
    if (matchedSlugs.has(company.slug)) continue;
    const boardNorm = normalizeEmployerName(company.name);
    let best: VisaFuzzyReviewCandidate | null = null;
    for (const [norm, info] of lcaEmployerCounts) {
      if (aliasNorms.has(norm)) continue;
      const score = diceSimilarityPercent(boardNorm, norm);
      if (score < 90) continue;
      const cand: VisaFuzzyReviewCandidate = {
        companySlug: company.slug,
        companyName: company.name,
        dolEmployerName: info.name,
        score,
        dolH1bCount: info.h1b,
      };
      if (!best || score > best.score || (score === best.score && info.h1b > best.dolH1bCount)) {
        best = cand;
      }
    }
    if (best) review.push(best);
  }
  review.sort((a, b) => b.score - a.score || b.dolH1bCount - a.dolH1bCount);
  return review;
}

async function runRefreshPass(aliases: VisaAliasesFile, boardCompanies: Array<{ slug: string; name: string }>) {
  const { log, lcaRows, permRows } = await ingestDolDirectory(DOL_DIR);
  const latestFy = log.detectedLatestFy ?? '2026';
  const priorFy = log.detectedPriorFy ?? String(Number(latestFy) - 1);

  const bundle = buildVisaBundle({
    generatedAt: new Date().toISOString(),
    sourceUrls: ['https://www.dol.gov/agencies/eta/foreign-labor/performance'],
    latestFiscalYear: latestFy,
    priorFiscalYear: priorFy,
    ingestLog: {
      lcaSourceFile: log.lcaXlsx ? basename(log.lcaXlsx) : null,
      lcaCsvRows: log.lcaCsvRows,
      certifiedH1bRows: log.certifiedH1bRows,
      permCsvRows: log.permCsvRows,
    },
    boardCompanies,
    aliases,
    lcaRows,
    permRows,
  });

  const matchedSlugs = new Set(
    bundle.companies.filter((c) => c.dolMatched && (c.latestFy?.h1bCertified ?? 0) > 0).map((c) => c.companySlug),
  );

  const employerCounts = new Map<string, { name: string; h1b: number }>();
  for (const row of lcaRows) {
    if (!row.certifiedH1b) continue;
    const prev = employerCounts.get(row.employerNorm) ?? { name: row.employerName, h1b: 0 };
    prev.h1b += 1;
    employerCounts.set(row.employerNorm, prev);
  }

  const review = buildFuzzyReview(boardCompanies, aliases, employerCounts, matchedSlugs);
  return { bundle, review, latestFy, log };
}

async function main(): Promise<void> {
  if (!existsSync(ALIASES_PATH)) {
    throw new Error(`Missing ${ALIASES_PATH}`);
  }
  let aliases = JSON.parse(readFileSync(ALIASES_PATH, 'utf8')) as VisaAliasesFile;
  const boardCompanies = seedCompanies.map((c) => ({ slug: c.slug, name: c.name }));

  let { bundle, review, latestFy } = await runRefreshPass(aliases, boardCompanies);

  const auto = applyAutoAliases(aliases, review);
  if (auto.addedNames > 0) {
    aliases = auto.aliases;
    writeFileSync(ALIASES_PATH, `${JSON.stringify(aliases, null, 2)}\n`);
    console.log(`Auto-applied ${auto.addedNames} DOL employer name(s) to ${ALIASES_PATH} (score≥${AUTO_ALIAS_MIN_SCORE})`);
    ({ bundle, review, latestFy } = await runRefreshPass(aliases, boardCompanies));
  }
  mkdirSync(DOL_DIR, { recursive: true });
  writeFileSync(REVIEW_PATH, `${JSON.stringify({ generatedAt: bundle.generatedAt, candidates: review }, null, 2)}\n`);

  const matched = countMatchedCompaniesWithFilings(bundle);
  console.log(`Matched companies with FY${latestFy} H-1B filings: ${matched}`);
  console.log(`Fuzzy review candidates (score≥90): ${review.length} → ${REVIEW_PATH}`);

  if (matched < VISA_MIN_MATCHED_COMPANIES) {
    console.error(
      `REFUSED to publish visa-sponsors.json: only ${matched} companies matched (need ≥${VISA_MIN_MATCHED_COMPANIES}). Add aliases in ${ALIASES_PATH} or review ${REVIEW_PATH}.`,
    );
    process.exit(1);
  }

  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, `${JSON.stringify(bundle, null, 2)}\n`);
  console.log(`Wrote ${OUT_PATH}`);

  const top = bundle.companies
    .filter((c) => (c.latestFy?.h1bCertified ?? 0) > 0)
    .sort((a, b) => (b.latestFy?.h1bCertified ?? 0) - (a.latestFy?.h1bCertified ?? 0))
    .slice(0, 10);
  console.log('\nTop 10 by H-1B filings:');
  for (const c of top) {
    console.log(`  ${c.companyName}: ${c.latestFy?.h1bCertified?.toLocaleString('en-US')} (median $${c.latestFy?.wageMedian ?? '—'})`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});