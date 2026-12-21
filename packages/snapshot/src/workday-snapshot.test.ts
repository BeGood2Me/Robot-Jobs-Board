import { describe, expect, it } from 'vitest';
import {
  filterPublishableWorkdaySnapshotJobs,
  workdaySnapshotJobIsPublishable,
} from './workday-snapshot';
import type { SnapshotJob } from './types';

function workdayJob(partial: Partial<SnapshotJob>): SnapshotJob {
  return {
    id: 'j1',
    slug: 'role',
    title: 'Role',
    url: 'https://example.com',
    locationRaw: 'Oslo',
    country: 'Norway',
    region: null,
    city: 'Oslo',
    isRemote: false,
    workplaceType: 'ONSITE',
    employmentType: 'FULL_TIME',
    department: null,
    compensationText: null,
    postedAt: null,
    expiresAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    isHidden: false,
    isActive: true,
    sourceSystem: 'workday',
    externalId: 'JR1',
    companyId: 'c1',
    company: {
      name: 'AutoStore',
      slug: 'autostore',
      website: null,
      logoUrl: null,
      sourceIdentifier: 'autostore',
    },
    descriptionHtml: '',
    descriptionPlain: '',
    robotDomains: [],
    techTags: [],
    seniorities: [],
    ...partial,
  };
}

describe('workdaySnapshotJobIsPublishable', () => {
  it('requires postedAt and description for workday', () => {
    expect(
      workdaySnapshotJobIsPublishable(
        workdayJob({ postedAt: '2026-01-02T00:00:00.000Z', descriptionPlain: 'Body' }),
      ),
    ).toBe(true);
    expect(workdaySnapshotJobIsPublishable(workdayJob({ postedAt: null, descriptionPlain: 'Body' }))).toBe(false);
    expect(
      workdaySnapshotJobIsPublishable(workdayJob({ postedAt: '2026-01-02T00:00:00.000Z', descriptionPlain: '' })),
    ).toBe(false);
  });

  it('does not gate non-workday rows', () => {
    expect(
      workdaySnapshotJobIsPublishable({
        sourceSystem: 'greenhouse',
        postedAt: null,
        descriptionPlain: '',
      }),
    ).toBe(true);
  });
});

describe('filterPublishableWorkdaySnapshotJobs', () => {
  it('drops incomplete workday jobs and keeps others', () => {
    const jobs = [
      workdayJob({ id: 'bad', postedAt: null }),
      workdayJob({ id: 'good', postedAt: '2026-01-02T00:00:00.000Z', descriptionPlain: 'Text' }),
      workdayJob({ id: 'gh', sourceSystem: 'greenhouse', postedAt: null, descriptionPlain: '' }),
    ];
    const filtered = filterPublishableWorkdaySnapshotJobs(jobs);
    expect(filtered.map((j) => j.id)).toEqual(['good', 'gh']);
  });
});