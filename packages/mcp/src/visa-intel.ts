import { readFileSync } from 'node:fs';
import {
  buildSponsorHiringForRole,
  buildSponsorHiringHub,
  ROBOTICS_ROLE_FAMILIES,
  type VisaSponsorsBundle,
} from '@robot-jobs-board/board-tools';
import { buildIntelDashboard, snapshotToIntelJobs, type IntelDashboard } from '@robot-jobs-board/intel';
import type { PublicBoardSnapshot, SnapshotJob } from '@robot-jobs-board/snapshot';
import { getSiteUrl } from './api';
import { loadBoardSnapshot } from './snapshot';
import { visaSponsorsJsonPath } from './repo-paths';

export function readVisaBundle(): VisaSponsorsBundle {
  const raw = readFileSync(visaSponsorsJsonPath(), 'utf8');
  return JSON.parse(raw) as VisaSponsorsBundle;
}

export async function loadIntelDashboard(): Promise<IntelDashboard> {
  const board = await loadBoardSnapshot();
  const jobs = snapshotToIntelJobs(board.jobs as unknown as SnapshotJob[]);
  return buildIntelDashboard(board as unknown as PublicBoardSnapshot, jobs);
}

export function pageUrl(path: string): string {
  const site = getSiteUrl().replace(/\/$/, '');
  return `${site}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function sponsorsHiringSummary(roleFamilySlug?: string) {
  const bundle = readVisaBundle();
  const board = await loadBoardSnapshot();
  const jobs = snapshotToIntelJobs(board.jobs as unknown as SnapshotJob[]);
  const companies = bundle.companies;

  if (roleFamilySlug) {
    const summary = buildSponsorHiringForRole(roleFamilySlug, jobs, companies, board.generatedAt);
    if (!summary) return null;
    return {
      generatedAt: board.generatedAt,
      latestFiscalYear: bundle.latestFiscalYear,
      roleFamily: summary.roleFamily,
      summary: {
        matchedSponsorCount: summary.matchedSponsorCount,
        employersHiringRole: summary.employersHiringRole,
        employersNewRole7d: summary.employersNewRole7d,
        totalOpenInRole: summary.totalOpenInRole,
        totalNewInRole7d: summary.totalNewInRole7d,
      },
      employers: summary.rows.slice(0, 40),
      jobLinks: summary.jobLinks.slice(0, 25).map((j) => ({
        ...j,
        pageUrl: pageUrl(`/jobs/${j.id}/${j.slug}`),
        companyPageUrl: pageUrl(`/tools/visa-sponsors/${j.companySlug}`),
      })),
      pageUrl: pageUrl(`/tools/visa-sponsors/hiring/${roleFamilySlug}`),
    };
  }

  const hub = buildSponsorHiringHub(jobs, companies, board.generatedAt);
  return {
    generatedAt: board.generatedAt,
    latestFiscalYear: bundle.latestFiscalYear,
    roleFamilies: hub.map(({ roleFamily, summary }) => ({
      slug: roleFamily.slug,
      label: roleFamily.label,
      ...summary,
      pageUrl: pageUrl(`/tools/visa-sponsors/hiring/${roleFamily.slug}`),
    })),
    pageUrl: pageUrl('/tools/visa-sponsors/hiring'),
  };
}

export const ROLE_FAMILIES_DOC = ROBOTICS_ROLE_FAMILIES.map((f) => ({ slug: f.slug, label: f.label }));

export type IntelSection = 'overview' | 'pay' | 'skills' | 'locations' | 'companies';

export function intelSectionPayload(data: IntelDashboard, section: IntelSection, slug?: string) {
  const base = { generatedAt: data.generatedAt, activeRoleCount: data.activeRoleCount, section };
  switch (section) {
    case 'overview':
      return {
        ...base,
        overview: data.overview,
        pageUrl: pageUrl('/intelligence'),
      };
    case 'pay':
      if (slug) {
        const role = data.roles.find((r) => r.role === slug);
        if (!role) return null;
        const { postingIds: _omit, ...roleOut } = role;
        return { ...base, role: roleOut, pageUrl: pageUrl(`/intelligence/pay/${role.role}`) };
      }
      return {
        ...base,
        roles: data.roles
          .filter((r) => r.pay.publishable)
          .slice(0, 30)
          .map((r) => ({
            role: r.role,
            openings: r.openings,
            disclosureRate: r.disclosureRate,
            pay: r.pay,
            pageUrl: pageUrl(`/intelligence/pay/${r.role}`),
          })),
        pageUrl: pageUrl('/intelligence/pay'),
      };
    case 'skills':
      if (slug) {
        const skill = data.skillProfiles.find((s) => s.slug === slug);
        if (!skill) return null;
        return { ...base, skill, pageUrl: pageUrl(`/intelligence/skills/${slug}`) };
      }
      return {
        ...base,
        topSkills: data.skills.topSkills.slice(0, 40),
        skillProfiles: data.skillProfiles
          .filter((s) => s.demand >= 3)
          .slice(0, 40)
          .map((s) => ({ slug: s.slug, skill: s.skill, demand: s.demand, pay: s.pay })),
        pageUrl: pageUrl('/intelligence/skills'),
      };
    case 'locations':
      if (slug) {
        const loc = data.locations.find((l) => l.slug === slug);
        if (!loc) return null;
        return { ...base, location: loc, pageUrl: pageUrl(`/intelligence/locations/${slug}`) };
      }
      return {
        ...base,
        locations: data.locations.filter((l) => l.openings >= 3).slice(0, 40),
        pageUrl: pageUrl('/intelligence/locations'),
      };
    case 'companies':
      if (slug) {
        const employer = data.employers.find((e) => e.companySlug === slug);
        if (!employer) return null;
        return { ...base, employer: slimEmployer(employer), pageUrl: pageUrl(`/intelligence/companies/${slug}`) };
      }
      return {
        ...base,
        employers: data.employers
          .filter((e) => e.openings >= 2)
          .slice(0, 50)
          .map(slimEmployer),
        pageUrl: pageUrl('/intelligence/companies'),
      };
    default:
      return base;
  }
}

function slimEmployer(e: IntelDashboard['employers'][0]) {
  const { postingIds: _p, related: _r, histogram: _h, ...rest } = e;
  return rest;
}