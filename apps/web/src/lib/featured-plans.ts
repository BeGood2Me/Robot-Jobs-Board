export const FEATURED_PLAN_IDS = ['featured_30', 'featured_60', 'featured_90'] as const;
export type FeaturedPlanId = (typeof FEATURED_PLAN_IDS)[number];

export type FeaturedPlan = {
  id: FeaturedPlanId;
  durationDays: 30 | 60 | 90;
  priceCents: number;
  label: string;
  checkoutName: string;
};

export const FEATURED_PLANS: FeaturedPlan[] = [
  {
    id: 'featured_30',
    durationDays: 30,
    priceCents: 14900,
    label: '30 days',
    checkoutName: 'Featured robotics job — 30 days',
  },
  {
    id: 'featured_60',
    durationDays: 60,
    priceCents: 27900,
    label: '60 days',
    checkoutName: 'Featured robotics job — 60 days',
  },
  {
    id: 'featured_90',
    durationDays: 90,
    priceCents: 39900,
    label: '90 days',
    checkoutName: 'Featured robotics job — 90 days',
  },
];

const PLAN_BY_ID = new Map(FEATURED_PLANS.map((p) => [p.id, p]));
const PLAN_BY_DAYS = new Map(FEATURED_PLANS.map((p) => [p.durationDays, p]));

export const DEFAULT_FEATURED_PLAN_ID: FeaturedPlanId = 'featured_30';

export function getFeaturedPlan(id: FeaturedPlanId): FeaturedPlan {
  const plan = PLAN_BY_ID.get(id);
  if (!plan) throw new Error(`Unknown Featured plan: ${id}`);
  return plan;
}

export function parseFeaturedPlanId(raw: unknown): FeaturedPlanId | undefined {
  if (typeof raw !== 'string') return undefined;
  const id = raw.trim() as FeaturedPlanId;
  return PLAN_BY_ID.has(id) ? id : undefined;
}

export function featuredPlanForDurationDays(days: number): FeaturedPlan | undefined {
  return PLAN_BY_DAYS.get(days as FeaturedPlan['durationDays']);
}

export function formatFeaturedPrice(cents: number): string {
  return `$${Math.round(cents / 100).toLocaleString('en-US')}`;
}

export function stripePriceIdEnvKey(plan: FeaturedPlan): string {
  return `STRIPE_FEATURED_${plan.durationDays}_PRICE_ID`;
}

/** Resolve Stripe Price ID from env; 30-day also honors legacy STRIPE_FEATURED_PRICE_ID. */
export function resolveStripePriceId(plan: FeaturedPlan): string | undefined {
  if (plan.durationDays === 30) {
    return (
      process.env.STRIPE_FEATURED_30_PRICE_ID?.trim() ||
      process.env.STRIPE_FEATURED_PRICE_ID?.trim() ||
      undefined
    );
  }
  const key = stripePriceIdEnvKey(plan);
  return process.env[key]?.trim() || undefined;
}