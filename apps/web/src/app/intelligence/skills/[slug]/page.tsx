import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IntelFaqSection } from '@/components/intelligence/intel-answer-box';
import { IntelDataLine } from '@/components/intelligence/intel-data-line';
import { intelFaqsForHub, skillInsight } from '@/lib/intelligence/editorial';
import { IntelBarRow } from '@/components/intelligence/intel-kpi';
import { labelCategory, pct } from '@/lib/intelligence/format';
import { MedianPayCard } from '@/components/intelligence/median-pay-card';
import { MedianPayFootnote } from '@/components/intelligence/median-pay-footnote';
import { intelHubJsonLd } from '@/lib/intelligence/jsonld';
import { formatIntelDataDate, loadIntelAnalytics } from '@/lib/intelligence/load';

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams() {
  const data = await loadIntelAnalytics();
  if (!data) return [];
  return data.skillProfiles.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadIntelAnalytics();
  const profile = data?.skillProfiles.find((s) => s.slug === slug);
  if (!profile) return { title: 'Skill intelligence' };
  const title = `${profile.skill} in robotics job posts (${profile.demand} listings)`;
  const indexable = profile.demand >= 3;
  return {
    title,
    description: `How often ${profile.skill} appears in robotics job ads, top employers, and Median pay when listings disclose salary.`,
    alternates: { canonical: `/intelligence/skills/${slug}` },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: { title, url: `/intelligence/skills/${slug}`, type: 'website' },
  };
}

export default async function IntelligenceSkillPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadIntelAnalytics();
  if (!data) notFound();
  const profile = data.skillProfiles.find((s) => s.slug === slug);
  if (!profile || profile.demand < 1) notFound();

  const generatedLabel = formatIntelDataDate(data.generatedAt);
  const histMax = Math.max(...profile.histogram.map((b) => b.count), 1);
  const jsonLd = intelHubJsonLd({
    title: `${profile.skill} robotics skill intelligence`,
    description: `Demand and pay context for ${profile.skill} in robotics listings.`,
    path: `/intelligence/skills/${slug}`,
    dateModified: data.generatedAt,
    crumbs: [
      { name: 'Robotics jobs', path: '/' },
      { name: 'Intelligence', path: '/intelligence' },
      { name: 'Skills', path: '/intelligence/skills' },
      { name: profile.skill, path: `/intelligence/skills/${slug}` },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">{profile.skill}</h1>
      <p className="mt-3 max-w-3xl text-pretty text-muted">{skillInsight(profile, data)}</p>
      <div className="mt-2">
        <IntelDataLine generatedAt={generatedLabel} activeRoles={data.activeRoleCount} />
      </div>
      <p className="mt-4">
        <Link href={`/?tag=${slug}`} className="font-semibold text-accent hover:underline">
          Filter live jobs for {profile.skill} →
        </Link>
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <MedianPayCard slice={profile.pay} openings={profile.demand} />
        <div className="rounded-2xl border border-line p-5">
          <div className="text-xl font-bold">{profile.demand.toLocaleString('en-US')}</div>
          <div className="text-sm font-semibold">Listings mentioning skill</div>
        </div>
        <div className="rounded-2xl border border-line p-5">
          <div className="text-xl font-bold">{pct(profile.demand, profile.sampleSize)}</div>
          <div className="text-sm font-semibold">Share of board</div>
        </div>
      </div>

      <section className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Pay distribution</h2>
          <div className="mt-4 space-y-3">
            {profile.histogram.map((bucket) => (
              <IntelBarRow key={bucket.bucket} label={bucket.bucket} value={bucket.count} max={histMax} />
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Often appears with</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {profile.cooccurring.map((s) => (
              <li key={s.slug} className="flex justify-between">
                <Link href={`/intelligence/skills/${s.slug}`} className="text-accent hover:underline">
                  {s.skill}
                </Link>
                <span className="text-muted tabular-nums">{s.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Top employers</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {profile.companies.map((c) => (
              <li key={c.companySlug} className="flex justify-between">
                <Link href={`/intelligence/companies/${c.companySlug}`} className="text-accent hover:underline">
                  {c.companyName}
                </Link>
                <span className="text-muted tabular-nums">{c.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line p-6">
          <h2 className="text-lg font-bold">Robot domains</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {profile.categories.map((c) => (
              <li key={c.category} className="flex justify-between">
                <span>{labelCategory(c.category)}</span>
                <span className="text-muted tabular-nums">{c.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <MedianPayFootnote />
      <IntelFaqSection faqs={intelFaqsForHub('skills')} />
    </>
  );
}