import { describe, expect, it } from 'vitest';
import { buildGuidesSitemapXml, escapeXml } from './guides';

describe('guides sitemap', () => {
  it('escapes XML in loc', () => {
    expect(escapeXml('a&b')).toBe('a&amp;b');
  });

  it('includes every guide path', () => {
    const xml = buildGuidesSitemapXml('https://www.robotjobsboard.com', [
      { path: '/guides', lastmod: '2026-12-29', changefreq: 'weekly' },
      { path: '/guides/robotics-intern-pay-what-job-posts-show-2027', lastmod: '2026-12-29', changefreq: 'weekly' },
    ]);
    expect(xml).toContain('/guides/robotics-intern-pay-what-job-posts-show-2027');
    expect(xml).toContain('<changefreq>weekly</changefreq>');
  });
});