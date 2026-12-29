import { getBlogPosts } from '@/lib/blog';
import { snapshotXmlHeaders } from '@/lib/snapshot/sitemap';
import { buildGuidesSitemapXml, guidesSitemapEntries } from '@/lib/sitemap/guides';
import { getSiteUrl } from '@/lib/site';

/**
 * Always built from MDX guides — do not serve stale snapshot-data sitemap-blog.xml
 * (new market guides must appear without waiting for CDN export).
 */
export async function GET() {
  const site = getSiteUrl();
  const posts = getBlogPosts();
  const entries = await guidesSitemapEntries(posts);
  const xml = buildGuidesSitemapXml(site, entries);
  return new Response(xml, { headers: snapshotXmlHeaders() });
}