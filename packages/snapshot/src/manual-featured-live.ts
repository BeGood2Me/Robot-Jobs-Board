import {
  applyManualFeaturedToSnapshot,
  mergeManualFeaturedJobsIntoList,
  manualFeaturedJobs,
} from './manual-featured';
import type { PublicBoardSnapshot, SnapshotJob } from './types';

export function clearManualFeaturedOpenCache(): void {
  // Reserved for partner listings with remote status checks.
}

export async function isManualFeaturedMicro1Open(): Promise<boolean> {
  return (await activeManualFeaturedJobs()).length > 0;
}

export async function activeManualFeaturedJobs(): Promise<SnapshotJob[]> {
  return manualFeaturedJobs();
}

export async function mergeManualFeaturedJobsIntoListLive(jobs: SnapshotJob[]): Promise<SnapshotJob[]> {
  const manual = await activeManualFeaturedJobs();
  return mergeManualFeaturedJobsIntoList(jobs, manual);
}

export async function applyManualFeaturedToSnapshotLive(
  snapshot: PublicBoardSnapshot,
): Promise<PublicBoardSnapshot> {
  const manual = await activeManualFeaturedJobs();
  return applyManualFeaturedToSnapshot(snapshot, manual);
}