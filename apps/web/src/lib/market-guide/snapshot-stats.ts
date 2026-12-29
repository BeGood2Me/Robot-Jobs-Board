import type { PublicBoardSnapshot, SnapshotJob } from '@robot-jobs-board/snapshot';
import { unstable_cache } from 'next/cache';
import { loadPublicSnapshot } from '@/lib/snapshot/load';
import { PUBLIC_REVALIDATE_SECONDS } from '@/lib/site';

const INTERN_TITLE = /intern|co-?op|apprentice|placement/i;
const PROGRAM_2027 = /2027|january 2027|summer 2027|spring 2027/i;

export type MarketGuideSnapshot = {
  generatedAt: string;
  activeRoleCount: number;
  postedLast90Days: number;
  titlesMentioning2027: number;
  remoteCount: number;
  internSampleCount: number;
  internWithPayCount: number;
  internPayDisclosurePct: number;
  /** Employers with pay text in the intern sample (usually very few). */
  internPayByEmployer: Array<{ name: string; count: number }>;
  usCountryCount: number;
  germanyCountryCount: number;
  unknownCountryCount: number;
};

function activeJobs(snapshot: PublicBoardSnapshot): SnapshotJob[] {
  return snapshot.jobs.filter((job) => job.isActive && !job.isHidden);
}

export function computeMarketGuideSnapshot(snapshot: PublicBoardSnapshot): MarketGuideSnapshot {
  const jobs = activeJobs(snapshot);
  const generatedAt = snapshot.generatedAt;
  const ref = new Date(generatedAt);

  const internSample = jobs.filter((job) => INTERN_TITLE.test(job.title));
  const internWithPay = internSample.filter((job) => job.compensationText?.trim());

  const employerCounts = new Map<string, number>();
  for (const job of internWithPay) {
    const name = job.company.name;
    employerCounts.set(name, (employerCounts.get(name) ?? 0) + 1);
  }
  const internPayByEmployer = [...employerCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const country = (label: string) =>
    jobs.filter((job) => job.country?.trim().toLowerCase() === label.toLowerCase()).length;

  const postedLast90Days = jobs.filter((job) => {
    const stamp = job.postedAt ?? job.createdAt;
    if (!stamp) return false;
    const ageDays = (ref.getTime() - Date.parse(stamp)) / 86_400_000;
    return ageDays <= 90;
  }).length;

  return {
    generatedAt,
    activeRoleCount: jobs.length,
    postedLast90Days,
    titlesMentioning2027: jobs.filter((job) => PROGRAM_2027.test(job.title)).length,
    remoteCount: jobs.filter((job) => job.isRemote).length,
    internSampleCount: internSample.length,
    internWithPayCount: internWithPay.length,
    internPayDisclosurePct:
      internSample.length > 0 ? Math.round((internWithPay.length / internSample.length) * 100) : 0,
    internPayByEmployer,
    usCountryCount: country('United States'),
    germanyCountryCount: country('Germany'),
    unknownCountryCount: jobs.filter((job) => !job.country?.trim()).length,
  };
}

export function formatMarketGuideDataDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

const loadCached = unstable_cache(
  async (): Promise<MarketGuideSnapshot | null> => {
    const snapshot = await loadPublicSnapshot();
    if (!snapshot) return null;
    return computeMarketGuideSnapshot(snapshot);
  },
  ['market-guide-snapshot'],
  { revalidate: PUBLIC_REVALIDATE_SECONDS },
);

export async function loadMarketGuideSnapshot(): Promise<MarketGuideSnapshot | null> {
  return loadCached();
}