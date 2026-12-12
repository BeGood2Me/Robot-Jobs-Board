import { describe, expect, it, vi } from 'vitest';
import { sortJobsNewest } from './filter';
import { capHomepagePaidFeatured } from './featured-placement';
import type { SnapshotJob } from './types';

function job(id: string): SnapshotJob {
  return {
    id,
    slug: id,
    title: 'Role',
    url: 'https://example.com',
    locationRaw: null,
    country: null,
    region: null,
    city: null,
    isRemote: false,
    workplaceType: 'ONSITE',
    employmentType: 'FULL_TIME',
    department: null,
    compensationText: null,
    postedAt: '2026-01-01T00:00:00.000Z',
    expiresAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    isHidden: false,
    isActive: true,
    sourceSystem: 'greenhouse',
    externalId: id,
    companyId: 'co1',
    company: { name: 'Co', slug: 'co', website: null, logoUrl: null, sourceIdentifier: null },
    robotDomains: [],
    techTags: [],
    seniorities: [],
    featuredUntil: '2099-01-01T00:00:00.000Z',
    featuredAt: '2026-01-01T00:00:00.000Z',
    featuredSource: 'paid',
  };
}

describe('homepage featured cap', () => {
  it('limits paid homepage pins to 5', () => {
    const rows = Array.from({ length: 8 }, (_, i) => job(`h${i}`));
    const capped = capHomepagePaidFeatured(rows);
    expect(capped).toHaveLength(5);
  });

  it('keeps the longest-running pins when more than five are active', () => {
    const rows = Array.from({ length: 6 }, (_, i) => {
      const row = job(`h${i}`);
      row.featuredAt = `2026-02-0${i + 1}T00:00:00.000Z`;
      return row;
    });
    const capped = capHomepagePaidFeatured(rows);
    expect(capped.map((row) => row.id)).toEqual(['h0', 'h1', 'h2', 'h3', 'h4']);
  });
});

describe('paid featured rotation', () => {
  it('keeps both active pins above organic jobs and alternates who is first each day', () => {
    const older = job('older');
    older.featuredAt = '2026-12-01T00:00:00.000Z';
    const newer = job('newer');
    newer.featuredAt = '2026-12-07T00:00:00.000Z';
    const organic = job('organic');
    organic.featuredUntil = null;

    vi.setSystemTime(new Date('2026-12-10T12:00:00.000Z'));
    const dayA = sortJobsNewest([older, organic, newer]);
    const firstA = dayA[0]?.id;

    vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'));
    const dayB = sortJobsNewest([older, organic, newer]);
    const firstB = dayB[0]?.id;

    expect(dayA[2]?.id).toBe('organic');
    expect(dayB[2]?.id).toBe('organic');
    expect(firstA).not.toBe(firstB);
    expect(new Set([firstA, firstB])).toEqual(new Set(['older', 'newer']));

    vi.useRealTimers();
  });

  it('drops a pin from the top once its 30-day window has passed', () => {
    const expired = job('expired');
    expired.featuredAt = '2026-10-01T00:00:00.000Z';
    expired.featuredUntil = '2026-10-31T00:00:00.000Z';
    expired.postedAt = '2026-12-07T00:00:00.000Z';
    const active = job('active');
    active.featuredAt = '2026-12-01T00:00:00.000Z';
    active.featuredUntil = '2099-01-01T00:00:00.000Z';
    active.postedAt = '2026-01-01T00:00:00.000Z';

    const sorted = sortJobsNewest([expired, active]);
    expect(sorted.map((row) => row.id)).toEqual(['active', 'expired']);
  });
});