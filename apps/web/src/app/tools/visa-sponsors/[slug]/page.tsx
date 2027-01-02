import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { VisaCompanyJobs } from '@/components/tools/visa-company-jobs';
import { ToolCrossLinks } from '@/components/tools/tool-cross-links';
import { ToolFaqs } from '@/components/tools/tool-faqs';
import { ToolLeadSentence } from '@/components/tools/tool-lead-sentence';
import { ToolProvenance } from '@/components/tools/tool-provenance';
import { formatToolsDate, formatUsd } from '@/lib/tools/format';
import { toolsPageGraph } from '@/lib/tools/jsonld';
import {
  formatPostSignalLabel,
  getVisaCompanyRecord,
  loadVisaCompanyOpenJobs,
  loadVisaHub,
} from '@/lib/tools/load-visa';
import { getCompanyBySlug } from '@/lib/jobs';
import { companyStaticParams } from '@/lib/snapshot/static-params';

export const revalidate = 86400;
export const dynamicParams = true;

export function generateStaticParams() {
  return companyStaticParams();
}

export async function generateMetadata({
  params,
}: PageProps<'/tools/visa-sponsors/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);
  if (!company) return { title: 'Company not found' };
  const { bundle } = await loadVisaHub();
  const record = getVisaCompanyRecord(bundle, slug, company.name);
  const latest = record.latestFy;
  const indexable =
    (record.dolMatched && (latest?.h1bCertified ?? 0) > 0) ||
    (record.fiscalYears?.some((fy) => fy.h1bCertified > 0) ?? false);
  return {
    title: `${company.name} H-1B visa sponsor history`,
    description: `DOL H-1B and PERM filing counts matched to ${company.name} on RobotJobsBoard.com, plus open robotics jobs.`,
    alternates: { canonical: `/tools/visa-sponsors/${slug}` },
    robots: indexable ? undefined : { index: false, follow: true },
  };
}

export default async function VisaCompanyPage({ params }: PageProps<'/tools/visa-sponsors/[slug]'>) {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);
  if (!company) notFound();

  const { bundle, rows, boardGeneratedAt } = await loadVisaHub();
  const row = rows.find((r) => r.companySlug === slug);
  const record = getVisaCompanyRecord(bundle, slug, company.name);
  const latest = record.latestFy;
  const dataAsOf = boardGeneratedAt ?? bundle.generatedAt;
  const openJobs = await loadVisaCompanyOpenJobs(slug);

  const indexable = record.dolMatched && ((latest?.h1bCertified ?? 0) > 0 || record.fiscalYears.some((f) => f.h1bCertified > 0));

  let lead: string;
  if (!record.dolMatched) {
    lead = `${company.name} is on RobotJobsBoard.com, but no U.S. Department of Labor employer name matched our alias list as of ${formatToolsDate(dataAsOf)}.`;
  } else if (!latest?.h1bCertified) {
    lead = `${company.name} matched DOL employer names, but we counted no certified H-1B LCAs in FY${bundle.latestFiscalYear} in the matched filings.`;
  } else {
    const wagePart =
      latest.wageMedian != null
        ? `, with a median offered base wage of ${formatUsd(latest.wageMedian)} among filings that list wages`
        : '';
    lead = `${company.name} had ${latest.h1bCertified.toLocaleString('en-US')} certified H-1B applications in FY${bundle.latestFiscalYear} in matched DOL data${wagePart}.`;
  }

  const faqs = [
    {
      question: `Does ${company.name} sponsor visas for every role?`,
      answer:
        'Not necessarily. DOL data shows past H-1B labor condition applications, not a promise for future roles. Read each job description and confirm with the employer.',
    },
    {
      question: 'Where do wage numbers come from?',
      answer:
        'From offered base wages on LCAs when employers listed a wage. They exclude bonus, equity, and other compensation.',
    },
    {
      question: 'How do job post mentions work?',
      answer:
        'We scan open job descriptions on RobotJobsBoard.com for clear yes/no language about sponsorship. This page summarizes counts across open roles at this company. Individual job pages show a badge only when the text is explicit. If a post says nothing either way, it is not treated as “no sponsorship.”',
    },
  ];

  const graph = toolsPageGraph({
    title: `${company.name} H-1B visa sponsor history`,
    description: `DOL visa disclosures matched to ${company.name}.`,
    path: `/tools/visa-sponsors/${slug}`,
    dateModified: dataAsOf,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Tools', path: '/tools' },
      { name: 'Visa sponsors', path: '/tools/visa-sponsors' },
      { name: company.name, path: `/tools/visa-sponsors/${slug}` },
    ],
    faqs,
    dataset: { variableMeasured: ['H-1B certified applications', 'PERM filings'] },
  });

  const postLabel = row ? formatPostSignalLabel(row.postSignal) : 'No clear mentions';

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">{company.name} visa sponsorship (H-1B)</h1>
      <div className="mt-4">
        <ToolLeadSentence>{lead}</ToolLeadSentence>
      </div>
      <p className="mt-4 text-sm text-muted">
        Past filings don&apos;t guarantee a company will sponsor you. Check each job post.
      </p>

      <p className="mt-6">
        <Link href={`/companies/${slug}`} className="font-semibold text-accent hover:underline">
          Company profile
        </Link>
        {' · '}
        <Link href="/tools/visa-sponsors/hiring" className="text-accent hover:underline">
          Sponsors hiring by role
        </Link>
      </p>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Job post sponsorship signal</h2>
        <p className="mt-2 text-sm text-muted">
          From {openJobs.total} open listings (text scan, updated with the board): <strong>{postLabel}</strong>
        </p>
      </section>

      {record.fiscalYears.length ? (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">H-1B filings by fiscal year</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="text-left text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-2 pr-6 font-semibold">FY</th>
                  <th className="py-2 pr-6 font-semibold">Certified H-1B</th>
                  <th className="py-2 pr-6 font-semibold">PERM</th>
                  <th className="py-2 font-semibold">Median base</th>
                </tr>
              </thead>
              <tbody>
                {record.fiscalYears.map((fy) => (
                  <tr key={fy.fiscalYear} className="border-b border-line/60">
                    <td className="py-2 pr-6 tabular-nums">{fy.fiscalYear}</td>
                    <td className="py-2 pr-6 tabular-nums">{fy.h1bCertified.toLocaleString('en-US')}</td>
                    <td className="py-2 pr-6 tabular-nums">{fy.permFilings.toLocaleString('en-US')}</td>
                    <td className="py-2 tabular-nums">{fy.wageMedian != null ? formatUsd(fy.wageMedian) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {record.dolMatched && latest ? (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">FY{bundle.latestFiscalYear} detail</h2>
          {latest.topTitles.length ? (
            <div className="mt-6">
              <h3 className="font-semibold text-foreground">Top sponsored job titles</h3>
              <ul className="mt-2 text-sm text-muted">
                {latest.topTitles.slice(0, 5).map((t) => (
                  <li key={t.title}>
                    {t.title} ({t.count.toLocaleString('en-US')} filings
                    {t.medianWage != null ? `, median ${formatUsd(t.medianWage)}` : ''})
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {latest.topCities.length ? (
            <div className="mt-6">
              <h3 className="font-semibold text-foreground">Top worksite cities</h3>
              <ul className="mt-2 text-sm text-muted">
                {latest.topCities.slice(0, 5).map((t) => (
                  <li key={`${t.city}-${t.state}`}>
                    {t.city}, {t.state} ({t.count.toLocaleString('en-US')})
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {openJobs.jobs.length ? (
        <section className="mt-12">
          <h2 className="text-xl font-semibold">Open jobs at {company.name}</h2>
          <div className="mt-4">
            <VisaCompanyJobs jobs={openJobs.jobs} total={openJobs.total} />
          </div>
        </section>
      ) : null}

      {!indexable ? null : (
        <ToolProvenance
          dataAsOf={dataAsOf}
          sampleLabel={
            record.dolMatched
              ? `Matched DOL employer names: ${record.matchedEmployerNames.slice(0, 3).join('; ')}`
              : 'No DOL employer name match'
          }
          sourceHref="https://www.dol.gov/agencies/eta/foreign-labor/performance"
          sourceLabel="U.S. Department of Labor OFLC disclosure data"
          howWeCount={
            <p>
              Certified H-1B counts use LCAs with case status Certified. Employer names must match {company.name} or
              aliases in data/dol/aliases.json. Job badges appear only when description text clearly mentions
              sponsorship or US-citizen-only restrictions.
            </p>
          }
        />
      )}
      <ToolFaqs faqs={faqs} />
      <ToolCrossLinks />
    </>
  );
}