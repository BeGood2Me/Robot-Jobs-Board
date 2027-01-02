import type { PayCurrency } from './currency';
import type { ParsedCompensation } from './compensation-parse';
import { isPlausibleAnnualRange } from './plausible-pay';
import { payAmount } from './pay-slice';

export type IntelJob = {
  id: string;
  slug: string;
  title: string;
  descriptionPlain: string;
  country: string | null;
  city: string | null;
  region: string | null;
  companySlug: string;
  companyName: string;
  isRemote: boolean;
  workplaceType: string;
  employmentType: string;
  compensationText: string | null;
  postedAt: string | null;
  skills: string[];
  skillSlugs: string[];
  primaryCategory: string | null;
  experienceLevel: string | null;
  remoteStatus: 'remote' | 'hybrid' | 'onsite';
  salaryMin: ParsedCompensation['salaryMin'];
  salaryMax: ParsedCompensation['salaryMax'];
  salaryCurrency: PayCurrency | null;
  salaryPeriod: ParsedCompensation['salaryPeriod'];
};

export function mergeJobCompensation(job: IntelJob, parsed: ParsedCompensation | null): IntelJob {
  if (!parsed) return job;
  if (parsed.salaryPeriod === 'hourly' || parsed.salaryPeriod === 'monthly') return job;
  if (!isPlausibleAnnualRange(parsed.salaryMin, parsed.salaryMax, parsed.salaryCurrency)) return job;
  const trial: IntelJob = {
    ...job,
    salaryMin: parsed.salaryMin,
    salaryMax: parsed.salaryMax,
    salaryCurrency: parsed.salaryCurrency,
    salaryPeriod: parsed.salaryPeriod,
  };
  if (payAmount(trial) == null) return job;
  return trial;
}

export function jobNeedsBodyPayEnrichment(job: IntelJob): boolean {
  return payAmount(job) == null;
}