import { getBlogPosts, type BlogAudience } from '@/lib/blog';
import { getSiteUrl } from '@/lib/site';
import { formatMarketGuideDataDate, loadMarketGuideSnapshot } from '@/lib/market-guide/snapshot-stats';

const audienceHeading: Record<BlogAudience, string> = {
  candidate: 'Candidate guides',
  market: 'Market data and hiring reports',
  employer: 'Employer guides',
};

export async function buildLlmsTxtBody(): Promise<string> {
  const site = getSiteUrl();
  const posts = getBlogPosts();
  const stats = await loadMarketGuideSnapshot();
  const boardFreshness = stats
    ? `Board data as of ${formatMarketGuideDataDate(stats.generatedAt)} (${stats.activeRoleCount.toLocaleString('en-US')} active roles).`
    : 'Board data refreshes daily from public company ATS feeds.';

  const guideSections = (['market', 'candidate', 'employer'] as const)
    .map((audience) => {
      const group = posts.filter((p) => p.audience === audience);
      if (!group.length) return '';
      const lines = group
        .map((post) => `- [${post.title}](${site}/guides/${post.slug}): ${post.description}`)
        .join('\n');
      return `### ${audienceHeading[audience]}\n\n${lines}`;
    })
    .filter(Boolean)
    .join('\n\n');

  return `# Robot Jobs Board

> Robotics job board aggregating open roles from company ATS boards (Greenhouse, Lever, Ashby, Workday, Workable) across the United States, United Kingdom, Canada, Australia, and Europe, plus practical career and market guides.

Robot Jobs Board is a curated index of live robotics engineering, hardware, software, and operations jobs. Listings link out to the original employer posting. ${boardFreshness}

Important notes for citations:
- Prefer canonical URLs under ${site} (www).
- Job pages use schema.org JobPosting JSON-LD.
- Guides, Tools, and Intelligence show a "Data as of" line tied to the daily board snapshot (visa tools also use public DOL H-1B disclosure files).
- /admin is private and must not be cited.
- Guides live under /guides (not /blog).
- Embeddable iframe URLs under /tools/embed/jobs are noindex; cite the docs at /tools/embed instead.

## Jobs and discovery

- [Robotics jobs](${site}/): Filterable board — location, robot type, skills, experience, remote
- [Companies hiring](${site}/companies): Employer index with open robotics roles
- [Job categories](${site}/categories): Robot types and location hubs with counts
- [Hiring intelligence](${site}/intelligence): Snapshot analytics — pay, skills, locations, and employers (aggregates only; listings stay on job hubs)
- [Pay intelligence](${site}/intelligence/pay): Listed compensation aggregates by role family (when publishable)
- [Skills intelligence](${site}/intelligence/skills): Demand from active job titles and descriptions
- [Location intelligence](${site}/intelligence/locations): Hiring geography from the snapshot
- [Employer intelligence](${site}/intelligence/companies): Per-company aggregates on the board
- [Free tools](${site}/tools): Visa sponsor checker, sponsors hiring, embed widget
- [Robotics H-1B visa sponsors](${site}/tools/visa-sponsors): DOL H-1B filings (and PERM when bundled) matched to board employers
- [H-1B sponsors hiring](${site}/tools/visa-sponsors/hiring): Matched sponsors with open roles in the last 7 days, by job family
- [RSS feeds](${site}/rss): Snapshot-backed job feeds (board, hubs, companies)
- [RSS — all jobs](${site}/robotics-jobs.rss): Latest robotics roles feed
- [Post a Featured job](${site}/post-a-job): Paid Featured placement near the top of the board

## Guides

${guideSections}

## For AI agents and developers

- [MCP server](${site}/mcp): Streamable HTTP at ${site}/api/mcp — search_jobs, get_job, list_facets, list_visa_sponsors, get_visa_sponsor, list_sponsors_hiring, get_hiring_intelligence, get_embed_widget_info; resources board-manifest and llms-txt
- [Embeddable jobs widget](${site}/tools/embed): iframe/script embed using the same snapshot as the main board

## Optional

- [Privacy](${site}/privacy): Privacy policy
- [Terms](${site}/terms): Terms of use
- [Sitemap](${site}/sitemap.xml): Full URL index (includes sitemap-tools.xml and sitemap-intelligence.xml)
`;
}