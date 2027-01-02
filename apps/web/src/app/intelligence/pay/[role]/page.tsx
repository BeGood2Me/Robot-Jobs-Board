import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IntelFaqSection } from '@/components/intelligence/intel-answer-box';
import { IntelDataLine } from '@/components/intelligence/intel-data-line';
import { roleInsight } from '@/lib/intelligence/editorial';
import { IntelBarRow } from '@/components/intelligence/intel-kpi';
import {
  labelCategory,
  labelLevel,
  medianPayLabel,
  payBand,
  pct,
} from '@/lib/intelligence/format';
import { MedianPayCard } from '@/components/intelligence/median-pay-card';
import { MedianPayFootnote } from '@/components/intelligence/median-pay-footnote';
import { TypicalPayInline } from '@/components/intelligence/typical-pay';
import { intelHubJsonLd } from '@/lib/intelligence/jsonld';
import { formatIntelDataDate, loadIntelAnalytics } from '@/lib/intelligence/load';

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams() {
  const data = await loadIntelAnalytics();
  if (!data) return [];
  return data.roles.map((r) => ({ role: r.role }));
}

export async function generateMetadata({ params }: { params: Promise<{ role: string }> }): Promise<Metadata> {
  const { role } = await params;
  const data = await loadIntelAnalytics();
  const profile = data?.roles.find((r) => r.role === role);
  if (!profile) return { title: 'Role pay' };
  const label = labelCategory(role);
  const median = medianPayLabel(profile.pay);
  const title = median
    ? `${label} robotics pay — ${median} Median pay (${profile.pay.n} of ${profile.openings} list pay)`
    : `${label} robotics jobs — listed pay (${profile.openings} openings)`;
  const indexable = profile.pay.publishable;
  return {
    title,
    description: `Listed USD annual pay and skills for ${label} robotics roles on Robot Jobs Board.`,
    alternates: { canonical: `/intelligence/pay/${role}` },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: { title, url: `/intelligence/pay/${role}`, type: 'website' },
  };
}

export default async function IntelligenceRolePayPage({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  const data = await loadIntelAnalytics();
  if (!data) notFound();
  const profile = data.roles.find((r) => r.role === role);
  if (!profile || profile.openings < 1) notFound();

  const label = labelCategory(role);
  const generatedLabel = formatIntelDataDate(data.generatedAt);
  const histMax = Math.max(...profile.histogram.map((b) => b.count), 1);
  const faqs = [
    {
      question: `How many ${label} jobs list pay?`,
      answer: `${profile.pay.n} of ${profile.openings} active listings (${pct(profile.pay.n, profile.openings)}) include USD annual pay we could parse from the post.`,
    },
    {
      question: 'Is this from employer salary surveys?',
      answer: 'No. Figures come only from compensation text in public job listings on our board.',
    },
    {
      question: 'Why is Median pay sometimes hidden?',
      answer:
        'We require at least five listings with parseable USD annual pay in the slice. Median pay only reflects disclosed amounts in those posts.',
    },
  ];
  const pageLd = intelHubJsonLd({
    title: `${label} robotics pay`,
    description: `Pay and skills intelligence for ${label} robotics job listings.`,
    path: `/intelligence/pay/${role}`,
    dateModified: data.generatedAt,
    crumbs: [
      { name: 'Robotics jobs', path: '/' },
      { name: 'Intelligence', path: '/intelligence' },
      { name: 'Pay', path: '/intelligence/pay' },
      { name: label, path: `/intelligence/pay/${role}` },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(pageLd) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">{label} — listed pay</h1>
      <p className="mt-3 max-w-3xl text-pretty text-muted">{roleInsight(profile, data)}</p>
      <div className="mt-2">
        <IntelDataLine generatedAt={generatedLabel} activeRoles={data.activeRoleCount} />
      </div>
      <p className="mt-4">
        <Link href={`/robots/${role}-jobs`} className="font-semibold text-accent hover:underline">
          See open {label} jobs →
        </Link>
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <MedianPayCard slice={profile.pay} openings={profile.openings} />
        <div className="rounded-2xl border border-line p-5">
          <div className="text-xl font-bold">{payBand(profile.pay)}</div>
          <div className="text-sm font-semibold">Listed range (p25–p75)</div>
        </div>
        <div className="rounded-2xl border border-line p-5">
          <div className="text-xl font-bold">{pct(profile.pay.n, profile.openings)}</div>
          <div className="text-sm font-semibold">Pay disclosure rate</div>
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
          <h2 className="text-lg font-bold">Skills in these roles</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {profile.skills.slice(0, 12).map((s) => (
              <li key={s.slug} className="flex justify-between gap-2">
                <Link href={`/intelligence/skills/${s.slug}`} className="text-accent hover:underline">
                  {s.skill}
                </Link>
                <span className="text-muted tabular-nums">{s.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-line p-6">
        <h2 className="text-lg font-bold">Pay by seniority</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2 pr-4">Level</th>
                <th className="py-2 pr-4">Openings</th>
                <th className="py-2">Median pay</th>
              </tr>
            </thead>
            <tbody>
              {profile.payBySeniority.map((row) => (
                <tr key={row.level} className="border-b border-line/60">
                  <td className="py-2 pr-4">{labelLevel(row.level)}</td>
                  <td className="py-2 pr-4 tabular-nums">{row.openings}</td>
                  <td className="py-2">
                    <TypicalPayInline slice={row} openings={row.openings} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <MedianPayFootnote />
      <IntelFaqSection faqs={faqs} />
    </>
  );
}