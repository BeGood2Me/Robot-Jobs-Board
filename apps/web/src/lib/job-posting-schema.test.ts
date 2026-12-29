import { describe, expect, it } from 'vitest';
import { extractPostalCode, parseCompensationBaseSalary } from './job-posting-schema';

describe('parseCompensationBaseSalary', () => {
  it('parses dollar range with k suffix', () => {
    const parsed = parseCompensationBaseSalary('$120k - $150k per year');
    expect(parsed).toMatchObject({ currency: 'USD', minValue: 120_000, maxValue: 150_000, unitText: 'YEAR' });
  });

  it('parses bare numeric range with country default currency', () => {
    const parsed = parseCompensationBaseSalary('120000-150000', { country: 'Germany' });
    expect(parsed).toMatchObject({ currency: 'EUR', minValue: 120_000, maxValue: 150_000 });
  });

  it('parses european euro amount', () => {
    const parsed = parseCompensationBaseSalary('€80.000 / year', { country: 'Germany' });
    expect(parsed).toMatchObject({ currency: 'EUR', value: 80_000, unitText: 'YEAR' });
  });

  it('falls back to description when compensation is empty', () => {
    const parsed = parseCompensationBaseSalary(null, {
      country: 'United States',
      descriptionPlain: 'Salary range $140,000 to $165,000 annually plus equity.',
    });
    expect(parsed).toMatchObject({ currency: 'USD', minValue: 140_000, maxValue: 165_000 });
  });
});

describe('extractPostalCode', () => {
  it('extracts US ZIP from location', () => {
    expect(extractPostalCode('Boston, MA 02108, USA')).toBe('02108');
  });

  it('extracts UK postcode', () => {
    expect(extractPostalCode('London, SW1A 1AA, United Kingdom')).toBe('SW1A 1AA');
  });

  it('extracts DE postcode from location', () => {
    expect(extractPostalCode('München, 80331, Germany', { country: 'Germany' })).toBe('80331');
  });

  it('extracts NL postcode', () => {
    expect(extractPostalCode('Amsterdam, 1012 AB, Netherlands', { country: 'Netherlands' })).toBe('1012 AB');
  });

  it('falls back to description text', () => {
    expect(
      extractPostalCode('Munich, Germany', {
        country: 'Germany',
        descriptionPlain: 'On-site at our office (80802 München).',
      }),
    ).toBe('80802');
  });
});