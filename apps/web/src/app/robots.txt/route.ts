import { getSiteUrl } from '@/lib/site';

export async function GET() {
  const site = getSiteUrl();
  const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /board

# Search + answer-engine discovery (allow indexing for Google and AI recommendations)
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

# Training / bulk SEO scrapers (disallow — also blocked at edge where configured)
User-agent: GPTBot
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: anthropic-ai
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: Bytespider
Disallow: /

User-agent: AhrefsBot
Disallow: /

User-agent: SemrushBot
Disallow: /

User-agent: DotBot
Disallow: /

User-agent: PetalBot
Disallow: /

User-agent: Amazonbot
Disallow: /

User-agent: meta-externalagent
Disallow: /

User-agent: ImagesiftBot
Disallow: /

User-agent: DataForSeoBot
Disallow: /

Sitemap: ${site}/sitemap.xml

# LLM / AI crawler summary: ${site}/llms.txt
# RSS index: ${site}/rss
`;
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}