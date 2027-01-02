import type { PaySlice } from '@robot-jobs-board/intel';
import { medianPaySubtext } from '@/lib/intelligence/format';
import { TypicalPayValue } from '@/components/intelligence/typical-pay';

export function MedianPayCard({
  slice,
  openings,
}: {
  slice: Pick<PaySlice, 'publishable' | 'median' | 'n' | 'currency'>;
  openings: number;
}) {
  const sub = medianPaySubtext(slice, { openings });
  return (
    <div className="rounded-2xl border border-line p-5">
      <div className="text-sm font-semibold">Median pay</div>
      <div className="mt-1">
        <TypicalPayValue slice={slice} openings={openings} size="card" />
      </div>
      {sub ? <p className="mt-1 text-xs text-muted">{sub}</p> : null}
    </div>
  );
}