import type { Metadata } from 'next';
import { ToolCrossLinks } from '@/components/tools/tool-cross-links';
import { ToolFaqs } from '@/components/tools/tool-faqs';
import { ToolLeadSentence } from '@/components/tools/tool-lead-sentence';
import { ToolProvenance } from '@/components/tools/tool-provenance';
import { VisaHubTable } from '@/components/tools/visa-hub-table';
import { toolsPageGraph } from '@/lib/tools/jsonld';
import { dolFiscalYearLabel } from '@/lib/tools/format';
import { loadVisaHub, visaIngestSummary } from '@/lib/tools/load-visa';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Robotics H-1B visa sponsor checker',
  description:
    'Check which robotics companies on RobotJobsBoard.com matched U.S. Department of Labor H-1B LCA filings, with certified counts and open jobs.',
  alternates: { canonical: '/tools/visa-sponsors' },
};

export default async function VisaSponsorsHubPage() {
  const { bundle, rows, boardGeneratedAt } = await loadVisaHub();
  const withH1b = rows.filter((r) => r.hasFilings);
  const dataAsOf = boardGeneratedAt ?? bundle.generatedAt;
  const fyLabel = dolFiscalYearLabel(bundle.latestFiscalYear);
  const lead = `${withH1b.length} robotics employers on RobotJobsBoard.com had at least one certified H-1B LCA in ${fyLabel} in matched DOL data (${visaIngestSummary(bundle)}).`;

  const faqs = [
    {
      question: 'Does an H-1B filing guarantee sponsorship?',
      answer:
        'No. Past DOL filings do not guarantee a company will sponsor you for a specific role. Always check each job post and ask the recruiter.',
    },
    {
      question: 'Why does my company say “No DOL name match”?',
      answer:
        'We count filings when the DOL employer name matches the company after normalization or a documented alias in data/dol/aliases.json. Similar names with score ≥90 are listed in match-review.json for manual review — we never auto-apply them.',
    },
    {
      question: 'What pay is shown from H-1B data?',
      answer: 'LCAs list offered base wages only. Bonuses, equity, and total compensation are not in DOL disclosure files.',
    },
    {
      question: 'Why federal fiscal year and not calendar year?',
      answer: `DOL publishes H-1B counts by federal fiscal year (Oct–Sep), not calendar year. We use the newest LCA disclosure workbook in data/dol/ — right now that is cumulative ${fyLabel} from ${bundle.ingestLog.lcaSourceFile ?? 'the latest DOL posting'}. When DOL releases a newer quarterly file, drop the .xlsx in data/dol/ and run pnpm visa:refresh.`,
    },
    {
      question: 'Where do job-post sponsorship signals appear?',
      answer:
        'On each company’s visa page we summarize how many open listings clearly mention sponsorship yes or no. On individual job pages we show a badge only when the text is explicit. Silent posts are not treated as “no sponsorship.”',
    },
  ];

  const graph = toolsPageGraph({
    title: 'Robotics H-1B visa sponsor checker',
    description: metadata.description as string,
    path: '/tools/visa-sponsors',
    dateModified: dataAsOf,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Tools', path: '/tools' },
      { name: 'Visa sponsors', path: '/tools/visa-sponsors' },
    ],
    faqs,
    dataset: {
      variableMeasured: ['H-1B certified application count', 'Open robotics job count'],
    },
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Robotics visa sponsor checker</h1>
      <div className="mt-4">
        <ToolLeadSentence>{lead}</ToolLeadSentence>
      </div>
      <p className="mt-4 text-sm text-muted">
        Past filings don&apos;t guarantee a company will sponsor you. Check each job post.
      </p>
      <VisaHubTable
        rows={rows.map(({ record: _record, ...row }) => row)}
        latestFy={bundle.latestFiscalYear}
      />
      <ToolProvenance
        dataAsOf={dataAsOf}
        sampleLabel={`${withH1b.length} employers with FY${bundle.latestFiscalYear} H-1B filings · ${rows.length} on the board`}
        sourceHref="https://www.dol.gov/agencies/eta/foreign-labor/performance"
        sourceLabel="U.S. Department of Labor OFLC disclosure data"
        howWeCount={
          <>
            <p>
              H-1B counts are certified LCAs in {dolFiscalYearLabel(bundle.latestFiscalYear)} for employer names that
              match the company or a documented alias. Source file:{' '}
              {bundle.ingestLog.lcaSourceFile ?? 'DOL LCA disclosure'}. Open job counts are active listings on
              RobotJobsBoard.com on the data date. Job-post sponsorship phrases are on company visa pages and job
              listings when wording is clear — not in the hub table.
            </p>
          </>
        }
      />
      <ToolFaqs faqs={faqs} />
      <ToolCrossLinks />
    </>
  );
}