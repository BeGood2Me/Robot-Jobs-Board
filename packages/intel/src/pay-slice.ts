import { defaultCurrencyForCountry, isPayCurrency, type PayCurrency } from './currency';
import type { IntelJob } from './intel-job';
import { isPlausibleAnnualAmount } from './plausible-pay';
import { summarizePay } from './salary';

export type PaySlice = {
  n: number;
  p25: number | null;
  median: number | null;
  p75: number | null;
  publishable: boolean;
  currency: PayCurrency | null;
  period: string | null;
};

/** Currency that appears most often among jobs with parseable annual pay (defaults to USD). */
export function dominantPayCurrency(jobs: IntelJob[]): PayCurrency {
  const counts = new Map<PayCurrency, number>();
  let best: PayCurrency = 'USD';
  let bestN = 0;
  for (const job of jobs) {
    if (payAmount(job) == null) continue;
    const code = jobPayCurrency(job);
    const n = (counts.get(code) ?? 0) + 1;
    counts.set(code, n);
    if (n > bestN) {
      bestN = n;
      best = code;
    }
  }
  return best;
}

export function jobPayCurrency(job: IntelJob): PayCurrency {
  if (job.salaryCurrency && isPayCurrency(job.salaryCurrency.toUpperCase())) {
    return job.salaryCurrency.toUpperCase() as PayCurrency;
  }
  return defaultCurrencyForCountry(job.country);
}

export function payAmount(job: IntelJob, opts?: { currency?: PayCurrency }): number | null {
  if (job.salaryMin == null && job.salaryMax == null) return null;
  if (job.salaryPeriod === 'hourly' || job.salaryPeriod === 'monthly') return null;
  const currency = jobPayCurrency(job);
  if (opts?.currency && currency !== opts.currency) return null;
  let amount: number | null;
  if (job.salaryMin != null && job.salaryMax != null) {
    amount = Math.round((job.salaryMin + job.salaryMax) / 2);
  } else {
    amount = job.salaryMin ?? job.salaryMax ?? null;
  }
  if (amount == null || !isPlausibleAnnualAmount(amount, currency)) return null;
  return amount;
}

export function paySlice(jobs: IntelJob[], opts?: { currency?: PayCurrency }): PaySlice {
  const values = jobs.map((j) => payAmount(j, opts)).filter((v): v is number => v != null);
  const summary = summarizePay(values);
  const currency =
    opts?.currency ??
    (values.length
      ? jobPayCurrency(jobs.find((j) => payAmount(j, opts) != null) ?? jobs[0]!)
      : null);
  const medianSane =
    summary.median == null ||
    currency == null ||
    isPlausibleAnnualAmount(summary.median, currency);
  const gated =
    summary.publishable && medianSane
      ? summary
      : { n: summary.n, p25: null, median: null, p75: null, publishable: false as const };
  return {
    ...gated,
    currency: values.length && currency ? currency : null,
    period: values.length ? 'annual' : null,
  };
}

export function marketBenchmarkPay(jobs: IntelJob[], currency: PayCurrency): PaySlice {
  return paySlice(jobs, { currency });
}