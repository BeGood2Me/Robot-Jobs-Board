import type { Metadata } from 'next';
import Link from 'next/link';
import { buildSponsorHiringHub } from '@robot-jobs-board/board-tools';
import { ToolCrossLinks } from '@/components/tools/tool-cross-links';
import { ToolFaqs } from '@/components/tools/tool-faqs';
import { ToolLeadSentence } from '@/components/tools/tool-lead-sentence';
import { ToolProvenance } from '@/components/tools/tool-provenance';
import { NEW_JOB_DAYS } from '@robot-jobs-board/board-tools';
import { toolsPageGraph } from '@/lib/tools/jsonld';
import { loadBoardIntelJobs } from '@/lib/tools/load-board-jobs';
import { loadVisaHub } from '@/lib/tools/load-visa';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'H-1B sponsors hiring robotics roles',
  description:
    'Robotics employers on RobotJobsBoard.com with matched H-1B filings and open roles posted in the last 7 days, by job family.',
  alternates: { canonical: '/tools/visa-sponsors/hiring' },
};

export default async function VisaSponsorsHiringHubPage() {
  const { bundle, rows } = await loadVisaHub();
  const { jobs, generatedAt } = await loadBoardIntelJobs();
  const visaCompanies = bundle.companies.length
    ? bundle.companies
    : rows.map((r) =>
        r.record ?? {
          companySlug: r.companySlug,
          companyName: r.companyName,
          dolMatched: r.dolMatched,
          matchedEmployerNames: [],
          fiscalYears: [],
          latestFy: null,
          priorFy: null,
        },
      );

  const hub = buildSponsorHiringHub(jobs, visaCompanies, generatedAt ?? bundle.generatedAt);
  const matchedSponsors = rows.filter((r) => r.hasFilings).length;
  const totalNew = hub.reduce((s, h) => s + h.summary.totalNewInRole7d, 0);
  const employersNew = hub.reduce((s, h) => s + h.summary.employersNewRole7d, 0);
  const dataAsOf = generatedAt ?? bundle.generatedAt;

  const lead = `${matchedSponsors} board employers matched FY${bundle.latestFiscalYear} H-1B filings; ${employersNew} of them posted at least one matching role in the last ${NEW_JOB_DAYS} days (${totalNew.toLocaleString('en-US')} new role-tagged jobs in that window) on RobotJobsBoard.com as of ${dataAsOf.slice(0, 10)}.`;

  const faqs = [
    {
      question: 'What counts as a “new” job?',
      answer: `A job whose posted date is within the last ${NEW_JOB_DAYS} days on the daily ATS snapshot, classified by job title into a role family.`,
    },
    {
      question: 'Who is a “sponsor” here?',
      answer: `A board employer with at least one certified H-1B LCA in FY${bundle.latestFiscalYear} under a matched DOL employer name.`,
    },
    {
      question: 'Is pay shown on this page?',
      answer: 'No. For posted pay from job ads see Hiring intelligence under Intel on RobotJobsBoard.com.',
    },
  ];

  const graph = toolsPageGraph({
    title: 'H-1B sponsors hiring robotics roles',
    description: metadata.description as string,
    path: '/tools/visa-sponsors/hiring',
    dateModified: dataAsOf,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Tools', path: '/tools' },
      { name: 'Visa sponsors', path: '/tools/visa-sponsors' },
      { name: 'Sponsors hiring', path: '/tools/visa-sponsors/hiring' },
    ],
    faqs,
    dataset: { variableMeasured: ['New job postings (7d)', 'Employers hiring'] },
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">H-1B sponsors hiring robotics roles</h1>
      <div className="mt-4">
        <ToolLeadSentence>{lead}</ToolLeadSentence>
      </div>
      <p className="mt-4 text-sm text-muted">
        <Link href="/tools/visa-sponsors" className="text-accent hover:underline">
          DOL match + wage data for each employer
        </Link>
        {' · '}
        <Link href="/" className="text-accent hover:underline">
          Browse all open robotics jobs
        </Link>
      </p>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="py-2 pr-4 font-semibold">Role family</th>
              <th className="py-2 pr-4 font-semibold">Open (sponsors)</th>
              <th className="py-2 pr-4 font-semibold">New 7d</th>
              <th className="py-2 font-semibold">Employers</th>
            </tr>
          </thead>
          <tbody>
            {hub.map(({ roleFamily, summary }) => (
              <tr key={roleFamily.slug} className="border-b border-line/60">
                <td className="py-2 pr-4">
                  <Link
                    href={`/tools/visa-sponsors/hiring/${roleFamily.slug}`}
                    className="font-medium text-accent hover:underline"
                  >
                    {roleFamily.label}
                  </Link>
                </td>
                <td className="py-2 pr-4 tabular-nums">{summary.totalOpenInRole}</td>
                <td className="py-2 pr-4 tabular-nums">{summary.totalNewInRole7d}</td>
                <td className="py-2 tabular-nums">{summary.employersHiringRole}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ToolProvenance
        dataAsOf={dataAsOf}
        sampleLabel={`${jobs.length.toLocaleString('en-US')} open jobs on the board`}
        sourceHref="https://www.robotjobsboard.com/"
        sourceLabel="RobotJobsBoard.com daily ATS snapshot"
        howWeCount={
          <>
            <p>
              Sponsors are board employers with matched DOL H-1B data. Role families come from job title keywords; a job
              belongs to at most one family. New jobs use the posting date on the employer careers page as captured in
              ingest.
            </p>
          </>
        }
      />
      <ToolFaqs faqs={faqs} />
      <ToolCrossLinks />
    </>
  );
}