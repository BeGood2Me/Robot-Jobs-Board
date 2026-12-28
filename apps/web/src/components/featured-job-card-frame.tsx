import type { CSSProperties, ReactNode } from 'react';
import {
  breathingBorderClass,
  WithFeaturedMotionContent,
} from '@/components/featured-card-motion-layer';
import {
  type FrameStyleId,
  resolveFeaturedPresentation,
} from '@/lib/featured-extras';
import {
  parseFeaturedMotionEffectId,
  type FeaturedMotionEffectId,
} from '@/lib/featured-motion';
import { isPaidFeatured, type JobFeaturedFields } from '@/lib/is-featured';

type JobPresentationFields = JobFeaturedFields & {
  brandHighlightId?: string | null;
  frameStyleId?: string | null;
  motionEffectId?: string | null;
};

type Props = {
  job?: JobPresentationFields | null;
  /** Post-a-job preview — force Featured chrome without a real job row */
  preview?: {
    highlightHex: string;
    frameId: FrameStyleId;
    paidFeatured?: boolean;
    motionEffect?: FeaturedMotionEffectId | null;
  };
  className?: string;
  children: ReactNode;
};

export function FeaturedJobCardFrame({ job, preview, className = '', children }: Props) {
  const presentation = preview
    ? {
        highlightHex: preview.highlightHex,
        frameId: preview.frameId,
      }
    : job
      ? resolveFeaturedPresentation({
          brandHighlightId: job.brandHighlightId,
          frameStyleId: job.frameStyleId,
          paidFeatured: isPaidFeatured(job),
        })
      : null;

  if (!presentation || (preview && preview.paidFeatured === false)) {
    return <div className={className}>{children}</div>;
  }

  const motionEffect =
    preview?.motionEffect ??
    (job ? parseFeaturedMotionEffectId(job.motionEffectId) ?? null : null);
  const chromeKey = preview
    ? `${presentation.frameId}-${presentation.highlightHex}-${motionEffect ?? ''}`
    : presentation.frameId;

  return (
    <div className={`isolate ${className}`}>
      <FrameChrome
        key={chromeKey}
        frameId={presentation.frameId}
        color={presentation.highlightHex}
        instant={Boolean(preview)}
        motionEffect={motionEffect}
      >
        {children}
      </FrameChrome>
    </div>
  );
}

function FrameChrome({
  frameId,
  color,
  children,
  instant,
  motionEffect,
}: {
  frameId: FrameStyleId;
  color: string;
  children: ReactNode;
  /** Post-a-job preview — no slow transitions between frame types */
  instant?: boolean;
  motionEffect?: FeaturedMotionEffectId | null;
}) {
  const base = instant
    ? 'rounded-2xl bg-card'
    : 'rounded-2xl bg-card transition-[transform,box-shadow] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]';
  const borderMotionStyle =
    motionEffect === 'breathing-border' ? breathingBorderStyle(color) : undefined;
  const wrapped = (
    <WithFeaturedMotionContent motionEffect={motionEffect} color={color}>
      {children}
    </WithFeaturedMotionContent>
  );

  switch (frameId) {
    case 'brackets':
      return (
        <div className="relative overflow-hidden rounded-2xl">
          <div className={`${base} border border-line`}>{wrapped}</div>
          <BracketCorners color={color} motionEffect={motionEffect} />
        </div>
      );

    case 'double':
      return (
        <div
          className={`${base} overflow-hidden rounded-2xl border-2 p-1.5 ${breathingBorderClass(motionEffect)}`}
          style={{ borderColor: color, ...borderMotionStyle }}
        >
          <div
            className="overflow-hidden rounded-[0.875rem] border bg-card"
            style={{ borderColor: hexWithAlpha(color, 0.7) }}
          >
            {wrapped}
          </div>
        </div>
      );

    case 'chamfer':
      return (
        <div
          className={`overflow-hidden p-[2px] ${motionEffect === 'breathing-border' ? 'featured-motion-breathe-chamfer' : ''}`}
          style={{
            backgroundColor: color,
            clipPath: CHAMFER_CLIP,
            ...(motionEffect === 'breathing-border' ? chamferBreathingStyle(color) : {}),
          }}
        >
          <div className="overflow-hidden bg-card" style={{ clipPath: CHAMFER_CLIP }}>
            {wrapped}
          </div>
        </div>
      );

    case 'neon':
      return (
        <div
          className={`${base} overflow-hidden border-2 ${breathingBorderClass(motionEffect, 'color-only')}`}
          style={{
            borderColor: color,
            ...borderMotionStyle,
            boxShadow: `
              inset 0 0 32px ${hexWithAlpha(color, 0.38)},
              inset 0 0 64px ${hexWithAlpha(color, 0.16)},
              inset 0 2px 0 ${hexWithAlpha(color, 0.55)}
            `,
          }}
        >
          {wrapped}
        </div>
      );

    case 'classic':
    default:
      return (
        <div
          className={`${base} overflow-hidden border-2 ${breathingBorderClass(motionEffect)}`}
          style={{ borderColor: color, ...borderMotionStyle }}
        >
          {wrapped}
        </div>
      );
  }
}

const CHAMFER_CLIP =
  'polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)';

function hexWithAlpha(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) return hex;
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function breathingBorderStyle(color: string): CSSProperties {
  return {
    '--motion-border-dim': hexWithAlpha(color, 0.2),
    '--motion-border-bright': hexWithAlpha(color, 1),
    '--motion-border-glow-dim': hexWithAlpha(color, 0.08),
    '--motion-border-glow-bright': hexWithAlpha(color, 0.45),
  } as CSSProperties;
}

function chamferBreathingStyle(color: string): CSSProperties {
  return {
    '--motion-chamfer-dim': hexWithAlpha(color, 0.22),
    '--motion-chamfer-bright': color,
  } as CSSProperties;
}

function BracketCorners({
  color,
  motionEffect,
}: {
  color: string;
  motionEffect?: FeaturedMotionEffectId | null;
}) {
  const corner =
    'pointer-events-none absolute h-6 w-6 border-solid border-[length:2px]' +
    (motionEffect === 'breathing-border' ? ' featured-motion-breathe-bracket' : '');
  return (
    <>
      <span
        className={`${corner} left-2 top-2 border-r-0 border-b-0`}
        style={{ borderColor: color }}
        aria-hidden
      />
      <span
        className={`${corner} right-2 top-2 border-b-0 border-l-0`}
        style={{ borderColor: color }}
        aria-hidden
      />
      <span
        className={`${corner} bottom-2 left-2 border-r-0 border-t-0`}
        style={{ borderColor: color }}
        aria-hidden
      />
      <span
        className={`${corner} bottom-2 right-2 border-l-0 border-t-0`}
        style={{ borderColor: color }}
        aria-hidden
      />
    </>
  );
}