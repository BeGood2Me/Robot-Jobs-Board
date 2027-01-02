import { loadIntelAnalytics } from '@/lib/intelligence/load';
import { getSiteUrl } from '@/lib/site';

function urlEntry(loc: string, lastmod?: string) {
  const lastmodTag = lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : '';
  return `<url><loc>${loc}</loc>${lastmodTag}</url>`;
}

export async function GET() {
  const site = getSiteUrl();
  const data = await loadIntelAnalytics();
  const lastmod = data?.generatedAt;
  const urls: string[] = [
    urlEntry(`${site}/intelligence`, lastmod),
    urlEntry(`${site}/intelligence/pay`, lastmod),
    urlEntry(`${site}/intelligence/skills`, lastmod),
    urlEntry(`${site}/intelligence/locations`, lastmod),
    urlEntry(`${site}/intelligence/companies`, lastmod),
  ];

  if (data) {
    for (const role of data.roles) {
      if (role.openings >= 3 && role.pay.publishable) {
        urls.push(urlEntry(`${site}/intelligence/pay/${role.role}`, lastmod));
      }
    }
    for (const skill of data.skillProfiles) {
      if (skill.demand >= 3) urls.push(urlEntry(`${site}/intelligence/skills/${skill.slug}`, lastmod));
    }
    for (const loc of data.locations) {
      if (loc.openings >= 3) urls.push(urlEntry(`${site}/intelligence/locations/${loc.slug}`, lastmod));
    }
    for (const employer of data.employers) {
      if (employer.openings >= 2) urls.push(urlEntry(`${site}/intelligence/companies/${employer.companySlug}`, lastmod));
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}