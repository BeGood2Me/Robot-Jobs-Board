import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { buildSponsorHiringForRole, getRoleFamilyBySlug, ROBOTICS_ROLE_FAMILIES } from '@robot-jobs-board/board-tools';
import { ToolCrossLinks } from '@/components/tools/tool-cross-links';
import { ToolFaqs } from '@/components/tools/tool-faqs';
import { ToolLeadSentence } from '@/components/tools/tool-lead-sentence';
import { SponsorHiringJobList } from '@/components/tools/sponsor-hiring-job-list';
import { ToolProvenance } from '@/components/tools/tool-provenance';
import { NEW_JOB_DAYS } from '@robot-jobs-board/board-tools';
import { toolsPageGraph } from '@/lib/tools/jsonld';
import { loadBoardIntelJobs } from '@/lib/tools/load-board-jobs';
import { loadVisaHub } from '@/lib/tools/load-visa';

export const revalidate = 86400;

export function generateStaticParams() {
  return ROBOTICS_ROLE_FAMILIES.map((f) => ({ roleSlug: f.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<'/tools/visa-sponsors/hiring/[roleSlug]'>): Promise<Metadata> {
  const { roleSlug } = await params;
  const family = getRoleFamilyBySlug(roleSlug);
  if (!family) return { title: 'Role not found' };
  return {
    title: `H-1B sponsors hiring ${family.label.toLowerCase()} roles`,
    description: `Robotics employers with matched H-1B filings and open ${family.label.toLowerCase()} jobs on RobotJobsBoard.com.`,
    alternates: { canonical: `/tools/visa-sponsors/hiring/${roleSlug}` },
  };
}

export default async function VisaSponsorsHiringRolePage({
  params,
  searchParams,
}: PageProps<'/tools/visa-sponsors/hiring/[roleSlug]'>) {
  const { roleSlug } = await params;
  const sp = await searchParams;
  const strictPosts = sp?.strict === '1';
  const family = getRoleFamilyBySlug(roleSlug);
  if (!family) notFound();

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

  const dataAsOf = generatedAt ?? bundle.generatedAt;
  const summary = buildSponsorHiringForRole(roleSlug, jobs, visaCompanies, dataAsOf, {
    excludeExplicitNoSponsorship: strictPosts,
  });
  if (!summary) notFound();

  const lead = `${summary.employersNewRole7d} H-1B-matched robotics employers on RobotJobsBoard.com posted at least one ${family.label.toLowerCase()} role in the last ${NEW_JOB_DAYS} days (${summary.totalNewInRole7d.toLocaleString('en-US')} such jobs, ${summary.totalOpenInRole.toLocaleString('en-US')} open in this family at sponsors) as of ${dataAsOf.slice(0, 10)}.`;

  const faqs = [
    {
      question: `How are ${family.label.toLowerCase()} jobs classified?`,
      answer: 'By keywords in the job title only, using a fixed ordered rule list. Ambiguous titles may be excluded.',
    },
    {
      question: 'Why is a sponsor missing?',
      answer:
        'Either the employer had no DOL name match, no recent H-1B filings in our data, or no open roles in this title family on the board.',
    },
    {
      question: 'Where is visa wage data?',
      answer: 'Company-level LCA wages live on each employer’s visa sponsor page under Tools.',
    },
  ];

  const graph = toolsPageGraph({
    title: `H-1B sponsors hiring ${family.label.toLowerCase()} roles`,
    description: `Open ${family.label.toLowerCase()} jobs at H-1B matched robotics employers.`,
    path: `/tools/visa-sponsors/hiring/${roleSlug}`,
    dateModified: dataAsOf,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Tools', path: '/tools' },
      { name: 'Sponsors hiring', path: '/tools/visa-sponsors/hiring' },
      { name: family.label, path: `/tools/visa-sponsors/hiring/${roleSlug}` },
    ],
    faqs,
    dataset: { variableMeasured: ['Open jobs', 'New jobs (7d)'] },
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">H-1B sponsors hiring {family.label.toLowerCase()} roles</h1>
      <div className="mt-4">
        <ToolLeadSentence>{lead}</ToolLeadSentence>
      </div>
      <p className="mt-4 text-sm text-muted">
        <Link href="/tools/visa-sponsors" className="text-accent hover:underline">
          Visa sponsor checker
        </Link>
        {' · '}
        <Link href="/tools/visa-sponsors/hiring" className="text-accent hover:underline">
          All role families
        </Link>
        {' · '}
        <Link href="/" className="text-accent hover:underline">
          Main job board
        </Link>
        {strictPosts ? (
          <>
            {' · '}
            <Link href={`/tools/visa-sponsors/hiring/${roleSlug}`} className="text-accent hover:underline">
              Show all open roles
            </Link>
          </>
        ) : (
          <>
            {' · '}
            <Link href={`/tools/visa-sponsors/hiring/${roleSlug}?strict=1`} className="text-accent hover:underline">
              Hide posts that refuse sponsorship
            </Link>
          </>
        )}
      </p>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="py-2 pr-4 font-semibold">Employer</th>
              <th className="py-2 pr-4 font-semibold">Open in family</th>
              <th className="py-2 pr-4 font-semibold">New 7d</th>
              <th className="py-2 font-semibold">All open jobs</th>
            </tr>
          </thead>
          <tbody>
            {summary.rows.map((row) => (
              <tr key={row.companySlug} className="border-b border-line/60">
                <td className="py-2 pr-4">
                  <Link
                    href={`/tools/visa-sponsors/${row.companySlug}`}
                    className="font-medium text-accent hover:underline"
                  >
                    {row.companyName}
                  </Link>
                </td>
                <td className="py-2 pr-4 tabular-nums">{row.openInRole}</td>
                <td className="py-2 pr-4 tabular-nums">{row.newInRole7d}</td>
                <td className="py-2 tabular-nums">
                  <Link href={`/companies/${row.companySlug}`} className="text-accent hover:underline">
                    {row.openTotal}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {summary.rows.length === 0 ? (
        <p className="mt-6 text-sm text-muted">Not enough data yet — no sponsor in this role family on the board.</p>
      ) : null}
      <SponsorHiringJobList jobs={summary.jobLinks} />
      <ToolProvenance
        dataAsOf={dataAsOf}
        sampleLabel={`${summary.matchedSponsorCount} matched H-1B sponsors on the board`}
        sourceHref="https://www.robotjobsboard.com/"
        sourceLabel="RobotJobsBoard.com job snapshot"
        howWeCount={
          <p>
            Employers must match DOL H-1B data and have at least one open job whose title classifies as {family.label}.
            New jobs are those posted within {NEW_JOB_DAYS} days of the data date.
          </p>
        }
      />
      <ToolFaqs faqs={faqs} />
      <ToolCrossLinks />
    </>
  );
}