'use client';

import { useState, useTransition } from 'react';
import { FeaturedBoardPreviewCard } from '@/components/featured-board-preview-card';
import {
  FeaturedPresentationExtras,
  INITIAL_PRESENTATION_EXTRAS,
  type FeaturedPresentationExtrasState,
} from '@/components/featured-presentation-extras';
import { FeaturedPlanPicker } from '@/components/featured-plan-picker';
import {
  featuredCheckoutTotalCents,
  parseFeaturedCheckoutExtras,
} from '@/lib/checkout-featured-extras';
import {
  DEFAULT_FEATURED_PLAN_ID,
  formatFeaturedPrice,
  getFeaturedPlan,
  type FeaturedPlanId,
} from '@/lib/featured-plans';

type Props = {
  jobId: string;
  jobTitle: string;
  companyName: string;
  locationLine: string;
  compensationLine?: string | null;
  alreadyFeatured?: boolean;
};

export function FeatureJobButton({
  jobId,
  jobTitle,
  companyName,
  locationLine,
  compensationLine,
  alreadyFeatured,
}: Props) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [featuredPlan, setFeaturedPlan] = useState<FeaturedPlanId>(DEFAULT_FEATURED_PLAN_ID);
  const [presentationExtras, setPresentationExtras] =
    useState<FeaturedPresentationExtrasState>(INITIAL_PRESENTATION_EXTRAS);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const selectedPlan = getFeaturedPlan(featuredPlan);
  const checkoutExtras = parseFeaturedCheckoutExtras({
    addBrandHighlight: presentationExtras.addBrandHighlight,
    brandHighlightId: presentationExtras.brandHighlightId,
    addFrameStyle: presentationExtras.addFrameStyle,
    frameStyleId: presentationExtras.frameStyleId,
    addMotion: presentationExtras.addMotion,
    motionEffectId: presentationExtras.motionEffectId,
  });
  const checkoutTotalCents = featuredCheckoutTotalCents(selectedPlan.priceCents, checkoutExtras);

  const actionLabel = alreadyFeatured ? 'Extend Featured' : 'Feature this job';
  const payLabel = alreadyFeatured
    ? `Pay ${formatFeaturedPrice(checkoutTotalCents)} — add ${selectedPlan.durationDays} days`
    : `Pay ${formatFeaturedPrice(checkoutTotalCents)} — Feature for ${selectedPlan.durationDays} days`;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch('/api/checkout/feature-existing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobId,
            buyerEmail: email,
            featuredPlan,
            addBrandHighlight: presentationExtras.addBrandHighlight,
            brandHighlightId: presentationExtras.brandHighlightId,
            addFrameStyle: presentationExtras.addFrameStyle,
            frameStyleId: presentationExtras.frameStyleId,
            addMotion: presentationExtras.addMotion,
            motionEffectId: presentationExtras.motionEffectId,
          }),
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok) {
          setError(data.error ?? 'Could not start checkout.');
          return;
        }
        if (data.url) {
          window.location.href = data.url;
          return;
        }
        setError('Checkout did not return a payment URL.');
      } catch {
        setError('Network error. Try again.');
      }
    });
  }

  return (
    <div className="rounded-2xl border border-line bg-card/50 p-5">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">Employers</p>
      <p className="mt-2 text-sm text-muted">
        {alreadyFeatured ? (
          <>
            <span className="text-foreground">{jobTitle}</span> is Featured. Add more time near the top of the board.
          </>
        ) : (
          <>
            Feature <span className="text-foreground">{jobTitle}</span> at{' '}
            <span className="text-foreground">{companyName}</span> near the top of the board.
          </>
        )}
      </p>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-4 inline-flex h-10 items-center justify-center rounded-lg border border-line px-4 text-sm font-semibold transition-opacity hover:border-accent/40 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent"
        >
          {actionLabel} — from {formatFeaturedPrice(getFeaturedPlan('featured_30').priceCents)}
        </button>
      ) : (
        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(240px,280px)]">
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <FeaturedPlanPicker value={featuredPlan} onChange={setFeaturedPlan} extending={alreadyFeatured} />
            <div>
              <label htmlFor={`feature-email-${jobId}`} className="block text-sm font-semibold">
                Your email
              </label>
              <p className="mt-1 text-xs text-muted">For the Stripe receipt. Not shown publicly.</p>
              <input
                id={`feature-email-${jobId}`}
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="mt-2 w-full max-w-md rounded-lg border border-line bg-card px-3 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
            </div>
            <FeaturedPresentationExtras
              value={presentationExtras}
              onChange={setPresentationExtras}
              previewPlacement="below"
              embedded
              extendFeatured={Boolean(alreadyFeatured)}
            />
            {error ? <p className="text-sm text-red-400">{error}</p> : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={pending}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-fg hover:opacity-90 disabled:opacity-60"
              >
                {pending ? 'Starting checkout…' : payLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setError(null);
                }}
                className="inline-flex h-10 items-center justify-center rounded-lg px-3 text-sm text-muted underline-offset-4 hover:underline"
              >
                Cancel
              </button>
            </div>
          </form>
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">Board preview</p>
            <div className="mt-3">
              <FeaturedBoardPreviewCard
                title={jobTitle}
                companyName={companyName}
                locationLine={locationLine}
                compensationLine={compensationLine}
                addBrandHighlight={presentationExtras.addBrandHighlight}
                brandHighlightId={presentationExtras.brandHighlightId}
                addFrameStyle={presentationExtras.addFrameStyle}
                frameStyleId={presentationExtras.frameStyleId}
                motionEffect={
                  presentationExtras.addMotion ? presentationExtras.motionEffectId : null
                }
              />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}