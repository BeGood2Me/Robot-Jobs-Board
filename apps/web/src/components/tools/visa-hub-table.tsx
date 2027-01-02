'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { VisaHubTableRow } from '@/lib/tools/load-visa';
import { formatUsd } from '@/lib/tools/format';

export function VisaHubTable({ rows, latestFy }: { rows: VisaHubTableRow[]; latestFy: string }) {
  const [q, setQ] = useState('');

  const [showAll, setShowAll] = useState(false);

  const { filtered, hiddenCount } = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const withSignal = rows.filter((r) => r.hasFilings || r.hasSignal);
    const base = showAll ? rows : withSignal;
    let list = base;
    if (needle) {
      list = list.filter((r) => r.companyName.toLowerCase().includes(needle));
    }
    const sorted = [...list].sort(
      (a, b) => b.h1bLatestCount - a.h1bLatestCount || a.companyName.localeCompare(b.companyName),
    );
    return { filtered: sorted, hiddenCount: rows.length - withSignal.length };
  }, [q, rows, showAll]);

  return (
    <div className="mt-8">
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-foreground">Search companies</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="rounded-lg border border-line bg-background px-3 py-2"
            placeholder="Company name"
          />
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={showAll}
            onChange={(e) => setShowAll(e.target.checked)}
            className="size-4 rounded border-line"
          />
          Show all board companies ({rows.length.toLocaleString('en-US')})
        </label>
        <p className="text-sm text-muted">
          Showing {filtered.length.toLocaleString('en-US')} employers
          {!showAll && hiddenCount > 0
            ? ` with DOL filings or clear job-post sponsorship language (${hiddenCount.toLocaleString('en-US')} others hidden)`
            : ''}
          . Open a company for post counts; job pages show a badge only when wording is explicit.
        </p>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="py-2 pr-3 font-semibold">Company</th>
              <th className="py-2 pr-3 font-semibold">H-1B filings FY{latestFy}</th>
              <th className="py-2 pr-3 font-semibold">Median offered base</th>
              <th className="py-2 pr-3 font-semibold">Top sponsored title</th>
              <th className="py-2 font-semibold">Open jobs</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.companySlug} className="border-b border-line/60 align-top">
                <td className="py-2 pr-3">
                  <Link
                    href={`/tools/visa-sponsors/${row.companySlug}`}
                    className="font-medium text-accent hover:underline"
                  >
                    {row.companyName}
                  </Link>
                </td>
                <td className="py-2 pr-3 tabular-nums">{row.hasFilings ? row.h1bLatestCount.toLocaleString('en-US') : '—'}</td>
                <td className="py-2 pr-3 tabular-nums">
                  {row.medianOfferedBase != null ? formatUsd(row.medianOfferedBase) : '—'}
                </td>
                <td className="py-2 pr-3 text-muted">{row.topSponsoredTitle ?? '—'}</td>
                <td className="py-2 tabular-nums">{row.openJobs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length ? (
        <p className="mt-4 text-sm text-muted">
          {q.trim() ? 'No companies match your search.' : 'No companies to show.'}
        </p>
      ) : null}
    </div>
  );
}