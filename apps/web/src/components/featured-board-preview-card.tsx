'use client';

import { FeaturedJobCardFrame } from '@/components/featured-job-card-frame';
import {
  DEFAULT_BRAND_HIGHLIGHT_ID,
  DEFAULT_FRAME_STYLE_ID,
  getBrandHighlight,
  type HighlightColorExtraId,
  type FrameStyleExtraId,
} from '@/lib/featured-extras';
import type { FeaturedMotionEffectId } from '@/lib/featured-motion';

type Props = {
  title: string;
  companyName: string;
  locationLine: string;
  compensationLine?: string | null;
  addBrandHighlight: boolean;
  brandHighlightId: HighlightColorExtraId;
  addFrameStyle: boolean;
  frameStyleId: FrameStyleExtraId;
  motionEffect?: FeaturedMotionEffectId | null;
  hideDefaultsNote?: boolean;
};

export function FeaturedBoardPreviewCard({
  title,
  companyName,
  locationLine,
  compensationLine,
  addBrandHighlight,
  brandHighlightId,
  addFrameStyle,
  frameStyleId,
  motionEffect = null,
  hideDefaultsNote = false,
}: Props) {
  const highlightId = addBrandHighlight ? brandHighlightId : DEFAULT_BRAND_HIGHLIGHT_ID;
  const frameId = addFrameStyle ? frameStyleId : DEFAULT_FRAME_STYLE_ID;
  const highlightHex = getBrandHighlight(highlightId).hex;
  const showDefaultsNote = !addBrandHighlight && !addFrameStyle;

  return (
    <div className="space-y-2">
      {showDefaultsNote && !hideDefaultsNote ? (
        <p className="text-xs text-muted">Included: teal highlight · classic frame</p>
      ) : null}
      <FeaturedJobCardFrame
        key={`${highlightId}-${frameId}-${motionEffect ?? ''}`}
        preview={{ highlightHex, frameId, paidFeatured: true, motionEffect }}
      >
      <article className="p-5">
        <p className="text-xs font-semibold" style={{ color: highlightHex }}>
          Featured
        </p>
        <h2 className="mt-2 text-lg font-semibold text-balance">{title || 'Job title'}</h2>
        <p className="mt-1 text-sm text-muted">{companyName || 'Company'}</p>
        <p className="mt-3 text-sm text-muted">{locationLine}</p>
        {compensationLine ? (
          <p className="mt-2 text-sm font-medium text-foreground">{compensationLine}</p>
        ) : null}
      </article>
    </FeaturedJobCardFrame>
    </div>
  );
}