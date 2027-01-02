import { NextResponse, type NextRequest } from 'next/server';

/** Training scrapers and SEO bots — edge WAF also denies many of these. */
const BLOCKED_BOTS =
  /GPTBot|CCBot|anthropic-ai|ClaudeBot|Claude-Web|Bytespider|DataForSeoBot|AhrefsBot|SemrushBot|DotBot|PetalBot|Amazonbot|meta-externalagent|ImagesiftBot|magpie-crawler|SeekportBot|BLEXBot|MJ12bot|AhrefsSiteAudit|SemrushBot-BA|AwarioBot|Diffbot|omgili|YouBot/i;

/** Search indexing + AI answer discovery (allow recommendations; Vercel verified-bot exempt). */
const VERIFIED_SEARCH_CRAWLER =
  /Googlebot|Google-InspectionTool|GoogleOther|Storebot-Google|Google-Site-Verification|bingbot|Applebot|DuckDuckBot|OAI-SearchBot|ChatGPT-User|PerplexityBot/i;

/** Query keys that make `/` a filtered board (must not share the ISR cache with bare `/`). */
const BOARD_FILTER_KEY =
  /^(?:q|domain|domains|tag|tags|seniority|seniorities|country|countries|region|city|workplace|employment|intern|entry|remote|sort|page)$/;

/** Snapshot-backed RSS and feed index — allow aggregator UAs (not in BLOCKED_BOTS list). */
function isPublicFeedPath(pathname: string): boolean {
  return pathname === '/rss' || pathname.startsWith('/rss/') || pathname.endsWith('.rss');
}

/** True when search should hit `/board` instead of the cached homepage. */
function needsFilteredBoardRewrite(searchParams: URLSearchParams): boolean {
  for (const key of searchParams.keys()) {
    if (!BOARD_FILTER_KEY.test(key)) continue;
    if (key === 'page' && (searchParams.get('page') === '1' || searchParams.get('page') === '')) {
      continue;
    }
    if (key === 'sort' && searchParams.get('sort') === 'newest') continue;
    return true;
  }
  return false;
}

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  const embedWidget =
    pathname === '/embed/jobs' ||
    pathname.startsWith('/embed/jobs/') ||
    pathname === '/tools/embed/jobs' ||
    pathname.startsWith('/tools/embed/jobs/');
  if (embedWidget) {
    const response = NextResponse.next();
    response.headers.set('x-embed-chrome', '1');
    return response;
  }

  const ua = request.headers.get('user-agent') ?? '';
  if (
    !isPublicFeedPath(pathname) &&
    BLOCKED_BOTS.test(ua) &&
    !VERIFIED_SEARCH_CRAWLER.test(ua)
  ) {
    return new NextResponse('Blocked', { status: 403 });
  }

  // Keep `/` fully ISR-cacheable; serve filtered board via internal rewrite.
  if (pathname === '/' && searchParams.toString() && needsFilteredBoardRewrite(searchParams)) {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = '/board';
    const response = NextResponse.rewrite(rewriteUrl);
    response.headers.set('x-robots-tag', 'noindex, follow');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Crawl-heavy HTML + public JSON APIs.
     * Skip /privacy|/terms|/mcp (MCP clients may match BLOCKED_BOTS; /api/mcp bypasses WAF).
     */
    '/',
    '/board',
    '/guides',
    '/guides/:path*',
    '/embed',
    '/embed/:path*',
    '/tools',
    '/tools/:path*',
    '/post-a-job',
    '/jobs',
    '/jobs/:path*',
    '/companies',
    '/companies/:path*',
    '/locations/:path*',
    '/robots/:path*',
    '/api/jobs',
    '/api/jobs/:path*',
    '/api/facets',
    '/api/companies',
    '/api/companies/:path*',
    '/api/newsletter',
  ],
};
