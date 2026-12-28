export const FEATURED_MOTION_EFFECT_IDS = ['shimmer', 'scanline', 'breathing-border'] as const;

export type FeaturedMotionEffectId = (typeof FEATURED_MOTION_EFFECT_IDS)[number];

export const DEFAULT_FEATURED_MOTION_EFFECT_ID = 'shimmer' satisfies FeaturedMotionEffectId;

export type FeaturedMotionEffect = {
  id: FeaturedMotionEffectId;
  label: string;
  description: string;
};

export const FEATURED_MOTION_EFFECTS: Record<FeaturedMotionEffectId, FeaturedMotionEffect> = {
  shimmer: {
    id: 'shimmer',
    label: 'Shimmer pass',
    description: 'Soft highlight sweeps inside the card',
  },
  scanline: {
    id: 'scanline',
    label: 'Scan line',
    description: 'Faint band travels top to bottom',
  },
  'breathing-border': {
    id: 'breathing-border',
    label: 'Breathing border',
    description: 'Outline and inset glow pulse slowly',
  },
};

export const FEATURED_MOTION_EFFECT_OPTIONS = FEATURED_MOTION_EFFECT_IDS.map(
  (id) => FEATURED_MOTION_EFFECTS[id],
);

export function isFeaturedMotionEffectId(raw: string): raw is FeaturedMotionEffectId {
  return (FEATURED_MOTION_EFFECT_IDS as readonly string[]).includes(raw);
}

export function parseFeaturedMotionEffectId(raw: unknown): FeaturedMotionEffectId | undefined {
  if (typeof raw !== 'string') return undefined;
  const id = raw.trim();
  return isFeaturedMotionEffectId(id) ? id : undefined;
}