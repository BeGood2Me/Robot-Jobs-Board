import type { PublicBoardSnapshot } from '@robot-jobs-board/snapshot';
import type { IntelJob } from './intel-job';
import { buildIntelAnalytics, type IntelAnalytics } from './analytics';
import { snapshotToIntelJobs } from './snapshot-adapter';

export type IntelDashboard = IntelAnalytics & {
  generatedAt: string;
  activeRoleCount: number;
};

export function buildIntelDashboard(snapshot: PublicBoardSnapshot, jobsOverride?: IntelJob[]): IntelDashboard {
  const jobs = jobsOverride ?? snapshotToIntelJobs(snapshot.jobs);
  const analytics = buildIntelAnalytics(jobs, snapshot.generatedAt);
  return {
    generatedAt: snapshot.generatedAt,
    activeRoleCount: jobs.length,
    ...analytics,
  };
}