import {
  MIN_PAY_SAMPLE,
  type PayCurrency,
  type PaySlice,
  isPlausibleAnnualAmount,
} from '@robot-jobs-board/intel';

const CURRENCY_LOCALE: Record<PayCurrency, string> = {
  USD: 'en-US',
  GBP: 'en-GB',
  EUR: 'de-DE',
  CAD: 'en-CA',
  AUD: 'en-AU',
  CHF: 'de-CH',
};

export type TypicalPayKind = 'median' | 'small_sample' | 'not_listed' | 'unavailable';

export type TypicalPayPresentation = {
  kind: TypicalPayKind;
  /** Main label (dollar amount or short explanation). */
  primary: string;
  /** Compact context beside amount in tables (e.g. disclosure ratio). */
  secondary?: string;
  /** Extra context for tooltips / KPI subtitles. */
  detail?: string;
};

const ACRONYMS = new Set(['ai', 'ml', 'slam', 'ros', 'cad', 'gpu', 'cpu']);

export function labelCategory(slug: string): string {
  return slug
    .split('-')
    .map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

export function pct(part: number, total: number): string {
  if (!total) return '0%';
  return `${Math.round((part / total) * 100)}%`;
}

export function formatPay(value: number | null | undefined): string {
  if (value == null) return '—';
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

export function formatPayLocalized(value: number | null | undefined, currency: PayCurrency | string | null): string {
  if (value == null) return '—';
  const code = (currency ?? 'USD').toUpperCase() as PayCurrency;
  const locale = CURRENCY_LOCALE[code] ?? 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function basedOnJobs(n: number): string {
  return `Based on ${n.toLocaleString('en-US')} listing${n === 1 ? '' : 's'} with salary text`;
}

/** Short ratio for tables: "335 of 1,660 list pay". */
export function listedPayDisclosure(n: number, openings: number): string {
  if (!openings) return `${n.toLocaleString('en-US')} list pay`;
  return `${n.toLocaleString('en-US')} of ${openings.toLocaleString('en-US')} list pay`;
}

export function typicalPayPresentation(
  slice: Pick<PaySlice, 'publishable' | 'median' | 'n'> & { currency?: PaySlice['currency'] } | null | undefined,
  opts?: { openings?: number },
): TypicalPayPresentation {
  const openings = opts?.openings;
  if (slice?.publishable && slice.median != null) {
    const currency = (slice.currency ?? 'USD') as PayCurrency;
    if (!isPlausibleAnnualAmount(slice.median, currency)) {
      return {
        kind: 'small_sample',
        primary: 'Too few salaries listed',
        detail: 'Parsed salaries in this group did not pass full-year sanity checks, so Median pay is hidden.',
      };
    }
    const disclosure =
      openings != null && openings > 0 ? listedPayDisclosure(slice.n, openings) : basedOnJobs(slice.n);
    return {
      kind: 'median',
      primary: formatPayLocalized(slice.median, currency),
      secondary: openings != null && openings > 0 ? disclosure : undefined,
      detail: `Median pay · ${disclosure} · ${currency} per year parsed from job posts (not a market survey).`,
    };
  }
  const n = slice?.n ?? 0;
  if (n > 0) {
    const disclosure =
      openings != null && openings > 0 ? listedPayDisclosure(n, openings) : `${n} list pay`;
    return {
      kind: 'small_sample',
      primary: 'Too few salaries listed',
      secondary: disclosure,
      detail: `Only ${n} post${n === 1 ? '' : 's'} include parseable USD annual pay (need at least ${MIN_PAY_SAMPLE}). Intern and entry-level posts rarely list salary bands.`,
    };
  }
  if (openings != null && openings > 0) {
    return {
      kind: 'not_listed',
      primary: 'No salary shown',
      secondary: listedPayDisclosure(0, openings),
      detail:
        'None of these posts include annual pay we can parse (hourly-only, equity-only, or vague wording). Median pay only reflects disclosed annual amounts.',
    };
  }
  return { kind: 'unavailable', primary: 'No data' };
}

/** Dollar median only — for titles/metadata; null when gated. */
export function medianPayLabel(
  slice: Pick<PaySlice, 'publishable' | 'median' | 'n'> & { currency?: PaySlice['currency'] } | null | undefined,
): string | null {
  if (slice?.publishable && slice.median != null) {
    return formatPayLocalized(slice.median, slice.currency ?? 'USD');
  }
  return null;
}

/** @deprecated Prefer TypicalPayInline / typicalPayPresentation for UI */
export function payOrGate(slice: Pick<PaySlice, 'publishable' | 'median' | 'n'> | null | undefined): string {
  return typicalPayPresentation(slice).primary;
}

export function payBand(slice: Pick<PaySlice, 'publishable' | 'p25' | 'p75' | 'n' | 'currency'> | null | undefined): string {
  if (slice?.publishable && slice.p25 != null && slice.p75 != null) {
    const currency = slice.currency ?? 'USD';
    return `${formatPayLocalized(slice.p25, currency)} – ${formatPayLocalized(slice.p75, currency)}`;
  }
  if ((slice?.n ?? 0) > 0) return 'Too few salaries to show a range';
  return 'No salary shown';
}

export function medianPaySubtext(
  slice: Pick<PaySlice, 'publishable' | 'median' | 'n'> & { currency?: PaySlice['currency'] } | null | undefined,
  opts?: { fallback?: string; openings?: number },
): string | undefined {
  const p = typicalPayPresentation(slice, { openings: opts?.openings });
  if (p.kind === 'median') return p.detail;
  return p.detail ?? opts?.fallback;
}

/** @deprecated Use medianPaySubtext */
export function typicalPaySubtext(
  slice: Pick<PaySlice, 'publishable' | 'median' | 'n'> | null | undefined,
  fallback?: string,
): string | undefined {
  return medianPaySubtext(slice, { fallback });
}

export function vsMarketLabel(
  delta: number | null | undefined,
  currency: PayCurrency | null | undefined = 'USD',
): string {
  if (delta == null) return '—';
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
  return `${sign}${formatPayLocalized(Math.abs(delta), currency ?? 'USD')}`;
}

export function labelLevel(level: string): string {
  if (!level || level === 'unknown' || level === 'Unspecified') return 'Unspecified';
  return level.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export const payListedShort = 'Median of disclosed annual pay · not a market survey';

export const medianPayFootnote =
  'Median pay is the middle value among job posts in each group that list parseable full-year salary text. It does not include roles without pay in the ad, and it is not adjusted for cost of living or total compensation.';