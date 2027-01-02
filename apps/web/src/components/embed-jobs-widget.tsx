import type { EmbedJobRow } from '@/lib/embed/widget-jobs';
import { CANONICAL_SITE_ORIGIN, getSiteUrl } from '@/lib/site';

type Props = {
  jobs: EmbedJobRow[];
  feedLabel: string;
  utmCampaign?: string;
};

/** Job links from the embed iframe should land on the public board, not localhost. */
function embedOutboundOrigin(): string {
  const site = getSiteUrl();
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(site)) {
    return site;
  }
  return site.includes('robotjobsboard.com') ? site : CANONICAL_SITE_ORIGIN;
}

function withUtm(href: string, campaign: string): string {
  const site = embedOutboundOrigin();
  const url = new URL(href.startsWith('http') ? href : `${site}${href}`);
  url.searchParams.set('utm_source', 'embed');
  url.searchParams.set('utm_medium', 'widget');
  url.searchParams.set('utm_campaign', campaign);
  return url.toString();
}

export function EmbedJobsWidget({ jobs, feedLabel, utmCampaign = 'club-widget' }: Props) {
  const boardUrl = withUtm('/', utmCampaign);

  return (
    <div className="rounded-xl border border-border/60 bg-white p-4 text-[13px] leading-snug text-zinc-800 shadow-sm">
      <div className="flex items-start justify-between gap-3 border-b border-border/50 pb-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Live robotics jobs</p>
          <p className="mt-1 text-base font-semibold text-zinc-900">{feedLabel}</p>
        </div>
        <span className="shrink-0 text-[11px] font-medium text-[#ea580c]">Robot Jobs Board →</span>
      </div>
      <ul className="mt-3 space-y-3">
        {jobs.map((job) => (
          <li key={job.href} className="border-b border-border/40 pb-3 last:border-0 last:pb-0">
            <a
              href={withUtm(job.href, utmCampaign)}
              target="_top"
              rel="noopener noreferrer"
              className="font-semibold text-zinc-900 hover:text-[#ea580c]"
            >
              {job.title}
            </a>
            <p className="mt-0.5 text-zinc-600">{job.company}</p>
            {job.meta ? <p className="mt-0.5 text-[11px] text-zinc-500">{job.meta}</p> : null}
          </li>
        ))}
      </ul>
      {!jobs.length ? (
        <p className="mt-3 text-zinc-500">No listings right now — check the full board.</p>
      ) : null}
      <p className="mt-4 text-center text-[11px] text-zinc-500">
        Aggregated from public employer career sites ·{' '}
        <a href={boardUrl} target="_top" rel="noopener noreferrer" className="font-medium text-[#ea580c] underline">
          View all jobs
        </a>
      </p>
    </div>
  );
}