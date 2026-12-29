import type { BlogPost } from '@/lib/blog';
import { usesMarketGuideData } from '@/lib/market-guide/config';
import { loadMarketGuideSnapshot } from '@/lib/market-guide/snapshot-stats';

export function guideLastmodFromFrontmatter(post: BlogPost): string {
  return post.updatedAt ?? post.publishedAt;
}

/** ISO date (YYYY-MM-DD) for sitemap `lastmod`; market guides use live snapshot when available. */
export async function guideSitemapLastmod(post: BlogPost): Promise<string> {
  if (!usesMarketGuideData(post.slug)) {
    return guideLastmodFromFrontmatter(post);
  }
  const stats = await loadMarketGuideSnapshot();
  if (stats?.generatedAt) {
    return stats.generatedAt.slice(0, 10);
  }
  return guideLastmodFromFrontmatter(post);
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildGuidesSitemapXml(
  site: string,
  entries: Array<{ path: string; lastmod?: string; changefreq: string }>,
): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map((entry) => {
    const loc = escapeXml(`${site}${entry.path}`);
    const lastmod = entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : '';
    return `  <url>
    <loc>${loc}</loc>${lastmod}
    <changefreq>${entry.changefreq}</changefreq>
  </url>`;
  })
  .join('\n')}
</urlset>`;
}

export async function guidesSitemapEntries(posts: BlogPost[]) {
  const indexMod = posts.reduce((latest, post) => {
    const stamp = post.updatedAt ?? post.publishedAt;
    return stamp > latest ? stamp : latest;
  }, '1970-01-01');

  const guideEntries = await Promise.all(
    posts.map(async (post) => ({
      path: `/guides/${post.slug}`,
      lastmod: await guideSitemapLastmod(post),
      changefreq: usesMarketGuideData(post.slug) ? 'weekly' : 'monthly',
    })),
  );

  return [{ path: '/guides', lastmod: indexMod, changefreq: 'weekly' }, ...guideEntries];
}