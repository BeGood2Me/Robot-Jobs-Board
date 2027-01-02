import { getEmbedSnippetOrigin } from '@/lib/site';
import type { EmbedFeedKey } from '@/lib/embed/widget-jobs';

const DEFAULT_UTM_CAMPAIGN = 'club-widget';
const DEFAULT_LIMIT = 8;

export function buildEmbedJobsQuery(opts: {
  feed?: EmbedFeedKey | string;
  limit?: number;
  utmCampaign?: string;
}): URLSearchParams {
  const params = new URLSearchParams();
  params.set('feed', opts.feed ?? 'all');
  params.set('limit', String(opts.limit ?? DEFAULT_LIMIT));
  params.set('utm_campaign', opts.utmCampaign ?? DEFAULT_UTM_CAMPAIGN);
  return params;
}

/** Absolute production URL for iframe `src` in snippets. */
export function embedJobsSnippetUrl(opts: {
  feed?: EmbedFeedKey | string;
  limit?: number;
  utmCampaign?: string;
  origin?: string;
}): string {
  const origin = (opts.origin ?? getEmbedSnippetOrigin()).replace(/\/$/, '');
  const q = buildEmbedJobsQuery(opts).toString();
  return `${origin}/tools/embed/jobs?${q}`;
}

/** Relative URL for on-site live preview (works on localhost and production). */
export function embedJobsPreviewPath(opts: {
  feed?: EmbedFeedKey | string;
  limit?: number;
  utmCampaign?: string;
}): string {
  return `/tools/embed/jobs?${buildEmbedJobsQuery(opts).toString()}`;
}

export function embedScriptSnippet(opts?: {
  feed?: EmbedFeedKey | string;
  limit?: number;
  utmCampaign?: string;
  targetId?: string;
}): string {
  const origin = getEmbedSnippetOrigin();
  const feed = opts?.feed ?? 'all';
  const limit = opts?.limit ?? DEFAULT_LIMIT;
  const target = opts?.targetId ?? 'robotjobsboard-jobs';
  const campaign = opts?.utmCampaign ?? DEFAULT_UTM_CAMPAIGN;
  return `<div id="${target}"></div>
<script async src="${origin}/rjb-embed.js" data-feed="${feed}" data-limit="${limit}" data-target="${target}" data-utm-campaign="${campaign}"></script>`;
}

export function embedIframeHtml(opts: {
  feed?: EmbedFeedKey | string;
  limit?: number;
  utmCampaign?: string;
  title?: string;
}): string {
  const src = embedJobsSnippetUrl(opts);
  const title = opts.title ?? 'Robotics jobs from Robot Jobs Board';
  return `<iframe
  src="${src}"
  title="${title}"
  width="100%"
  height="420"
  style="border:0;max-width:420px;"
  loading="lazy"></iframe>`;
}