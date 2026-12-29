import zipcodes from 'zipcodes';
import { defaultCurrencyForCountry, type CompensationCurrencyCode } from './compensation';

export type SchemaBaseSalary =
  | {
      currency: string;
      value: number;
      unitText: string;
      minValue?: undefined;
      maxValue?: undefined;
    }
  | {
      currency: string;
      unitText: string;
      minValue: number;
      maxValue: number;
      value?: undefined;
    };

function normalizeMoneyNumber(raw: string): number | null {
  let cleaned = raw.trim().toLowerCase().replace(/'/g, '');
  const isK = /k$/i.test(cleaned);
  cleaned = cleaned.replace(/k$/i, '').trim();
  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) cleaned = cleaned.replace(/\./g, '');
  else if (/^\d{1,3}(,\d{3})+$/.test(cleaned)) cleaned = cleaned.replace(/,/g, '');
  else cleaned = cleaned.replace(/,/g, '');
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return null;
  return isK ? parsed * 1000 : parsed;
}

function detectCurrency(lower: string, text: string, country?: string | null): string {
  if (lower.includes('chf')) return 'CHF';
  if (lower.includes('gbp') || text.includes('£')) return 'GBP';
  if (lower.includes('eur') || text.includes('€')) return 'EUR';
  if (lower.includes('cad') || /ca\$/i.test(text)) return 'CAD';
  if (lower.includes('aud') || /a\$/i.test(text)) return 'AUD';
  if (lower.includes('usd') || text.includes('$')) return 'USD';
  return defaultCurrencyForCountry(country);
}

function detectUnitText(lower: string): string {
  if (/(hour|hr|hourly)\b/.test(lower)) return 'HOUR';
  if (/(month|mo|monthly)\b/.test(lower)) return 'MONTH';
  if (/\bweek(ly)?\b/.test(lower)) return 'WEEK';
  return 'YEAR';
}

const MONEY_TOKEN = String.raw`[$£€]?\s*\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d+)?\s*k?`;

function parseSalaryFromText(
  text: string | null | undefined,
  country?: string | null,
): SchemaBaseSalary | null {
  if (!text?.trim()) return null;

  const raw = text.trim();
  const lower = raw.toLowerCase();
  const currency = detectCurrency(lower, raw, country);
  const unitText = detectUnitText(lower);

  const salaryLabelRange = raw.match(
    new RegExp(`salary\\s+(${MONEY_TOKEN})\\s*(?:-|–|—|to)\\s*(${MONEY_TOKEN})\\s*(?:/\\s*)?(hour|hr|hourly|year|annual|annually)?`, 'i'),
  );
  if (salaryLabelRange) {
    const low = normalizeMoneyNumber(salaryLabelRange[1].replace(/[$£€]/g, ''));
    const high = normalizeMoneyNumber(salaryLabelRange[2].replace(/[$£€]/g, ''));
    const unitHint = salaryLabelRange[3]?.toLowerCase() ?? lower;
    const unitText = /hour|hr/.test(unitHint) ? 'HOUR' : detectUnitText(unitHint);
    if (low != null && high != null && low > 0 && high > 0) {
      return {
        currency,
        unitText,
        minValue: Math.min(low, high),
        maxValue: Math.max(low, high),
      };
    }
  }

  const rangeMatch = raw.match(
    new RegExp(`(${MONEY_TOKEN})\\s*(?:-|–|—|to)\\s*(${MONEY_TOKEN})`, 'i'),
  );
  if (rangeMatch) {
    const low = normalizeMoneyNumber(rangeMatch[1].replace(/[$£€]/g, ''));
    const high = normalizeMoneyNumber(rangeMatch[2].replace(/[$£€]/g, ''));
    if (low != null && high != null && low > 0 && high > 0) {
      return {
        currency,
        unitText,
        minValue: Math.min(low, high),
        maxValue: Math.max(low, high),
      };
    }
  }

  const bareRange = lower.match(/^(\d[\d,k.]*)\s*[-–—]\s*(\d[\d,k.]*)$/i);
  if (bareRange) {
    const low = normalizeMoneyNumber(bareRange[1]);
    const high = normalizeMoneyNumber(bareRange[2]);
    if (low != null && high != null && low > 0) {
      return {
        currency: defaultCurrencyForCountry(country) as CompensationCurrencyCode,
        unitText,
        minValue: Math.min(low, high),
        maxValue: Math.max(low, high),
      };
    }
  }

  const singleMatch = raw.match(new RegExp(`(${MONEY_TOKEN})`, 'i'));
  if (singleMatch) {
    const value = normalizeMoneyNumber(singleMatch[1].replace(/[$£€]/g, ''));
    if (value != null && value > 0) {
      return { currency, value, unitText };
    }
  }

  return null;
}

export function parseCompensationBaseSalary(
  compensationText: string | null | undefined,
  options?: {
    country?: string | null;
    descriptionPlain?: string | null;
    descriptionHtml?: string | null;
  },
): SchemaBaseSalary | null {
  const fromComp = parseSalaryFromText(compensationText, options?.country);
  if (fromComp) return fromComp;

  const plain = (options?.descriptionPlain ?? '').slice(0, 4000);
  const fromPlain = parseSalaryFromText(plain, options?.country);
  if (fromPlain) return fromPlain;

  const htmlSnippet = (options?.descriptionHtml ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 2500);
  return parseSalaryFromText(htmlSnippet, options?.country);
}

function normalizeUkPostcode(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toUpperCase();
}

function scanPostalCandidates(text: string, country?: string | null): string | undefined {
  if (!text.trim()) return undefined;
  const countryKey = country?.trim().toLowerCase() ?? '';

  const usMatch = text.match(/\b(\d{5})(?:-\d{4})?\b/);
  if (usMatch?.[1]) return usMatch[1];

  const ukMatch = text.match(/\b([A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})\b/i);
  if (ukMatch?.[1]) return normalizeUkPostcode(ukMatch[1]);

  const caMatch = text.match(/\b([ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTVXY]\s?\d[ABCEGHJ-NPRSTVXY]\d)\b/i);
  if (caMatch?.[1]) return caMatch[1].replace(/\s+/g, ' ').toUpperCase();

  const nlMatch = text.match(/\b(\d{4}\s?[A-Z]{2})\b/i);
  if (nlMatch?.[1]) return nlMatch[1].replace(/\s+/g, ' ').toUpperCase();

  const plMatch = text.match(/\b(\d{2}-\d{3})\b/);
  if (plMatch?.[1]) return plMatch[1];

  const ieMatch = text.match(/\b([A-Z]\d{2}\s?[A-Z0-9]{4})\b/i);
  if (ieMatch?.[1]) return ieMatch[1].replace(/\s+/g, ' ').toUpperCase();

  if (
    countryKey === 'germany' ||
    countryKey === 'france' ||
    countryKey === 'switzerland' ||
    countryKey === 'austria' ||
    !countryKey
  ) {
    const euFive = text.match(/\b(\d{5})\b/);
    if (euFive?.[1] && countryKey !== 'united states' && countryKey !== 'usa') return euFive[1];
  }

  if (countryKey === 'australia' || countryKey === 'new zealand') {
    const auFour = text.match(/\b(\d{4})\b/);
    if (auFour?.[1]) return auFour[1];
  }

  return undefined;
}

function usStateCode(input: string | null | undefined): string | undefined {
  const token = (input ?? '').trim();
  if (/^[A-Z]{2}$/i.test(token)) return token.toUpperCase();
  return undefined;
}

function lookupUsZipFromCityState(city: string, state: string): string | undefined {
  const cleanCity = city.replace(/\s+Office\b.*$/i, '').trim();
  const stateCode = usStateCode(state);
  if (!cleanCity || !stateCode) return undefined;
  const hits = zipcodes.lookupByName(cleanCity, stateCode);
  return hits[0]?.zip;
}

function cityStateFromDescription(plain: string): { city: string; state: string } | null {
  const match = plain.match(/\bLocation:\s*([^(\n,]+?),\s*([A-Za-z]{2,})\b/i);
  if (!match) return null;
  const city = match[1].trim();
  const state = match[2].trim();
  if (!city || !state) return null;
  return { city, state };
}

export function extractPostalCode(
  locationRaw?: string | null,
  options?: {
    country?: string | null;
    city?: string | null;
    region?: string | null;
    descriptionPlain?: string | null;
    descriptionHtml?: string | null;
  },
): string | undefined {
  const fromLocation = scanPostalCandidates(locationRaw ?? '', options?.country);
  if (fromLocation) return fromLocation;

  const parts = (locationRaw ?? '')
    .split(/[,|/]/g)
    .map((part) => part.trim())
    .filter(Boolean);
  const last = parts[parts.length - 1];
  if (last && /\d/.test(last) && last.length <= 12 && !/^20\d{2}$/.test(last)) {
    const fromLast = scanPostalCandidates(last, options?.country);
    if (fromLast) return fromLast;
  }

  const plain = options?.descriptionPlain ?? '';
  const fromPlain = scanPostalCandidates(plain.slice(0, 3000), options?.country);
  if (fromPlain) return fromPlain;

  const html = (options?.descriptionHtml ?? '').replace(/<[^>]+>/g, ' ');
  const fromHtml = scanPostalCandidates(html.slice(0, 3000), options?.country);
  if (fromHtml) return fromHtml;

  const cityState = cityStateFromDescription(plain) ?? cityStateFromDescription(html);
  if (cityState) {
    const fromDescription = lookupUsZipFromCityState(cityState.city, cityState.state);
    if (fromDescription) return fromDescription;
  }

  const countryKey = (options?.country ?? '').toLowerCase();
  const regionToken = options?.region ?? '';
  const cityToken = (options?.city ?? '').replace(/\s+Office\b.*$/i, '').trim();
  if (
    (countryKey === 'united states' || countryKey === 'usa' || countryKey === 'us') &&
    cityToken &&
    regionToken
  ) {
    const fromFields = lookupUsZipFromCityState(cityToken, regionToken);
    if (fromFields) return fromFields;
  }
  if (
    (countryKey === 'united states' || countryKey === 'usa' || countryKey === 'us') &&
    cityToken &&
    /^[A-Z]{2}$/.test(regionToken)
  ) {
    const fromFields = lookupUsZipFromCityState(cityToken, regionToken);
    if (fromFields) return fromFields;
  }

  return undefined;
}