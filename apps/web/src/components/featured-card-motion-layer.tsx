import type { CSSProperties, ReactNode } from 'react';
import type { FeaturedMotionEffectId } from '@/lib/featured-motion';

type Props = {
  effect: Exclude<FeaturedMotionEffectId, 'breathing-border'>;
  color: string;
};

/** In-card overlays only — parent must use overflow-hidden. */
export function FeaturedCardMotionLayer({ effect, color }: Props) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {effect === 'shimmer' ? (
        <div
          className="featured-motion-shimmer absolute inset-0"
          style={{ '--motion-shimmer': hexWithAlpha(color, 0.38) } as CSSProperties}
        />
      ) : null}
      {effect === 'scanline' ? (
        <div
          className="featured-motion-scanline absolute inset-x-0 h-14"
          style={{ '--motion-scan': hexWithAlpha(color, 0.5) } as CSSProperties}
        />
      ) : null}
    </div>
  );
}

export function WithFeaturedMotionContent({
  motionEffect,
  color,
  children,
}: {
  motionEffect?: FeaturedMotionEffectId | null;
  color: string;
  children: ReactNode;
}) {
  const overlay =
    motionEffect && motionEffect !== 'breathing-border' ? (
      <FeaturedCardMotionLayer effect={motionEffect} color={color} />
    ) : null;

  if (!overlay) {
    return <>{children}</>;
  }

  return (
    <div className="relative">
      {children}
      {overlay}
    </div>
  );
}

export function breathingBorderClass(
  motionEffect?: FeaturedMotionEffectId | null,
  variant: 'full' | 'color-only' = 'full',
): string {
  if (motionEffect !== 'breathing-border') return '';
  return variant === 'color-only'
    ? 'featured-motion-breathe-border-color'
    : 'featured-motion-breathe-border';
}

function hexWithAlpha(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) return hex;
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}