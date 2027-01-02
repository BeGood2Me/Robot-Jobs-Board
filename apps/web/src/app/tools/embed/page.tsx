import type { Metadata } from 'next';
import Link from 'next/link';
import { CopyCodeBlock } from '@/components/tools/copy-code-block';
import { ToolCrossLinks } from '@/components/tools/tool-cross-links';
import {
  embedIframeHtml,
  embedJobsPreviewPath,
  embedJobsSnippetUrl,
  embedScriptSnippet,
} from '@/lib/embed/snippet';

export const metadata: Metadata = {
  title: 'Embeddable robotics jobs widget',
  description:
    'Add a free live robotics jobs widget to your club site, blog, or newsletter page — RSS-backed listings with links back to RobotJobsBoard.com.',
  alternates: { canonical: '/tools/embed' },
  robots: { index: true, follow: true },
};

const FEED_EXAMPLES = [
  { feed: 'all' as const, limit: 8, label: 'All robotics jobs (default)' },
  { feed: 'humanoid' as const, limit: 5, label: 'Humanoid / legged' },
  { feed: 'amr' as const, limit: 6, label: 'AMR / warehouse' },
  { feed: 'drone' as const, limit: 6, label: 'Drone & aerial' },
  { feed: 'remote' as const, limit: 8, label: 'Remote-friendly' },
];

export default function EmbedDocsPage() {
  const previewSrc = embedJobsPreviewPath({ feed: 'all', limit: 8 });
  const iframeExample = embedJobsSnippetUrl({ feed: 'all', limit: 8 });
  const scriptSnippet = embedScriptSnippet({ feed: 'all', limit: 8 });
  const iframeSnippet = embedIframeHtml({ feed: 'all', limit: 8 });

  return (
    <div className="max-w-3xl">
      <h1 className="text-4xl font-semibold">Embeddable jobs widget</h1>
      <p className="mt-4 text-muted">
        Show live robotics openings on your robotics club, university chapter, or blog. Listings come from the same daily
        ATS snapshot as the main board. Every click opens RobotJobsBoard.com with UTM tracking so we know embeds help
        candidates find roles.
      </p>
      <p className="mt-2 text-sm text-muted">
        Copy-paste snippets below always use <strong className="font-semibold text-foreground">https://www.robotjobsboard.com</strong>{' '}
        so they work on any site. The live preview loads from this server (localhost when developing).
      </p>

      <h2 className="mt-10 text-2xl font-semibold">Live preview</h2>
      <p className="mt-2 text-sm text-muted">Same widget as production; preview does not change the snippet URLs.</p>
      <div className="mt-4 rounded-xl border border-line bg-muted/10 p-4">
        <iframe
          src={previewSrc}
          title="Robotics jobs preview"
          width="100%"
          height="420"
          className="max-w-[420px] border-0"
          loading="lazy"
        />
      </div>

      <h2 className="mt-10 text-2xl font-semibold">Option 1 — iframe (simplest)</h2>
      <p className="mt-2 text-sm text-muted">Works on most site builders (WordPress, Notion, Squarespace).</p>
      <CopyCodeBlock label="Iframe embed URL (src only)" code={iframeExample} />
      <CopyCodeBlock label="Full iframe HTML" code={iframeSnippet} />

      <h2 className="mt-10 text-2xl font-semibold">Option 2 — script embed</h2>
      <p className="mt-2 text-sm text-muted">
        Injects a responsive iframe into a container div. Optional <code className="text-xs">data-host</code> overrides the
        default production origin (same as below).
      </p>
      <CopyCodeBlock label="Script embed" code={scriptSnippet} />

      <h2 className="mt-10 text-2xl font-semibold">Feed examples</h2>
      <p className="mt-2 text-sm text-muted">Copy a ready-made iframe URL or snippet for each feed.</p>
      <ul className="mt-6 space-y-6">
        {FEED_EXAMPLES.map((ex) => {
          const url = embedJobsSnippetUrl(ex);
          const snippet = embedIframeHtml({ ...ex, title: `Robotics jobs — ${ex.label}` });
          return (
            <li key={ex.feed} className="rounded-xl border border-line p-4">
              <h3 className="font-semibold text-foreground">{ex.label}</h3>
              <p className="mt-1 text-xs text-muted">
                <code>feed={ex.feed}</code>, <code>limit={ex.limit}</code>
              </p>
              <CopyCodeBlock label="Iframe URL" code={url} />
              <CopyCodeBlock label="Iframe HTML" code={snippet} />
            </li>
          );
        })}
      </ul>

      <h2 className="mt-10 text-2xl font-semibold">Feed & script options</h2>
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
        <li>
          <code className="text-xs">utm_campaign=…</code> on the iframe URL (default <code className="text-xs">club-widget</code>)
          or <code className="text-xs">data-utm-campaign</code> on the script tag
        </li>
        <li>
          <code className="text-xs">data-host</code> on the script tag — only if you need a non-default board origin
        </li>
      </ul>

      <p className="mt-8 text-sm text-muted">
        Clubs driving traffic?{' '}
        <Link href="/post-a-job" className="underline">
          Post a Featured job
        </Link>{' '}
        so your openings stay visible in feeds and embeds.
      </p>

      <p className="mt-4 text-sm text-muted">
        Prefer RSS in your reader? See the{' '}
        <Link href="/rss" className="underline">
          RSS index
        </Link>
        . For press or club partnerships, email{' '}
        <a href="mailto:hello@robotjobsboard.com" className="underline">
          hello@robotjobsboard.com
        </a>
        .
      </p>
      <ToolCrossLinks />
    </div>
  );
}