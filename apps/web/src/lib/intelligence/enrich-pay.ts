import {
  jobNeedsBodyPayEnrichment,
  mergeJobCompensation,
  parseCompensationForJob,
  type IntelJob,
} from '@robot-jobs-board/intel';
import { loadJobBodiesById } from '@/lib/snapshot/batch-bodies';

const MAX_BODY_ENRICH = 1200;

export async function enrichIntelJobsPayFromBodies(jobs: IntelJob[]): Promise<IntelJob[]> {
  const needy = jobs.filter(jobNeedsBodyPayEnrichment).slice(0, MAX_BODY_ENRICH);
  if (!needy.length) return jobs;

  const bodies = await loadJobBodiesById(needy.map((j) => j.id));
  if (!bodies.size) return jobs;

  const patch = new Map<string, IntelJob>();
  for (const job of needy) {
    const body = bodies.get(job.id);
    const plain = body?.descriptionPlain?.trim();
    if (!plain) continue;
    const parsed = parseCompensationForJob({
      compensationText: null,
      descriptionPlain: plain,
      country: job.country,
    });
    if (parsed?.salaryPeriod === 'hourly' || parsed?.salaryPeriod === 'monthly') continue;
    if (parsed) patch.set(job.id, mergeJobCompensation(job, parsed));
  }

  if (!patch.size) return jobs;
  return jobs.map((j) => patch.get(j.id) ?? j);
}