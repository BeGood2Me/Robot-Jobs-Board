import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IntelFaqSection } from '@/components/intelligence/intel-answer-box';
import { IntelDataLine } from '@/components/intelligence/intel-data-line';
import { intelFaqsForHub } from '@/lib/intelligence/editorial';
import { IntelBarRow } from '@/components/intelligence/intel-kpi';
import { basedOnJobs, labelCategory, labelLevel, medianPaySubtext, payBand, pct } from '@/lib/intelligence/format';
import { MedianPayFootnote } from '@/components/intelligence/median-pay-footnote';
import { TypicalPayInline, TypicalPayValue } from '@/components/intelligence/typical-pay';
import { intelHubJsonLd } from '@/lib/intelligence/jsonld';
import { formatIntelDataDate, loadIntelAnalytics } from '@/lib/intelligence/load';

export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const data = await loadIntelAnalytics();
  const n = data?.salaries.withAdvertisedSalary ?? 0;
  const title = n
    ? `Listed pay in robotics jobs (${n.toLocaleString('en-US')} with compensation text)`
    : 'Listed pay in robotics jobs';
  return {
    title,
    description:
      'Median and range of USD annual pay parsed from robotics job listings. We do not use salary surveys or employer-reported benchmarks.',
    alternates: { canonical: '/intelligence/pay' },
    openGraph: { title, description: 'Pay intelligence from live robotics job ads.', url: '/intelligence/pay', type: 'website' },
  };
}

export default async function IntelligencePayPage() {
  const data = await loadIntelAnalytics();
  if (!data) notFound();
  const generatedLabel = formatIntelDataDate(data.generatedAt);
  const { salaries, compare, overview } = data;
  const usOpenings = overview.countries.find((c) => c.country === 'United States')?.count ?? 0;
  const histMax = Math.max(...salaries.usdAnnualHistogram.map((b) => b.count), 1);
  const roles = compare.roles.filter((r) => r.openings >= 3);
  const jsonLd = intelHubJsonLd({
    title: 'Robotics job pay from listings',
    description: 'Listed compensation analytics for robotics roles.',
    path: '/intelligence/pay',
    dateModified: data.generatedAt,
    crumbs: [
      { name: 'Robotics jobs', path: '/' },
      { name: 'Intelligence', path: '/intelligence' },
      { name: 'Pay', path: '/intelligence/pay' },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Listed pay in robotics jobs</h1>
      <p className="mt-3 max-w-3xl text-muted">
        This page focuses on <strong className="font-semibold text-foreground">USD</strong> annual salary text — mostly
        United States employers. Non-US roles rarely list pay; use{' '}
        <Link href="/intelligence/locations" className="font-semibold text-accent hover:underline">
          Locations
        </Link>{' '}
        for local-currency medians where disclosure exists. Hourly-only and vague posts are excluded.
      </p>
      <div className="mt-2">
        <IntelDataLine generatedAt={generatedLabel} activeRoles={data.activeRoleCount} />
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <IntelStat label="Roles analyzed" value={salaries.sampleSize.toLocaleString('en-US')} />
        <IntelStat
          label="With pay in ad"
          value={`${salaries.withAdvertisedSalary.toLocaleString('en-US')} (${pct(salaries.withAdvertisedSalary, salaries.sampleSize)})`}
        />
        <div className="rounded-2xl border border-line p-5">
          <TypicalPayValue slice={overview.usPay} openings={usOpenings} size="card" />
          <div className="mt-1 text-sm font-semibold text-foreground">US Median pay</div>
          <div className="mt-1 text-xs text-muted">
            {medianPaySubtext(overview.usPay, {
              openings: usOpenings,
              fallback: basedOnJobs(overview.usPay.n),
            })}
          </div>
        </div>
      </div>

      <section className="mt-10 rounded-2xl border border-line p-6">
        <h2 className="text-lg font-bold">Pay distribution (USD annual)</h2>
        <div className="mt-4 space-y-3">
          {salaries.usdAnnualHistogram.map((bucket) => (
            <IntelBarRow key={bucket.bucket} label={bucket.bucket} value={bucket.count} max={histMax} />
          ))}
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-line p-6">
        <h2 className="text-lg font-bold">Pay by seniority</h2>
        <p className="mt-2 text-sm text-muted">
          Median pay needs at least five listings per level with parseable USD annual salary. Entry-level and intern
          posts often omit pay even when other levels disclose it.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2 pr-4 font-semibold">Level</th>
                <th className="py-2 pr-4 font-semibold">Openings</th>
                <th className="py-2 pr-4 font-semibold">Median pay</th>
                <th className="py-2 font-semibold">Listed range (p25–p75)</th>
              </tr>
            </thead>
            <tbody>
              {salaries.bySeniority.map((row) => (
                <tr key={row.level} className="border-b border-line/60">
                  <td className="py-2 pr-4 font-medium">{labelLevel(row.level)}</td>
                  <td className="py-2 pr-4 tabular-nums">{row.openings}</td>
                  <td className="py-2 pr-4">
                    <TypicalPayInline slice={row} openings={row.openings} />
                  </td>
                  <td className="py-2 tabular-nums">{payBand(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-line p-6">
        <h2 className="text-lg font-bold">Pay by robot domain</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2 pr-4 font-semibold">Domain</th>
                <th className="py-2 pr-4 font-semibold">Openings</th>
                <th className="py-2 pr-4 font-semibold">Median pay</th>
                <th className="py-2 font-semibold">Jobs hub</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((row) => (
                <tr key={row.role} className="border-b border-line/60">
                  <td className="py-2 pr-4">
                    <Link href={`/intelligence/pay/${row.role}`} className="font-medium text-accent hover:underline">
                      {labelCategory(row.role)}
                    </Link>
                  </td>
                  <td className="py-2 pr-4 tabular-nums">{row.openings}</td>
                  <td className="py-2 pr-4">
                    <TypicalPayInline slice={row.pay} openings={row.openings} />
                  </td>
                  <td className="py-2">
                    <Link href={`/robots/${row.role}-jobs`} className="text-accent hover:underline">
                      See open roles
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <MedianPayFootnote />
      <IntelFaqSection faqs={intelFaqsForHub('pay')} />
    </>
  );
}

function IntelStat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-line p-5">
      <div className="text-xl font-bold text-foreground">{value}</div>
      <div className="text-sm font-semibold text-foreground">{label}</div>
      {sub ? <div className="mt-1 text-xs text-muted">{sub}</div> : null}
    </div>
  );
}