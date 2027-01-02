import type { SponsorshipMention } from '@robot-jobs-board/board-tools';

export function SponsorshipPostBadge({ mention }: { mention: SponsorshipMention }) {
  if (mention === null) return null;
  const label = mention === 'yes' ? 'Yes' : 'No';
  const tone =
    mention === 'yes'
      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
      : 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-100';
  return (
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${tone}`}>
      Post mentions sponsorship: {label}
    </span>
  );
}