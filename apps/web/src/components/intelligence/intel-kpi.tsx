import type { ReactNode } from 'react';

export function IntelKpiGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

export function IntelKpi({ value, label, sub }: { value: ReactNode; label: string; sub?: ReactNode }) {
  return (
    <div className="flex min-h-[8.5rem] flex-col rounded-2xl border border-line bg-background p-5">
      <div className="text-sm font-semibold text-foreground">{label}</div>
      <div className="mt-2 text-2xl font-bold tracking-tight text-foreground">{value}</div>
      {sub ? <div className="mt-auto pt-2 text-xs leading-relaxed text-muted">{sub}</div> : null}
    </div>
  );
}

export function IntelBarRow({
  label,
  value,
  max,
  suffix,
}: {
  label: ReactNode;
  value: number;
  max: number;
  suffix?: string;
}) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium text-foreground [&_a]:font-medium">{label}</span>
        <span className="tabular-nums text-muted">
          {value.toLocaleString('en-US')}
          {suffix ? ` ${suffix}` : ''}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-chip">
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}