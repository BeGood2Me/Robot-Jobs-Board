import type { ReactNode } from 'react';
import { formatToolsDate } from '@/lib/tools/format';

export function ToolProvenance({
  dataAsOf,
  sampleLabel,
  sourceHref,
  sourceLabel,
  howWeCount,
}: {
  dataAsOf: string;
  sampleLabel: string;
  sourceHref: string;
  sourceLabel: string;
  howWeCount: ReactNode;
}) {
  return (
    <section className="mt-8 rounded-xl border border-line bg-muted/20 p-4 text-sm text-muted">
      <p>
        <span className="font-semibold text-foreground">Data as of</span> {formatToolsDate(dataAsOf)} · {sampleLabel}
      </p>
      <p className="mt-2">
        <span className="font-semibold text-foreground">Source</span>{' '}
        <a href={sourceHref} className="text-accent underline" rel="noopener noreferrer">
          {sourceLabel}
        </a>
      </p>
      <div className="mt-4">
        <h2 className="text-sm font-semibold text-foreground">How we count</h2>
        <div className="mt-2 space-y-2">{howWeCount}</div>
      </div>
    </section>
  );
}