'use client';

import Link from 'next/link';
import { track } from '@vercel/analytics';
import type { HomeEmployerPromo } from '@/lib/home-employer-promo';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function HomeEmployerPromoAd({
  promo,
  layout,
}: {
  promo: HomeEmployerPromo;
  /** Desktop hero column (lg+). Mobile header is `mobileHero` above the feed — same as the old DA placement. */
  layout: 'hero' | 'mobileHero';
}) {
  function handleClick() {
    track('Home Employer Promo Click', { placement: promo.placement, variant: layout });
    window.gtag?.('event', 'home_employer_promo_click', { placement: promo.placement, variant: layout });
  }

  const isHero = layout === 'hero';

  return (
    <aside
      aria-labelledby={`home-employer-promo-heading-${layout}`}
      className={
        isHero
          ? 'hidden w-full max-w-[28.5625rem] shrink-0 rounded-2xl border border-line bg-card p-4 lg:block'
          : 'mt-5 rounded-2xl border border-line bg-card p-4 lg:hidden'
      }
    >
      <p className="text-[10px] font-semibold tracking-wide text-muted uppercase">For employers</p>
      <h2
        id={`home-employer-promo-heading-${layout}`}
        className="mt-1.5 text-sm font-semibold text-balance leading-snug"
      >
        {promo.title}
      </h2>
      <p className="mt-2 text-xs leading-snug text-muted">{promo.description}</p>
      <Link
        href={promo.href}
        onClick={handleClick}
        className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-lg border border-accent/50 bg-accent/10 px-3 text-sm font-semibold text-foreground transition-colors hover:bg-accent/20 focus-visible:ring-2 focus-visible:ring-accent"
      >
        {promo.cta}
      </Link>
    </aside>
  );
}