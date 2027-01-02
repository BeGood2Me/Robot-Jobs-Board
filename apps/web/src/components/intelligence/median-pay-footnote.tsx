import { medianPayFootnote } from '@/lib/intelligence/format';

export function MedianPayFootnote({ className = 'mt-4 text-xs text-muted' }: { className?: string }) {
  return <p className={className}>{medianPayFootnote}</p>;
}