import { describe, expect, it } from 'vitest';
import { sortJobsNewest } from './filter';
import {
  manualFeaturedJobs,
  mergeManualFeaturedJobsIntoList,
  stripLegacyPartnerFeaturedJobs,
} from './manual-featured';
import type { SnapshotJob } from './types';

function featuredJob(id: string, source: SnapshotJob['featuredSource']): SnapshotJob {
  return {
    id,
    slug: id,
    title: id,
    url: 'https://example.com',
    locationRaw: null,
    country: null,
    region: null,
    city: null,
    isRemote: true,
    workplaceType: 'REMOTE',
    employmentType: 'FULL_TIME',
    department: null,
    compensationText: null,
    postedAt: '2026-01-01T00:00:00.000Z',
    expiresAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    isHidden: false,
    isActive: true,
    sourceSystem: 'direct',
    externalId: id,
    companyId: 'c1',
    company: {
      name: 'Co',
      slug: 'co',
      website: null,
      logoUrl: null,
      sourceIdentifier: null,
    },
    robotDomains: [],
    techTags: [],
    seniorities: [],
    featuredUntil: '2099-01-01T00:00:00.000Z',
    featuredAt: '2026-01-01T00:00:00.000Z',
    featuredSource: source,
  };
}

describe('sortJobsNewest featured precedence', () => {
  it('lists paid Featured above partner manual Featured', () => {
    const partner = featuredJob('partner', 'partner');
    const paid = featuredJob('paid', null);
    const rest = featuredJob('rest', null);
    rest.featuredUntil = null;

    const sorted = sortJobsNewest([partner, paid, rest]);
    expect(sorted[0]?.id).toBe('paid');
    expect(sorted[1]?.id).toBe('partner');
    expect(sorted[2]?.id).toBe('rest');
  });
});

describe('manualFeaturedJobs', () => {
  it('returns no partner slots by default', () => {
    expect(manualFeaturedJobs()).toEqual([]);
  });
});

describe('stripLegacyPartnerFeaturedJobs', () => {
  it('removes baked-in partner referral rows from snapshot jobs', () => {
    const partner = featuredJob('legacy', 'partner');
    const paid = featuredJob('paid', null);
    paid.featuredSource = null;
    expect(stripLegacyPartnerFeaturedJobs([partner, paid])).toEqual([paid]);
  });
});

describe('mergeManualFeaturedJobsIntoList', () => {
  it('replaces prior partner slots for the same company when rotating posts', () => {
    const legacy = featuredJob('legacy', 'partner');
    legacy.company.slug = 'partner-co';
    legacy.externalId = 'post-a';

    const rotated = { ...legacy, externalId: 'post-b', title: 'New partner role' };

    const merged = mergeManualFeaturedJobsIntoList([legacy], [rotated]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.externalId).toBe('post-b');
  });
});