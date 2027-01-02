import { snapshotToIntelJobs, type IntelJob } from '@robot-jobs-board/intel';
import { unstable_cache } from 'next/cache';
import { enrichIntelJobsPayFromBodies } from '@/lib/intelligence/enrich-pay';
import { getPublicSnapshotGeneratedAt, loadPublicSnapshot } from '@/lib/snapshot/load';
import { PUBLIC_REVALIDATE_SECONDS } from '@/lib/site';

async function computeBoardJobs(): Promise<{ jobs: IntelJob[]; generatedAt: string | null }> {
  const snapshot = await loadPublicSnapshot();
  if (!snapshot) return { jobs: [], generatedAt: null };
  let jobs = snapshotToIntelJobs(snapshot.jobs);
  jobs = await enrichIntelJobsPayFromBodies(jobs);
  return { jobs, generatedAt: snapshot.generatedAt };
}

export async function loadBoardIntelJobs() {
  const snapshotVersion = (await getPublicSnapshotGeneratedAt()) ?? 'unknown';
  return unstable_cache(computeBoardJobs, ['tools-board-jobs-v2', snapshotVersion], {
    revalidate: PUBLIC_REVALIDATE_SECONDS,
    tags: ['tools-board'],
  })();
}