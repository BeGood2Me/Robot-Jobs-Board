import { payAmount, type IntelJob } from '@robot-jobs-board/intel';

export const PAY_BENCHMARK_MIN_JOBS = 10;
export const PAY_BENCHMARK_MIN_COMPANIES = 4;
export const PAY_BENCHMARK_MAX_COMPANY_SHARE = 0.3;

export type PayBenchmarkSlice = {
  n: number;
  companyCount: number;
  median: number | null;
  p25: number | null;
  p75: number | null;
  publishable: boolean;
  cappedCompanySlug: string | null;
  currency: 'USD';
};

function percentile(sorted: number[], p: number): number | null {
  if (!sorted.length) return null;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))));
  return sorted[idx] ?? null;
}

/** Cap any single company's contribution to 30% of jobs (newest first kept). */
export function applyCompanyCap(jobs: IntelJob[]): { jobs: IntelJob[]; cappedCompanySlug: string | null } {
  if (jobs.length < 2) return { jobs, cappedCompanySlug: null };
  const maxPerCo = Math.max(1, Math.floor(jobs.length * PAY_BENCHMARK_MAX_COMPANY_SHARE));
  const byCo = new Map<string, IntelJob[]>();
  for (const job of jobs) {
    const list = byCo.get(job.companySlug) ?? [];
    list.push(job);
    byCo.set(job.companySlug, list);
  }
  let cappedCompanySlug: string | null = null;
  const out: IntelJob[] = [];
  for (const [slug, list] of byCo.entries()) {
    const sorted = [...list].sort((a, b) => Date.parse(b.postedAt ?? '') - Date.parse(a.postedAt ?? ''));
    if (sorted.length > maxPerCo) {
      cappedCompanySlug = slug;
      out.push(...sorted.slice(0, maxPerCo));
    } else {
      out.push(...sorted);
    }
  }
  return { jobs: out, cappedCompanySlug };
}

export function buildPayBenchmarkSlice(jobs: IntelJob[]): PayBenchmarkSlice {
  const usdJobs = jobs.filter((j) => payAmount(j, { currency: 'USD' }) != null);
  const { jobs: capped, cappedCompanySlug } = applyCompanyCap(usdJobs);
  const companies = new Set(capped.map((j) => j.companySlug));
  const midpoints = capped
    .map((j) => payAmount(j, { currency: 'USD' }))
    .filter((v): v is number => v != null)
    .sort((a, b) => a - b);
  const n = midpoints.length;
  const publishable = n >= PAY_BENCHMARK_MIN_JOBS && companies.size >= PAY_BENCHMARK_MIN_COMPANIES;
  return {
    n,
    companyCount: companies.size,
    median: publishable ? percentile(midpoints, 50) : null,
    p25: publishable ? percentile(midpoints, 25) : null,
    p75: publishable ? percentile(midpoints, 75) : null,
    publishable,
    cappedCompanySlug,
    currency: 'USD',
  };
}