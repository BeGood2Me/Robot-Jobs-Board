import { describe, expect, it } from 'vitest';
import type { PublicBoardSnapshot } from '@robot-jobs-board/snapshot';
import { computeMarketGuideSnapshot } from './snapshot-stats';

const baseSnapshot = (): PublicBoardSnapshot => ({
  version: 1,
  generatedAt: '2026-12-29T12:00:00.000Z',
  siteUrl: 'https://www.robotjobsboard.com',
  jobs: [],
  goneJobs: [],
  companies: [],
  domains: [],
  tags: [],
  seniorities: [],
  countryFacets: [],
  places: { cities: [], countries: [], regions: [] },
});

function job(partial: Partial<PublicBoardSnapshot['jobs'][number]> & Pick<PublicBoardSnapshot['jobs'][number], 'id' | 'slug' | 'title'>): PublicBoardSnapshot['jobs'][number] {
  return {
    url: 'https://example.com/job',
    locationRaw: null,
    region: null,
    city: null,
    isRemote: false,
    workplaceType: 'onsite',
    employmentType: 'full_time',
    department: null,
    expiresAt: null,
    isHidden: false,
    isActive: true,
    sourceSystem: 'greenhouse',
    externalId: partial.id,
    companyId: 'c1',
    company: { name: 'Acme', slug: 'acme', website: null, logoUrl: null, sourceIdentifier: null },
    robotDomains: [],
    techTags: [],
    seniorities: [],
    compensationText: null,
    country: null,
    postedAt: null,
    createdAt: '2026-12-01T00:00:00Z',
    ...partial,
  };
}

describe('computeMarketGuideSnapshot', () => {
  it('counts intern sample and pay disclosure', () => {
    const snapshot = baseSnapshot();
    snapshot.jobs = [
      job({
        id: 'a',
        slug: 'summer-intern',
        title: 'Summer 2027 Software Intern',
        compensationText: '$40–$50 / hour',
        country: 'United States',
        postedAt: '2026-12-01T00:00:00Z',
      }),
      job({
        id: 'b',
        slug: 'co-op',
        title: 'Robotics Co-op',
        company: { name: 'Beta', slug: 'beta', website: null, logoUrl: null, sourceIdentifier: null },
        country: 'Germany',
        postedAt: '2026-12-01T00:00:00Z',
      }),
    ];

    const stats = computeMarketGuideSnapshot(snapshot);
    expect(stats.internSampleCount).toBe(2);
    expect(stats.internWithPayCount).toBe(1);
    expect(stats.internPayDisclosurePct).toBe(50);
    expect(stats.titlesMentioning2027).toBe(1);
  });
});