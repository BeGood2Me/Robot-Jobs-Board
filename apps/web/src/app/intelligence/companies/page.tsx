import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IntelFaqSection } from '@/components/intelligence/intel-answer-box';
import { IntelDataLine } from '@/components/intelligence/intel-data-line';
import { intelFaqsForHub } from '@/lib/intelligence/editorial';
import { MedianPayFootnote } from '@/components/intelligence/median-pay-footnote';
import { TypicalPayInline } from '@/components/intelligence/typical-pay';
import { intelHubJsonLd } from '@/lib/intelligence/jsonld';
import { formatIntelDataDate, loadIntelAnalytics } from '@/lib/intelligence/load';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Robotics employers hiring now',
  description: 'Which companies have the most robotics job openings and how often they list pay in job ads.',
  alternates: { canonical: '/intelligence/companies' },
  openGraph: { title: 'Robotics employers hiring now', url: '/intelligence/companies', type: 'website' },
};

export default async function IntelligenceCompaniesPage() {
  const data = await loadIntelAnalytics();
  if (!data) notFound();
  const generatedLabel = formatIntelDataDate(data.generatedAt);
  const employers = data.compare.employers.filter((e) => e.openings >= 2);
  const jsonLd = intelHubJsonLd({
    title: 'Robotics employers hiring now',
    description: 'Employer hiring intensity on Robot Jobs Board.',
    path: '/intelligence/companies',
    dateModified: data.generatedAt,
    crumbs: [
      { name: 'Robotics jobs', path: '/' },
      { name: 'Intelligence', path: '/intelligence' },
      { name: 'Employers', path: '/intelligence/companies' },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Employers hiring in robotics</h1>
      <p className="mt-3 max-w-3xl text-muted">
        Ranked by active openings on our board. Intelligence pages summarize skills, locations, and pay disclosure — job
        listings stay on company hubs.
      </p>
      <div className="mt-2">
        <IntelDataLine generatedAt={generatedLabel} activeRoles={data.activeRoleCount} />
      </div>
      <section className="mt-10 overflow-x-auto rounded-2xl border border-line p-6">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="py-2 pr-4 font-semibold">Company</th>
              <th className="py-2 pr-4 font-semibold">Openings</th>
              <th className="py-2 pr-4 font-semibold">Median pay</th>
              <th className="py-2 pr-4 font-semibold">Top skill</th>
              <th className="py-2 font-semibold">Jobs</th>
            </tr>
          </thead>
          <tbody>
            {employers.map((row) => (
              <tr key={row.companySlug} className="border-b border-line/60">
                <td className="py-2 pr-4">
                  <Link
                    href={`/intelligence/companies/${row.companySlug}`}
                    className="font-medium text-accent hover:underline"
                  >
                    {row.companyName}
                  </Link>
                </td>
                <td className="py-2 pr-4 tabular-nums">{row.openings}</td>
                <td className="py-2 pr-4">
                  <TypicalPayInline slice={row.pay} openings={row.openings} />
                </td>
                <td className="py-2 pr-4">{row.topSkill ?? '—'}</td>
                <td className="py-2">
                  <Link href={`/companies/${row.companySlug}`} className="text-accent hover:underline">
                    Company hub
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <MedianPayFootnote />
      <IntelFaqSection faqs={intelFaqsForHub('companies')} />
    </>
  );
}