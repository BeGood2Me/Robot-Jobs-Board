import type { Metadata } from 'next';
import Link from 'next/link';
import { getSiteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Embeddable robotics jobs widget',
  description:
    'Add a free live robotics jobs widget to your club site, blog, or newsletter page — RSS-backed listings with links back to Robot Jobs Board.',
  alternates: { canonical: '/embed' },
};

export default function EmbedDocsPage() {
  const site = getSiteUrl();
  const iframeExample = `${site}/embed/jobs?feed=all&limit=8`;
  const scriptSnippet = `<div id="robotjobsboard-jobs"></div>
<script async src="${site}/rjb-embed.js" data-feed="all" data-limit="8" data-target="robotjobsboard-jobs"></script>`;

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-semibold">Embeddable jobs widget</h1>
      <p className="mt-4 text-muted">
        Show live robotics openings on your robotics club, university chapter, or blog. Listings come from the same daily
        ATS snapshot as the main board. Every click opens Robot Jobs Board with UTM tracking so we know embeds help
        candidates find roles.
      </p>

      <h2 className="mt-10 text-2xl font-semibold">Option 1 — iframe (simplest)</h2>
      <p className="mt-2 text-sm text-muted">Works on most site builders (WordPress, Notion, Squarespace).</p>
      <pre className="mt-4 overflow-x-auto rounded-lg border border-border bg-muted/30 p-4 text-xs">
        {`<iframe
  src="${iframeExample}"
  title="Robotics jobs from Robot Jobs Board"
  width="100%"
  height="420"
  style="border:0;max-width:420px;"
  loading="lazy"></iframe>`}
      </pre>

      <h2 className="mt-10 text-2xl font-semibold">Option 2 — script embed</h2>
      <p className="mt-2 text-sm text-muted">Injects a responsive iframe into a container div.</p>
      <pre className="mt-4 overflow-x-auto rounded-lg border border-border bg-muted/30 p-4 text-xs">{scriptSnippet}</pre>

      <h2 className="mt-10 text-2xl font-semibold">Feed options</h2>
      <ul className="mt-4 list-inside list-disc space-y-2 text-sm">
        <li>
          <code className="text-xs">feed=all</code> — newest robotics jobs (default)
        </li>
        <li>
          <code className="text-xs">feed=humanoid</code> — humanoid / legged roles
        </li>
        <li>
          <code className="text-xs">feed=amr</code> — AMR / warehouse
        </li>
        <li>
          <code className="text-xs">feed=drone</code> — drone & aerial
        </li>
        <li>
          <code className="text-xs">feed=remote</code> — remote-flagged roles
        </li>
        <li>
          <code className="text-xs">limit=3–25</code> — number of rows (default 8)
        </li>
      </ul>

      <p className="mt-8 text-sm text-muted">
        Prefer RSS in your reader? See the <Link href="/rss">RSS index</Link>. For press or club partnerships, email{' '}
        <a href="mailto:hello@robotjobsboard.com" className="underline">
          hello@robotjobsboard.com
        </a>
        .
      </p>
    </div>
  );
}