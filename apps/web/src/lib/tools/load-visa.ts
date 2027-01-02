import { readFileSync } from 'node:fs';
import {
  aggregateCompanyPostSignals,
  classifySponsorshipMention,
  countMatchedCompaniesWithFilings,
  formatPostSignalLabel,
  type CompanySponsorshipPostSignal,
  type VisaCompanyRecord,
  type VisaSponsorsBundle,
  VISA_MIN_MATCHED_COMPANIES,
} from '@robot-jobs-board/board-tools';
import { sortJobsNewest, type SnapshotJob } from '@robot-jobs-board/snapshot';
import { unstable_cache } from 'next/cache';
import type { JobCardData } from '@/lib/jobs';
import { getCompanyBySlug } from '@/lib/jobs';
import { applyFeaturedBoosts, loadFeaturedOverlay } from '@/lib/featured-overlay';
import { getPublicSnapshotGeneratedAt, loadJobBody, loadPublicSnapshot } from '@/lib/snapshot/load';
import { visaSponsorsJsonPath } from './data-paths';

const EMPTY_BUNDLE: VisaSponsorsBundle = {
  schemaVersion: 2,
  generatedAt: '1970-01-01T00:00:00.000Z',
  sourceUrls: ['https://www.dol.gov/agencies/eta/foreign-labor/performance'],
  latestFiscalYear: '2026',
  priorFiscalYear: '2025',
  ingestLog: {
    lcaSourceFile: null,
    lcaCsvRows: 0,
    certifiedH1bRows: 0,
    permCsvRows: 0,
  },
  companies: [],
};

export function validateVisaBundle(bundle: VisaSponsorsBundle): void {
  if (bundle.schemaVersion !== 2) {
    throw new Error(
      `visa-sponsors.json is stale (schema v${bundle.schemaVersion}). Run pnpm visa:refresh after adding DOL .xlsx to data/dol/.`,
    );
  }
  const matched = countMatchedCompaniesWithFilings(bundle);
  if (matched < VISA_MIN_MATCHED_COMPANIES) {
    throw new Error(
      `visa-sponsors.json has only ${matched} companies with H-1B filings (need ≥${VISA_MIN_MATCHED_COMPANIES}). Run pnpm visa:refresh and expand data/dol/aliases.json.`,
    );
  }
}

function normalizeVisaBundle(raw: unknown): VisaSponsorsBundle {
  const b = (raw ?? {}) as Partial<VisaSponsorsBundle> & {
    companies?: Array<Partial<VisaCompanyRecord> & { latestFy?: VisaCompanyRecord['latestFy'] }>;
  };
  const companies: VisaCompanyRecord[] = (b.companies ?? []).map((c) => {
    const fiscalYears = c.fiscalYears?.length
      ? c.fiscalYears
      : [c.latestFy, c.priorFy].filter((fy): fy is NonNullable<typeof c.latestFy> => fy != null);
    return {
      companySlug: c.companySlug ?? '',
      companyName: c.companyName ?? '',
      dolMatched: c.dolMatched ?? false,
      matchedEmployerNames: c.matchedEmployerNames ?? [],
      fiscalYears,
      latestFy: c.latestFy ?? fiscalYears[0] ?? null,
      priorFy: c.priorFy ?? fiscalYears[1] ?? null,
    };
  });
  return {
    schemaVersion: 2,
    generatedAt: b.generatedAt ?? EMPTY_BUNDLE.generatedAt,
    sourceUrls: b.sourceUrls ?? EMPTY_BUNDLE.sourceUrls,
    latestFiscalYear: b.latestFiscalYear ?? '2025',
    priorFiscalYear: b.priorFiscalYear ?? '2024',
    ingestLog: b.ingestLog ?? { ...EMPTY_BUNDLE.ingestLog },
    companies,
  };
}

export function visaIngestSummary(bundle: VisaSponsorsBundle): string {
  const log = bundle.ingestLog;
  if (!log?.certifiedH1bRows) {
    return 'Run pnpm visa:refresh after adding a DOL LCA workbook to data/dol/.';
  }
  const source = log.lcaSourceFile ?? 'DOL disclosure';
  return `${log.certifiedH1bRows.toLocaleString('en-US')} certified H-1B rows from ${source} for federal ${bundle.latestFiscalYear ? `FY${bundle.latestFiscalYear}` : 'fiscal year'}.`;
}

function readBundle(): VisaSponsorsBundle {
  try {
    const raw = readFileSync(visaSponsorsJsonPath(), 'utf8');
    const bundle = normalizeVisaBundle(JSON.parse(raw));
    if (process.env.NODE_ENV === 'production' || process.env.CI === 'true') {
      validateVisaBundle(bundle);
    }
    return bundle;
  } catch (err) {
    if (process.env.NODE_ENV === 'production' || process.env.CI === 'true') {
      throw err;
    }
    return EMPTY_BUNDLE;
  }
}

export type VisaHubRow = {
  companySlug: string;
  companyName: string;
  openJobs: number;
  openJobsExcludingNoNegative: number;
  h1bLatestCount: number;
  medianOfferedBase: number | null;
  topSponsoredTitle: string | null;
  dolMatched: boolean;
  hasFilings: boolean;
  hasSignal: boolean;
  postSignal: CompanySponsorshipPostSignal;
  postSignalLabel: string;
  record: VisaCompanyRecord | null;
};

export type VisaHubTableRow = Omit<VisaHubRow, 'record'>;

function jobBodyText(job: { title: string; descriptionPlain?: string | null; compensationText?: string | null }): string {
  return [job.title, job.descriptionPlain ?? '', job.compensationText ?? ''].join('\n');
}

const JOB_BODY_SCAN_CONCURRENCY = 48;

/** Board index omits descriptions — load sharded bodies for sponsorship phrase scan. */
async function resolveJobBodyTexts(jobs: SnapshotJob[]): Promise<Map<string, string>> {
  const texts = new Map<string, string>();
  if (!jobs.length) return texts;
  let index = 0;
  async function worker(): Promise<void> {
    for (;;) {
      const i = index++;
      if (i >= jobs.length) break;
      const job = jobs[i]!;
      const body = await loadJobBody(job.id);
      texts.set(
        job.id,
        [job.title, body?.descriptionPlain ?? job.descriptionPlain ?? '', job.compensationText ?? ''].join('\n'),
      );
    }
  }
  const workers = Math.min(JOB_BODY_SCAN_CONCURRENCY, jobs.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return texts;
}

async function computeVisaHub(): Promise<{
  bundle: VisaSponsorsBundle;
  rows: VisaHubRow[];
  boardGeneratedAt: string | null;
  postSignals: Map<string, CompanySponsorshipPostSignal>;
}> {
  const bundle = readBundle();
  const snapshot = await loadPublicSnapshot();
  const bySlug = new Map(bundle.companies.map((c) => [c.companySlug, c]));
  const activeJobs = (snapshot?.jobs ?? []).filter((j) => j.isActive && !j.isHidden);
  const bodyTexts = await resolveJobBodyTexts(activeJobs);

  const postSignals = aggregateCompanyPostSignals(
    activeJobs.map((j) => ({
      companySlug: j.company.slug,
      text: bodyTexts.get(j.id) ?? jobBodyText(j),
    })),
  );

  const jobCounts = new Map<string, number>();
  const jobCountsNoNegative = new Map<string, number>();
  for (const job of activeJobs) {
    const slug = job.company.slug;
    const text = bodyTexts.get(job.id) ?? jobBodyText(job);
    jobCounts.set(slug, (jobCounts.get(slug) ?? 0) + 1);
    if (classifySponsorshipMention(text) !== 'no') {
      jobCountsNoNegative.set(slug, (jobCountsNoNegative.get(slug) ?? 0) + 1);
    }
  }

  const companies = snapshot?.companies ?? [];
  const rows: VisaHubRow[] = companies.map((c) => {
    const rec = bySlug.get(c.slug) ?? null;
    const latest = rec?.latestFy;
    const h1b = latest?.h1bCertified ?? 0;
    const postSignal = postSignals.get(c.slug) ?? { postsYes: 0, postsNo: 0 };
    const hasFilings = Boolean(rec?.dolMatched && h1b > 0);
    const hasSignal = postSignal.postsYes > 0 || postSignal.postsNo > 0;
    return {
      companySlug: c.slug,
      companyName: c.name,
      openJobs: jobCounts.get(c.slug) ?? 0,
      openJobsExcludingNoNegative: jobCountsNoNegative.get(c.slug) ?? 0,
      h1bLatestCount: h1b,
      medianOfferedBase: latest?.wageMedian ?? null,
      topSponsoredTitle: latest?.topTitles[0]?.title ?? null,
      dolMatched: rec?.dolMatched ?? false,
      hasFilings,
      hasSignal,
      postSignal,
      postSignalLabel: formatPostSignalLabel(postSignal),
      record: rec,
    };
  });

  return { bundle, rows, boardGeneratedAt: snapshot?.generatedAt ?? null, postSignals };
}

export async function loadVisaHub() {
  const snapshotVersion = (await getPublicSnapshotGeneratedAt()) ?? 'unknown';
  return unstable_cache(computeVisaHub, ['tools-visa-hub-v6', snapshotVersion], {
    revalidate: 86400,
    tags: ['tools-board', 'tools-visa'],
  })();
}

export function getVisaCompanyRecord(
  bundle: VisaSponsorsBundle,
  slug: string,
  companyName: string,
): VisaCompanyRecord {
  return (
    bundle.companies.find((c) => c.companySlug === slug) ?? {
      companySlug: slug,
      companyName,
      dolMatched: false,
      matchedEmployerNames: [],
      fiscalYears: [],
      latestFy: null,
      priorFy: null,
    }
  );
}

const VISA_JOB_LIST_LIMIT = 40;

export async function loadVisaCompanyOpenJobs(
  companySlug: string,
): Promise<{ total: number; jobs: Array<JobCardData & { sponsorshipMention: ReturnType<typeof classifySponsorshipMention> }> }> {
  const company = await getCompanyBySlug(companySlug);
  if (!company) return { total: 0, jobs: [] };

  const snapshot = await loadPublicSnapshot();
  if (!snapshot) return { total: 0, jobs: [] };

  const { boosts } = await loadFeaturedOverlay();
  const active = sortJobsNewest(
    applyFeaturedBoosts(snapshot.jobs, boosts).filter(
      (j) => j.isActive && !j.isHidden && j.company.slug === companySlug,
    ),
  );
  const total = active.length;
  const slice = active.slice(0, VISA_JOB_LIST_LIMIT);

  const jobs = await Promise.all(
    slice.map(async (job) => {
      const body = await loadJobBody(job.id);
      const text = jobBodyText({
        title: job.title,
        descriptionPlain: body?.descriptionPlain ?? job.descriptionPlain ?? '',
        compensationText: job.compensationText,
      });
      const card: JobCardData = {
        id: job.id,
        slug: job.slug,
        title: job.title,
        url: job.url ?? '',
        city: job.city,
        country: job.country,
        locationRaw: job.locationRaw ?? '',
        isRemote: job.isRemote,
        workplaceType: job.workplaceType as JobCardData['workplaceType'],
        employmentType: job.employmentType as JobCardData['employmentType'],
        compensationText: job.compensationText,
        postedAt: job.postedAt ? new Date(job.postedAt) : null,
        createdAt: job.createdAt ? new Date(job.createdAt) : null,
        featuredUntil: job.featuredUntil ? new Date(job.featuredUntil) : null,
        featuredAt: job.featuredAt ? new Date(job.featuredAt) : null,
        company: { name: job.company.name, slug: job.company.slug },
        featuredSource: job.featuredSource ?? null,
        brandHighlightId: job.brandHighlightId ?? null,
        frameStyleId: job.frameStyleId ?? null,
        motionEffectId: job.motionEffectId ?? null,
      };
      return { ...card, sponsorshipMention: classifySponsorshipMention(text) };
    }),
  );

  return { total, jobs };
}

export { classifySponsorshipMention, formatPostSignalLabel };