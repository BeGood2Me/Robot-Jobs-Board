import type { DolLcaCsvRow, DolPermCsvRow } from './dol-ingest';
import { normalizeEmployerName } from './normalize';
import type { VisaCompanyRecord, VisaFiscalYearStats, VisaSponsorsBundle, TitleWageStat } from './types';

export type BoardCompany = { slug: string; name: string };

export type VisaAliasesFile = {
  aliases: Array<{ companySlug: string; dolEmployerNames: string[] }>;
};

function percentile(sorted: number[], p: number): number | null {
  if (!sorted.length) return null;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((p / 100) * (sorted.length - 1))));
  return sorted[idx] ?? null;
}

function topTitlesWithMedian(rows: DolLcaCsvRow[], limit = 5): TitleWageStat[] {
  const byTitle = new Map<string, { count: number; wages: number[] }>();
  for (const row of rows) {
    const t = row.jobTitle.trim();
    if (!t) continue;
    const prev = byTitle.get(t) ?? { count: 0, wages: [] };
    prev.count += 1;
    if (row.wageAnnual != null) prev.wages.push(row.wageAnnual);
    byTitle.set(t, prev);
  }
  return [...byTitle.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, limit)
    .map(([title, v]) => ({
      title,
      count: v.count,
      medianWage: v.wages.length ? percentile([...v.wages].sort((a, b) => a - b), 50) : null,
    }));
}

function topCities(rows: DolLcaCsvRow[], limit = 5) {
  const m = new Map<string, number>();
  for (const row of rows) {
    if (!row.worksiteCity && !row.worksiteState) continue;
    const key = `${row.worksiteCity}|${row.worksiteState}`;
    m.set(key, (m.get(key) ?? 0) + 1);
  }
  return [...m.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => {
      const [city, state] = key.split('|');
      return { city: city ?? '', state: state ?? '', count };
    });
}

function buildFyStats(
  lca: DolLcaCsvRow[],
  permCount: number,
  fiscalYear: string,
): VisaFiscalYearStats | null {
  const certified = lca.filter((r) => r.certifiedH1b && r.fiscalYear === fiscalYear);
  if (!certified.length && !permCount) return null;
  const wages = certified.map((r) => r.wageAnnual).filter((w): w is number => w != null).sort((a, b) => a - b);
  return {
    fiscalYear,
    h1bCertified: certified.length,
    topTitles: topTitlesWithMedian(certified, 5),
    wageMedian: wages.length ? percentile(wages, 50) : null,
    wageMin: wages.length ? wages[0]! : null,
    wageMax: wages.length ? wages[wages.length - 1]! : null,
    topCities: topCities(certified, 5),
    permFilings: permCount,
  };
}

export function buildVisaBundle(input: {
  generatedAt: string;
  sourceUrls: string[];
  latestFiscalYear: string;
  priorFiscalYear: string;
  ingestLog: VisaSponsorsBundle['ingestLog'];
  boardCompanies: BoardCompany[];
  aliases: VisaAliasesFile;
  lcaRows: DolLcaCsvRow[];
  permRows: DolPermCsvRow[];
}): VisaSponsorsBundle {
  const normToSlug = new Map<string, { slug: string; names: Set<string> }>();

  for (const company of input.boardCompanies) {
    const norms = new Set<string>();
    norms.add(normalizeEmployerName(company.name));
    const alias = input.aliases.aliases.find((a) => a.companySlug === company.slug);
    if (alias) {
      for (const n of alias.dolEmployerNames) norms.add(normalizeEmployerName(n));
    }
    for (const norm of norms) {
      if (!norm) continue;
      const prev = normToSlug.get(norm) ?? { slug: company.slug, names: new Set<string>() };
      prev.names.add(company.name);
      if (alias) for (const n of alias.dolEmployerNames) prev.names.add(n);
      normToSlug.set(norm, prev);
    }
  }

  const bySlug = new Map<
    string,
    { lca: DolLcaCsvRow[]; permByFy: Map<string, number>; names: Set<string> }
  >();

  for (const row of input.lcaRows) {
    if (!row.certifiedH1b) continue;
    const hit = normToSlug.get(row.employerNorm);
    if (!hit) continue;
    const bucket = bySlug.get(hit.slug) ?? {
      lca: [] as DolLcaCsvRow[],
      permByFy: new Map<string, number>(),
      names: new Set(hit.names),
    };
    bucket.lca.push(row);
    bucket.names.add(row.employerName);
    bySlug.set(hit.slug, bucket);
  }

  for (const row of input.permRows) {
    const hit = normToSlug.get(row.employerNorm);
    if (!hit) continue;
    const bucket = bySlug.get(hit.slug) ?? {
      lca: [] as DolLcaCsvRow[],
      permByFy: new Map<string, number>(),
      names: new Set(hit.names),
    };
    bucket.permByFy.set(row.fiscalYear, (bucket.permByFy.get(row.fiscalYear) ?? 0) + 1);
    bucket.names.add(row.employerName);
    bySlug.set(hit.slug, bucket);
  }

  const companies: VisaCompanyRecord[] = input.boardCompanies.map((c) => {
    const bucket = bySlug.get(c.slug);
    if (!bucket) {
      return {
        companySlug: c.slug,
        companyName: c.name,
        dolMatched: false,
        matchedEmployerNames: [],
        fiscalYears: [],
        latestFy: null,
        priorFy: null,
      };
    }
    const latest = buildFyStats(
      bucket.lca,
      bucket.permByFy.get(input.latestFiscalYear) ?? 0,
      input.latestFiscalYear,
    );
    const prior = buildFyStats(
      bucket.lca,
      bucket.permByFy.get(input.priorFiscalYear) ?? 0,
      input.priorFiscalYear,
    );
    const fiscalYears = [latest, prior].filter((x): x is VisaFiscalYearStats => x != null);
    return {
      companySlug: c.slug,
      companyName: c.name,
      dolMatched: true,
      matchedEmployerNames: [...bucket.names],
      fiscalYears,
      latestFy: latest,
      priorFy: prior,
    };
  });

  return {
    schemaVersion: 2,
    generatedAt: input.generatedAt,
    sourceUrls: input.sourceUrls,
    latestFiscalYear: input.latestFiscalYear,
    priorFiscalYear: input.priorFiscalYear,
    ingestLog: input.ingestLog,
    companies,
  };
}

export function countMatchedCompaniesWithFilings(bundle: VisaSponsorsBundle): number {
  return bundle.companies.filter((c) => c.dolMatched && (c.latestFy?.h1bCertified ?? 0) > 0).length;
}