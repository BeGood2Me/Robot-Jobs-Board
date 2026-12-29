import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { prisma } from '@robot-jobs-board/db';
import { seedCompanies } from '@robot-jobs-board/db/seed-companies';
import { taxonomySeed } from '@robot-jobs-board/db/taxonomy-seed';
import { jobsForFeed } from '@robot-jobs-board/ingestion/feeds';
import { decodeJobHtml, htmlToPlain, slugify } from '@robot-jobs-board/ingestion/normalize';
import {
  fetchWorkdayDetail,
  fetchWorkdayJobList,
  postedAtFromWorkdayListPosting,
  type WorkdayBoard,
} from '@robot-jobs-board/ingestion/workday';
import { shouldIngestJob } from '@robot-jobs-board/ingestion/region';
import { isRobotRole, RuleBasedClassifier, capJobsPerCompany } from '@robot-jobs-board/taxonomy';
import { defaultSnapshotOutDir } from './export';
import { buildCountryFacets } from './filter';
import { loadPreviousBoard } from './load-previous-board';
import { canonicalPublicSiteUrl } from './canonical-site-url';
import { stableEntityId } from './stable-id';
import type { PublicBoardSnapshot, SnapshotGoneJob, SnapshotJob, SnapshotJobBody } from './types';
import { SNAPSHOT_BODIES_FILE, SNAPSHOT_JOBS_DIR } from './types';
import { writePublicSnapshotFiles } from './write-snapshot';
import { mergeManualFeaturedJobsIntoListLive } from './manual-featured-live';
import { stripLegacyPartnerFeaturedJobs } from './manual-featured';
import { stripBlockedCompanies, stripBlockedCompanyRows } from './blocked-companies';
import { filterPublishableWorkdaySnapshotJobs } from './workday-snapshot';
import { fetchCdnJobBody } from './cdn-job-body';

const classifier = new RuleBasedClassifier();
const MAX_GONE_JOBS = 3000;
const WORKDAY_FEED_PAUSE_MS = 4000;
const WORKDAY_COLD_START_PAUSE_MS = 20_000;
const WORKDAY_RETRY_PAUSE_MS = 90_000;
const WORKDAY_FEED_OPTIONS = { listAttempts: 14, detailDelayMs: 150 } as const;

/** Pull Workday boards before other ATS so CI is less likely to hit 429 late in the run. */
function snapshotFeedCompanies(): typeof seedCompanies {
  const workday = seedCompanies.filter((company) => company.sourceSystem === 'workday');
  const other = seedCompanies.filter((company) => company.sourceSystem !== 'workday');
  return [...workday, ...other];
}

function workdayBoardFromCompany(company: (typeof seedCompanies)[number]): WorkdayBoard | null {
  if (company.sourceSystem !== 'workday') return null;
  const cfg = company.config;
  const host = cfg.host;
  const tenant = cfg.tenant;
  const site = cfg.site ?? cfg.boardToken;
  if (!host || !tenant || !site) return null;
  return { host, tenant, site };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function workdayPostedCacheKey(companySlug: string, externalId: string): string {
  return `${companySlug}:${externalId}`;
}

function applyWorkdayPostedAtPrimed(jobs: SnapshotJob[], primed: Map<string, string>): SnapshotJob[] {
  if (!primed.size) return jobs;
  return jobs.map((job) => {
    if (job.postedAt || job.sourceSystem !== 'workday') return job;
    const iso = primed.get(workdayPostedCacheKey(job.company.slug, job.externalId));
    return iso ? { ...job, postedAt: iso } : job;
  });
}

/** Before other ATS pulls — GHA gets 429 on Workday late in the export run. */
async function primeWorkdayPostedAtFromPrevious(
  previous: PublicBoardSnapshot | null,
): Promise<Map<string, string>> {
  const primed = new Map<string, string>();
  if (!previous) return primed;

  const ref = new Date();
  for (const company of snapshotFeedCompanies()) {
    const board = workdayBoardFromCompany(company);
    if (!board) continue;
    const slug = company.slug;
    if (!previous.jobs.some((job) => job.company.slug === slug && job.sourceSystem === 'workday' && !job.postedAt)) {
      continue;
    }

    try {
      const list = await fetchWorkdayJobList(board, { listAttempts: 12 });
      for (const posting of list) {
        const reqId = posting.bulletFields?.[0];
        if (!reqId) continue;
        const posted = postedAtFromWorkdayListPosting(posting, ref);
        if (posted) primed.set(workdayPostedCacheKey(slug, reqId), posted.toISOString());
      }
      console.log(
        JSON.stringify({
          event: 'snapshot.workday.prime',
          company: company.name,
          listRows: list.length,
          cached: [...primed.keys()].filter((k) => k.startsWith(`${slug}:`)).length,
        }),
      );
    } catch (error) {
      console.warn(
        JSON.stringify({
          event: 'snapshot.workday.prime.error',
          company: company.name,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }

    await sleep(2500);
  }

  return primed;
}

function workdaySnapshotNeedsBackfill(job: SnapshotJob, companySlug: string): boolean {
  if (job.company.slug !== companySlug || job.sourceSystem !== 'workday') return false;
  return !job.postedAt || !(job.descriptionPlain?.trim());
}

/**
 * GitHub Actions often gets 429 on full Workday pulls and retains stale rows — list API +
 * per-job detail backfill restores postedOn and descriptions without re-running every feed.
 */
async function backfillWorkdaySnapshotJobs(jobs: SnapshotJob[]): Promise<SnapshotJob[]> {
  let next = [...jobs];
  const ref = new Date();

  for (const company of snapshotFeedCompanies()) {
    const board = workdayBoardFromCompany(company);
    if (!board) continue;
    const slug = company.slug;
    if (!next.some((job) => workdaySnapshotNeedsBackfill(job, slug))) continue;

    try {
      const list = await fetchWorkdayJobList(board, { listAttempts: 12 });
      const byReq = new Map<string, (typeof list)[number]>();
      for (const posting of list) {
        const reqId = posting.bulletFields?.[0];
        if (reqId) byReq.set(reqId, posting);
      }

      let patchedDates = 0;
      let patchedBodies = 0;

      for (let i = 0; i < next.length; i++) {
        const job = next[i]!;
        if (job.company.slug !== slug || job.sourceSystem !== 'workday') continue;

        const posting = byReq.get(job.externalId);
        let out = job;

        if (!out.postedAt && posting) {
          const posted = postedAtFromWorkdayListPosting(posting, ref);
          if (posted) {
            out = { ...out, postedAt: posted.toISOString() };
            patchedDates++;
          }
        }

        if (!out.descriptionPlain?.trim() && posting) {
          const detail = await fetchWorkdayDetail(board, posting.externalPath);
          const raw = detail?.jobPostingInfo?.jobDescription;
          if (raw) {
            const descriptionHtml = decodeJobHtml(raw);
            const descriptionPlain = htmlToPlain(descriptionHtml);
            if (descriptionPlain.trim()) {
              out = { ...out, descriptionHtml, descriptionPlain };
              patchedBodies++;
            }
          }
          await sleep(120);
        }

        next[i] = out;
      }

      if (patchedDates > 0 || patchedBodies > 0) {
        console.log(
          JSON.stringify({
            event: 'snapshot.workday.backfill',
            company: company.name,
            patchedDates,
            patchedBodies,
          }),
        );
      }
    } catch (error) {
      console.warn(
        JSON.stringify({
          event: 'snapshot.workday.backfill.error',
          company: company.name,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }

    await sleep(1200);
  }

  return next;
}

const preferredCountries = [
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'Ireland',
  'Germany',
  'France',
  'Switzerland',
];

function readBodiesMap(outDir: string): Record<string, SnapshotJobBody> | null {
  const path = join(outDir, SNAPSHOT_BODIES_FILE);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(gunzipSync(readFileSync(path)).toString('utf8')) as Record<string, SnapshotJobBody>;
  } catch {
    return null;
  }
}

function readJobBody(outDir: string, jobId: string, bodies?: Record<string, SnapshotJobBody> | null): SnapshotJobBody | null {
  if (bodies?.[jobId]) return bodies[jobId]!;
  // Legacy per-job file (local snapshots before bodies.json.gz).
  const path = join(outDir, SNAPSHOT_JOBS_DIR, `${jobId}.json.gz`);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(gunzipSync(readFileSync(path)).toString('utf8')) as SnapshotJobBody;
  } catch {
    return null;
  }
}

/** Rehydrate index rows with description bodies so a rewrite does not wipe them. */
export async function carryForwardCompanyJobs(
  previous: PublicBoardSnapshot | null,
  companySlug: string,
  outDir: string,
): Promise<SnapshotJob[]> {
  if (!previous) return [];
  const bodies = readBodiesMap(outDir);
  const rows = previous.jobs.filter((job) => job.company.slug === companySlug);
  const carried: SnapshotJob[] = [];
  for (const job of rows) {
    if (job.descriptionHtml != null && job.descriptionPlain?.trim()) {
      carried.push(job);
      continue;
    }
    let body = readJobBody(outDir, job.id, bodies);
    if (!body?.descriptionPlain?.trim()) {
      body = (await fetchCdnJobBody(job.id)) ?? body;
    }
    carried.push({
      ...job,
      descriptionHtml: body?.descriptionHtml ?? job.descriptionHtml ?? '',
      descriptionPlain: body?.descriptionPlain ?? job.descriptionPlain ?? '',
    });
  }
  return carried;
}

/**
 * Closed roles redirect to the company page instead of hard 404s in GSC.
 * Jobs from companies whose feeds failed this run stay active and are excluded.
 */
export function buildGoneJobs(
  previous: PublicBoardSnapshot | null,
  activeJobs: SnapshotJob[],
  retainedCompanySlugs: ReadonlySet<string> = new Set(),
): SnapshotGoneJob[] {
  if (!previous) return [];
  const activeIds = new Set(activeJobs.map((job) => job.id));
  const next = new Map<string, SnapshotGoneJob>();

  for (const job of previous.jobs) {
    if (activeIds.has(job.id)) continue;
    if (retainedCompanySlugs.has(job.company.slug)) continue;
    next.set(job.id, {
      id: job.id,
      slug: job.slug,
      title: job.title,
      company: { name: job.company.name, slug: job.company.slug },
    });
  }
  for (const gone of previous.goneJobs ?? []) {
    if (activeIds.has(gone.id) || next.has(gone.id)) continue;
    // Drop gone entries that we carried forward again after a feed outage.
    if (retainedCompanySlugs.has(gone.company.slug)) continue;
    next.set(gone.id, gone);
  }

  return [...next.values()].slice(0, MAX_GONE_JOBS);
}

function buildTaxonomy() {
  const domains = taxonomySeed.domains.map((domain) => ({
    id: stableEntityId('domain', domain.slug),
    slug: domain.slug,
    name: domain.name,
    description: domain.description,
  }));
  const tags = taxonomySeed.techTags.map((tag) => ({
    id: stableEntityId('tag', tag.slug),
    slug: tag.slug,
    label: tag.label,
  }));
  const seniorities = taxonomySeed.seniorities.map((seniority) => ({
    id: stableEntityId('seniority', seniority.slug),
    slug: seniority.slug,
    label: seniority.label,
  }));
  return {
    domainBySlug: new Map(domains.map((domain) => [domain.slug, domain])),
    tagBySlug: new Map(tags.map((tag) => [tag.slug, tag])),
    seniorityBySlug: new Map(seniorities.map((seniority) => [seniority.slug, seniority])),
    domains,
    tags,
    seniorities,
  };
}

function toSnapshotJob(
  company: (typeof seedCompanies)[number],
  companyId: string,
  job: Awaited<ReturnType<typeof jobsForFeed>>[number],
  taxonomy: ReturnType<typeof buildTaxonomy>,
  previousSlugById: Map<string, string>,
  previousPostedByJobId: Map<string, string | null>,
  previousCreatedByJobId: Map<string, string>,
  workdayPostedAtPrimed: Map<string, string>,
): SnapshotJob {
  const classification = classifier.classify({
    title: job.title,
    descriptionPlain: job.descriptionPlain,
    department: job.department,
    sourceSystem: job.sourceSystem,
    companyName: company.name,
  });

  const id = stableEntityId('job', `${job.sourceSystem}:${job.externalId}`);
  const now = new Date().toISOString();
  const postedAt =
    job.postedAt?.toISOString() ??
    workdayPostedAtPrimed.get(workdayPostedCacheKey(company.slug, job.externalId)) ??
    previousPostedByJobId.get(id) ??
    null;
  return {
    id,
    slug: previousSlugById.get(id) ?? slugify(job.title),
    title: job.title,
    descriptionHtml: job.descriptionHtml,
    descriptionPlain: job.descriptionPlain,
    url: job.url,
    locationRaw: job.locationRaw,
    country: job.country,
    region: job.region,
    city: job.city,
    isRemote: job.isRemote,
    workplaceType: job.workplaceType,
    employmentType: job.employmentType,
    department: job.department,
    compensationText: job.compensationText,
    postedAt,
    expiresAt: null,
    createdAt: previousCreatedByJobId.get(id) ?? now,
    isHidden: false,
    isActive: true,
    sourceSystem: job.sourceSystem,
    externalId: job.externalId,
    companyId,
    company: {
      name: company.name,
      slug: company.slug,
      website: company.website,
      logoUrl: null,
      sourceIdentifier: company.sourceIdentifier,
    },
    robotDomains: classification.domains.flatMap((slug) => {
      const domain = taxonomy.domainBySlug.get(slug);
      return domain ? [{ domainId: domain.id, domain: { id: domain.id, slug: domain.slug, name: domain.name } }] : [];
    }),
    techTags: classification.techTags.flatMap((slug) => {
      const tag = taxonomy.tagBySlug.get(slug);
      return tag ? [{ techTag: { id: tag.id, slug: tag.slug, label: tag.label } }] : [];
    }),
    seniorities: (() => {
      const seniority = taxonomy.seniorityBySlug.get(classification.seniority);
      return seniority ? [{ seniority: { id: seniority.id, slug: seniority.slug, label: seniority.label } }] : [];
    })(),
    internshipTrack: classification.internshipTrack,
  };
}

function mergeCarriedJobs(jobs: SnapshotJob[], carried: SnapshotJob[], seen: Set<string>): number {
  let added = 0;
  for (const job of carried) {
    const key = `${job.sourceSystem}:${job.externalId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    jobs.push(job);
    added += 1;
  }
  return added;
}

async function carryForwardPublishableCompanyJobs(
  previous: PublicBoardSnapshot | null,
  company: (typeof seedCompanies)[number],
  outDir: string,
): Promise<SnapshotJob[]> {
  const carried = capJobsPerCompany(await carryForwardCompanyJobs(previous, company.slug, outDir));
  if (company.sourceSystem === 'workday') {
    return filterPublishableWorkdaySnapshotJobs(carried);
  }
  return carried;
}

/** Paid /post-a-job listings — never drop them when rebuilding from ATS feeds. */
async function carryForwardDirectJobs(
  previous: PublicBoardSnapshot | null,
  outDir: string,
): Promise<SnapshotJob[]> {
  if (!previous) return [];
  const now = Date.now();
  const bodies = readBodiesMap(outDir);

  // Prefer Neon featuredUntil so extends after the last snapshot still keep the job.
  const neonFeatured = new Map<string, { featuredUntil: string; featuredAt: string | null }>();
  try {
    const rows = await prisma.job.findMany({
      where: {
        sourceSystem: 'direct',
        isActive: true,
        isHidden: false,
        OR: [{ featuredUntil: { gt: new Date() } }, { expiresAt: { gt: new Date() } }],
      },
      select: { id: true, featuredUntil: true, featuredAt: true, expiresAt: true },
    });
    for (const row of rows) {
      const until = row.featuredUntil ?? row.expiresAt;
      if (!until || until.getTime() <= now) continue;
      neonFeatured.set(row.id, {
        featuredUntil: until.toISOString(),
        featuredAt: row.featuredAt?.toISOString() ?? null,
      });
    }
  } catch {
    // Snapshot export can run without DB; fall back to previous board dates.
  }

  return previous.jobs
    .filter((job) => {
      if (job.sourceSystem !== 'direct') return false;
      if (!job.isActive || job.isHidden) return false;
      const neon = neonFeatured.get(job.id);
      if (neon) return true;
      if (job.featuredUntil) {
        const until = Date.parse(job.featuredUntil);
        if (Number.isFinite(until) && until <= now) return false;
      }
      return true;
    })
    .map((job) => {
      const neon = neonFeatured.get(job.id);
      const withBody =
        job.descriptionHtml != null && job.descriptionPlain != null
          ? job
          : (() => {
              const body = readJobBody(outDir, job.id, bodies);
              return {
                ...job,
                descriptionHtml: body?.descriptionHtml ?? job.descriptionHtml ?? '',
                descriptionPlain: body?.descriptionPlain ?? job.descriptionPlain ?? '',
              };
            })();
      if (!neon) return withBody;
      return {
        ...withBody,
        featuredUntil: neon.featuredUntil,
        featuredAt: neon.featuredAt ?? withBody.featuredAt ?? null,
      };
    });
}

export async function exportPublicSnapshotFromFeeds(options: {
  outDir: string;
  siteUrl: string;
}): Promise<{ jobCount: number; generatedAt: string }> {
  const site = canonicalPublicSiteUrl(options.siteUrl);
  const previous = await loadPreviousBoard(options.outDir);
  const previousSlugById = new Map(
    (previous?.jobs ?? []).map((job) => [job.id, job.slug] as const),
  );
  const previousPostedByJobId = new Map(
    (previous?.jobs ?? []).map((job) => [job.id, job.postedAt] as const),
  );
  const previousCreatedByJobId = new Map(
    (previous?.jobs ?? []).map((job) => [job.id, job.createdAt] as const),
  );
  const previousCountByCompany = new Map<string, number>();
  for (const job of previous?.jobs ?? []) {
    previousCountByCompany.set(job.company.slug, (previousCountByCompany.get(job.company.slug) ?? 0) + 1);
  }
  const workdayPostedAtPrimed = await primeWorkdayPostedAtFromPrevious(previous);
  const taxonomy = buildTaxonomy();
  let jobs: SnapshotJob[] = [];
  const seen = new Set<string>();
  const retainedCompanySlugs = new Set<string>();
  let workdayColdStarted = false;
  const workdaySlugsNeedingJobs = new Set<string>();

  async function ingestOneCompany(company: (typeof seedCompanies)[number]): Promise<void> {
    const previousCount = previousCountByCompany.get(company.slug) ?? 0;
    try {
      if (company.sourceSystem === 'workday') {
        if (!workdayColdStarted) {
          workdayColdStarted = true;
          await sleep(WORKDAY_COLD_START_PAUSE_MS);
        }
        workdaySlugsNeedingJobs.add(company.slug);
      }
      const feedOptions = company.sourceSystem === 'workday' ? { workday: WORKDAY_FEED_OPTIONS } : undefined;
      const fetched = await jobsForFeed(company.sourceSystem, company.config, feedOptions);
      console.log(
        JSON.stringify({
          event: 'snapshot.feed',
          company: company.name,
          source: company.sourceSystem,
          fetched: fetched.length,
        }),
      );

      // Empty success after a non-empty board usually means a broken/blocked feed, not a mass layoff.
      if (fetched.length === 0 && previousCount > 0) {
        const carried = await carryForwardPublishableCompanyJobs(previous, company, options.outDir);
        const added = mergeCarriedJobs(jobs, carried, seen);
        if (added > 0) {
          retainedCompanySlugs.add(company.slug);
          if (company.sourceSystem === 'workday') workdaySlugsNeedingJobs.delete(company.slug);
        }
        console.warn(
          JSON.stringify({
            event: 'snapshot.feed.retained',
            company: company.name,
            source: company.sourceSystem,
            reason: 'empty_fetch',
            retained: added,
            previousCount,
          }),
        );
        return;
      }

      const companyId = stableEntityId('company', company.slug);
      const companyJobs = [];
      for (const job of fetched) {
        if (!shouldIngestJob(job) || !isRobotRole(job)) continue;
        const key = `${job.sourceSystem}:${job.externalId}`;
        if (seen.has(key)) continue;
        companyJobs.push(job);
      }

      const capped = capJobsPerCompany(companyJobs);
      if (capped.length < companyJobs.length) {
        console.warn(
          JSON.stringify({
            event: 'snapshot.feed.capped',
            company: company.name,
            source: company.sourceSystem,
            before: companyJobs.length,
            after: capped.length,
          }),
        );
      }

      for (const job of capped) {
        const key = `${job.sourceSystem}:${job.externalId}`;
        seen.add(key);
        jobs.push(
          toSnapshotJob(
            company,
            companyId,
            job,
            taxonomy,
            previousSlugById,
            previousPostedByJobId,
            previousCreatedByJobId,
            workdayPostedAtPrimed,
          ),
        );
      }

      if (capped.length > 0 && company.sourceSystem === 'workday') {
        workdaySlugsNeedingJobs.delete(company.slug);
      }

      if (company.sourceSystem === 'workday') {
        await sleep(WORKDAY_FEED_PAUSE_MS);
      }
    } catch (error) {
      const carried = await carryForwardPublishableCompanyJobs(previous, company, options.outDir);
      const added = mergeCarriedJobs(jobs, carried, seen);
      if (added > 0) {
        retainedCompanySlugs.add(company.slug);
        if (company.sourceSystem === 'workday') workdaySlugsNeedingJobs.delete(company.slug);
      }
      console.warn(
        JSON.stringify({
          event: 'snapshot.feed.error',
          company: company.name,
          source: company.sourceSystem,
          error: error instanceof Error ? error.message : String(error),
          retained: added,
          previousCount,
        }),
      );
    }
  }

  for (const company of snapshotFeedCompanies()) {
    await ingestOneCompany(company);
  }

  for (const slug of [...workdaySlugsNeedingJobs]) {
    const company = seedCompanies.find((row) => row.slug === slug);
    if (!company || company.sourceSystem !== 'workday') continue;
    console.warn(
      JSON.stringify({
        event: 'snapshot.workday.retry',
        company: company.name,
        pauseMs: WORKDAY_RETRY_PAUSE_MS,
      }),
    );
    await sleep(WORKDAY_RETRY_PAUSE_MS);
    await ingestOneCompany(company);
  }

  const directCarried = await carryForwardDirectJobs(previous, options.outDir);
  const directAdded = mergeCarriedJobs(jobs, directCarried, seen);
  if (directAdded > 0) {
    console.log(
      JSON.stringify({
        event: 'snapshot.direct.carried',
        retained: directAdded,
      }),
    );
  }

  // Stamp paid Featured boosts (existing ATS jobs) into the board snapshot.
  try {
    const now = new Date();
    const boosts = await prisma.featuredBoost.findMany({
      where: { featuredUntil: { gt: now } },
      select: { jobId: true, featuredAt: true, featuredUntil: true },
      take: 50,
    });
    if (boosts.length) {
      const byId = new Map(boosts.map((b) => [b.jobId, b]));
      for (let i = 0; i < jobs.length; i++) {
        const boost = byId.get(jobs[i]!.id);
        if (!boost) continue;
        jobs[i] = {
          ...jobs[i]!,
          featuredAt: boost.featuredAt.toISOString(),
          featuredUntil: boost.featuredUntil.toISOString(),
        };
      }
      console.log(JSON.stringify({ event: 'snapshot.featured.boosts', stamped: boosts.length }));
    }
  } catch (error) {
    console.warn(
      JSON.stringify({
        event: 'snapshot.featured.boosts.skip',
        error: error instanceof Error ? error.message : String(error),
      }),
    );
  }

  jobs = applyWorkdayPostedAtPrimed(jobs, workdayPostedAtPrimed);
  jobs = await backfillWorkdaySnapshotJobs(jobs);
  jobs = filterPublishableWorkdaySnapshotJobs(jobs);
  jobs = await mergeManualFeaturedJobsIntoListLive(jobs);
  jobs = stripLegacyPartnerFeaturedJobs(jobs);
  jobs = stripBlockedCompanies(jobs);

  jobs.sort((a, b) => {
    const aFeatured = a.featuredUntil && Date.parse(a.featuredUntil) > Date.now();
    const bFeatured = b.featuredUntil && Date.parse(b.featuredUntil) > Date.now();
    if (aFeatured && !bFeatured) return -1;
    if (!aFeatured && bFeatured) return 1;
    const aTime = a.postedAt ?? a.createdAt;
    const bTime = b.postedAt ?? b.createdAt;
    return bTime.localeCompare(aTime);
  });

  const companyCounts = new Map<string, number>();
  const domainCounts = new Map<string, number>();
  const tagCounts = new Map<string, number>();
  const cities = new Set<string>();
  const countries = new Set<string>();
  const regions = new Set<string>();
  const directCompanies = new Map<
    string,
    { id: string; name: string; slug: string; website: string | null; logoUrl: string | null }
  >();

  for (const job of jobs) {
    companyCounts.set(job.company.slug, (companyCounts.get(job.company.slug) ?? 0) + 1);
    if (job.sourceSystem === 'direct') {
      directCompanies.set(job.company.slug, {
        id: job.companyId,
        name: job.company.name,
        slug: job.company.slug,
        website: job.company.website,
        logoUrl: job.company.logoUrl,
      });
    }
    for (const { domainId } of job.robotDomains) {
      domainCounts.set(domainId, (domainCounts.get(domainId) ?? 0) + 1);
    }
    for (const { techTag } of job.techTags) {
      tagCounts.set(techTag.id, (tagCounts.get(techTag.id) ?? 0) + 1);
    }
    if (job.country) countries.add(job.country);
    if (job.city) cities.add(job.city);
    if (job.region) regions.add(job.region);
  }

  const countryFacets = buildCountryFacets(jobs, preferredCountries);
  const seedSlugs = new Set(seedCompanies.map((c) => c.slug));
  const companies = [
    ...seedCompanies.map((company) => ({
      id: stableEntityId('company', company.slug),
      name: company.name,
      slug: company.slug,
      website: company.website,
      logoUrl: null as string | null,
      description: company.description,
      seoIntro: company.seoIntro,
      openJobCount: companyCounts.get(company.slug) ?? 0,
    })),
    ...[...directCompanies.values()]
      .filter((company) => !seedSlugs.has(company.slug))
      .map((company) => ({
        id: company.id,
        name: company.name,
        slug: company.slug,
        website: company.website,
        logoUrl: company.logoUrl,
        description: `${company.name} hires robotics talent.`,
        seoIntro: `${company.name} jobs on Robot Jobs Board.`,
        openJobCount: companyCounts.get(company.slug) ?? 0,
      })),
  ];
  const companiesListed = stripBlockedCompanyRows(companies);

  const slugRedirects: Record<string, { id: string; slug: string }> = {};
  for (const job of jobs) {
    const prevSlug = previousSlugById.get(job.id);
    if (prevSlug && prevSlug !== job.slug) {
      slugRedirects[prevSlug] = { id: job.id, slug: job.slug };
    }
  }
  for (const [from, target] of Object.entries(previous?.slugRedirects ?? {})) {
    if (slugRedirects[from]) continue;
    const stillActive = jobs.some((job) => job.id === target.id && job.slug === target.slug);
    if (stillActive) slugRedirects[from] = target;
  }

  const snapshot: PublicBoardSnapshot = {
    version: 1,
    generatedAt: new Date().toISOString(),
    siteUrl: site,
    jobs,
    goneJobs: buildGoneJobs(previous, jobs, retainedCompanySlugs),
    slugRedirects: Object.keys(slugRedirects).length ? slugRedirects : undefined,
    companies: companiesListed,
    domains: taxonomy.domains.map((domain) => ({
      ...domain,
      openJobCount: domainCounts.get(domain.id) ?? 0,
    })),
    tags: taxonomy.tags.map((tag) => ({
      ...tag,
      openJobCount: tagCounts.get(tag.id) ?? 0,
    })),
    seniorities: taxonomy.seniorities,
    countryFacets,
    places: {
      cities: [...cities].sort(),
      countries: [...countries].sort(),
      regions: [...regions].sort(),
    },
  };

  writePublicSnapshotFiles(snapshot, options.outDir);
  if (jobs.length === 0) {
    throw new Error('Feed snapshot export produced zero jobs');
  }
  return { jobCount: jobs.length, generatedAt: snapshot.generatedAt };
}

export async function exportPublicSnapshotFromFeedsToDefaultDir(siteUrl: string) {
  return exportPublicSnapshotFromFeeds({ outDir: defaultSnapshotOutDir(), siteUrl });
}
