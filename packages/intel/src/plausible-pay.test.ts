import { describe, expect, it } from 'vitest';
import { parseCompensationText } from './compensation-parse';
import { isPlausibleAnnualAmount } from './plausible-pay';

describe('plausible pay', () => {
  it('rejects tiny EUR amounts without pay context', () => {
    expect(parseCompensationText('Tarifgruppe 4', 'Germany')).toBeNull();
    expect(parseCompensationText('Level 5 engineer', 'France')).toBeNull();
  });

  it('parses German annual range with EUR', () => {
    const parsed = parseCompensationText('60.000 – 80.000 € brutto/Jahr', 'Germany');
    expect(parsed?.salaryCurrency).toBe('EUR');
    expect(parsed?.salaryMin).toBe(60_000);
    expect(parsed?.salaryMax).toBe(80_000);
  });

  it('parses UK GBP range', () => {
    const parsed = parseCompensationText('£111,000–£152,000 / year', 'United Kingdom');
    expect(parsed?.salaryMin).toBe(111_000);
  });

  it('enforces annual floors', () => {
    expect(isPlausibleAnnualAmount(4, 'EUR')).toBe(false);
    expect(isPlausibleAnnualAmount(55_000, 'EUR')).toBe(true);
  });
});