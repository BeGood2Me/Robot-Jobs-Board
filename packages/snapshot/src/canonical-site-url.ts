/** Align export sitemaps + manifest with production www canonical. */
export function canonicalPublicSiteUrl(siteUrl: string): string {
  const raw = siteUrl.replace(/\/$/, '');
  try {
    const url = new URL(raw);
    if (url.hostname === 'robotjobsboard.com') {
      url.hostname = 'www.robotjobsboard.com';
      url.protocol = 'https:';
      return url.origin;
    }
    return url.origin;
  } catch {
    return raw;
  }
}