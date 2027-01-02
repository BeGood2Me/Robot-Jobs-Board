import Link from 'next/link';

export function ToolCrossLinks({ showPostJob }: { showPostJob?: boolean }) {
  return (
    <nav className="mt-10 flex flex-wrap gap-3 text-sm" aria-label="Related tools">
      <Link href="/tools" className="rounded-full border border-line px-3 py-1 font-semibold hover:bg-chip">
        All tools
      </Link>
      <Link href="/tools/visa-sponsors" className="rounded-full border border-line px-3 py-1 font-semibold hover:bg-chip">
        Visa sponsors
      </Link>
      <Link
        href="/tools/visa-sponsors/hiring"
        className="rounded-full border border-line px-3 py-1 font-semibold hover:bg-chip"
      >
        Sponsors hiring
      </Link>
      <Link href="/intelligence" className="rounded-full border border-line px-3 py-1 font-semibold hover:bg-chip">
        Intel
      </Link>
      <Link href="/" className="rounded-full border border-line px-3 py-1 font-semibold hover:bg-chip">
        Jobs
      </Link>
      {showPostJob ? (
        <Link href="/post-a-job" className="rounded-full bg-foreground px-3 py-1 font-semibold text-background">
          Post a robotics job
        </Link>
      ) : null}
    </nav>
  );
}