import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IntelFaqSection } from '@/components/intelligence/intel-answer-box';
import { IntelDataLine } from '@/components/intelligence/intel-data-line';
import { intelFaqsForHub } from '@/lib/intelligence/editorial';
import { IntelBarRow } from '@/components/intelligence/intel-kpi';
import { pct } from '@/lib/intelligence/format';
import { intelHubJsonLd } from '@/lib/intelligence/jsonld';
import { formatIntelDataDate, loadIntelAnalytics } from '@/lib/intelligence/load';

export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const data = await loadIntelAnalytics();
  const top = data?.skills.topSkills[0];
  const title = top
    ? `Skills in robotics job posts (${top.skill} most common)`
    : 'Skills in robotics job posts';
  return {
    title,
    description: 'Which programming, robotics, and ML skills appear most often in active robotics job listings.',
    alternates: { canonical: '/intelligence/skills' },
    openGraph: { title, url: '/intelligence/skills', type: 'website' },
  };
}

export default async function IntelligenceSkillsPage() {
  const data = await loadIntelAnalytics();
  if (!data) notFound();
  const generatedLabel = formatIntelDataDate(data.generatedAt);
  const skills = data.skills.topSkills;
  const max = skills[0]?.count ?? 1;
  const jsonLd = intelHubJsonLd({
    title: 'Robotics skills demand',
    description: 'Skill frequency in robotics job listings.',
    path: '/intelligence/skills',
    dateModified: data.generatedAt,
    crumbs: [
      { name: 'Robotics jobs', path: '/' },
      { name: 'Intelligence', path: '/intelligence' },
      { name: 'Skills', path: '/intelligence/skills' },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Skills in robotics job posts</h1>
      <p className="mt-3 max-w-3xl text-muted">
        Skills come from structured tags on our board, aligned with how candidates filter jobs. Share is relative to{' '}
        {data.skills.sampleSize.toLocaleString('en-US')} active roles in the latest snapshot.
      </p>
      <div className="mt-2">
        <IntelDataLine generatedAt={generatedLabel} activeRoles={data.activeRoleCount} />
      </div>
      <section className="mt-10 rounded-2xl border border-line p-6">
        <div className="space-y-3">
          {skills.map((row) => (
            <IntelBarRow
              key={row.slug}
              label={
                <Link href={`/intelligence/skills/${row.slug}`} className="text-accent hover:underline">
                  {row.skill}
                </Link>
              }
              value={row.count}
              max={max}
              suffix={pct(row.count, data.skills.sampleSize)}
            />
          ))}
        </div>
      </section>
      <IntelFaqSection faqs={intelFaqsForHub('skills')} />
    </>
  );
}