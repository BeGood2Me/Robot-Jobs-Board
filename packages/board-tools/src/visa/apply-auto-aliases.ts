import { normalizeEmployerName } from './normalize';
import type { VisaAliasesFile } from './aggregate';
import type { VisaFuzzyReviewCandidate } from './types';

export const AUTO_ALIAS_MIN_SCORE = 93;

export function applyAutoAliases(
  aliases: VisaAliasesFile,
  candidates: VisaFuzzyReviewCandidate[],
  minScore: number = AUTO_ALIAS_MIN_SCORE,
): { aliases: VisaAliasesFile; addedNames: number } {
  const list = aliases.aliases.map((a) => ({
    companySlug: a.companySlug,
    dolEmployerNames: [...a.dolEmployerNames],
  }));
  let addedNames = 0;

  for (const cand of candidates) {
    if (cand.score < minScore) continue;
    let entry = list.find((a) => a.companySlug === cand.companySlug);
    if (!entry) {
      entry = { companySlug: cand.companySlug, dolEmployerNames: [] };
      list.push(entry);
    }
    const normNew = normalizeEmployerName(cand.dolEmployerName);
    const exists = entry.dolEmployerNames.some((n) => normalizeEmployerName(n) === normNew);
    if (exists) continue;
    entry.dolEmployerNames.push(cand.dolEmployerName);
    addedNames += 1;
  }

  return { aliases: { aliases: list }, addedNames };
}