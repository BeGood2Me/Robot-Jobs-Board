import { cache } from 'react';
import {
  applyManualFeaturedToSnapshot,
  manualFeaturedJobs,
} from '@robot-jobs-board/snapshot';
import type { PublicBoardSnapshot } from '@robot-jobs-board/snapshot';

export const loadActiveManualFeaturedJobs = cache(async () => manualFeaturedJobs());

export async function applyLiveManualFeaturedToSnapshot(
  snapshot: PublicBoardSnapshot,
): Promise<PublicBoardSnapshot> {
  const manual = await loadActiveManualFeaturedJobs();
  return applyManualFeaturedToSnapshot(snapshot, manual);
}