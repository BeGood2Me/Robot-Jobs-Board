import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IntelFaqSection } from '@/components/intelligence/intel-answer-box';
import { IntelDataLine } from '@/components/intelligence/intel-data-line';
import { intelFaqsForHub } from '@/lib/intelligence/editorial';
import { MedianPayFootnote } from '@/components/intelligence/median-pay-footnote';
import { TypicalPayInline } from '@/components/intelligence/typical-pay';
import { intelHubJsonLd } from '@/lib/intelligence/jsonld';
import { countryJobsHubHref } from '@/lib/intelligence/jobs-hub';
import { formatIntelDataDate, loadIntelAnalytics } from '@/lib/intelligence/load';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Robotics hiring by location',
  description: 'Where robotics employers are hiring: country-level openings and listed pay from job posts.',
  alternates: { canonical: '/intelligence/locations' },
  openGraph: { title: 'Robotics hiring by location', url: '/intelligence/locations', type: 'website' },
};

export default async function IntelligenceLocationsPage() {
  const data = await loadIntelAnalytics();
  if (!data) notFound();
  const generatedLabel = formatIntelDataDate(data.generatedAt);
  const locations = data.locations.filter((l) => l.openings >= 3);
  const jsonLd = intelHubJsonLd({
    title: 'Robotics hiring by location',
    description: 'Country-level robotics hiring intelligence.',
    path: '/intelligence/locations',
    dateModified: data.generatedAt,
    crumbs: [
      { name: 'Robotics jobs', path: '/' },
      { name: 'Intelligence', path: '/intelligence' },
      { name: 'Locations', path: '/intelligence/locations' },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Robotics hiring by location</h1>
      <p className="mt-3 max-w-3xl text-muted">
        Country-level view of active robotics listings. Drill into a market for employers, skills, and pay — then jump to
        live job hubs for that geography.
      </p>
      <div className="mt-2">
        <IntelDataLine generatedAt={generatedLabel} activeRoles={data.activeRoleCount} />
      </div>
      <section className="mt-10 overflow-x-auto rounded-2xl border border-line p-6">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="py-2 pr-4 font-semibold">Country</th>
              <th className="py-2 pr-4 font-semibold">Openings</th>
              <th className="py-2 pr-4 font-semibold">Median pay (local currency)</th>
              <th className="py-2 font-semibold">Live jobs</th>
            </tr>
          </thead>
          <tbody>
            {locations.map((row) => (
              <tr key={row.slug} className="border-b border-line/60">
                <td className="py-2 pr-4">
                  <Link href={`/intelligence/locations/${row.slug}`} className="font-medium text-accent hover:underline">
                    {row.country}
                  </Link>
                </td>
                <td className="py-2 pr-4 tabular-nums">{row.openings}</td>
                <td className="py-2 pr-4">
                  <TypicalPayInline slice={row.pay} openings={row.openings} />
                </td>
                <td className="py-2">
                  {countryJobsHubHref(row.slug) ? (
                    <Link href={countryJobsHubHref(row.slug)!} className="text-accent hover:underline">
                      See roles
                    </Link>
                  ) : (
                    <Link href="/board" className="text-muted hover:text-accent hover:underline">
                      Browse board
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <MedianPayFootnote />
      <IntelFaqSection faqs={intelFaqsForHub('locations')} />
    </>
  );
}