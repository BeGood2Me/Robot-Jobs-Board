import { defaultCurrencyForCountry, type PayCurrency } from './currency';
import {
  hasExplicitMoneyMarker,
  hasPayContext,
  isPlausibleAnnualRange,
  looksLikeCalendarYear,
} from './plausible-pay';

export type ParsedCompensation = {
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: PayCurrency;
  salaryPeriod: 'annual' | 'hourly' | 'monthly' | 'unknown';
};

function normalizeMoneyNumber(raw: string, opts?: { allowKilo?: boolean }): number | null {
  let cleaned = raw.trim().toLowerCase().replace(/[$£€]/g, '').replace(/'/g, '');
  const isK = opts?.allowKilo !== false && /k$/i.test(cleaned);
  cleaned = cleaned.replace(/k$/i, '').trim();
  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) cleaned = cleaned.replace(/\./g, '');
  else if (/^\d{1,3}(,\d{3})+$/.test(cleaned)) cleaned = cleaned.replace(/,/g, '');
  else cleaned = cleaned.replace(/,/g, '');
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return null;
  const value = isK ? parsed * 1000 : parsed;
  if (looksLikeCalendarYear(value)) return null;
  return value;
}

function detectCurrency(lower: string, text: string, country?: string | null): PayCurrency {
  if (lower.includes('chf')) return 'CHF';
  if (lower.includes('gbp') || text.includes('£')) return 'GBP';
  if (lower.includes('eur') || text.includes('€')) return 'EUR';
  if (lower.includes('cad') || /ca\$/i.test(text)) return 'CAD';
  if (lower.includes('aud') || /a\$/i.test(text)) return 'AUD';
  if (lower.includes('usd') || text.includes('$')) return 'USD';
  return defaultCurrencyForCountry(country);
}

function detectUnitText(lower: string): 'annual' | 'hourly' | 'monthly' | 'unknown' {
  if (/\/\s*hour|per hour|hourly|\bhr\b|\/\s*h\b/i.test(lower)) return 'hourly';
  if (/\/\s*month|per month|monthly|\bmonat/i.test(lower)) return 'monthly';
  if (/\bweek(ly)?\b/.test(lower)) return 'unknown';
  return 'annual';
}

function windowAround(text: string, index: number, radius = 100): string {
  return text.slice(Math.max(0, index - radius), Math.min(text.length, index + radius));
}

const MONEY_TOKEN = String.raw`[$£€]?\s*\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d+)?\s*k?`;

function acceptAnnual(
  currency: PayCurrency,
  period: 'annual' | 'hourly' | 'monthly' | 'unknown',
  min: number | null,
  max: number | null,
  snippet: string,
  inferredCurrencyOnly: boolean,
): boolean {
  if (period === 'hourly' || period === 'monthly') return false;
  if (!isPlausibleAnnualRange(min, max, currency)) return false;
  if (!hasPayContext(snippet)) return false;
  if (inferredCurrencyOnly && !hasExplicitMoneyMarker(snippet)) return false;
  return true;
}

function fromSchema(
  currency: PayCurrency,
  unitText: 'annual' | 'hourly' | 'monthly' | 'unknown',
  min: number,
  max: number,
): ParsedCompensation {
  return {
    salaryMin: min,
    salaryMax: max,
    salaryCurrency: currency,
    salaryPeriod: unitText === 'unknown' ? 'annual' : unitText,
  };
}

export function parseCompensationText(
  text: string | null | undefined,
  country?: string | null,
): ParsedCompensation | null {
  if (!text?.trim()) return null;

  const raw = text.trim();
  const lower = raw.toLowerCase();
  const unitText = detectUnitText(lower);

  const salaryLabelRange = raw.match(
    new RegExp(
      `salary\\s+(${MONEY_TOKEN})\\s*(?:-|–|—|to)\\s*(${MONEY_TOKEN})\\s*(?:/\\s*)?(hour|hr|hourly|year|annual|annually|jahr)?`,
      'i',
    ),
  );
  if (salaryLabelRange) {
    const snippet = windowAround(raw, salaryLabelRange.index ?? 0);
    const currency = detectCurrency(snippet.toLowerCase(), snippet, country);
    const low = normalizeMoneyNumber(salaryLabelRange[1] ?? '');
    const high = normalizeMoneyNumber(salaryLabelRange[2] ?? '');
    const unitHint = salaryLabelRange[3]?.toLowerCase() ?? lower;
    const period = /hour|hr/.test(unitHint) ? 'hourly' : detectUnitText(unitHint);
    const inferredOnly = !hasExplicitMoneyMarker(snippet);
    if (
      low != null &&
      high != null &&
      acceptAnnual(currency, period, low, high, snippet, inferredOnly)
    ) {
      return fromSchema(currency, period, Math.min(low, high), Math.max(low, high));
    }
  }

  const rangeRe = new RegExp(`(${MONEY_TOKEN})\\s*(?:-|–|—|to)\\s*(${MONEY_TOKEN})`, 'gi');
  let rangeMatch: RegExpExecArray | null;
  while ((rangeMatch = rangeRe.exec(raw))) {
    const snippet = windowAround(raw, rangeMatch.index);
    const currency = detectCurrency(snippet.toLowerCase(), snippet, country);
    const low = normalizeMoneyNumber(rangeMatch[1] ?? '');
    const high = normalizeMoneyNumber(rangeMatch[2] ?? '');
    const inferredOnly = !hasExplicitMoneyMarker(snippet);
    if (low != null && high != null && acceptAnnual(currency, unitText, low, high, snippet, inferredOnly)) {
      return fromSchema(currency, unitText, Math.min(low, high), Math.max(low, high));
    }
  }

  const bareRange = lower.match(/^(\d[\d,k.\s]*)\s*[-–—]\s*(\d[\d,k.\s]*)$/i);
  if (bareRange) {
    const currency = defaultCurrencyForCountry(country);
    const low = normalizeMoneyNumber(bareRange[1]!.replace(/\s/g, ''));
    const high = normalizeMoneyNumber(bareRange[2]!.replace(/\s/g, ''));
    if (
      low != null &&
      high != null &&
      acceptAnnual(currency, unitText, low, high, raw, !hasExplicitMoneyMarker(raw))
    ) {
      return fromSchema(currency, unitText, Math.min(low, high), Math.max(low, high));
    }
  }

  const singleRe = new RegExp(`(${MONEY_TOKEN})`, 'gi');
  let singleMatch: RegExpExecArray | null;
  while ((singleMatch = singleRe.exec(raw))) {
    const snippet = windowAround(raw, singleMatch.index);
    const currency = detectCurrency(snippet.toLowerCase(), snippet, country);
    const value = normalizeMoneyNumber(singleMatch[1] ?? '');
    const inferredOnly = !hasExplicitMoneyMarker(snippet);
    if (value == null) continue;
    if (
      unitText !== 'hourly' &&
      unitText !== 'monthly' &&
      isPlausibleAnnualRange(value, value, currency) &&
      hasPayContext(snippet) &&
      (!inferredOnly || value >= 20_000)
    ) {
      return fromSchema(currency, unitText, value, value);
    }
  }

  return null;
}

export function parseCompensationForJob(input: {
  compensationText: string | null | undefined;
  descriptionPlain?: string | null;
  country?: string | null;
}): ParsedCompensation | null {
  const fromComp = parseCompensationText(input.compensationText, input.country);
  if (fromComp) return fromComp;
  const plain = (input.descriptionPlain ?? '').slice(0, 4000);
  return parseCompensationText(plain, input.country);
}