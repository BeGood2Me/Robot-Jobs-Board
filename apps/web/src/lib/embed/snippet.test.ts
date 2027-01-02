import { describe, expect, it } from 'vitest';
import {
  embedIframeHtml,
  embedJobsSnippetUrl,
  embedScriptSnippet,
} from '@/lib/embed/snippet';

describe('embed snippets', () => {
  it('always uses production origin, not localhost', () => {
    const url = embedJobsSnippetUrl({ feed: 'all', limit: 8 });
    expect(url).toMatch(/^https:\/\/www\.robotjobsboard\.com\/tools\/embed\/jobs\?/);
    expect(url).not.toContain('localhost');
    expect(url).toContain('utm_campaign=club-widget');
  });

  it('script snippet points at production host', () => {
    const html = embedScriptSnippet();
    expect(html).toContain('https://www.robotjobsboard.com/rjb-embed.js');
    expect(html).toContain('data-utm-campaign="club-widget"');
  });

  it('iframe html uses canonical src', () => {
    const html = embedIframeHtml({ feed: 'humanoid', limit: 5 });
    expect(html).toContain('https://www.robotjobsboard.com/tools/embed/jobs?');
    expect(html).toContain('feed=humanoid');
  });
});