import type { SnapshotJob } from '@robot-jobs-board/snapshot';
import type { IntelJob } from './intel-job';
import { parseCompensationForJob } from './compensation-parse';

function resolveRemoteStatus(job: SnapshotJob): IntelJob['remoteStatus'] {
  const wt = (job.workplaceType ?? '').toLowerCase();
  if (job.isRemote || wt.includes('remote')) return 'remote';
  if (wt.includes('hybrid')) return 'hybrid';
  return 'onsite';
}

function enrichSalary(job: SnapshotJob) {
  return parseCompensationForJob({
    compensationText: job.compensationText,
    descriptionPlain: job.descriptionPlain,
    country: job.country,
  });
}

export function snapshotToIntelJobs(jobs: SnapshotJob[]): IntelJob[] {
  return jobs
    .filter((j) => j.isActive && !j.isHidden)
    .map((j) => {
      const parsed = enrichSalary(j);
      const skills = j.techTags.map((t) => t.techTag.label);
      const skillSlugs = j.techTags.map((t) => t.techTag.slug);
      return {
        id: j.id,
        slug: j.slug,
        title: j.title,
        descriptionPlain: j.descriptionPlain ?? '',
        country: j.country,
        city: j.city,
        region: j.region,
        companySlug: j.company.slug,
        companyName: j.company.name,
        isRemote: j.isRemote,
        workplaceType: j.workplaceType,
        employmentType: j.employmentType,
        compensationText: j.compensationText,
        postedAt: j.postedAt,
        skills,
        skillSlugs,
        primaryCategory: j.robotDomains[0]?.domain.slug ?? null,
        experienceLevel: j.seniorities[0]?.seniority.label ?? null,
        remoteStatus: resolveRemoteStatus(j),
        salaryMin: parsed?.salaryMin ?? null,
        salaryMax: parsed?.salaryMax ?? null,
        salaryCurrency: parsed?.salaryCurrency ?? null,
        salaryPeriod: parsed?.salaryPeriod ?? 'unknown',
      };
    });
}