import type { IntelJob } from './intel-job';
import { jobHasSkillSlug, skillSlug } from './skills';
import { defaultCurrencyForCountry, type PayCurrency } from './currency';
import { dominantPayCurrency, marketBenchmarkPay, payAmount, paySlice, type PaySlice } from './pay-slice';

export const MIN_PAY_SAMPLE = 5;

export type { PaySlice } from './pay-slice';
export { payAmount, paySlice } from './pay-slice';

export type CountRow = { label: string; count: number };
export type HistogramBucket = { bucket: string; count: number };

export type MarketOverview = {
  schemaVersion: 1;
  generatedAt: string;
  snapshot: true;
  activeJobs: number;
  roboticsRelevantJobs: number;
  withSalary: number;
  withSkills: number;
  unspecifiedLocations: number;
  countries: { country: string; slug: string; count: number }[];
  cities: { city: string; country: string; slug: string; count: number }[];
  remote: { remote: number; hybrid: number; onsite: number };
  topCompanies: { companySlug: string; companyName: string; count: number; roboticsRelevant: number }[];
  topCategories: { category: string; count: number }[];
  experienceLevels: { level: string; count: number }[];
  employmentTypes: { type: string; count: number }[];
  recency: { bucket: string; count: number }[];
  usPay: PaySlice;
  marketPay: PaySlice;
  payBySeniority: Array<PaySlice & { level: string; openings: number }>;
  skillPremiums: Array<{
    skill: string;
    slug: string;
    demand: number;
    pay: PaySlice;
    vsMarket: number | null;
  }>;
  brief: string[];
  topSkill: string | null;
  topCountry: string | null;
};

export type SkillsAnalytics = {
  schemaVersion: 1;
  generatedAt: string;
  sampleSize: number;
  topSkills: { skill: string; slug: string; count: number }[];
};

export type SalaryAnalytics = {
  schemaVersion: 1;
  generatedAt: string;
  sampleSize: number;
  withAdvertisedSalary: number;
  byCountry: Array<PaySlice & { country: string; slug: string }>;
  bySeniority: Array<PaySlice & { level: string; openings: number }>;
  usdAnnualHistogram: HistogramBucket[];
};

export type RolePayRow = PaySlice & {
  role: string;
  country: string;
  countrySlug: string;
  openings: number;
  disclosureRate: number;
};

export type CompanyPayRow = PaySlice & {
  companySlug: string;
  companyName: string;
  openings: number;
};

export type RoleProfile = {
  schemaVersion: 1;
  generatedAt: string;
  role: string;
  openings: number;
  disclosureRate: number;
  pay: PaySlice;
  vsMarket: number | null;
  histogram: HistogramBucket[];
  skills: { skill: string; slug: string; count: number }[];
  employers: { companySlug: string; companyName: string; count: number }[];
  countries: { country: string; slug: string; count: number }[];
  cities: { city: string; count: number }[];
  seniority: { level: string; count: number }[];
  remote: { remote: number; hybrid: number; onsite: number };
  payBySeniority: Array<PaySlice & { level: string; openings: number }>;
  postingIds: string[];
};

export type EmployerProfile = {
  schemaVersion: 1;
  generatedAt: string;
  companySlug: string;
  companyName: string;
  openings: number;
  roboticsRelevant: number;
  disclosureRate: number;
  locations: { label: string; count: number }[];
  countries: { country: string; slug: string; count: number }[];
  categories: { category: string; count: number }[];
  skills: { skill: string; slug: string; count: number }[];
  experienceLevels: { level: string; count: number }[];
  remote: { remote: number; hybrid: number; onsite: number };
  pay: PaySlice;
  vsMarket: number | null;
  histogram: HistogramBucket[];
  payBySeniority: Array<PaySlice & { level: string; openings: number }>;
  related: { companySlug: string; companyName: string; overlap: number }[];
  postingIds: string[];
};

export type SkillProfile = {
  schemaVersion: 1;
  generatedAt: string;
  skill: string;
  slug: string;
  demand: number;
  sampleSize: number;
  share: number;
  pay: PaySlice;
  vsMarket: number | null;
  histogram: HistogramBucket[];
  cooccurring: { skill: string; slug: string; count: number }[];
  countries: { country: string; slug: string; count: number }[];
  seniority: { level: string; count: number }[];
  categories: { category: string; count: number }[];
  companies: { companySlug: string; companyName: string; count: number }[];
};

export type LocationProfile = {
  schemaVersion: 1;
  generatedAt: string;
  country: string;
  slug: string;
  openings: number;
  roboticsRelevant: number;
  disclosureRate: number;
  remote: { remote: number; hybrid: number; onsite: number };
  employers: { companySlug: string; companyName: string; count: number }[];
  skills: { skill: string; slug: string; count: number }[];
  categories: { category: string; count: number }[];
  seniority: { level: string; count: number }[];
  cities: { city: string; count: number }[];
  pay: PaySlice;
  vsMarket: number | null;
  histogram: HistogramBucket[];
};

export type CompareFile = {
  schemaVersion: 1;
  generatedAt: string;
  employers: Array<{
    companySlug: string;
    companyName: string;
    openings: number;
    roboticsRelevant: number;
    pay: PaySlice;
    topSkill: string | null;
    disclosureRate: number;
    vsMarket: number | null;
  }>;
  locations: Array<{
    country: string;
    slug: string;
    openings: number;
    pay: PaySlice;
  }>;
  roles: Array<{
    role: string;
    openings: number;
    pay: PaySlice;
    vsMarket: number | null;
  }>;
};

export type QualityFile = {
  schemaVersion: 1;
  generatedAt: string;
  activeJobs: number;
  roboticsRelevantJobs: number;
  unspecifiedLocations: number;
  advertisedPayParsed: number;
  advertisedPayRejectedOrMissing: number;
  lowSamplePaySlices: string[];
  notes: string[];
};

export type CommandEntry = {
  code: string;
  label: string;
  href: string;
  kind: 'function' | 'employer' | 'skill' | 'location' | 'role';
};

export type IntelAnalytics = {
  overview: MarketOverview;
  skills: SkillsAnalytics;
  salaries: SalaryAnalytics;
  payRoles: { schemaVersion: 1; generatedAt: string; rows: RolePayRow[] };
  payCompanies: { schemaVersion: 1; generatedAt: string; rows: CompanyPayRow[] };
  employers: EmployerProfile[];
  skillProfiles: SkillProfile[];
  locations: LocationProfile[];
  roles: RoleProfile[];
  compare: CompareFile;
  quality: QualityFile;
};

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'unspecified'
  );
}

function vsMarket(slice: PaySlice, market: PaySlice): number | null {
  if (!slice.publishable || !market.publishable || slice.median == null || market.median == null) {
    return null;
  }
  if (slice.currency && market.currency && slice.currency !== market.currency) {
    return null;
  }
  return slice.median - market.median;
}

function topCounts<T extends string>(
  map: Map<T, number>,
  limit = 12,
): { key: T; count: number }[] {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => ({ key, count }));
}

function bump(map: Map<string, number>, key: string | null | undefined): void {
  const k = key?.trim() || 'Unspecified';
  map.set(k, (map.get(k) ?? 0) + 1);
}

function salaryBucketPrefix(currency: PayCurrency): string {
  switch (currency) {
    case 'GBP':
      return '£';
    case 'EUR':
      return '€';
    case 'CHF':
      return 'CHF ';
    case 'CAD':
      return 'CA$';
    case 'AUD':
      return 'A$';
    default:
      return '$';
  }
}

function salaryBucket(amount: number, currency: PayCurrency = 'USD'): string {
  const sym = salaryBucketPrefix(currency);
  if (amount < 60_000) return `< ${sym}60k`;
  if (amount < 90_000) return `${sym}60–90k`;
  if (amount < 120_000) return `${sym}90–120k`;
  if (amount < 150_000) return `${sym}120–150k`;
  if (amount < 200_000) return `${sym}150–200k`;
  if (amount < 300_000) return `${sym}200–300k`;
  return `${sym}300k+`;
}

const BUCKET_ORDER = ['< $60k', '$60–90k', '$90–120k', '$120–150k', '$150–200k', '$200–300k', '$300k+'];

function histogram(jobs: IntelJob[], currency: PayCurrency = 'USD'): HistogramBucket[] {
  const counts = new Map<string, number>();
  for (const job of jobs) {
    const amount = payAmount(job, { currency });
    if (amount == null) continue;
    const bucket = salaryBucket(amount, currency);
    counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
  }
  return BUCKET_ORDER.filter((bucket) => counts.has(bucket)).map((bucket) => ({
    bucket,
    count: counts.get(bucket) ?? 0,
  }));
}

function remoteMix(jobs: IntelJob[]): { remote: number; hybrid: number; onsite: number } {
  let remote = 0;
  let hybrid = 0;
  let onsite = 0;
  for (const job of jobs) {
    if (job.remoteStatus === 'remote') remote += 1;
    else if (job.remoteStatus === 'hybrid') hybrid += 1;
    else onsite += 1;
  }
  return { remote, hybrid, onsite };
}

function isReportableSeniorityLevel(level: string): boolean {
  const key = level.trim().toLowerCase();
  return key !== 'unknown' && key !== 'unspecified' && key.length > 0;
}

function seniorityPay(
  jobs: IntelJob[],
  currency: PayCurrency = 'USD',
): Array<PaySlice & { level: string; openings: number }> {
  const groups = new Map<string, IntelJob[]>();
  for (const job of jobs) {
    const level = job.experienceLevel?.trim() || 'unknown';
    const list = groups.get(level) ?? [];
    list.push(job);
    groups.set(level, list);
  }
  return [...groups.entries()]
    .filter(([level]) => isReportableSeniorityLevel(level))
    .map(([level, list]) => ({
      level,
      openings: list.length,
      ...paySlice(list, { currency }),
    }))
    .sort((a, b) => b.openings - a.openings);
}

function recencyBuckets(jobs: IntelJob[], nowIso: string): { bucket: string; count: number }[] {
  const now = Date.parse(nowIso);
  const buckets = [
    { bucket: '0–14d', maxDays: 14, count: 0 },
    { bucket: '15–30d', maxDays: 30, count: 0 },
    { bucket: '31–90d', maxDays: 90, count: 0 },
    { bucket: '90d+', maxDays: Infinity, count: 0 },
    { bucket: 'undated', maxDays: -1, count: 0 },
  ];
  for (const job of jobs) {
    if (!job.postedAt) {
      buckets[4]!.count += 1;
      continue;
    }
    const days = (now - Date.parse(job.postedAt)) / 86_400_000;
    if (days <= 14) buckets[0]!.count += 1;
    else if (days <= 30) buckets[1]!.count += 1;
    else if (days <= 90) buckets[2]!.count += 1;
    else buckets[3]!.count += 1;
  }
  return buckets.filter((b) => b.bucket !== 'undated' || b.count > 0).map(({ bucket, count }) => ({ bucket, count }));
}

function formatUsd(n: number): string {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

function disclosure(jobs: IntelJob[]): number {
  if (!jobs.length) return 0;
  return jobs.filter((j) => payAmount(j) != null).length / jobs.length;
}

export function buildIntelAnalytics(jobs: IntelJob[], generatedAt: string): IntelAnalytics {
  const now = generatedAt;
  const active = jobs;
  const relevant = active;

  const countryCounts = new Map<string, number>();
  const cityCounts = new Map<string, { city: string; country: string; count: number }>();
  const companyCounts = new Map<string, { name: string; count: number; robotics: number }>();
  const categoryCounts = new Map<string, number>();
  const skillCounts = new Map<string, number>();
  const experienceCounts = new Map<string, number>();
  const employmentCounts = new Map<string, number>();

  let withSalary = 0;
  let withSkills = 0;
  let unspecifiedLocations = 0;

  for (const job of relevant) {
    bump(countryCounts, job.country);
    if (!job.country) unspecifiedLocations += 1;
    if (job.city) {
      const key = `${job.city}|${job.country ?? 'Unspecified'}`;
      const prev = cityCounts.get(key) ?? { city: job.city, country: job.country ?? 'Unspecified', count: 0 };
      prev.count += 1;
      cityCounts.set(key, prev);
    }

    const co = companyCounts.get(job.companySlug) ?? { name: job.companyName, count: 0, robotics: 0 };
    co.count += 1;
    co.robotics += 1;
    companyCounts.set(job.companySlug, co);

    if (job.primaryCategory) bump(categoryCounts, job.primaryCategory);
    bump(experienceCounts, job.experienceLevel);
    bump(employmentCounts, job.employmentType);

    if (payAmount(job) != null) withSalary += 1;
    if (job.skills.length) withSkills += 1;
    for (const s of job.skills) bump(skillCounts, s);
  }

  const countries = topCounts(countryCounts, 20).map(({ key, count }) => ({
    country: key,
    slug: slugify(key),
    count,
  }));

  const cities = [...cityCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 16)
    .map((row) => ({ ...row, slug: slugify(`${row.city}-${row.country}`) }));

  const topCompanies = [...companyCounts.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 20)
    .map(([companySlug, v]) => ({
      companySlug,
      companyName: v.name,
      count: v.count,
      roboticsRelevant: v.robotics,
    }));

  const usJobs = relevant.filter((j) => j.country === 'United States');
  const usPay = paySlice(usJobs, { currency: 'USD' });
  const marketPay = paySlice(relevant, { currency: 'USD' });
  const topSkill = topCounts(skillCounts, 1)[0]?.key ?? null;
  const topCountry = countries.find((c) => c.country !== 'Unspecified')?.country ?? null;
  const payBySeniority = seniorityPay(relevant);

  const skillPremiums = topCounts(skillCounts, 40).map(({ key, count }) => {
    const list = relevant.filter((j) => j.skills.includes(key));
    const pay = paySlice(list, { currency: 'USD' });
    return {
      skill: key,
      slug: skillSlug(key),
      demand: count,
      pay,
      vsMarket: vsMarket(pay, marketPay),
    };
  });

  const topRole = topCounts(categoryCounts, 1)[0];
  const brief: string[] = [
    `${relevant.length} robotics-related jobs from ${topCompanies.length} employers in this update.`,
    `${withSalary} of ${relevant.length} listings include pay we could read (${Math.round((withSalary / Math.max(relevant.length, 1)) * 100)}%).`,
  ];
  if (usPay.publishable && usPay.median != null) {
    brief.push(
      `In the United States, median pay among listings that disclose USD annual salary is ${formatUsd(usPay.median)} (middle of the range ${formatUsd(usPay.p25 ?? usPay.median)}–${formatUsd(usPay.p75 ?? usPay.median)}, ${usPay.n} of ${usJobs.length} US posts).`,
    );
  }
  if (topRole) {
    brief.push(
      `${topRole.key
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')} has the most job listings (${topRole.count} openings).`,
    );
  }
  if (topSkill) {
    brief.push(`${topSkill} is the most common skill in job ads (${skillCounts.get(topSkill) ?? 0} listings).`);
  }
  const premium = skillPremiums
    .filter((s) => s.vsMarket != null)
    .sort((a, b) => (b.vsMarket ?? 0) - (a.vsMarket ?? 0))[0];
  if (premium?.vsMarket != null && premium.pay.median != null) {
    const sign = premium.vsMarket >= 0 ? '+' : '−';
    brief.push(
      `Jobs that mention ${premium.skill} show median listed pay of ${formatUsd(premium.pay.median)}, ${sign}${formatUsd(Math.abs(premium.vsMarket))} vs all robotics jobs on the board.`,
    );
  }
  brief.push('Pay is taken from job ads only. We do not estimate salaries, use reviews, or show growth over time yet.');

  const overview: MarketOverview = {
    schemaVersion: 1,
    generatedAt: now,
    snapshot: true,
    activeJobs: active.length,
    roboticsRelevantJobs: relevant.length,
    withSalary,
    withSkills,
    unspecifiedLocations,
    countries,
    cities,
    remote: remoteMix(relevant),
    topCompanies,
    topCategories: topCounts(categoryCounts).map(({ key, count }) => ({ category: key, count })),
    experienceLevels: topCounts(experienceCounts).map(({ key, count }) => ({ level: key, count })),
    employmentTypes: topCounts(employmentCounts).map(({ key, count }) => ({ type: key, count })),
    recency: recencyBuckets(relevant, now),
    usPay,
    marketPay,
    payBySeniority,
    skillPremiums,
    brief,
    topSkill,
    topCountry,
  };

  const skills: SkillsAnalytics = {
    schemaVersion: 1,
    generatedAt: now,
    sampleSize: relevant.length,
    topSkills: topCounts(skillCounts, 24).map(({ key, count }) => ({
      skill: key,
      slug: skillSlug(key),
      count,
    })),
  };

  const salaries: SalaryAnalytics = {
    schemaVersion: 1,
    generatedAt: now,
    sampleSize: relevant.length,
    withAdvertisedSalary: withSalary,
    byCountry: countries.map((c) => {
      const sliceJobs = relevant.filter((j) => (j.country ?? 'Unspecified') === c.country);
      const currency = defaultCurrencyForCountry(c.country);
      return { country: c.country, slug: c.slug, ...paySlice(sliceJobs, { currency }) };
    }),
    bySeniority: payBySeniority,
    usdAnnualHistogram: histogram(relevant),
  };

  const roleRows: RolePayRow[] = [];
  const rolesPresent = [...new Set(relevant.map((j) => j.primaryCategory).filter(Boolean))] as string[];
  for (const role of rolesPresent) {
    const roleJobs = relevant.filter((j) => j.primaryCategory === role);
    const byCountry = new Map<string, IntelJob[]>();
    for (const job of roleJobs) {
      const country = job.country ?? 'Unspecified';
      const list = byCountry.get(country) ?? [];
      list.push(job);
      byCountry.set(country, list);
    }
    for (const [country, list] of byCountry) {
      const pay = paySlice(list, { currency: defaultCurrencyForCountry(country) });
      roleRows.push({
        role,
        country,
        countrySlug: slugify(country),
        openings: list.length,
        disclosureRate: list.length ? pay.n / list.length : 0,
        ...pay,
      });
    }
    const allPay = paySlice(roleJobs, { currency: 'USD' });
    roleRows.push({
      role,
      country: 'All',
      countrySlug: 'all',
      openings: roleJobs.length,
      disclosureRate: roleJobs.length ? allPay.n / roleJobs.length : 0,
      ...allPay,
    });
  }

  const payCompanies: CompanyPayRow[] = topCompanies.map((c) => {
    const list = relevant.filter((j) => j.companySlug === c.companySlug);
    const employerCurrency = dominantPayCurrency(list);
    return {
      companySlug: c.companySlug,
      companyName: c.companyName,
      openings: list.length,
      ...paySlice(list, { currency: employerCurrency }),
    };
  });

  const employers: EmployerProfile[] = topCompanies.map((c) => {
    const list = relevant.filter((j) => j.companySlug === c.companySlug);
    const loc = new Map<string, number>();
    const ctry = new Map<string, number>();
    const cats = new Map<string, number>();
    const sk = new Map<string, number>();
    const exp = new Map<string, number>();
    for (const job of list) {
      bump(loc, [job.city, job.country].filter(Boolean).join(', ') || 'Unspecified');
      bump(ctry, job.country);
      if (job.primaryCategory) bump(cats, job.primaryCategory);
      bump(exp, job.experienceLevel);
      for (const s of job.skills) bump(sk, s);
    }
    const employerCurrency = dominantPayCurrency(list);
    const pay = paySlice(list, { currency: employerCurrency });
    const topCats = new Set(topCounts(cats, 3).map((r) => r.key));
    const related = topCompanies
      .filter((other) => other.companySlug !== c.companySlug)
      .map((other) => {
        const otherJobs = relevant.filter((j) => j.companySlug === other.companySlug);
        const overlap = otherJobs.filter((j) => j.primaryCategory && topCats.has(j.primaryCategory)).length;
        return { companySlug: other.companySlug, companyName: other.companyName, overlap };
      })
      .filter((r) => r.overlap > 0)
      .sort((a, b) => b.overlap - a.overlap)
      .slice(0, 5);

    return {
      schemaVersion: 1,
      generatedAt: now,
      companySlug: c.companySlug,
      companyName: c.companyName,
      openings: list.length,
      roboticsRelevant: list.length,
      disclosureRate: disclosure(list),
      locations: topCounts(loc, 10).map(({ key, count }) => ({ label: key, count })),
      countries: topCounts(ctry, 10).map(({ key, count }) => ({
        country: key,
        slug: slugify(key),
        count,
      })),
      categories: topCounts(cats, 8).map(({ key, count }) => ({ category: key, count })),
      skills: topCounts(sk, 12).map(({ key, count }) => ({ skill: key, slug: skillSlug(key), count })),
      experienceLevels: topCounts(exp, 8).map(({ key, count }) => ({ level: key, count })),
      remote: remoteMix(list),
      pay,
      vsMarket: vsMarket(pay, marketBenchmarkPay(relevant, employerCurrency)),
      histogram: histogram(list, employerCurrency),
      payBySeniority: seniorityPay(list, employerCurrency),
      related,
      postingIds: list.slice(0, 40).map((j) => j.id),
    };
  });

  const skillDefinitions = topCounts(skillCounts, 40).map(({ key }) => {
    const match = relevant.find((job) => job.skills.includes(key));
    const idx = match ? match.skills.indexOf(key) : -1;
    const slug = idx >= 0 ? (match!.skillSlugs[idx] ?? skillSlug(key)) : skillSlug(key);
    return { canonical: key, slug };
  });

  const skillProfiles: SkillProfile[] = skillDefinitions.map((def) => {
    const list = relevant.filter((j) => j.skills.includes(def.canonical));
    const co = new Map<string, number>();
    const ctry = new Map<string, number>();
    const sen = new Map<string, number>();
    const cats = new Map<string, number>();
    const cos = new Map<string, { name: string; count: number }>();
    for (const job of list) {
      bump(ctry, job.country);
      bump(sen, job.experienceLevel);
      if (job.primaryCategory) bump(cats, job.primaryCategory);
      const prev = cos.get(job.companySlug) ?? { name: job.companyName, count: 0 };
      prev.count += 1;
      cos.set(job.companySlug, prev);
      for (const s of job.skills) {
        if (s !== def.canonical) bump(co, s);
      }
    }
    const pay = paySlice(list, { currency: 'USD' });
    return {
      schemaVersion: 1 as const,
      generatedAt: now,
      skill: def.canonical,
      slug: def.slug,
      demand: list.length,
      sampleSize: relevant.length,
      share: relevant.length ? list.length / relevant.length : 0,
      pay,
      vsMarket: vsMarket(pay, marketPay),
      histogram: histogram(list, 'USD'),
      cooccurring: topCounts(co, 8).map(({ key, count }) => ({ skill: key, slug: skillSlug(key), count })),
      countries: topCounts(ctry, 8).map(({ key, count }) => ({
        country: key,
        slug: slugify(key),
        count,
      })),
      seniority: topCounts(sen, 8).map(({ key, count }) => ({ level: key, count })),
      categories: topCounts(cats, 8).map(({ key, count }) => ({ category: key, count })),
      companies: [...cos.entries()]
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 8)
        .map(([companySlug, v]) => ({ companySlug, companyName: v.name, count: v.count })),
    };
  });

  const locations: LocationProfile[] = countries
    .filter((c) => c.country !== 'Unspecified')
    .map((c) => {
      const list = relevant.filter((j) => j.country === c.country);
      const emp = new Map<string, { name: string; count: number }>();
      const sk = new Map<string, number>();
      const cats = new Map<string, number>();
      const sen = new Map<string, number>();
      const city = new Map<string, number>();
      for (const job of list) {
        const prev = emp.get(job.companySlug) ?? { name: job.companyName, count: 0 };
        prev.count += 1;
        emp.set(job.companySlug, prev);
        for (const s of job.skills) bump(sk, s);
        if (job.primaryCategory) bump(cats, job.primaryCategory);
        bump(sen, job.experienceLevel);
        bump(city, job.city);
      }
      const localCurrency = defaultCurrencyForCountry(c.country);
      const pay = paySlice(list, { currency: localCurrency });
      const bench = marketBenchmarkPay(relevant, localCurrency);
      return {
        schemaVersion: 1,
        generatedAt: now,
        country: c.country,
        slug: c.slug,
        openings: list.length,
        roboticsRelevant: list.length,
        disclosureRate: disclosure(list),
        remote: remoteMix(list),
        employers: [...emp.entries()]
          .sort((a, b) => b[1].count - a[1].count)
          .slice(0, 10)
          .map(([companySlug, v]) => ({ companySlug, companyName: v.name, count: v.count })),
        skills: topCounts(sk, 10).map(({ key, count }) => ({ skill: key, slug: skillSlug(key), count })),
        categories: topCounts(cats, 8).map(({ key, count }) => ({ category: key, count })),
        seniority: topCounts(sen, 8).map(({ key, count }) => ({ level: key, count })),
        cities: topCounts(city, 10).map(({ key, count }) => ({ city: key, count })),
        pay,
        vsMarket: vsMarket(pay, bench),
        histogram: histogram(list, localCurrency),
      };
    });

  const roleProfiles: RoleProfile[] = rolesPresent.map((role) => {
    const list = relevant.filter((j) => j.primaryCategory === role);
    const sk = new Map<string, number>();
    const emp = new Map<string, { name: string; count: number }>();
    const ctry = new Map<string, number>();
    const city = new Map<string, number>();
    const sen = new Map<string, number>();
    for (const job of list) {
      for (const s of job.skills) bump(sk, s);
      const prev = emp.get(job.companySlug) ?? { name: job.companyName, count: 0 };
      prev.count += 1;
      emp.set(job.companySlug, prev);
      bump(ctry, job.country);
      bump(city, job.city);
      bump(sen, job.experienceLevel);
    }
    const pay = paySlice(list, { currency: 'USD' });
    return {
      schemaVersion: 1,
      generatedAt: now,
      role,
      openings: list.length,
      disclosureRate: disclosure(list),
      pay,
      vsMarket: vsMarket(pay, marketPay),
      histogram: histogram(list, 'USD'),
      skills: topCounts(sk, 12).map(({ key, count }) => ({ skill: key, slug: skillSlug(key), count })),
      employers: [...emp.entries()]
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 10)
        .map(([companySlug, v]) => ({ companySlug, companyName: v.name, count: v.count })),
      countries: topCounts(ctry, 8).map(({ key, count }) => ({
        country: key,
        slug: slugify(key),
        count,
      })),
      cities: topCounts(city, 8).map(({ key, count }) => ({ city: key, count })),
      seniority: topCounts(sen, 8).map(({ key, count }) => ({ level: key, count })),
      remote: remoteMix(list),
      payBySeniority: seniorityPay(list, 'USD'),
      postingIds: list.slice(0, 24).map((j) => j.id),
    };
  });

  const compare: CompareFile = {
    schemaVersion: 1,
    generatedAt: now,
    employers: employers.map((e) => ({
      companySlug: e.companySlug,
      companyName: e.companyName,
      openings: e.openings,
      roboticsRelevant: e.roboticsRelevant,
      pay: e.pay,
      topSkill: e.skills[0]?.skill ?? null,
      disclosureRate: e.disclosureRate,
      vsMarket: e.vsMarket,
    })),
    locations: locations.map((l) => ({
      country: l.country,
      slug: l.slug,
      openings: l.openings,
      pay: l.pay,
    })),
    roles: roleProfiles.map((r) => ({
      role: r.role,
      openings: r.openings,
      pay: r.pay,
      vsMarket: r.vsMarket,
    })),
  };

  const lowSamplePaySlices = [
    ...salaries.byCountry.filter((c) => !c.publishable).map((c) => `country:${c.country} n=${c.n}`),
    ...payCompanies.filter((c) => !c.publishable).map((c) => `company:${c.companySlug} n=${c.n}`),
    ...roleRows.filter((r) => r.country === 'All' && !r.publishable).map((r) => `role:${r.role} n=${r.n}`),
  ];

  const quality: QualityFile = {
    schemaVersion: 1,
    generatedAt: now,
    activeJobs: active.length,
    roboticsRelevantJobs: relevant.length,
    unspecifiedLocations,
    advertisedPayParsed: withSalary,
    advertisedPayRejectedOrMissing: relevant.length - withSalary,
    lowSamplePaySlices,
    notes: [
      'This is one data refresh. Trend charts need more than one refresh over time.',
      'Pay is listed USD per year from the job ad. When a range is given, we use the midpoint.',
      'We never guess salaries.',
      `Median pay is hidden when fewer than ${MIN_PAY_SAMPLE} jobs in a slice list parseable annual pay.`,
      'Pages cover active robotics job listings from our daily snapshot.',
    ],
  };

  return {
    overview,
    skills,
    salaries,
    payRoles: { schemaVersion: 1, generatedAt: now, rows: roleRows },
    payCompanies: { schemaVersion: 1, generatedAt: now, rows: payCompanies },
    employers,
    skillProfiles,
    locations,
    roles: roleProfiles,
    compare,
    quality,
  };
}
