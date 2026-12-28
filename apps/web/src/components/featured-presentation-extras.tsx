'use client';

import {
  HIGHLIGHT_COLOR_EXTRAS,
  FRAME_STYLE_EXTRAS,
  BRAND_HIGHLIGHT_EXTRA_CENTS,
  FRAME_STYLE_EXTRA_CENTS,
  CARD_MOTION_EXTRA_CENTS,
  DEFAULT_HIGHLIGHT_COLOR_EXTRA_ID,
  DEFAULT_FRAME_STYLE_EXTRA_ID,
  formatExtraPrice,
  type HighlightColorExtraId,
  type FrameStyleExtraId,
} from '@/lib/featured-extras';
import {
  DEFAULT_FEATURED_MOTION_EFFECT_ID,
  FEATURED_MOTION_EFFECT_OPTIONS,
  type FeaturedMotionEffectId,
} from '@/lib/featured-motion';

export type FeaturedPresentationExtrasState = {
  addBrandHighlight: boolean;
  brandHighlightId: HighlightColorExtraId;
  addFrameStyle: boolean;
  frameStyleId: FrameStyleExtraId;
  addMotion: boolean;
  motionEffectId: FeaturedMotionEffectId;
};

export const INITIAL_PRESENTATION_EXTRAS: FeaturedPresentationExtrasState = {
  addBrandHighlight: false,
  brandHighlightId: DEFAULT_HIGHLIGHT_COLOR_EXTRA_ID,
  addFrameStyle: false,
  frameStyleId: DEFAULT_FRAME_STYLE_EXTRA_ID,
  addMotion: false,
  motionEffectId: DEFAULT_FEATURED_MOTION_EFFECT_ID,
};

type Props = {
  value: FeaturedPresentationExtrasState;
  onChange: (next: FeaturedPresentationExtrasState) => void;
  /** Where the live preview sits — adjusts helper copy. */
  previewPlacement?: 'aside' | 'below';
  /** Drop top border when nested inside another checkout form. */
  embedded?: boolean;
  /** Extend Featured — explain that existing presentation is kept without repurchase. */
  extendFeatured?: boolean;
};

export function FeaturedPresentationExtras({
  value,
  onChange,
  previewPlacement = 'aside',
  embedded = false,
  extendFeatured = false,
}: Props) {
  return (
    <div className={`space-y-6 ${embedded ? 'pt-2' : 'border-t border-line pt-8'}`}>
      <CardHeader
        title="Presentation extras"
        previewPlacement={previewPlacement}
        extendFeatured={extendFeatured}
      />

      <fieldset className="space-y-3">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 size-4 rounded border-line accent-[var(--accent)]"
            checked={value.addBrandHighlight}
            onChange={(e) =>
              onChange({
                ...value,
                addBrandHighlight: e.target.checked,
                brandHighlightId: value.brandHighlightId ?? DEFAULT_HIGHLIGHT_COLOR_EXTRA_ID,
              })
            }
          />
          <span className="text-sm">
            <span className="font-semibold text-foreground">
              Highlight color ({formatExtraPrice(BRAND_HIGHLIGHT_EXTRA_CENTS)})
            </span>
            <span className="mt-0.5 block text-muted">
              Teal is included with Featured. Add this to pick amber, sky, or rose.
            </span>
          </span>
        </label>
        {value.addBrandHighlight ? (
          <div className="ml-7 flex flex-wrap gap-2">
            {HIGHLIGHT_COLOR_EXTRAS.map((swatch) => {
              const selected = value.brandHighlightId === swatch.id;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => onChange({ ...value, brandHighlightId: swatch.id })}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    selected ? 'border-accent/60 bg-accent/5' : 'border-line bg-card hover:border-accent/30'
                  }`}
                >
                  <span
                    className="size-5 shrink-0 rounded-md border border-line"
                    style={{ backgroundColor: swatch.hex }}
                    aria-hidden
                  />
                  {swatch.label}
                </button>
              );
            })}
          </div>
        ) : null}
      </fieldset>

      <fieldset className="space-y-3">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 size-4 rounded border-line accent-[var(--accent)]"
            checked={value.addFrameStyle}
            onChange={(e) =>
              onChange({
                ...value,
                addFrameStyle: e.target.checked,
                frameStyleId: value.frameStyleId ?? DEFAULT_FRAME_STYLE_EXTRA_ID,
              })
            }
          />
          <span className="text-sm">
            <span className="font-semibold text-foreground">
              Featured frame ({formatExtraPrice(FRAME_STYLE_EXTRA_CENTS)})
            </span>
            <span className="mt-0.5 block text-muted">
              Classic is included. Choose double, chamfer, or brackets.
            </span>
          </span>
        </label>
        {value.addFrameStyle ? (
          <div className="ml-7 grid gap-2 sm:grid-cols-3">
            {FRAME_STYLE_EXTRAS.map((frame) => {
              const selected = value.frameStyleId === frame.id;
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => onChange({ ...value, frameStyleId: frame.id })}
                  className={`rounded-lg border p-3 text-left text-sm ${
                    selected ? 'border-accent/60 bg-accent/5' : 'border-line bg-card hover:border-accent/30'
                  }`}
                >
                  <span className="font-semibold text-foreground">{frame.label}</span>
                  <span className="mt-1 block text-xs text-muted">{frame.description}</span>
                </button>
              );
            })}
          </div>
        ) : null}
        <div className="pt-2">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 size-4 rounded border-line accent-[var(--accent)]"
              checked={value.addMotion}
              onChange={(e) =>
                onChange({
                  ...value,
                  addMotion: e.target.checked,
                  motionEffectId: value.motionEffectId ?? DEFAULT_FEATURED_MOTION_EFFECT_ID,
                })
              }
            />
            <span className="text-sm">
              <span className="font-semibold text-foreground">
                Card motion ({formatExtraPrice(CARD_MOTION_EXTRA_CENTS)})
              </span>
              <span className="mt-0.5 block text-muted">
                Shimmer, scan line, or breathing border—animated inside the frame.
              </span>
            </span>
          </label>
          {value.addMotion ? (
            <div className="ml-7 mt-3 grid gap-2 sm:grid-cols-3">
              {FEATURED_MOTION_EFFECT_OPTIONS.map((motion) => {
                const selected = value.motionEffectId === motion.id;
                return (
                  <button
                    key={motion.id}
                    type="button"
                    onClick={() => onChange({ ...value, motionEffectId: motion.id })}
                    className={`rounded-lg border p-3 text-left text-sm ${
                      selected
                        ? 'border-accent/60 bg-accent/5'
                        : 'border-line bg-card hover:border-accent/30'
                    }`}
                  >
                    <span className="font-semibold text-foreground">{motion.label}</span>
                    <span className="mt-1 block text-xs text-muted">{motion.description}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </fieldset>
    </div>
  );
}

function CardHeader({
  title,
  previewPlacement,
  extendFeatured,
}: {
  title: string;
  previewPlacement: 'aside' | 'below';
  extendFeatured: boolean;
}) {
  const previewHint =
    previewPlacement === 'below'
      ? 'See the preview below.'
      : 'Preview updates on the right.';
  const priceLine = `${formatExtraPrice(BRAND_HIGHLIGHT_EXTRA_CENTS)} each`;
  return (
    <div>
      <h2 className="text-lg font-semibold">{title}</h2>
      {extendFeatured ? (
        <>
          <p className="mt-1 text-sm text-muted">
            Extending Featured only adds time (30, 60, or 90 days)—not presentation. Highlight, frame,
            and motion you already paid for stay on this listing.
          </p>
          <p className="mt-2 text-sm text-muted">
            Leave these unchecked to extend time only. Check an option only to{' '}
            <span className="text-foreground">add new</span> styling or{' '}
            <span className="text-foreground">change</span> what you have ({priceLine}). {previewHint}
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm text-muted">
          Optional add-ons at {priceLine}. {previewHint}
        </p>
      )}
    </div>
  );
}