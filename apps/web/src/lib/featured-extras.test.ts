import { describe, expect, it } from 'vitest';
import {
  featuredCheckoutTotalCents,
  parseFeaturedCheckoutExtras,
} from './checkout-featured-extras';
import {
  DEFAULT_BRAND_HIGHLIGHT_ID,
  DEFAULT_FRAME_STYLE_ID,
  mergePresentationForFulfillment,
  parseFrameStyleId,
  resolveFeaturedPresentation,
} from './featured-extras';

describe('parseFeaturedCheckoutExtras', () => {
  it('omits extras when checkboxes are off', () => {
    const parsed = parseFeaturedCheckoutExtras({
      addBrandHighlight: false,
      addFrameStyle: false,
      addMotion: false,
    });
    expect(parsed.brandHighlightId).toBeNull();
    expect(parsed.frameStyleId).toBeNull();
    expect(parsed.motionEffectId).toBeNull();
    expect(parsed.brandHighlightCents).toBe(0);
    expect(parsed.frameStyleCents).toBe(0);
    expect(parsed.motionCents).toBe(0);
  });

  it('charges à la carte when color and frame are selected', () => {
    const parsed = parseFeaturedCheckoutExtras({
      addBrandHighlight: true,
      brandHighlightId: 'amber',
      addFrameStyle: true,
      frameStyleId: 'chamfer',
      addMotion: false,
    });
    expect(parsed.brandHighlightId).toBe('amber');
    expect(parsed.frameStyleId).toBe('chamfer');
    expect(parsed.brandHighlightCents).toBe(49_00);
    expect(parsed.frameStyleCents).toBe(49_00);
  });

  it('charges per extra when all three are selected', () => {
    const parsed = parseFeaturedCheckoutExtras({
      addBrandHighlight: true,
      brandHighlightId: 'sky',
      addFrameStyle: true,
      frameStyleId: 'brackets',
      addMotion: true,
      motionEffectId: 'shimmer',
    });
    expect(parsed.motionEffectId).toBe('shimmer');
    expect(parsed.brandHighlightCents).toBe(49_00);
    expect(parsed.frameStyleCents).toBe(49_00);
    expect(parsed.motionCents).toBe(49_00);
    expect(featuredCheckoutTotalCents(149_00, parsed)).toBe(149_00 + 147_00);
  });
});

describe('mergePresentationForFulfillment', () => {
  it('keeps existing presentation when extend checkout omits extras', () => {
    const merged = mergePresentationForFulfillment(
      { brandHighlightId: null, frameStyleId: null, motionEffectId: null },
      { brandHighlightId: 'sky', frameStyleId: 'double', motionEffectId: 'shimmer' },
    );
    expect(merged).toEqual({
      brandHighlightId: 'sky',
      frameStyleId: 'double',
      motionEffectId: 'shimmer',
    });
  });

  it('applies newly purchased fields without clearing the rest', () => {
    const merged = mergePresentationForFulfillment(
      { brandHighlightId: null, frameStyleId: null, motionEffectId: 'scanline' },
      { brandHighlightId: 'amber', frameStyleId: 'chamfer', motionEffectId: null },
    );
    expect(merged).toEqual({
      brandHighlightId: 'amber',
      frameStyleId: 'chamfer',
      motionEffectId: 'scanline',
    });
  });
});

describe('resolveFeaturedPresentation', () => {
  it('maps legacy glow/rail frame ids to neon', () => {
    expect(parseFrameStyleId('rail')).toBe('neon');
    expect(parseFrameStyleId('glow')).toBe('neon');
  });

  it('uses teal classic defaults for paid rows without extras', () => {
    const p = resolveFeaturedPresentation({ paidFeatured: true, brandHighlightId: null, frameStyleId: null });
    expect(p?.highlightId).toBe(DEFAULT_BRAND_HIGHLIGHT_ID);
    expect(p?.frameId).toBe(DEFAULT_FRAME_STYLE_ID);
  });

  it('uses stored extras when present', () => {
    const p = resolveFeaturedPresentation({
      paidFeatured: true,
      brandHighlightId: 'sky',
      frameStyleId: 'brackets',
    });
    expect(p?.highlightId).toBe('sky');
    expect(p?.frameId).toBe('brackets');
    expect(p?.highlightHex).toBe('#38bdf8');
  });
});