import type { HomepageSlotAvailability } from '@/lib/featured-slots';

/**
 * Post-a-job slot copy (three states):
 * - 0 pins in use: no banner; hero mentions cap only; checkout = immediate Featured.
 * - Some pins, not full: banner = availability count only (no waitlist).
 * - All pins full: banner + checkout + preview use waitlist / FIFO language.
 */

/** Hide banner until at least one homepage pin is active. */
export function shouldShowFeaturedAvailabilityBanner(slots: HomepageSlotAvailability): boolean {
  return slots.full || slots.used > 0;
}

export function featuredAvailabilityBannerText(
  slots: HomepageSlotAvailability,
  featuredDurationDays: number,
): { title: string; body?: string } {
  if (!slots.full) {
    return {
      title: `${slots.available} of ${slots.cap} homepage Featured pins available now.`,
    };
  }

  const queue =
    slots.waitlistCount > 0
      ? `${slots.waitlistCount} compan${slots.waitlistCount === 1 ? 'y is' : 'ies are'} ahead in line (paid first, served first).`
      : 'You’ll be first in line for the next pin.';

  const timing =
    slots.nextSlotOpensInDays != null
      ? `The next pin may open in about ${slots.nextSlotOpensInDays} day${slots.nextSlotOpensInDays === 1 ? '' : 's'} (when an active Featured posting ends).`
      : 'Pins open as current Featured postings end.';

  return {
    title: `All ${slots.cap} homepage pins are in use.`,
    body: `Pay Featured — your job goes live on the board immediately in the main feed. ${queue} ${timing} Your ${featuredDurationDays}-day pin starts when you’re promoted, not when you pay.`,
  };
}

export function featuredCheckoutButtonLabel(input: {
  pending: boolean;
  slots: HomepageSlotAvailability | null;
  priceLabel: string;
  durationDays: number;
}): string {
  if (input.pending) return 'Starting checkout…';
  if (input.slots?.full) {
    return `Pay ${input.priceLabel} — Featured (live now, pin when a slot opens)`;
  }
  return `Pay ${input.priceLabel} — Featured for ${input.durationDays} days`;
}

export function featuredPreviewFinePrint(input: {
  slots: HomepageSlotAvailability | null;
  priceLabel: string;
  durationDays: number;
}): string {
  const ats = 'candidates apply on your ATS only';
  if (input.slots?.full) {
    return `${input.priceLabel} · live in main feed now · ${input.durationDays}-day pin when promoted · ${ats}`;
  }
  return `${input.priceLabel} · ${input.durationDays} days near the top · ${ats}`;
}

export function postAJobSuccessCopy(input: {
  waitlisted: boolean;
  extended: boolean;
  durationDays: number;
}): { heading: string; detailSuffix: string } {
  if (input.waitlisted) {
    return {
      heading: 'Your job is live — pin queued',
      detailSuffix: ` is on the board in the main feed now. Your ${input.durationDays}-day homepage pin starts when the next slot opens (paid first, served first). The pin countdown starts at promotion, not at checkout.`,
    };
  }
  if (input.extended) {
    return {
      heading: 'Featured extended',
      detailSuffix: ` stays near the top of the board for another ${input.durationDays} days.`,
    };
  }
  return {
    heading: 'Your job is Featured',
    detailSuffix: ` is near the top of the board for ${input.durationDays} days.`,
  };
}