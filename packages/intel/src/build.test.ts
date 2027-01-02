import type { PublicBoardSnapshot, SnapshotJob } from '@robot-jobs-board/snapshot';
import { describe, expect, it } from 'vitest';
import { buildIntelDashboard } from './build';

function makeJob(id: string, overrides: Partial<SnapshotJob> = {}): SnapshotJob {
  return {
    id,
    slug: `job-${id}`,
    title: 'Robotics Engineer',
    url: 'https://example.com/jobs/1',
    locationRaw: 'Boston, MA',
    country: 'United States',
    region: 'Massachusetts',
    city: 'Boston',
    isRemote: false,
    workplaceType: 'onsite',
    employmentType: 'full_time',
    department: null,
    compensationText: '$120,000 – $150,000 per year',
    postedAt: '2026-01-01T00:00:00.000Z',
    expiresAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    isHidden: false,
    isActive: true,
    sourceSystem: 'test',
    externalId: id,
    companyId: 'c1',
    company: { name: 'Robo Co', slug: 'robo-co', website: null, logoUrl: null, sourceIdentifier: null },
    robotDomains: [{ domainId: 'd1', domain: { id: 'd1', slug: 'industrial', name: 'Industrial' } }],
    techTags: [{ techTag: { id: 't1', slug: 'ros-2', label: 'ROS 2' } }],
    seniorities: [{ seniority: { id: 's1', slug: 'mid', label: 'Mid-level' } }],
    ...overrides,
  };
}

describe('buildIntelDashboard', () => {
  it('aggregates a minimal snapshot fixture', () => {
    const snapshot: PublicBoardSnapshot = {
      version: 1,
      generatedAt: '2026-01-02T12:00:00.000Z',
      siteUrl: 'https://example.com',
      jobs: [makeJob('1'), makeJob('2', { compensationText: null })],
      goneJobs: [],
      companies: [],
      domains: [],
      tags: [],
      seniorities: [],
      countryFacets: [],
      places: { cities: [], countries: [], regions: [] },
    };
    const dash = buildIntelDashboard(snapshot);
    expect(dash.activeRoleCount).toBe(2);
    expect(dash.overview.activeJobs).toBe(2);
    expect(dash.skills.topSkills.some((s) => s.slug === 'ros-2')).toBe(true);
    expect(dash.locations.some((l) => l.country === 'United States')).toBe(true);
  });

  it('keeps pay analytics finite and currency-consistent', () => {
    const companyDe = {
      name: 'Euro Rob',
      slug: 'euro-rob',
      website: null,
      logoUrl: null,
      sourceIdentifier: null,
    };
    const jobs = [
      ...Array.from({ length: 5 }, (_, i) =>
        makeJob(`de-${i}`, {
          companyId: 'c2',
          company: companyDe,
          country: 'Germany',
          compensationText: '60.000 – 80.000 € brutto/Jahr',
        }),
      ),
      makeJob('us-1', { compensationText: '$150,000 – $180,000 per year' }),
    ];
    const snapshot: PublicBoardSnapshot = {
      version: 1,
      generatedAt: '2026-01-02T12:00:00.000Z',
      siteUrl: 'https://example.com',
      jobs,
      goneJobs: [],
      companies: [],
      domains: [],
      tags: [],
      seniorities: [],
      countryFacets: [],
      places: { cities: [], countries: [], regions: [] },
    };
    const dash = buildIntelDashboard(snapshot);
    const employer = dash.employers.find((e) => e.companySlug === 'euro-rob');
    expect(employer?.pay.currency).toBe('EUR');
    if (employer?.vsMarket != null) {
      expect(Number.isFinite(employer.vsMarket)).toBe(true);
    }
    for (const slice of [
      dash.overview.usPay,
      dash.overview.marketPay,
      employer?.pay,
      dash.locations.find((l) => l.country === 'Germany')?.pay,
    ]) {
      if (slice?.median != null) expect(Number.isFinite(slice.median)).toBe(true);
    }
  });
});