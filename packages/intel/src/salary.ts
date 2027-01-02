export type ParsedSalary = {
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  salaryPeriod: 'annual' | 'monthly' | 'hourly' | 'unknown';
};

const PAY_CONTEXT =
  /\b(?:salary|compensation|pay(?:\s+range)?|base(?:\s+pay|\s+salary)?|wage|ote|total\s+comp(?:ensation)?|annual(?:ly)?|per\s+year|hourly|per\s+hour)\b/i;

const RANGE =
  /(?:(\$|€|£|USD|EUR|GBP|CAD|AUD|CHF|JPY|BRL|MXN)\s*)?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k)?\s*(?:–|-|—|to)\s*(?:(\$|€|£|USD|EUR|GBP|CAD|AUD|CHF|JPY|BRL|MXN)\s*)?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k)?/gi;

const SINGLE = /(?:(\$|€|£|USD|EUR|GBP|CAD|AUD|CHF|JPY|BRL|MXN)\s*)(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k)?/gi;

function parseAmount(raw: string, kilo: boolean): number | null {
  const n = Number.parseFloat(raw.replace(/,/g, ''));
  if (!Number.isFinite(n)) return null;
  return kilo ? n * 1000 : n;
}

function detectCurrency(text: string, token?: string | null): string | null {
  const t = (token ?? text).toUpperCase();
  if (t.includes('$') || /\bUSD\b/.test(t)) return 'USD';
  if (t.includes('€') || /\bEUR\b/.test(t)) return 'EUR';
  if (t.includes('£') || /\bGBP\b/.test(t)) return 'GBP';
  if (/\bCAD\b/.test(t)) return 'CAD';
  if (/\bAUD\b/.test(t)) return 'AUD';
  if (/\bCHF\b/.test(t)) return 'CHF';
  if (/\bJPY\b/.test(t) || t.includes('¥')) return 'JPY';
  if (/\bBRL\b/.test(t) || /R\$/.test(text)) return 'BRL';
  if (/\bMXN\b/.test(t)) return 'MXN';
  return null;
}

function detectPeriod(text: string): ParsedSalary['salaryPeriod'] {
  const t = text.toLowerCase();
  if (/\/\s*hour|per hour|hourly|\bhr\b/.test(t)) return 'hourly';
  if (/\/\s*month|per month|monthly/.test(t)) return 'monthly';
  if (/\/\s*year|annually|annual|per year|yearly|\bsalary\b|\bbase\b/.test(t)) return 'annual';
  return 'unknown';
}

function looksLikeYear(n: number): boolean {
  return n >= 1990 && n <= 2035;
}

function plausible(min: number | null, max: number | null, period: ParsedSalary['salaryPeriod']): boolean {
  const values = [min, max].filter((v): v is number => v != null);
  if (!values.length) return false;
  for (const v of values) {
    if (looksLikeYear(v) && period !== 'hourly') return false;
    if (period === 'hourly') {
      if (v < 8 || v > 400) return false;
    } else if (period === 'monthly') {
      if (v < 400 || v > 80_000) return false;
    } else {
      if (v < 12_000 || v > 1_200_000) return false;
    }
  }
  if (min != null && max != null && max < min) return false;
  if (min != null && max != null && max / min > 8) return false;
  return true;
}

function windowAround(text: string, index: number, radius = 90): string {
  return text.slice(Math.max(0, index - radius), Math.min(text.length, index + radius));
}

export function decodePayText(input: string): string {
  return input
    .replace(/&mdash;|&#8212;|&#x2014;/gi, '—')
    .replace(/&ndash;|&#8211;|&#x2013;/gi, '–')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&');
}

function hasPaySignal(snippet: string, currency: string | null, period: ParsedSalary['salaryPeriod']): boolean {
  if (currency) return true;
  if (period !== 'unknown') return true;
  return PAY_CONTEXT.test(snippet);
}

export function parseSalaryFromText(input: string | null | undefined): ParsedSalary | null {
  const text = decodePayText(input ?? '').trim();
  if (!text || text.length < 4) return null;

  RANGE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = RANGE.exec(text))) {
    const snippet = windowAround(text, match.index);
    const salaryMin = parseAmount(match[2] ?? '', Boolean(match[3]));
    const salaryMax = parseAmount(match[6] ?? '', Boolean(match[7]));
    const currency = detectCurrency(snippet, match[1] ?? match[5]);
    const period = detectPeriod(snippet);
    if (!hasPaySignal(snippet, currency, period)) continue;
    if (!plausible(salaryMin, salaryMax, period === 'unknown' ? 'annual' : period)) continue;
    return {
      salaryMin,
      salaryMax,
      salaryCurrency: currency,
      salaryPeriod: period === 'unknown' ? 'annual' : period,
    };
  }

  SINGLE.lastIndex = 0;
  while ((match = SINGLE.exec(text))) {
    const snippet = windowAround(text, match.index);
    const amount = parseAmount(match[2] ?? '', Boolean(match[3]));
    const currency = detectCurrency(snippet, match[1]);
    const period = detectPeriod(snippet);
    if (!hasPaySignal(snippet, currency, period)) continue;
    if (!plausible(amount, amount, period === 'unknown' ? 'annual' : period)) continue;
    return {
      salaryMin: amount,
      salaryMax: amount,
      salaryCurrency: currency,
      salaryPeriod: period === 'unknown' ? 'annual' : period,
    };
  }

  return null;
}

export function isPublishablePaySample(n: number, min = 5): boolean {
  return n >= min;
}

export function percentile(sorted: number[], p: number): number | null {
  if (!sorted.length) return null;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))));
  return sorted[idx] ?? null;
}

export function summarizePay(values: number[]): {
  n: number;
  p25: number | null;
  median: number | null;
  p75: number | null;
  publishable: boolean;
} {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const publishable = isPublishablePaySample(n);
  return {
    n,
    p25: publishable ? percentile(sorted, 25) : null,
    median: publishable ? percentile(sorted, 50) : null,
    p75: publishable ? percentile(sorted, 75) : null,
    publishable,
  };
}