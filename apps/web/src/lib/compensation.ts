export const COMPENSATION_CURRENCIES = [
  { code: 'USD', label: 'US Dollar (USD)', symbol: '$', locale: 'en-US' },
  { code: 'GBP', label: 'British Pound (GBP)', symbol: '£', locale: 'en-GB' },
  { code: 'EUR', label: 'Euro (EUR)', symbol: '€', locale: 'de-DE' },
  { code: 'CAD', label: 'Canadian Dollar (CAD)', symbol: 'CA$', locale: 'en-CA' },
  { code: 'AUD', label: 'Australian Dollar (AUD)', symbol: 'A$', locale: 'en-AU' },
  { code: 'CHF', label: 'Swiss Franc (CHF)', symbol: 'CHF ', locale: 'de-CH' },
] as const;

export type CompensationCurrencyCode = (typeof COMPENSATION_CURRENCIES)[number]['code'];

const CURRENCY_CODES = new Set<string>(COMPENSATION_CURRENCIES.map((c) => c.code));

export function isCompensationCurrencyCode(value: string): value is CompensationCurrencyCode {
  return CURRENCY_CODES.has(value);
}

export function defaultCurrencyForCountry(country: string | null | undefined): CompensationCurrencyCode {
  const c = country?.trim().toLowerCase() ?? '';
  if (c === 'united kingdom' || c === 'uk') return 'GBP';
  if (c === 'switzerland') return 'CHF';
  if (c === 'canada') return 'CAD';
  if (c === 'australia') return 'AUD';
  if (
    c === 'germany' ||
    c === 'france' ||
    c === 'ireland' ||
    c === 'netherlands' ||
    c === 'europe'
  ) {
    return 'EUR';
  }
  return 'USD';
}

function currencyMeta(code: string) {
  return COMPENSATION_CURRENCIES.find((c) => c.code === code) ?? COMPENSATION_CURRENCIES[0];
}

function formatInteger(n: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);
}

function parsePlainNumber(part: string): number | null {
  const trimmed = part.trim().toLowerCase().replace(/,/g, '');
  const plain = trimmed.match(/^(\d+(?:\.\d+)?)$/);
  if (!plain) return null;
  return Math.round(Number(plain[1]));
}

/** Format one numeric token (`140k`, `140000`, `140,000`) with the chosen currency symbol. */
function formatAmountToken(part: string, code: string): string | null {
  const trimmed = part.trim().toLowerCase().replace(/,/g, '');
  if (!trimmed || /[$£€¥]/.test(trimmed)) return null;

  const { symbol, locale } = currencyMeta(code);
  const k = trimmed.match(/^(\d+(?:\.\d+)?)k$/);
  if (k) return `${symbol}${k[1]}k`;

  const n = parsePlainNumber(trimmed);
  if (n != null) return `${symbol}${formatInteger(n, locale)}`;

  return null;
}

function startsWithCurrencyMarker(text: string): boolean {
  const t = text.trimStart();
  if (/^[$£€¥]/.test(t)) return true;
  if (/^(USD|EUR|GBP|CAD|AUD|CHF)\b/i.test(t)) return true;
  if (/^(CA\$|A\$)/.test(t)) return true;
  return false;
}

function joinSuffix(core: string, suffix: string): string {
  const tail = suffix.trim();
  if (!tail) return core;
  return `${core} ${tail}`;
}

/** Human-readable pay for cards and job pages. Fixes legacy bare ranges like `120000-150000`. */
export function formatCompensationDisplay(
  text: string | null | undefined,
  options?: { country?: string | null; currencyCode?: CompensationCurrencyCode | string | null },
): string | null {
  if (!text?.trim()) return null;
  const raw = text.trim();

  // Buyer already included a symbol (e.g. $140,000) — never add another.
  if (startsWithCurrencyMarker(raw)) return raw;

  const code = (options?.currencyCode && isCompensationCurrencyCode(options.currencyCode)
    ? options.currencyCode
    : defaultCurrencyForCountry(options?.country)) as CompensationCurrencyCode;

  const range = raw.match(/^(\d[\d,k.]*)\s*[-–—]\s*(\d[\d,k.]*)(\s+.*)?$/i);
  if (range) {
    const low = formatAmountToken(range[1], code);
    const high = formatAmountToken(range[2], code);
    if (low && high) {
      const core = low === high ? low : `${low}–${high}`;
      return joinSuffix(core, range[3] ?? '');
    }
  }

  const lead = raw.match(/^(\d[\d,k.]*)(\s+.*)?$/i);
  if (lead) {
    const formatted = formatAmountToken(lead[1], code);
    if (formatted) return joinSuffix(formatted, lead[2] ?? '');
  }

  return raw;
}

/** Normalize buyer input before storing on PaidListing / Job. */
export function normalizeCompensationForStorage(
  raw: string,
  currencyCode: CompensationCurrencyCode,
): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const display = formatCompensationDisplay(trimmed, { currencyCode });
  return display ?? trimmed;
}