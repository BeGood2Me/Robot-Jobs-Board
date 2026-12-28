'use client';

import { FEATURED_PLANS, formatFeaturedPrice, type FeaturedPlanId } from '@/lib/featured-plans';

type Props = {
  value: FeaturedPlanId;
  onChange: (id: FeaturedPlanId) => void;
  name?: string;
  extending?: boolean;
};

export function FeaturedPlanPicker({ value, onChange, name = 'featuredPlan', extending }: Props) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold">Featured duration</legend>
      <p className="text-xs text-muted">
        {extending
          ? 'Pick 30, 60, or 90 days—added from today, or stacked onto your current Featured end date if still active. Presentation extras are billed separately below.'
          : 'Near the top of the board with daily rotation among concurrent Featured jobs.'}
      </p>
      <div className="grid gap-2 sm:grid-cols-3">
        {FEATURED_PLANS.map((plan) => {
          const selected = value === plan.id;
          const inputId = `${name}-${plan.id}`;
          return (
            <label
              key={plan.id}
              htmlFor={inputId}
              className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                selected ? 'border-accent/60 bg-accent/5' : 'border-line bg-card hover:border-accent/30'
              }`}
            >
              <input
                id={inputId}
                type="radio"
                name={name}
                className="sr-only"
                checked={selected}
                onChange={() => onChange(plan.id)}
              />
              <p className="text-sm font-semibold">{plan.label}</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">{formatFeaturedPrice(plan.priceCents)}</p>
              {plan.durationDays === 60 ? (
                <p className="mt-1 text-xs text-muted">Popular</p>
              ) : plan.durationDays === 90 ? (
                <p className="mt-1 text-xs text-muted">Best value</p>
              ) : (
                <p className="mt-1 text-xs text-muted">Standard</p>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
