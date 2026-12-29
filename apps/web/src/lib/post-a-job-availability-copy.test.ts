import { describe, expect, it } from 'vitest';
import {
  featuredAvailabilityBannerText,
  featuredCheckoutButtonLabel,
  featuredPreviewFinePrint,
  postAJobSuccessCopy,
  shouldShowFeaturedAvailabilityBanner,
} from './post-a-job-availability-copy';
import type { HomepageSlotAvailability } from '@/lib/featured-slots';

const base = (): HomepageSlotAvailability => ({
  cap: 5,
  used: 0,
  available: 5,
  full: false,
  waitlistCount: 0,
  nextSlotOpensAt: null,
  nextSlotOpensInDays: null,
  activePinDaysRemaining: [],
});

describe('post-a-job availability copy', () => {
  it('hides banner when no pins in use', () => {
    expect(shouldShowFeaturedAvailabilityBanner(base())).toBe(false);
  });

  it('shows availability-only banner when pins are in use but not full', () => {
    const slots = { ...base(), used: 2, available: 3 };
    expect(shouldShowFeaturedAvailabilityBanner(slots)).toBe(true);
    const text = featuredAvailabilityBannerText(slots, 30);
    expect(text.title).toBe('Only 3 Featured spots left');
    expect(text.body).toBeUndefined();
  });

  it('full waitlist banner mentions FIFO and duration', () => {
    const text = featuredAvailabilityBannerText(
      {
        ...base(),
        used: 5,
        available: 0,
        full: true,
        waitlistCount: 2,
        nextSlotOpensInDays: 20,
        activePinDaysRemaining: [20, 25, 30, 40, 41],
      },
      30,
    );
    expect(text.title).toBe('No Featured spots left');
    expect(text.body).toMatch(/paid first/i);
    expect(text.body).toMatch(/30-day Featured spot starts when you’re promoted/);
  });

  it('checkout button uses waitlist wording only when full', () => {
    const price = '$149';
    expect(
      featuredCheckoutButtonLabel({
        pending: false,
        slots: base(),
        priceLabel: price,
        durationDays: 30,
      }),
    ).toBe('Pay $149 — Featured for 30 days');

    expect(
      featuredCheckoutButtonLabel({
        pending: false,
        slots: null,
        priceLabel: price,
        durationDays: 30,
      }),
    ).toBe('Pay $149 — Featured for 30 days');

    expect(
      featuredCheckoutButtonLabel({
        pending: false,
        slots: { ...base(), used: 5, available: 0, full: true },
        priceLabel: price,
        durationDays: 30,
      }),
    ).toMatch(/pin when a slot opens/);
  });

  it('preview fine print avoids waitlist until full', () => {
    expect(
      featuredPreviewFinePrint({ slots: base(), priceLabel: '$149', durationDays: 60 }),
    ).toMatch(/60 days near the top/);
    expect(
      featuredPreviewFinePrint({
        slots: { ...base(), full: true, used: 5, available: 0 },
        priceLabel: '$149',
        durationDays: 60,
      }),
    ).toMatch(/when promoted/);
  });

  it('success copy only explains queue when waitlisted', () => {
    expect(postAJobSuccessCopy({ waitlisted: false, extended: false, durationDays: 30 }).heading).toBe(
      'Your job is Featured',
    );
    expect(
      postAJobSuccessCopy({ waitlisted: true, extended: false, durationDays: 30 }).detailSuffix,
    ).toMatch(/paid first/i);
  });
});