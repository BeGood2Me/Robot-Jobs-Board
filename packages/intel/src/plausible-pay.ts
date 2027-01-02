import type { PayCurrency } from './currency';

const ANNUAL_FLOOR: Record<PayCurrency, number> = {
  USD: 12_000,
  GBP: 10_000,
  EUR: 10_000,
  CHF: 12_000,
  CAD: 12_000,
  AUD: 12_000,
};

const ANNUAL_CEILING = 1_500_000;

export function isPlausibleAnnualAmount(amount: number, currency: PayCurrency): boolean {
  if (!Number.isFinite(amount) || amount <= 0) return false;
  return amount >= ANNUAL_FLOOR[currency] && amount <= ANNUAL_CEILING;
}

export function isPlausibleAnnualRange(
  min: number | null,
  max: number | null,
  currency: PayCurrency,
): boolean {
  const values = [min, max].filter((v): v is number => v != null);
  if (!values.length) return false;
  for (const v of values) {
    if (!isPlausibleAnnualAmount(v, currency)) return false;
  }
  if (min != null && max != null && max < min) return false;
  if (min != null && max != null && max / min > 8) return false;
  return true;
}

/** Reject year-like integers in salary position (2024, 2025). */
export function looksLikeCalendarYear(n: number): boolean {
  return n >= 1990 && n <= 2038 && n % 1 === 0;
}

export function hasPayContext(snippet: string): boolean {
  if (/\/\s*year|per\s+year/i.test(snippet)) return true;
  return /\b(?:salary|compensation|pay(?:\s+range)?|gehalt|vergütung|verguetung|brutto|jahresgehalt|jahres|annual|annually|eur|gbp|usd|chf|cad|aud|wage|ote)\b/i.test(
    snippet,
  );
}

export function hasExplicitMoneyMarker(snippet: string): boolean {
  return /[$£€]|\b(?:USD|EUR|GBP|CHF|CAD|AUD)\b/i.test(snippet);
}