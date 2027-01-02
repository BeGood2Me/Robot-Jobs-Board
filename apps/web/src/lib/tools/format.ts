export function formatUsd(n: number): string {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

export function formatShare(share: number): string {
  return `${(share * 100).toFixed(1)}%`;
}

/** DOL/OFLC fiscal years run Oct 1 – Sep 30 (e.g. FY2026 = Oct 2025 – Sep 2026). */
export function dolFiscalYearLabel(fy: string): string {
  const y = Number(fy);
  if (!Number.isFinite(y)) return `FY${fy}`;
  return `FY${fy} (Oct ${y - 1}–Sep ${y})`;
}

export function formatToolsDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}