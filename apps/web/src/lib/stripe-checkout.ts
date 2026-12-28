import type { FeaturedCheckoutExtras } from '@/lib/checkout-featured-extras';
import { getBrandHighlight, getFrameStyle } from '@/lib/featured-extras';
import { FEATURED_MOTION_EFFECTS } from '@/lib/featured-motion';
import {
  getFeaturedPlan,
  resolveStripePriceId,
  type FeaturedPlanId,
} from '@/lib/featured-plans';
import { getSiteOrigin, getStripe } from '@/lib/stripe';

export async function createFeaturedCheckoutSession(options: {
  paidListingId: string;
  buyerEmail: string;
  productDescription: string;
  successPath: string;
  cancelUrl: string;
  planId: FeaturedPlanId;
  extras?: FeaturedCheckoutExtras;
}): Promise<{ url: string; sessionId: string }> {
  const origin = getSiteOrigin();
  const stripe = getStripe();
  const plan = getFeaturedPlan(options.planId);
  const priceId = resolveStripePriceId(plan);
  const extras = options.extras;

  const lineItems: Array<Record<string, unknown>> = [];

  if (priceId) {
    lineItems.push({ price: priceId, quantity: 1 });
  } else {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: plan.priceCents,
        tax_behavior: 'inclusive',
        product_data: {
          name: plan.checkoutName,
          description: options.productDescription,
          tax_code: 'txcd_10000000',
        },
      },
    });
  }

  if (extras?.brandHighlightId && extras.brandHighlightCents > 0) {
    const color = getBrandHighlight(extras.brandHighlightId);
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: extras.brandHighlightCents,
        tax_behavior: 'inclusive',
        product_data: {
          name: `Highlight color — ${color.label}`,
          description: `Featured listing border color (${color.label}) on Robot Jobs Board.`,
          tax_code: 'txcd_10000000',
        },
      },
    });
  }

  if (extras?.frameStyleId && extras.frameStyleCents > 0) {
    const frame = getFrameStyle(extras.frameStyleId);
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: extras.frameStyleCents,
        tax_behavior: 'inclusive',
        product_data: {
          name: `Featured frame — ${frame.label}`,
          description: frame.description,
          tax_code: 'txcd_10000000',
        },
      },
    });
  }

  if (extras?.motionEffectId && extras.motionCents > 0) {
    const motion = FEATURED_MOTION_EFFECTS[extras.motionEffectId];
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: extras.motionCents,
        tax_behavior: 'inclusive',
        product_data: {
          name: `Card motion — ${motion.label}`,
          description: motion.description,
          tax_code: 'txcd_10000000',
        },
      },
    });
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: options.buyerEmail,
    client_reference_id: options.paidListingId,
    metadata: {
      paidListingId: options.paidListingId,
      listingTier: 'featured',
      featuredPlanId: plan.id,
      durationDays: String(plan.durationDays),
      brandHighlightId: extras?.brandHighlightId ?? '',
      frameStyleId: extras?.frameStyleId ?? '',
      motionEffectId: extras?.motionEffectId ?? '',
    },
    success_url: `${origin}${options.successPath}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: options.cancelUrl.startsWith('http')
      ? options.cancelUrl
      : `${origin}${options.cancelUrl}`,
    managed_payments: { enabled: true },
    billing_address_collection: 'required',
    line_items: lineItems,
  } as Parameters<typeof stripe.checkout.sessions.create>[0]);

  if (!session.url) {
    throw new Error('Stripe did not return a checkout URL.');
  }

  return { url: session.url, sessionId: session.id };
}