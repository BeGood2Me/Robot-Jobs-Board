import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IntelFaqSection } from '@/components/intelligence/intel-answer-box';
import { IntelDataLine } from '@/components/intelligence/intel-data-line';
import { employerInsight, intelFaqsForHub } from '@/lib/intelligence/editorial';
import { IntelBarRow } from '@/components/intelligence/intel-kpi';
import { labelCategory, labelLevel } from '@/lib/intelligence/format';
import { MedianPayCard } from '@/components/intelligence/median-pay-card';
import { MedianPayFootnote } from '@/components/intelligence/median-pay-footnote';
import { intelHubJsonLd } from '@/lib/intelligence/jsonld';
import { formatIntelDataDate, loadIntelAnalytics } from '@/lib/intelligence/load';

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams() {
  const data = await loadIntelAnalytics();
  if (!data) return [];
  return data.employers.map((e) => ({ slug: e.companySlug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadIntelAnalytics();
  const employer = data?.employers.find((e) => e.companySlug === slug);
  if (!employer) return { title: 'Employer intelligence' };
  const title = `${employer.companyName} robotics jobs (${employer.openings} openings)`;
  const indexable = employer.openings >= 2;
  return {
    title,
    description: `Skills, locations, and listed pay for ${employer.companyName} robotics roles on Robot Jobs Board.`,
    alternates: { canonical: `/intelligence/companies/${slug}` },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: { title, url: `/intelligence/companies/${slug}`, type: 'website' },
  };
}

export default async function IntelligenceCompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadIntelAnalytics();
  if (!data) notFound();
  const employer = data.employers.find((e) => e.companySlug === slug);
  if (!employer || employer.openings < 1) notFound();

  const generatedLabel = formatIntelDataDate(data.generatedAt);
  const histMax = Math.max(...employer.histogram.map((b) => b.count), 1);
  const jsonLd = intelHubJsonLd({
    title: `${employer.companyName} robotics hiring`,
    description: `Employer intelligence for ${employer.companyName}.`,
    path: `/intelligence/companies/${slug}`,
    dateModified: data.generatedAt,
    crumbs: [
      { name: 'Robotics jobs', path: '/' },
      { name: 'Intelligence', path: '/intelligence' },
      { name: 'Employers', path: '/intelligence/companies' },
      { name: employer.companyName, path: `/intelligence/companies/${slug}` },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">{employer.companyName}</h1>
      <p className="mt-3 max-w-3xl text-pretty text-muted">{employerInsight(employer)}</p>
      <div className="mt-2">
        <IntelDataLine generatedAt={generatedLabel} activeRoles={data.activeRoleCount} />
      </div>
      <p className="mt-4">
        <Link href={`/companies/${slug}`} className="font-semibold text-accent hover:underline">
          Browse {employer.companyName} job listings →
        </Link>
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line p-5">
          <div className="text-xl font-bold">{employer.openings.toLocaleString('en-US')}</div>
          <div className="text-sm font-semibold">Openings</div>
        </div>
        <MedianPayCard slice={employer.pay} openings={employer.openings} />
        <div className="rounded-2xl border border-line p-5">
          <div className="text-xl font-bold">{employer.remote.remote + employer.remote.hybrid}</div>
          <div className="text-sm font-semibold">Remote / hybrid</div>
        </div>
      </div>

      <section className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Skills in job posts</h2>
          <div className="mt-4 space-y-3">
            {employer.skills.slice(0, 10).map((s) => (
              <IntelBarRow key={s.slug} label={s.skill} value={s.count} max={employer.skills[0]?.count ?? 1} />
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Countries</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {employer.countries.map((c) => (
              <li key={c.slug} className="flex justify-between">
                <Link href={`/intelligence/locations/${c.slug}`} className="text-accent hover:underline">
                  {c.country}
                </Link>
                <span className="text-muted">{c.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Robot domains</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {employer.categories.map((c) => (
              <li key={c.category} className="flex justify-between">
                <span>{labelCategory(c.category)}</span>
                <span className="text-muted">{c.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Seniority</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {employer.experienceLevels.map((s) => (
              <li key={s.level} className="flex justify-between">
                <span>{labelLevel(s.level)}</span>
                <span className="text-muted">{s.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-line p-6">
        <h2 className="text-lg font-bold">Listed pay distribution</h2>
        <div className="mt-4 space-y-3">
          {employer.histogram.map((bucket) => (
            <IntelBarRow key={bucket.bucket} label={bucket.bucket} value={bucket.count} max={histMax} />
          ))}
        </div>
      </section>
      <MedianPayFootnote />
      <IntelFaqSection faqs={intelFaqsForHub('companies')} />
    </>
  );
}