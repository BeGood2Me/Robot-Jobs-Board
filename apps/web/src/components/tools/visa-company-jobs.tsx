'use client';

import { JobCard } from '@/components/job-card';
import type { JobCardData } from '@/lib/jobs';
import type { SponsorshipMention } from '@robot-jobs-board/board-tools';

export type VisaJobRow = JobCardData & { sponsorshipMention: SponsorshipMention };

export function VisaCompanyJobs({ jobs, total }: { jobs: VisaJobRow[]; total: number }) {
  return (
    <div>
      <div className="grid gap-4">
        {jobs.map((job) => (
          <JobCard key={job.id} job={job} sponsorshipMention={job.sponsorshipMention} />
        ))}
      </div>
      {!jobs.length ? <p className="mt-4 text-sm text-muted">No open jobs listed.</p> : null}
      {total > jobs.length ? (
        <p className="mt-4 text-sm text-muted">
          Showing {jobs.length} of {total} open roles (newest first).
        </p>
      ) : null}
    </div>
  );
}