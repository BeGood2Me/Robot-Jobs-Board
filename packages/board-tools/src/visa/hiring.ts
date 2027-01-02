import type { IntelJob } from '@robot-jobs-board/intel';
import { classifyRoleFamily, getRoleFamilyBySlug, ROBOTICS_ROLE_FAMILIES, type RoleFamily } from '../role-families';
import { classifySponsorshipMention, type SponsorshipMention } from './sponsorship-text';
import type { VisaCompanyRecord } from './types';

const NEW_JOB_DAYS = 7;
export const SPONSOR_HIRING_JOB_LINK_LIMIT = 30;

function isNewWithinDays(postedAt: string | null, generatedAt: string, days: number): boolean {
  if (!postedAt) return false;
  const end = Date.parse(generatedAt);
  const start = Date.parse(postedAt);
  if (!Number.isFinite(end) || !Number.isFinite(start)) return false;
  const ageDays = (end - start) / 86_400_000;
  return ageDays >= 0 && ageDays <= days;
}

export type SponsorHiringRow = {
  companySlug: string;
  companyName: string;
  openInRole: number;
  newInRole7d: number;
  openTotal: number;
};

export type SponsorHiringJobLink = {
  id: string;
  slug: string;
  title: string;
  companySlug: string;
  companyName: string;
  postedAt: string | null;
  newIn7d: boolean;
  sponsorshipMention: SponsorshipMention;
};

export type SponsorHiringOptions = {
  /** Drop roles whose post text explicitly refuses sponsorship. */
  excludeExplicitNoSponsorship?: boolean;
  jobLinkLimit?: number;
};

export type SponsorHiringSummary = {
  roleFamily: RoleFamily;
  matchedSponsorCount: number;
  employersHiringRole: number;
  employersNewRole7d: number;
  totalOpenInRole: number;
  totalNewInRole7d: number;
  rows: SponsorHiringRow[];
  jobLinks: SponsorHiringJobLink[];
};

function jobSponsorshipMention(job: IntelJob): SponsorshipMention {
  const text = job.descriptionPlain?.trim() ? job.descriptionPlain : job.title;
  return classifySponsorshipMention(text);
}

export function buildSponsorHiringForRole(
  roleSlug: string,
  jobs: IntelJob[],
  visaCompanies: VisaCompanyRecord[],
  generatedAt: string,
  options: SponsorHiringOptions = {},
): SponsorHiringSummary | null {
  const roleFamily = getRoleFamilyBySlug(roleSlug);
  if (!roleFamily) return null;

  const sponsoredSlugs = new Set(
    visaCompanies.filter((c) => c.dolMatched && (c.latestFy?.h1bCertified ?? 0) > 0).map((c) => c.companySlug),
  );

  const roleJobs = jobs.filter((j) => {
    const fam = classifyRoleFamily(j.title);
    if (fam?.slug !== roleSlug) return false;
    if (options.excludeExplicitNoSponsorship && jobSponsorshipMention(j) === 'no') return false;
    return true;
  });

  const jobLinkLimit = options.jobLinkLimit ?? SPONSOR_HIRING_JOB_LINK_LIMIT;
  const jobLinks: SponsorHiringJobLink[] = roleJobs
    .filter((j) => sponsoredSlugs.has(j.companySlug))
    .map((j) => ({
      id: j.id,
      slug: j.slug,
      title: j.title,
      companySlug: j.companySlug,
      companyName: j.companyName,
      postedAt: j.postedAt,
      newIn7d: isNewWithinDays(j.postedAt, generatedAt, NEW_JOB_DAYS),
      sponsorshipMention: jobSponsorshipMention(j),
    }))
    .sort((a, b) => {
      if (a.newIn7d !== b.newIn7d) return a.newIn7d ? -1 : 1;
      const ap = a.postedAt ? Date.parse(a.postedAt) : 0;
      const bp = b.postedAt ? Date.parse(b.postedAt) : 0;
      return bp - ap || a.title.localeCompare(b.title);
    })
    .slice(0, jobLinkLimit);

  const byCo = new Map<string, SponsorHiringRow>();
  for (const job of roleJobs) {
    if (!sponsoredSlugs.has(job.companySlug)) continue;
    const prev = byCo.get(job.companySlug) ?? {
      companySlug: job.companySlug,
      companyName: job.companyName,
      openInRole: 0,
      newInRole7d: 0,
      openTotal: 0,
    };
    prev.openInRole += 1;
    if (isNewWithinDays(job.postedAt, generatedAt, NEW_JOB_DAYS)) prev.newInRole7d += 1;
    byCo.set(job.companySlug, prev);
  }

  for (const row of byCo.values()) {
    row.openTotal = jobs.filter((j) => j.companySlug === row.companySlug).length;
  }

  const rows = [...byCo.values()].sort((a, b) => b.newInRole7d - a.newInRole7d || b.openInRole - a.openInRole);

  return {
    roleFamily,
    matchedSponsorCount: sponsoredSlugs.size,
    employersHiringRole: rows.filter((r) => r.openInRole > 0).length,
    employersNewRole7d: rows.filter((r) => r.newInRole7d > 0).length,
    totalOpenInRole: rows.reduce((s, r) => s + r.openInRole, 0),
    totalNewInRole7d: rows.reduce((s, r) => s + r.newInRole7d, 0),
    rows,
    jobLinks,
  };
}

export function buildSponsorHiringHub(
  jobs: IntelJob[],
  visaCompanies: VisaCompanyRecord[],
  generatedAt: string,
  options?: SponsorHiringOptions,
): Array<{ roleFamily: RoleFamily; summary: Omit<SponsorHiringSummary, 'rows' | 'jobLinks'> }> {
  return ROBOTICS_ROLE_FAMILIES.map((roleFamily) => {
    const full = buildSponsorHiringForRole(roleFamily.slug, jobs, visaCompanies, generatedAt, options);
    if (!full) {
      return {
        roleFamily,
        summary: {
          roleFamily,
          matchedSponsorCount: 0,
          employersHiringRole: 0,
          employersNewRole7d: 0,
          totalOpenInRole: 0,
          totalNewInRole7d: 0,
        },
      };
    }
    const { rows: _rows, jobLinks: _jobLinks, ...summary } = full;
    return { roleFamily, summary };
  });
}

export { NEW_JOB_DAYS };