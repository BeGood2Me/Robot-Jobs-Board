import type { SnapshotJob } from './types';

/** Workday rows without a posted date and body must not ship (429 carry-forward used to clog the board). */
export function workdaySnapshotJobIsPublishable(
  job: Pick<SnapshotJob, 'sourceSystem' | 'postedAt' | 'descriptionPlain'>,
): boolean {
  if (job.sourceSystem !== 'workday') return true;
  return Boolean(job.postedAt?.trim()) && Boolean(job.descriptionPlain?.trim());
}

export function filterPublishableWorkdaySnapshotJobs(jobs: SnapshotJob[]): SnapshotJob[] {
  const dropped = jobs.filter((job) => job.sourceSystem === 'workday' && !workdaySnapshotJobIsPublishable(job));
  if (dropped.length > 0) {
    console.warn(
      JSON.stringify({
        event: 'snapshot.workday.drop_incomplete',
        count: dropped.length,
        companies: [...new Set(dropped.map((j) => j.company.slug))],
      }),
    );
  }
  return jobs.filter(workdaySnapshotJobIsPublishable);
}