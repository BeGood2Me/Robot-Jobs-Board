import { ROBOTICS_ROLE_FAMILIES } from '@robot-jobs-board/board-tools';
import { loadVisaHub } from '@/lib/tools/load-visa';
import { getSiteUrl } from '@/lib/site';
import { companyStaticParams } from '@/lib/snapshot/static-params';

function urlEntry(loc: string, lastmod?: string) {
  const lastmodTag = lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : '';
  return `<url><loc>${loc}</loc>${lastmodTag}</url>`;
}

export async function GET() {
  const site = getSiteUrl();
  const { bundle, boardGeneratedAt, rows } = await loadVisaHub();
  const lastmod = boardGeneratedAt ?? bundle.generatedAt;

  const urls: string[] = [
    urlEntry(`${site}/tools`, lastmod),
    urlEntry(`${site}/tools/visa-sponsors`, bundle.generatedAt),
    urlEntry(`${site}/tools/visa-sponsors/hiring`, lastmod),
    urlEntry(`${site}/tools/embed`, lastmod),
  ];

  for (const { roleSlug } of ROBOTICS_ROLE_FAMILIES.map((f) => ({ roleSlug: f.slug }))) {
    urls.push(urlEntry(`${site}/tools/visa-sponsors/hiring/${roleSlug}`, lastmod));
  }

  for (const slug of companyStaticParams().map((p) => p.slug)) {
    const row = rows.find((r) => r.companySlug === slug);
    const rec = row?.record;
    const indexable =
      rec?.dolMatched &&
      ((rec.latestFy?.h1bCertified ?? 0) > 0 || (rec.priorFy?.h1bCertified ?? 0) > 0);
    if (indexable) urls.push(urlEntry(`${site}/tools/visa-sponsors/${slug}`, bundle.generatedAt));
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}