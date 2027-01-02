import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as XLSX from 'xlsx';
import { annualizeDolWage, normalizeEmployerName, parseDolWage } from './normalize';

export const LCA_CSV_COLUMNS = [
  'employer_name',
  'case_status',
  'visa_class',
  'job_title',
  'soc_title',
  'wage_from',
  'wage_to',
  'wage_unit',
  'worksite_city',
  'worksite_state',
  'decision_date',
  'fiscal_year',
] as const;

export type DolLcaCsvRow = {
  employerName: string;
  employerNorm: string;
  caseStatus: string;
  visaClass: string;
  jobTitle: string;
  socTitle: string;
  wageFrom: number | null;
  wageTo: number | null;
  wageAnnual: number | null;
  worksiteCity: string;
  worksiteState: string;
  decisionDate: string;
  fiscalYear: string;
  certifiedH1b: boolean;
};

export type DolPermCsvRow = {
  employerName: string;
  employerNorm: string;
  fiscalYear: string;
};

export type IngestLog = {
  lcaXlsx: string | null;
  lcaXlsxBytes: number | null;
  lcaXlsxLooksLikeHtml: boolean;
  lcaCsv: string | null;
  lcaCsvRows: number;
  permXlsx: string | null;
  permCsv: string | null;
  permCsvRows: number;
  detectedLatestFy: string | null;
  detectedPriorFy: string | null;
  certifiedH1bRows: number;
};

function bufferLooksLikeHtml(buf: Buffer): boolean {
  const head = buf.subarray(0, 200).toString('utf8').toLowerCase();
  return head.includes('<!doctype') || head.includes('<html');
}

export function detectFiscalYearFromFilename(name: string): string | null {
  const m = name.match(/fy\s*(\d{4})/i) ?? name.match(/fiscal\s*year\s*(\d{4})/i);
  return m ? m[1]! : null;
}

function findCol(headers: string[], candidates: string[]): number {
  const lower = headers.map((h) => String(h).toLowerCase().trim().replace(/\s+/g, '_'));
  for (const c of candidates) {
    const key = c.toLowerCase();
    const i = lower.indexOf(key);
    if (i >= 0) return i;
  }
  for (let i = 0; i < lower.length; i++) {
    if (candidates.some((c) => lower[i]!.includes(c.toLowerCase()))) return i;
  }
  return -1;
}

function escapeCsv(val: string): string {
  if (/[",\n]/.test(val)) return `"${val.replace(/"/g, '""')}"`;
  return val;
}

function lcaPythonConverter(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), '../../scripts/lca-xlsx-to-slim-csv.py');
}

export function convertLcaXlsxToCsv(xlsxPath: string, csvPath: string, defaultFy: string): IngestLog['lcaXlsxBytes'] {
  const buf = readFileSync(xlsxPath);
  if (bufferLooksLikeHtml(buf)) {
    throw new Error(
      `${basename(xlsxPath)} looks like an HTML error page (Akamai 403?), not an Excel file. Download manually from dol.gov and replace the file.`,
    );
  }

  const pyScript = lcaPythonConverter();
  const py = spawnSync('python', [pyScript, xlsxPath, csvPath, defaultFy], {
    stdio: 'inherit',
    encoding: 'utf8',
  });
  if (py.status !== 0) {
    throw new Error(
      `LCA xlsx conversion failed (exit ${py.status}). Install Python 3 with openpyxl, or place a pre-built ${basename(csvPath)} in data/dol/.`,
    );
  }
  return buf.length;
}

export function convertPermXlsxToCsv(xlsxPath: string, csvPath: string, defaultFy: string): void {
  const buf = readFileSync(xlsxPath);
  if (bufferLooksLikeHtml(buf)) {
    throw new Error(`${basename(xlsxPath)} is not a valid Excel workbook.`);
  }
  const wb = XLSX.read(buf, { type: 'buffer' });
  const sheet = wb.Sheets[wb.SheetNames[0]!];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  const headers = rows[0] ? Object.keys(rows[0]) : [];
  const iEmployer = findCol(headers, ['employer_name', 'employer']);
  const lines = ['employer_name,fiscal_year'];
  for (const row of rows) {
    const vals = headers.map((h) => row[h]);
    const name = String(iEmployer >= 0 ? vals[iEmployer] : '').trim();
    if (!name) continue;
    lines.push(`${escapeCsv(name)},${defaultFy}`);
  }
  writeFileSync(csvPath, `${lines.join('\n')}\n`);
}

async function countCsvLines(path: string): Promise<number> {
  let n = 0;
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) {
    if (line.trim()) n += 1;
  }
  return Math.max(0, n - 1);
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') inQ = false;
      else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

export function readLcaCsv(csvPath: string): DolLcaCsvRow[] {
  const raw = readFileSync(csvPath, 'utf8');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const out: DolLcaCsvRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]!);
    const [
      employerName,
      caseStatus,
      visaClass,
      jobTitle,
      socTitle,
      wageFromRaw,
      wageToRaw,
      wageUnit,
      worksiteCity,
      worksiteState,
      decisionDate,
      fiscalYear,
    ] = cols;
    const wf = parseDolWage(wageFromRaw);
    const wt = parseDolWage(wageToRaw);
    const base = wf ?? wt;
    const wageAnnual = base != null ? annualizeDolWage(base, wageUnit) : null;
    const status = (caseStatus ?? '').toLowerCase();
    const visa = (visaClass ?? '').toUpperCase();
    const isH1b = visa.includes('H-1B') || visa === 'H1B';
    const certified = status.includes('certified') && !status.includes('withdraw');
    const certifiedH1b = isH1b && certified;
    const title = (jobTitle ?? '').trim() || (socTitle ?? '').trim();
    out.push({
      employerName: employerName ?? '',
      employerNorm: normalizeEmployerName(employerName ?? ''),
      caseStatus: caseStatus ?? '',
      visaClass: visaClass ?? '',
      jobTitle: title,
      socTitle: socTitle ?? '',
      wageFrom: wf,
      wageTo: wt,
      wageAnnual,
      worksiteCity: worksiteCity ?? '',
      worksiteState: worksiteState ?? '',
      decisionDate: decisionDate ?? '',
      fiscalYear: fiscalYear ?? '',
      certifiedH1b,
    });
  }
  return out;
}

export function readPermCsv(csvPath: string): DolPermCsvRow[] {
  const raw = readFileSync(csvPath, 'utf8');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  const out: DolPermCsvRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const [employerName, fiscalYear] = parseCsvLine(lines[i]!);
    if (!employerName) continue;
    out.push({
      employerName,
      employerNorm: normalizeEmployerName(employerName),
      fiscalYear: fiscalYear ?? '',
    });
  }
  return out;
}

export type DolDirFiles = {
  lcaXlsx: string | null;
  lcaCsv: string | null;
  permXlsx: string | null;
  permCsv: string | null;
  latestFy: string;
  priorFy: string;
};

export function resolveDolFiles(dolDir: string): DolDirFiles {
  const names = readdirSync(dolDir) as string[];
  const xlsx = names.filter((n) => /\.xlsx$/i.test(n));
  const lcaXlsxCandidates = xlsx
    .filter((n) => /lca|h-?1b|h1b|disclos|dislclos/i.test(n) && !/perm/i.test(n) && !/appendix|worksites/i.test(n))
    .map((n) => ({
      name: n,
      fy: detectFiscalYearFromFilename(n) ?? '0',
      path: resolve(dolDir, n),
    }))
    .map((x) => {
      const qm = x.name.match(/_q(\d)/i);
      const quarter = qm ? Number(qm[1]) : 0;
      return { ...x, quarter };
    })
    .sort((a, b) => Number(b.fy) - Number(a.fy) || b.quarter - a.quarter || b.name.localeCompare(a.name));
  const lcaXlsx = lcaXlsxCandidates[0]?.path ?? null;
  const latestFy = lcaXlsxCandidates[0]?.fy && lcaXlsxCandidates[0].fy !== '0'
    ? lcaXlsxCandidates[0].fy
    : '2026';
  const priorFy = String(Number(latestFy) - 1);
  const lcaCsv = lcaXlsx ? resolve(dolDir, `lca-fy${latestFy}.csv`) : null;

  const permXlsx =
    xlsx
      .filter((n) => /perm/i.test(n))
      .map((n) => resolve(dolDir, n))[0] ?? null;
  const permCsv = permXlsx ? resolve(dolDir, `perm-fy${latestFy}.csv`) : null;

  return { lcaXlsx, lcaCsv, permXlsx, permCsv, latestFy, priorFy };
}

export async function ingestDolDirectory(dolDir: string): Promise<{
  log: IngestLog;
  lcaRows: DolLcaCsvRow[];
  permRows: DolPermCsvRow[];
}> {
  if (!existsSync(dolDir)) {
    throw new Error(`Missing ${dolDir} — create it and add DOL LCA Disclosure .xlsx from dol.gov`);
  }

  const files = resolveDolFiles(dolDir);
  const log: IngestLog = {
    lcaXlsx: files.lcaXlsx,
    lcaXlsxBytes: null,
    lcaXlsxLooksLikeHtml: false,
    lcaCsv: files.lcaCsv,
    lcaCsvRows: 0,
    permXlsx: files.permXlsx,
    permCsv: files.permCsv,
    permCsvRows: 0,
    detectedLatestFy: files.latestFy,
    detectedPriorFy: files.priorFy,
    certifiedH1bRows: 0,
  };

  if (!files.lcaXlsx || !files.lcaCsv) {
    throw new Error(
      `No LCA .xlsx found in ${dolDir}. Download the newest LCA Disclosure Data workbook from https://www.dol.gov/agencies/eta/foreign-labor/performance`,
    );
  }

  const xlsxMtime = statSync(files.lcaXlsx).mtimeMs;
  const csvStale = !existsSync(files.lcaCsv) || statSync(files.lcaCsv).mtimeMs < xlsxMtime;
  if (csvStale) {
    log.lcaXlsxBytes = convertLcaXlsxToCsv(files.lcaXlsx, files.lcaCsv, files.latestFy);
    console.log(`Converted LCA xlsx → ${files.lcaCsv}`);
  } else {
    log.lcaXlsxBytes = statSync(files.lcaXlsx).size;
    console.log(`Using cached LCA CSV ${files.lcaCsv}`);
  }

  if (files.permXlsx && files.permCsv) {
    const permStale = !existsSync(files.permCsv) || statSync(files.permCsv).mtimeMs < statSync(files.permXlsx).mtimeMs;
    if (permStale) {
      convertPermXlsxToCsv(files.permXlsx, files.permCsv, files.latestFy);
      console.log(`Converted PERM xlsx → ${files.permCsv}`);
    }
  }

  log.lcaCsvRows = await countCsvLines(files.lcaCsv);
  const lcaRows = readLcaCsv(files.lcaCsv);
  log.certifiedH1bRows = lcaRows.filter((r) => r.certifiedH1b).length;

  let permRows: DolPermCsvRow[] = [];
  if (files.permCsv && existsSync(files.permCsv)) {
    log.permCsvRows = await countCsvLines(files.permCsv);
    permRows = readPermCsv(files.permCsv);
  }

  console.log(
    JSON.stringify(
      {
        event: 'dol.ingest',
        lcaXlsx: files.lcaXlsx ? basename(files.lcaXlsx) : null,
        lcaXlsxBytes: log.lcaXlsxBytes,
        lcaCsvRows: log.lcaCsvRows,
        certifiedH1bRows: log.certifiedH1bRows,
        permCsvRows: log.permCsvRows,
        latestFy: files.latestFy,
      },
      null,
      2,
    ),
  );

  if (log.lcaCsvRows < 1000 || log.certifiedH1bRows < 100) {
    throw new Error(
      `LCA CSV suspiciously small (${log.lcaCsvRows} rows, ${log.certifiedH1bRows} certified H-1B). Check that ${files.lcaXlsx} is a real DOL workbook.`,
    );
  }

  return { log, lcaRows, permRows };
}