import type { CompanySponsorshipPostSignal } from './types';

export type SponsorshipMention = 'yes' | 'no' | null;
export type { CompanySponsorshipPostSignal };

const POSITIVE: RegExp[] = [
  /visa sponsorship available/i,
  /\bwill sponsor\b/i,
  /\bsponsor(s|ing)?\s+(?:for\s+)?(?:visa|h-?1b)/i,
  /h-?1b sponsorship/i,
  /work visa sponsorship/i,
  /immigration sponsorship/i,
  /open to sponsoring/i,
  /eligible for visa sponsorship/i,
];

const NEGATIVE: RegExp[] = [
  /unable to sponsor/i,
  /not able to sponsor/i,
  /cannot sponsor/i,
  /can '?t sponsor/i,
  /will not sponsor/i,
  /won'?t sponsor/i,
  /no visa sponsorship/i,
  /does not (?:offer|provide) (?:visa )?sponsorship/i,
  /not (?:offer|provide) (?:visa )?sponsorship/i,
  /must be a u\.?s\.? citizen/i,
  /must be (?:a )?citizen(?:s)?(?: of)?(?: the)? united states/i,
  /u\.?s\.? citizenship required/i,
  /us citizenship required/i,
  /itar\b/i,
  /security clearance required/i,
  /active (?:secret|top secret) clearance/i,
  /(?:must|requires) (?:have )?(?:an )?(?:active )?(?:dod )?security clearance/i,
];

export function classifySponsorshipMention(text: string): SponsorshipMention {
  const t = text.trim();
  if (!t) return null;
  for (const re of NEGATIVE) {
    if (re.test(t)) return 'no';
  }
  for (const re of POSITIVE) {
    if (re.test(t)) return 'yes';
  }
  return null;
}

export function aggregateCompanyPostSignals(
  jobs: Array<{ companySlug: string; text: string }>,
): Map<string, CompanySponsorshipPostSignal> {
  const map = new Map<string, CompanySponsorshipPostSignal>();
  for (const job of jobs) {
    const signal = classifySponsorshipMention(job.text);
    if (signal === null) continue;
    const prev = map.get(job.companySlug) ?? { postsYes: 0, postsNo: 0 };
    if (signal === 'yes') prev.postsYes += 1;
    else prev.postsNo += 1;
    map.set(job.companySlug, prev);
  }
  return map;
}

/** Count open jobs per company optionally excluding citizen-only / no-sponsor posts. */
export function formatPostSignalLabel(sig: CompanySponsorshipPostSignal): string {
  const parts: string[] = [];
  if (sig.postsYes) parts.push(`${sig.postsYes} say yes`);
  if (sig.postsNo) parts.push(`${sig.postsNo} say no`);
  if (!parts.length) return 'No clear mentions';
  return parts.join(', ');
}