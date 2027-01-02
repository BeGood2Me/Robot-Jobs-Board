import type { PaySlice } from '@robot-jobs-board/intel';
import { typicalPayPresentation } from '@/lib/intelligence/format';

export function TypicalPayValue({
  slice,
  openings,
  size = 'hero',
}: {
  slice: Pick<PaySlice, 'publishable' | 'median' | 'n'> | null | undefined;
  openings?: number;
  size?: 'hero' | 'card';
}) {
  const p = typicalPayPresentation(slice, { openings });
  if (p.kind === 'median') {
    const medianClass =
      size === 'hero' ? 'text-2xl font-bold tracking-tight' : 'text-xl font-bold tracking-tight';
    return (
      <div>
        <div className={`${medianClass} text-foreground tabular-nums`}>{p.primary}</div>
        {p.secondary && size === 'card' ? (
          <div className="mt-1 text-xs font-normal text-muted">{p.secondary}</div>
        ) : null}
      </div>
    );
  }
  const mutedClass = size === 'hero' ? 'text-lg' : 'text-base';
  return (
    <div className={`${mutedClass} font-semibold leading-snug text-muted`} title={p.detail}>
      {p.primary}
    </div>
  );
}

export function TypicalPayInline({
  slice,
  openings,
}: {
  slice: Pick<PaySlice, 'publishable' | 'median' | 'n'> | null | undefined;
  openings?: number;
}) {
  const p = typicalPayPresentation(slice, { openings });
  if (p.kind === 'median') {
    return (
      <span className="text-foreground">
        <span className="tabular-nums">{p.primary}</span>
        {p.secondary ? (
          <span className="ml-1.5 text-xs font-normal text-muted" title={p.detail}>
            ({p.secondary})
          </span>
        ) : null}
      </span>
    );
  }
  return (
    <span className="text-muted" title={p.detail}>
      {p.primary}
      {p.secondary ? (
        <span className="ml-1.5 text-xs font-normal text-muted/90" title={p.detail}>
          ({p.secondary})
        </span>
      ) : null}
    </span>
  );
}