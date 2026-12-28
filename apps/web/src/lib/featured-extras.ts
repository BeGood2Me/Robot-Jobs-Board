/** All highlight ids (defaults + paid extras). */
export const BRAND_HIGHLIGHT_IDS = ['teal', 'amber', 'sky', 'rose'] as const;
export type BrandHighlightId = (typeof BRAND_HIGHLIGHT_IDS)[number];

/** Paid highlight color picker only — teal is the included default, not sold here. */
export const HIGHLIGHT_COLOR_EXTRA_IDS = ['amber', 'sky', 'rose'] as const;
export type HighlightColorExtraId = (typeof HIGHLIGHT_COLOR_EXTRA_IDS)[number];

/** Paid frame extras (checkout). */
export const FRAME_STYLE_EXTRA_IDS = ['double', 'chamfer', 'brackets'] as const;
export type FrameStyleExtraId = (typeof FRAME_STYLE_EXTRA_IDS)[number];

/** All frame ids for rendering (includes default + extras + legacy neon). */
export const FRAME_STYLE_IDS = ['classic', 'neon', ...FRAME_STYLE_EXTRA_IDS] as const;
export type FrameStyleId = (typeof FRAME_STYLE_IDS)[number];

export type BrandHighlight = {
  id: BrandHighlightId;
  label: string;
  hex: string;
};

export type FrameStyle = {
  id: FrameStyleId;
  label: string;
  description: string;
};

export const HIGHLIGHT_COLORS: Record<BrandHighlightId, BrandHighlight> = {
  teal: { id: 'teal', label: 'Teal', hex: '#5eead4' },
  amber: { id: 'amber', label: 'Amber', hex: '#fbbf24' },
  sky: { id: 'sky', label: 'Sky', hex: '#38bdf8' },
  rose: { id: 'rose', label: 'Rose', hex: '#fb7185' },
};

export type HighlightColorExtra = BrandHighlight & { id: HighlightColorExtraId };

export const HIGHLIGHT_COLOR_EXTRAS: HighlightColorExtra[] = HIGHLIGHT_COLOR_EXTRA_IDS.map(
  (id) => HIGHLIGHT_COLORS[id] as HighlightColorExtra,
);

export const FRAME_STYLES: Record<FrameStyleId, FrameStyle> = {
  classic: { id: 'classic', label: 'Classic', description: 'Rounded border (included with Featured)' },
  brackets: {
    id: 'brackets',
    label: 'Brackets',
    description: 'HUD corner brackets',
  },
  double: {
    id: 'double',
    label: 'Double',
    description: 'Twin-line frame with a narrow gap',
  },
  chamfer: {
    id: 'chamfer',
    label: 'Chamfer',
    description: 'Cut corners — industrial plate',
  },
  /** Legacy purchases (glow/rail) — inset only, no outer bleed. */
  neon: {
    id: 'neon',
    label: 'Neon',
    description: 'Inset-lit outline (legacy)',
  },
};

export type FrameStyleExtra = FrameStyle & { id: FrameStyleExtraId };

export const FRAME_STYLE_EXTRAS: FrameStyleExtra[] = FRAME_STYLE_EXTRA_IDS.map(
  (id) => FRAME_STYLES[id] as FrameStyleExtra,
);

/** Included with Featured when the highlight color extra is not purchased. */
export const DEFAULT_BRAND_HIGHLIGHT_ID = 'teal' satisfies BrandHighlightId;

/** Included with Featured when the frame extra is not purchased. */
export const DEFAULT_FRAME_STYLE_ID = 'classic' satisfies FrameStyleId;

export const DEFAULT_HIGHLIGHT_COLOR_EXTRA_ID: HighlightColorExtraId = 'amber';
export const DEFAULT_FRAME_STYLE_EXTRA_ID: FrameStyleExtraId = 'double';

export const BRAND_HIGHLIGHT_EXTRA_CENTS = 49_00;
export const FRAME_STYLE_EXTRA_CENTS = 49_00;
export const CARD_MOTION_EXTRA_CENTS = 49_00;

export function presentationExtrasTotalCents(charge: {
  brandHighlightCents: number;
  frameStyleCents: number;
  motionCents: number;
}): number {
  return charge.brandHighlightCents + charge.frameStyleCents + charge.motionCents;
}

/** Preserve existing presentation when a checkout omits extras (e.g. extend Featured only). */
export function mergePresentationForFulfillment(
  purchased: {
    brandHighlightId: string | null;
    frameStyleId: string | null;
    motionEffectId: string | null;
  },
  existing?: {
    brandHighlightId?: string | null;
    frameStyleId?: string | null;
    motionEffectId?: string | null;
  } | null,
): {
  brandHighlightId: string | null;
  frameStyleId: string | null;
  motionEffectId: string | null;
} {
  return {
    brandHighlightId: purchased.brandHighlightId ?? existing?.brandHighlightId ?? null,
    frameStyleId: purchased.frameStyleId ?? existing?.frameStyleId ?? null,
    motionEffectId: purchased.motionEffectId ?? existing?.motionEffectId ?? null,
  };
}

export function getBrandHighlight(id: BrandHighlightId): BrandHighlight {
  return HIGHLIGHT_COLORS[id];
}

export function getFrameStyle(id: FrameStyleId): FrameStyle {
  return FRAME_STYLES[id];
}

export function parseBrandHighlightId(raw: unknown): BrandHighlightId | undefined {
  if (typeof raw !== 'string') return undefined;
  const id = raw.trim() as BrandHighlightId;
  return id in HIGHLIGHT_COLORS ? id : undefined;
}

export function parseHighlightColorExtraId(raw: unknown): HighlightColorExtraId | undefined {
  if (typeof raw !== 'string') return undefined;
  const id = raw.trim() as HighlightColorExtraId;
  return (HIGHLIGHT_COLOR_EXTRA_IDS as readonly string[]).includes(id) ? id : undefined;
}

const LEGACY_FRAME_ALIASES: Record<string, FrameStyleId> = {
  rail: 'neon',
  glow: 'neon',
  glitch: 'classic',
  scanline: 'classic',
  bevel: 'classic',
  grid: 'classic',
};

export function parseFrameStyleId(raw: unknown): FrameStyleId | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  const aliased = LEGACY_FRAME_ALIASES[trimmed];
  if (aliased) return aliased;
  const id = trimmed as FrameStyleId;
  return id in FRAME_STYLES ? id : undefined;
}

export function parseFrameStyleExtraId(raw: unknown): FrameStyleExtraId | undefined {
  const id = parseFrameStyleId(raw);
  if (!id) return undefined;
  return (FRAME_STYLE_EXTRA_IDS as readonly string[]).includes(id) ? (id as FrameStyleExtraId) : undefined;
}

export function formatExtraPrice(cents: number): string {
  return `$${Math.round(cents / 100).toLocaleString('en-US')}`;
}

export type FeaturedPresentation = {
  highlightId: BrandHighlightId;
  frameId: FrameStyleId;
  highlightHex: string;
};

/** Resolve stroke color + frame for a paid Featured row. */
export function resolveFeaturedPresentation(input: {
  brandHighlightId?: string | null;
  frameStyleId?: string | null;
  paidFeatured: boolean;
}): FeaturedPresentation | null {
  if (!input.paidFeatured) return null;
  const highlightId =
    parseBrandHighlightId(input.brandHighlightId) ?? DEFAULT_BRAND_HIGHLIGHT_ID;
  const frameId = parseFrameStyleId(input.frameStyleId) ?? DEFAULT_FRAME_STYLE_ID;
  return {
    highlightId,
    frameId,
    highlightHex: getBrandHighlight(highlightId).hex,
  };
}