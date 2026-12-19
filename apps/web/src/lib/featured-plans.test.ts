import { describe, expect, it } from 'vitest';
import { getFeaturedPlan, parseFeaturedPlanId } from './featured-plans';

describe('featured-plans', () => {
  it('parses valid plan ids', () => {
    expect(parseFeaturedPlanId('featured_60')).toBe('featured_60');
    expect(parseFeaturedPlanId(' featured_90 ')).toBe('featured_90');
    expect(parseFeaturedPlanId('featured_99')).toBeUndefined();
  });

  it('maps plans to price and duration', () => {
    expect(getFeaturedPlan('featured_30')).toMatchObject({ durationDays: 30, priceCents: 14900 });
    expect(getFeaturedPlan('featured_60')).toMatchObject({ durationDays: 60, priceCents: 27900 });
    expect(getFeaturedPlan('featured_90')).toMatchObject({ durationDays: 90, priceCents: 39900 });
  });
});