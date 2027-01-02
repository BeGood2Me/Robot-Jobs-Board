import type { Metadata } from 'next';
import { EmbedJobsWidget } from '@/components/embed-jobs-widget';
import { type EmbedFeedKey, loadEmbedJobs } from '@/lib/embed/widget-jobs';

export const revalidate = 3600;

const FEED_LABELS: Record<EmbedFeedKey, string> = {
  all: 'Latest on Robot Jobs Board',
  humanoid: 'Humanoid & legged robotics',
  amr: 'AMR & warehouse robotics',
  drone: 'Drones & aerial autonomy',
  remote: 'Remote-friendly robotics roles',
};

function parseFeed(value: string | undefined): EmbedFeedKey {
  if (value === 'humanoid' || value === 'amr' || value === 'drone' || value === 'remote') return value;
  return 'all';
}

export const metadata: Metadata = {
  title: 'Robotics jobs widget',
  robots: { index: false, follow: false },
};

type PageProps = {
  searchParams: Promise<{ feed?: string; limit?: string; utm_campaign?: string }>;
};

export default async function EmbedJobsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const feed = parseFeed(params.feed);
  const limit = Math.min(25, Math.max(3, Number(params.limit) || 8));
  const jobs = await loadEmbedJobs(feed, limit);
  const utmCampaign = params.utm_campaign?.trim() || 'club-widget';

  return (
    <div className="min-h-0 bg-transparent p-2">
      <EmbedJobsWidget jobs={jobs} feedLabel={FEED_LABELS[feed]} utmCampaign={utmCampaign} />
    </div>
  );
}