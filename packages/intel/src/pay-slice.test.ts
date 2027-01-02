import { describe, expect, it } from 'vitest';
import type { IntelJob } from './intel-job';
import { dominantPayCurrency, payAmount, paySlice } from './pay-slice';

function job(partial: Partial<IntelJob>): IntelJob {
  return {
    id: '1',
    slug: 'test',
    title: 'Engineer',
    descriptionPlain: '',
    country: 'United States',
    city: null,
    region: null,
    companySlug: 'acme',
    companyName: 'Acme',
    isRemote: false,
    workplaceType: 'onsite',
    employmentType: 'full_time',
    compensationText: null,
    postedAt: null,
    skills: [],
    skillSlugs: [],
    primaryCategory: null,
    experienceLevel: null,
    remoteStatus: 'onsite',
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: 'USD',
    salaryPeriod: 'unknown',
    ...partial,
  };
}

describe('paySlice', () => {
  it('uses midpoint for USD annual ranges', () => {
    const jobs = [
      job({ salaryMin: 100_000, salaryMax: 120_000, salaryCurrency: 'USD', salaryPeriod: 'annual' }),
      job({ salaryMin: 140_000, salaryMax: 160_000, salaryCurrency: 'USD', salaryPeriod: 'annual' }),
    ];
    expect(payAmount(jobs[0]!)).toBe(110_000);
    const slice = paySlice(jobs);
    expect(slice.n).toBe(2);
    expect(slice.publishable).toBe(false);
  });

  it('marks publishable at five or more listings with pay', () => {
    const jobs = Array.from({ length: 5 }, (_, i) =>
      job({
        id: String(i),
        salaryMin: 90_000 + i * 1000,
        salaryMax: 100_000 + i * 1000,
        salaryCurrency: 'USD',
        salaryPeriod: 'annual',
      }),
    );
    const slice = paySlice(jobs);
    expect(slice.publishable).toBe(true);
    expect(slice.median).not.toBeNull();
  });

  it('does not blend unlike currencies in a slice', () => {
    const jobs = [
      job({ id: '1', salaryMin: 100_000, salaryMax: 120_000, salaryCurrency: 'USD', salaryPeriod: 'annual' }),
      job({ id: '2', salaryMin: 90_000, salaryMax: 100_000, salaryCurrency: 'EUR', salaryPeriod: 'annual', country: 'Germany' }),
    ];
    const usd = paySlice(jobs, { currency: 'USD' });
    const eur = paySlice(jobs, { currency: 'EUR' });
    expect(usd.n).toBe(1);
    expect(eur.n).toBe(1);
    expect(dominantPayCurrency(jobs)).toBe('USD');
  });

  it('never publishes tiny annual amounts as typical pay', () => {
    const jobs = Array.from({ length: 6 }, (_, i) =>
      job({
        id: String(i),
        country: 'Germany',
        salaryMin: 3 + i,
        salaryMax: 5 + i,
        salaryCurrency: 'EUR',
        salaryPeriod: 'annual',
      }),
    );
    const slice = paySlice(jobs, { currency: 'EUR' });
    expect(slice.n).toBe(0);
    expect(slice.publishable).toBe(false);
    expect(slice.median).toBeNull();
  });

  it('ignores hourly and filters by currency when requested', () => {
    expect(payAmount(job({ salaryMin: 50, salaryMax: 60, salaryCurrency: 'USD', salaryPeriod: 'hourly' }))).toBeNull();
    const eurJob = job({ salaryMin: 80_000, salaryMax: 90_000, salaryCurrency: 'EUR', salaryPeriod: 'annual' });
    expect(payAmount(eurJob, { currency: 'USD' })).toBeNull();
    expect(payAmount(eurJob, { currency: 'EUR' })).toBe(85_000);
  });
});