import type { Metadata } from 'next';
import Link from 'next/link';
import { ToolCrossLinks } from '@/components/tools/tool-cross-links';
import { toolsPageGraph } from '@/lib/tools/jsonld';

const PAGE_DESCRIPTION =
  'Free tools from RobotJobsBoard.com: H-1B visa sponsor lookup for robotics employers, sponsors hiring this week, and an embeddable jobs widget.';

export const metadata: Metadata = {
  title: 'Free robotics job tools',
  description: PAGE_DESCRIPTION,
  alternates: { canonical: '/tools' },
};

export default function ToolsHubPage() {
  const dateModified = new Date().toISOString();
  const graph = toolsPageGraph({
    title: 'Free robotics job tools',
    description: PAGE_DESCRIPTION,
    path: '/tools',
    dateModified,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Tools', path: '/tools' },
    ],
    faqs: [
      {
        question: 'Are these tools free?',
        answer: 'Yes. Every tool on RobotJobsBoard.com is free for job seekers with no account required.',
      },
      {
        question: 'Where does the data come from?',
        answer:
          'Job counts come from the daily employer ATS snapshot on RobotJobsBoard.com. H-1B figures come from U.S. Department of Labor public disclosure files when matched to board employers.',
      },
    ],
    dataset: { variableMeasured: ['Tool index'] },
  });

  const cards = [
    {
      href: '/tools/visa-sponsors',
      title: 'Robotics visa sponsor checker',
      body: 'See which robotics employers on the board matched DOL H-1B filings (and PERM when bundled), with wages from LCAs where listed.',
    },
    {
      href: '/tools/visa-sponsors/hiring',
      title: 'H-1B sponsors hiring robotics roles',
      body: 'Open roles in the last 7 days at board employers with recent H-1B filings, by job family.',
    },
    {
      href: '/tools/embed',
      title: 'Embeddable jobs widget',
      body: 'Add live robotics listings to your site with a free iframe or script embed.',
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Free tools</h1>
      <p className="mt-4 max-w-2xl text-muted">
        Utilities built on the same daily job snapshot and public visa disclosure data as RobotJobsBoard.com — designed for
        candidates, citations, and quick facts.
      </p>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <li key={card.href}>
            <Link
              href={card.href}
              className="block h-full rounded-xl border border-line p-5 transition-colors hover:border-foreground/30 hover:bg-muted/20"
            >
              <h2 className="text-lg font-semibold text-foreground">{card.title}</h2>
              <p className="mt-2 text-sm text-muted">{card.body}</p>
            </Link>
          </li>
        ))}
      </ul>
      <ToolCrossLinks />
    </>
  );
}