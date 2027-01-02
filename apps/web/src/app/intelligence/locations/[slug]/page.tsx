import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IntelFaqSection } from '@/components/intelligence/intel-answer-box';
import { IntelDataLine } from '@/components/intelligence/intel-data-line';
import { intelFaqsForHub, locationInsight } from '@/lib/intelligence/editorial';
import { IntelBarRow } from '@/components/intelligence/intel-kpi';
import { labelCategory, labelLevel } from '@/lib/intelligence/format';
import { MedianPayCard } from '@/components/intelligence/median-pay-card';
import { MedianPayFootnote } from '@/components/intelligence/median-pay-footnote';
import { intelHubJsonLd } from '@/lib/intelligence/jsonld';
import { countryJobsHubHref } from '@/lib/intelligence/jobs-hub';
import { formatIntelDataDate, loadIntelAnalytics } from '@/lib/intelligence/load';

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams() {
  const data = await loadIntelAnalytics();
  if (!data) return [];
  return data.locations.filter((l) => l.openings >= 3).map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadIntelAnalytics();
  const location = data?.locations.find((l) => l.slug === slug);
  if (!location) return { title: 'Location intelligence' };
  const title = `${location.country} robotics jobs — ${location.openings} openings (hiring intelligence)`;
  const indexable = location.openings >= 3;
  return {
    title,
    description: `Robotics hiring, skills, and listed pay for ${location.country} from our daily job snapshot.`,
    alternates: { canonical: `/intelligence/locations/${slug}` },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: { title, url: `/intelligence/locations/${slug}`, type: 'website' },
  };
}

export default async function IntelligenceLocationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadIntelAnalytics();
  if (!data) notFound();
  const location = data.locations.find((l) => l.slug === slug);
  if (!location || location.openings < 1) notFound();

  const generatedLabel = formatIntelDataDate(data.generatedAt);
  const histMax = Math.max(...location.histogram.map((b) => b.count), 1);
  const jobsPath = countryJobsHubHref(slug);
  const jsonLd = intelHubJsonLd({
    title: `${location.country} robotics hiring`,
    description: `Intelligence for robotics roles in ${location.country}.`,
    path: `/intelligence/locations/${slug}`,
    dateModified: data.generatedAt,
    crumbs: [
      { name: 'Robotics jobs', path: '/' },
      { name: 'Intelligence', path: '/intelligence' },
      { name: 'Locations', path: '/intelligence/locations' },
      { name: location.country, path: `/intelligence/locations/${slug}` },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">{location.country}</h1>
      <p className="mt-3 max-w-3xl text-pretty text-muted">{locationInsight(location, data)}</p>
      <div className="mt-2">
        <IntelDataLine generatedAt={generatedLabel} activeRoles={data.activeRoleCount} />
      </div>
      {jobsPath ? (
        <p className="mt-4">
          <Link href={jobsPath} className="font-semibold text-accent hover:underline">
            See open robotics jobs in {location.country} →
          </Link>
        </p>
      ) : (
        <p className="mt-4">
          <Link href="/board" className="font-semibold text-accent hover:underline">
            Browse the job board →
          </Link>
        </p>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line p-5">
          <div className="text-xl font-bold">{location.openings.toLocaleString('en-US')}</div>
          <div className="text-sm font-semibold">Openings</div>
        </div>
        <MedianPayCard slice={location.pay} openings={location.openings} />
        <div className="rounded-2xl border border-line p-5">
          <div className="text-xl font-bold">{location.remote.remote + location.remote.hybrid}</div>
          <div className="text-sm font-semibold">Remote / hybrid roles</div>
        </div>
      </div>

      <section className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Top employers</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {location.employers.map((e) => (
              <li key={e.companySlug} className="flex justify-between">
                <Link href={`/intelligence/companies/${e.companySlug}`} className="text-accent hover:underline">
                  {e.companyName}
                </Link>
                <span className="text-muted tabular-nums">{e.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Skills</h2>
          <div className="mt-4 space-y-3">
            {location.skills.slice(0, 10).map((s) => (
              <IntelBarRow
                key={s.slug}
                label={s.skill}
                value={s.count}
                max={location.skills[0]?.count ?? 1}
              />
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Robot domains</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {location.categories.map((c) => (
              <li key={c.category} className="flex justify-between">
                <span>{labelCategory(c.category)}</span>
                <span className="text-muted">{c.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Cities hiring in {location.country}</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {location.cities.map((c) => (
              <li key={c.city} className="flex justify-between">
                <span>{c.city}</span>
                <span className="text-muted tabular-nums">{c.count} roles</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Seniority mix</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {location.seniority.map((s) => (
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
          {location.histogram.map((bucket) => (
            <IntelBarRow key={bucket.bucket} label={bucket.bucket} value={bucket.count} max={histMax} />
          ))}
        </div>
      </section>
      <MedianPayFootnote />
      <IntelFaqSection faqs={intelFaqsForHub('locations')} />
    </>
  );
}