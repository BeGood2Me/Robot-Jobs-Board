import { searchJobsFromSnapshot } from '@robot-jobs-board/snapshot';
import type { SnapshotJob } from '@robot-jobs-board/snapshot';
import { applyFeaturedBoosts, loadFeaturedOverlay, mergeFeaturedIntoJobs } from '@/lib/featured-overlay';
import { loadPublicSnapshot } from '@/lib/snapshot/load';
import type { JobFilters } from '@/lib/job-filter-utils';
import { jobPagePath } from '@/lib/seo';

export type EmbedJobRow = {
  title: string;
  company: string;
  href: string;
  meta: string | null;
};

export type EmbedFeedKey = 'all' | 'humanoid' | 'amr' | 'drone' | 'remote';

const FEED_DOMAINS: Partial<Record<EmbedFeedKey, string>> = {
  humanoid: 'humanoid',
  amr: 'amr',
  drone: 'drone',
};

function filtersForFeed(feed: EmbedFeedKey): JobFilters {
  if (feed === 'remote') {
    return { remote: true, page: 1 };
  }
  const slug = FEED_DOMAINS[feed];
  if (slug) {
    return { domains: [slug], page: 1 };
  }
  return { page: 1 };
}

function rowMeta(job: SnapshotJob): string | null {
  const parts = [
    job.city,
    job.country,
    job.isRemote ? 'Remote' : null,
    job.compensationText?.trim() || null,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

export async function loadEmbedJobs(feed: EmbedFeedKey, limit: number): Promise<EmbedJobRow[]> {
  const snapshot = await loadPublicSnapshot();
  if (!snapshot?.jobs?.length) return [];

  const { jobs: featured, boosts } = await loadFeaturedOverlay();
  const withBoosts = applyFeaturedBoosts(snapshot.jobs, boosts);
  const merged = mergeFeaturedIntoJobs(withBoosts, featured);

  const filters = filtersForFeed(feed);
  const pageSize = Math.min(Math.max(limit, 1), 25);
  const result = searchJobsFromSnapshot(merged, { ...filters, page: 1 }, pageSize);
  const jobs = result.jobs;

  return jobs.map((job) => ({
    title: job.title,
    company: job.company.name,
    href: jobPagePath(job),
    meta: rowMeta(job),
  }));
}