import { describe, expect, it } from 'vitest';
import { parseCompensationText } from './compensation-parse';

describe('parseCompensationText', () => {
  it('parses GBP range with country hint', () => {
    const parsed = parseCompensationText('£70,000 – £85,000 per year', 'United Kingdom');
    expect(parsed?.salaryCurrency).toBe('GBP');
    expect(parsed?.salaryPeriod).toBe('annual');
    expect(parsed?.salaryMin).toBe(70_000);
    expect(parsed?.salaryMax).toBe(85_000);
  });

  it('parses salary-prefixed range like job pages', () => {
    const parsed = parseCompensationText('Salary $120,000 - $150,000 per year', 'United States');
    expect(parsed?.salaryCurrency).toBe('USD');
    expect(parsed?.salaryMin).toBe(120_000);
  });

  it('does not treat bare single digits as salary', () => {
    expect(parseCompensationText('€ 5 discount', 'Germany')).toBeNull();
  });
});