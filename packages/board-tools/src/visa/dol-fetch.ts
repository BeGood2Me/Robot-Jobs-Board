import { mkdir } from 'node:fs/promises';
import { basename, resolve } from 'node:path';

const DOL_MEDIA_BASE = 'https://www.dol.gov/media';
const PERFORMANCE_URL = 'https://www.dol.gov/agencies/eta/foreign-labor/performance';

const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept:
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/octet-stream,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  Referer: PERFORMANCE_URL,
};

export type DolWorkbookKind = 'lca' | 'perm';

export function federalFiscalYearForDate(d = new Date()): number {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  return m >= 9 ? y + 1 : y;
}

export function dolWorkbookFileName(kind: DolWorkbookKind, fy: number, quarter: number): string {
  const prefix = kind === 'lca' ? 'LCA' : 'PERM';
  return `${prefix}_Disclosure_Data_FY${fy}_Q${quarter}.xlsx`;
}

export function dolWorkbookUrl(kind: DolWorkbookKind, fy: number, quarter: number): string {
  return `${DOL_MEDIA_BASE}/${dolWorkbookFileName(kind, fy, quarter)}`;
}

/** Newest-first URL candidates (LCA then PERM paired by FY/Q). */
export function dolDownloadCandidates(d = new Date()): Array<{ kind: DolWorkbookKind; fy: number; quarter: number; url: string }> {
  const fyNow = federalFiscalYearForDate(d);
  const out: Array<{ kind: DolWorkbookKind; fy: number; quarter: number; url: string }> = [];
  for (const fyDelta of [0, 1]) {
    const fy = fyNow - fyDelta;
    for (let quarter = 4; quarter >= 1; quarter -= 1) {
      for (const kind of ['lca', 'perm'] as const) {
        out.push({ kind, fy, quarter, url: dolWorkbookUrl(kind, fy, quarter) });
      }
    }
  }
  return out;
}

export function extractDolMediaLinks(html: string): string[] {
  const urls = new Set<string>();
  const re = /https?:\/\/www\.dol\.gov\/media\/[A-Za-z0-9_%-]+\.xlsx/gi;
  for (const m of html.matchAll(re)) urls.add(m[0]!);
  const rel = /\/media\/((?:LCA|PERM)_Disclosure_Data_FY\d{4}_Q\d)\.xlsx/gi;
  for (const m of html.matchAll(rel)) {
    urls.add(`${DOL_MEDIA_BASE}/${m[1]}.xlsx`);
  }
  return [...urls];
}

function scoreWorkbookUrl(url: string): number {
  const m = url.match(/FY(\d{4})_Q(\d)/i);
  if (!m) return 0;
  const fy = Number(m[1]);
  const q = Number(m[2]);
  const isLca = /LCA_Disclosure/i.test(url);
  return fy * 10 + q + (isLca ? 0.5 : 0);
}

export function pickNewestWorkbookUrls(links: string[]): { lca: string | null; perm: string | null } {
  let lca: string | null = null;
  let lcaScore = -1;
  let perm: string | null = null;
  let permScore = -1;
  for (const url of links) {
    const score = scoreWorkbookUrl(url);
    if (score <= 0) continue;
    if (/LCA_Disclosure/i.test(url) && score > lcaScore) {
      lca = url;
      lcaScore = score;
    }
    if (/PERM_Disclosure/i.test(url) && score > permScore) {
      perm = url;
      permScore = score;
    }
  }
  return { lca, perm };
}

async function writeResponseBody(path: string, buf: Buffer): Promise<void> {
  if (bufferLooksLikeHtml(buf)) {
    throw new Error(`${basename(path)}: response was HTML (likely Akamai 403), not an Excel workbook`);
  }
  if (buf.length < 50_000) {
    throw new Error(`${basename(path)}: file too small (${buf.length} bytes)`);
  }
  const { writeFile } = await import('node:fs/promises');
  await writeFile(path, buf);
}

export async function downloadUrlToFile(url: string, destPath: string): Promise<void> {
  const res = await fetch(url, { headers: BROWSER_HEADERS, redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  const ab = await res.arrayBuffer();
  await writeResponseBody(destPath, Buffer.from(ab));
}

export async function fetchPerformancePageLinks(): Promise<string[]> {
  const res = await fetch(PERFORMANCE_URL, {
    headers: { ...BROWSER_HEADERS, Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' },
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Performance page HTTP ${res.status}`);
  }
  const html = await res.text();
  return extractDolMediaLinks(html);
}

export async function downloadWithPlaywright(url: string, destPath: string): Promise<void> {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      userAgent: BROWSER_HEADERS['User-Agent'],
      locale: 'en-US',
    });
    const page = await context.newPage();
    await page.goto(PERFORMANCE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    const response = await page.request.get(url);
    if (!response.ok()) {
      throw new Error(`Playwright HTTP ${response.status()} for ${url}`);
    }
    const buf = Buffer.from(await response.body());
    await writeResponseBody(destPath, buf);
  } finally {
    await browser.close();
  }
}

export async function discoverWorkbooksViaPlaywright(): Promise<{ lca: string | null; perm: string | null }> {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({
      userAgent: BROWSER_HEADERS['User-Agent'],
      locale: 'en-US',
    });
    await page.goto(PERFORMANCE_URL, { waitUntil: 'networkidle', timeout: 180_000 });
    const html = await page.content();
    return pickNewestWorkbookUrls(extractDolMediaLinks(html));
  } finally {
    await browser.close();
  }
}

export type DolFetchResult = {
  lcaPath: string | null;
  permPath: string | null;
  method: 'cached' | 'fetch' | 'playwright' | 'none';
  messages: string[];
};

export async function fetchDolWorkbooks(
  dolDir: string,
  opts: { useBrowser?: boolean; skipIfFresh?: boolean } = {},
): Promise<DolFetchResult> {
  await mkdir(dolDir, { recursive: true });
  const messages: string[] = [];
  const { readdirSync, statSync, existsSync } = await import('node:fs');

  const existingLca = (readdirSync(dolDir) as string[]).filter((n) => /LCA.*Discl.*\.xlsx$/i.test(n) && !/perm/i.test(n));
  if (opts.skipIfFresh && existingLca.length) {
    const newest = existingLca
      .map((n) => ({ n, m: statSync(resolve(dolDir, n)).mtimeMs }))
      .sort((a, b) => b.m - a.m)[0]!;
    const ageDays = (Date.now() - newest.m) / 86_400_000;
    if (ageDays < 45) {
      messages.push(`Skipping download — ${newest.n} is ${Math.round(ageDays)}d old`);
      return {
        lcaPath: resolve(dolDir, newest.n),
        permPath:
          (readdirSync(dolDir) as string[]).find((n) => /PERM.*Discl.*\.xlsx$/i.test(n)) != null
            ? resolve(dolDir, (readdirSync(dolDir) as string[]).find((n) => /PERM.*Discl.*\.xlsx$/i.test(n))!)
            : null,
        method: 'cached',
        messages,
      };
    }
  }

  let lcaUrl: string | null = null;
  let permUrl: string | null = null;

  const tryDiscover = async (): Promise<void> => {
    try {
      const links = await fetchPerformancePageLinks();
      if (links.length) {
        const picked = pickNewestWorkbookUrls(links);
        lcaUrl = picked.lca;
        permUrl = picked.perm;
        messages.push(`Discovered ${links.length} media link(s) on performance page`);
      }
    } catch (e) {
      messages.push(`Performance page scrape failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  await tryDiscover();

  if (!lcaUrl) {
    const candidates = dolDownloadCandidates().filter((c) => c.kind === 'lca');
    for (const c of candidates) {
      try {
        const res = await fetch(c.url, { method: 'HEAD', headers: BROWSER_HEADERS });
        if (res.ok) {
          lcaUrl = c.url;
          messages.push(`HEAD ok for ${c.url}`);
          break;
        }
      } catch {
        /* try next */
      }
    }
    if (!lcaUrl && candidates[0]) {
      lcaUrl = candidates[0].url;
      messages.push(`Falling back to newest candidate ${lcaUrl}`);
    }
  }

  if (!permUrl && lcaUrl) {
    const m = lcaUrl.match(/FY(\d{4})_Q(\d)/i);
    if (m) {
      permUrl = dolWorkbookUrl('perm', Number(m[1]), Number(m[2]));
    }
  }

  if (opts.useBrowser && !lcaUrl) {
    const discovered = await discoverWorkbooksViaPlaywright();
    lcaUrl = discovered.lca;
    permUrl = discovered.perm ?? permUrl;
    messages.push('Used Playwright to discover workbook URLs');
  }

  let method: DolFetchResult['method'] = 'none';
  let lcaPath: string | null = null;
  let permPath: string | null = null;

  const downloadOne = async (url: string, kind: DolWorkbookKind): Promise<string> => {
    const name = basename(url);
    const dest = resolve(dolDir, name);
    const attempts: Array<() => Promise<void>> = [
      () => downloadUrlToFile(url, dest),
      () => downloadWithPlaywright(url, dest),
    ];
    if (!opts.useBrowser) {
      attempts.splice(1, 1);
    }
    let lastErr: unknown;
    for (const attempt of attempts) {
      try {
        await attempt();
        if (existsSync(dest)) {
          messages.push(`Wrote ${name}`);
          return dest;
        }
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
  };

  if (lcaUrl) {
    try {
      lcaPath = await downloadOne(lcaUrl, 'lca');
      method = opts.useBrowser ? 'playwright' : 'fetch';
    } catch (e) {
      messages.push(`LCA download failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  if (permUrl && lcaPath) {
    try {
      permPath = await downloadOne(permUrl, 'perm');
    } catch (e) {
      messages.push(`PERM download optional skip: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  if (!lcaPath && opts.useBrowser !== true) {
    messages.push('Retry with --browser if downloads are blocked (Akamai).');
  }

  return { lcaPath, permPath, method, messages };
}

// Re-export for dol-ingest — bufferLooksLikeHtml is not exported from dol-ingest currently
function bufferLooksLikeHtml(buf: Buffer): boolean {
  const head = buf.subarray(0, 200).toString('utf8').toLowerCase();
  return head.includes('<!doctype') || head.includes('<html');
}