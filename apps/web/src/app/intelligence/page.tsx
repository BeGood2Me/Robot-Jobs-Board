import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MarketOverviewPanel } from '@/components/intelligence/market-overview';
import { IntelFaqSection } from '@/components/intelligence/intel-answer-box';
import { IntelDataLine } from '@/components/intelligence/intel-data-line';
import { MedianPayFootnote } from '@/components/intelligence/median-pay-footnote';
import { intelFaqsForHub } from '@/lib/intelligence/editorial';
import { intelHubJsonLd } from '@/lib/intelligence/jsonld';
import { formatIntelDataDate, loadIntelAnalytics } from '@/lib/intelligence/load';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Robotics hiring intelligence',
  description:
    'Market overview of robotics job listings: active roles, listed pay, skills demand, and hiring geography from our daily snapshot.',
  alternates: { canonical: '/intelligence' },
  openGraph: {
    title: 'Robotics hiring intelligence',
    description: 'Aggregated pay, skills, and geography from live robotics job listings.',
    url: '/intelligence',
    type: 'website',
  },
};

export default async function IntelligenceOverviewPage() {
  const data = await loadIntelAnalytics();
  if (!data) notFound();
  const generatedLabel = formatIntelDataDate(data.generatedAt);
  const description =
    'Aggregated analytics from active robotics job listings on Robot Jobs Board — pay, skills, employers, and locations.';
  const jsonLd = intelHubJsonLd({
    title: 'Robotics hiring intelligence',
    description,
    path: '/intelligence',
    dateModified: data.generatedAt,
    crumbs: [
      { name: 'Robotics jobs', path: '/' },
      { name: 'Intelligence', path: '/intelligence' },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Robotics hiring intelligence</h1>
      <p className="mt-3 max-w-3xl text-muted">
        Snapshot analytics from our curated robotics job board. Median pay is parsed from listing text only — disclosed
        annual amounts, not surveys or total compensation. US medians are on Overview and Pay; other countries are under
        Locations when posts actually list salary.
      </p>
      <div className="mt-2">
        <IntelDataLine generatedAt={generatedLabel} activeRoles={data.activeRoleCount} />
      </div>
      <div className="mt-10">
        <MarketOverviewPanel overview={data.overview} skills={data.skills} compare={data.compare} />
      </div>
      <MedianPayFootnote className="mt-6 text-xs text-muted" />
      <IntelFaqSection faqs={intelFaqsForHub('overview')} />
    </>
  );
}