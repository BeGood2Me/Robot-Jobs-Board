import Link from 'next/link';
import type { SponsorHiringJobLink } from '@robot-jobs-board/board-tools';
import { SponsorshipPostBadge } from '@/components/tools/sponsorship-post-badge';

export function SponsorHiringJobList({ jobs }: { jobs: SponsorHiringJobLink[] }) {
  if (!jobs.length) return null;
  return (
    <div className="mt-10">
      <h2 className="text-xl font-semibold text-foreground">Open roles at H-1B sponsors</h2>
      <p className="mt-2 text-sm text-muted">
        Newest first; roles posted in the last 7 days are marked. Post badges appear only when sponsorship wording is
        explicit in the listing.
      </p>
      <ul className="mt-4 divide-y divide-line/60 border-y border-line/60">
        {jobs.map((job) => (
          <li key={job.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <Link href={`/jobs/${job.id}/${job.slug}`} className="font-medium text-accent hover:underline">
                {job.title}
              </Link>
              <p className="mt-1 text-sm text-muted">
                <Link href={`/tools/visa-sponsors/${job.companySlug}`} className="text-accent hover:underline">
                  {job.companyName}
                </Link>
                {job.postedAt ? (
                  <>
                    {' '}
                    · posted {job.postedAt.slice(0, 10)}
                    {job.newIn7d ? <span className="text-foreground"> · new</span> : null}
                  </>
                ) : null}
              </p>
            </div>
            <SponsorshipPostBadge mention={job.sponsorshipMention} />
          </li>
        ))}
      </ul>
    </div>
  );
}