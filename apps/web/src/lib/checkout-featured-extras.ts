import {
  type HighlightColorExtraId,
  type FrameStyleExtraId,
  parseHighlightColorExtraId,
  parseFrameStyleExtraId,
  DEFAULT_HIGHLIGHT_COLOR_EXTRA_ID,
  DEFAULT_FRAME_STYLE_EXTRA_ID,
  BRAND_HIGHLIGHT_EXTRA_CENTS,
  FRAME_STYLE_EXTRA_CENTS,
  CARD_MOTION_EXTRA_CENTS,
  presentationExtrasTotalCents,
} from '@/lib/featured-extras';
import {
  type FeaturedMotionEffectId,
  DEFAULT_FEATURED_MOTION_EFFECT_ID,
  parseFeaturedMotionEffectId,
} from '@/lib/featured-motion';

export type FeaturedCheckoutExtras = {
  brandHighlightId: HighlightColorExtraId | null;
  frameStyleId: FrameStyleExtraId | null;
  motionEffectId: FeaturedMotionEffectId | null;
  brandHighlightCents: number;
  frameStyleCents: number;
  motionCents: number;
};

export function parseFeaturedCheckoutExtras(body: unknown): FeaturedCheckoutExtras {
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const addBrandHighlight = record.addBrandHighlight === true;
  const addFrameStyle = record.addFrameStyle === true;
  const addMotion = record.addMotion === true;

  const brandHighlightId = addBrandHighlight
    ? parseHighlightColorExtraId(record.brandHighlightId) ?? DEFAULT_HIGHLIGHT_COLOR_EXTRA_ID
    : null;
  const frameStyleId = addFrameStyle
    ? parseFrameStyleExtraId(record.frameStyleId) ?? DEFAULT_FRAME_STYLE_EXTRA_ID
    : null;
  const motionEffectId = addMotion
    ? parseFeaturedMotionEffectId(record.motionEffectId) ?? DEFAULT_FEATURED_MOTION_EFFECT_ID
    : null;

  return {
    brandHighlightId,
    frameStyleId,
    motionEffectId,
    brandHighlightCents: brandHighlightId ? BRAND_HIGHLIGHT_EXTRA_CENTS : 0,
    frameStyleCents: frameStyleId ? FRAME_STYLE_EXTRA_CENTS : 0,
    motionCents: motionEffectId ? CARD_MOTION_EXTRA_CENTS : 0,
  };
}

export function featuredCheckoutTotalCents(
  planCents: number,
  extras: Pick<FeaturedCheckoutExtras, 'brandHighlightCents' | 'frameStyleCents' | 'motionCents'>,
): number {
  return planCents + presentationExtrasTotalCents(extras);
}