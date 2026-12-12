import type { PublicBoardSnapshot, SnapshotJob } from './types';

/** Snapshot-only referral slots (not paid Featured). */
export function isLegacyPartnerFeaturedJob(job: SnapshotJob): boolean {
  return job.sourceSystem === 'direct' && job.featuredSource === 'partner';
}

/** Drop baked-in partner referral rows (e.g. retired micro1) from CDN snapshot data. */
export function stripLegacyPartnerFeaturedJobs(jobs: SnapshotJob[]): SnapshotJob[] {
  return jobs.filter((job) => !isLegacyPartnerFeaturedJob(job));
}

/** Partner Featured rows injected at snapshot build/load (no Neon). Empty until a paid sidebar partner is added. */
export function manualFeaturedJobs(): SnapshotJob[] {
  if (process.env.DISABLE_MANUAL_FEATURED === '1') return [];
  return [];
}

function isPartnerDirectSlot(job: SnapshotJob): boolean {
  return job.sourceSystem === 'direct' && job.featuredSource === 'partner';
}

/** Drop any prior partner direct listing for the same company when rotating partner posts. */
function isReplacedPartnerSlot(job: SnapshotJob, entry: SnapshotJob): boolean {
  return isPartnerDirectSlot(job) && isPartnerDirectSlot(entry) && job.company.slug === entry.company.slug;
}

/** Insert/replace partner Featured rows (snapshot-only; no Neon). */
export function mergeManualFeaturedJobsIntoList(
  jobs: SnapshotJob[],
  manual: SnapshotJob[] = manualFeaturedJobs(),
): SnapshotJob[] {
  if (!manual.length) return jobs;

  let next = [...jobs];
  for (const entry of manual) {
    next = next.filter(
      (job) =>
        job.id !== entry.id &&
        !(job.externalId === entry.externalId && job.sourceSystem === entry.sourceSystem) &&
        !isReplacedPartnerSlot(job, entry),
    );
    next.push(entry);
  }
  return next;
}

function upsertManualCompany(snapshot: PublicBoardSnapshot, job: SnapshotJob): PublicBoardSnapshot['companies'] {
  const existing = snapshot.companies.find((c) => c.slug === job.company.slug);
  if (existing) {
    return snapshot.companies.map((c) =>
      c.slug === job.company.slug ? { ...c, openJobCount: Math.max(c.openJobCount, 1) } : c,
    );
  }
  return [
    ...snapshot.companies,
    {
      id: job.companyId,
      name: job.company.name,
      slug: job.company.slug,
      website: job.company.website,
      logoUrl: job.company.logoUrl,
      description: `${job.company.name} roles on Robot Jobs Board.`,
      seoIntro: `${job.company.name} jobs on Robot Jobs Board.`,
      openJobCount: 1,
    },
  ];
}

/** Apply partner Featured after loading or building a board snapshot. */
export function applyManualFeaturedToSnapshot(
  snapshot: PublicBoardSnapshot,
  manual: SnapshotJob[] = manualFeaturedJobs(),
): PublicBoardSnapshot {
  if (!manual.length) return snapshot;

  const jobs = mergeManualFeaturedJobsIntoList(snapshot.jobs, manual);
  let companies = snapshot.companies;
  for (const job of manual) {
    companies = upsertManualCompany({ ...snapshot, companies, jobs }, job);
  }
  return { ...snapshot, jobs, companies };
}