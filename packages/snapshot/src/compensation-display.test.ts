import { describe, expect, it } from 'vitest';
import {
  formatCompensationDisplay,
  normalizeCompensationForStorage,
} from '../../../apps/web/src/lib/compensation';

describe('formatCompensationDisplay', () => {
  it('formats bare USD ranges for US jobs', () => {
    expect(
      formatCompensationDisplay('120000-150000', { country: 'United States', currencyCode: 'USD' }),
    ).toBe('$120,000–$150,000');
  });

  it('prefixes k amounts with suffix text', () => {
    expect(formatCompensationDisplay('140k + equity', { currencyCode: 'USD' })).toBe('$140k + equity');
  });

  it('does not double-prefix when buyer already typed a dollar sign', () => {
    expect(formatCompensationDisplay('$140,000', { currencyCode: 'USD' })).toBe('$140,000');
    expect(formatCompensationDisplay('$140k–$180k + equity', { currencyCode: 'USD' })).toBe(
      '$140k–$180k + equity',
    );
  });
});

describe('normalizeCompensationForStorage', () => {
  it('stores normalized pay for checkout', () => {
    expect(normalizeCompensationForStorage('120000-150000', 'USD')).toBe('$120,000–$150,000');
    expect(normalizeCompensationForStorage('140k + equity', 'USD')).toBe('$140k + equity');
    expect(normalizeCompensationForStorage('$140,000', 'USD')).toBe('$140,000');
  });
});