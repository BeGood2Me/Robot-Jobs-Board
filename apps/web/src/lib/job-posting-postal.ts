import type { JobWithRelations } from '@/lib/jobs';
import { ashbyPostalCodeForJob } from '@/lib/ashby-postal';
import { extractPostalCode } from '@/lib/job-posting-schema';

export async function resolveJobPostingPostalCode(job: JobWithRelations): Promise<string | undefined> {
  const country = job.country ?? undefined;
  const fromSnapshot = extractPostalCode(job.locationRaw, {
    country,
    city: job.city,
    region: job.region,
    descriptionPlain: job.descriptionPlain,
    descriptionHtml: job.descriptionHtml,
  });
  if (fromSnapshot) return fromSnapshot;

  const fromAshby = await ashbyPostalCodeForJob({
    sourceSystem: job.sourceSystem,
    externalId: job.externalId,
    companySourceIdentifier: job.company.sourceIdentifier,
  });
  return fromAshby ?? undefined;
}