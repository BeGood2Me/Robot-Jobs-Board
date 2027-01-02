import { buildIntelDashboard, snapshotToIntelJobs, type IntelDashboard } from '@robot-jobs-board/intel';
import { unstable_cache } from 'next/cache';
import { getPublicSnapshotGeneratedAt, loadPublicSnapshot } from '@/lib/snapshot/load';
import { PUBLIC_REVALIDATE_SECONDS } from '@/lib/site';
import { formatMarketGuideDataDate } from '@/lib/market-guide/snapshot-stats';
import { enrichIntelJobsPayFromBodies } from '@/lib/intelligence/enrich-pay';

export type { IntelDashboard };

export function formatIntelDataDate(iso: string): string {
  return formatMarketGuideDataDate(iso);
}

async function computeIntelDashboard(): Promise<IntelDashboard | null> {
  const snapshot = await loadPublicSnapshot();
  if (!snapshot) return null;
  let jobs = snapshotToIntelJobs(snapshot.jobs);
  jobs = await enrichIntelJobsPayFromBodies(jobs);
  return buildIntelDashboard(snapshot, jobs);
}

export async function loadIntelAnalytics(): Promise<IntelDashboard | null> {
  const snapshotVersion = (await getPublicSnapshotGeneratedAt()) ?? 'unknown';
  return unstable_cache(computeIntelDashboard, ['intel-dashboard-v5', snapshotVersion], {
    revalidate: PUBLIC_REVALIDATE_SECONDS,
    tags: ['intel-analytics'],
  })();
}