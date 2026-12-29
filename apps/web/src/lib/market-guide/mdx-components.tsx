import Link from 'next/link';
import { HIRING_QUARTER_SERIES } from './config';
import { formatMarketGuideDataDate, type MarketGuideSnapshot } from './snapshot-stats';

type StatField =
  | 'activeRoleCount'
  | 'postedLast90Days'
  | 'titlesMentioning2027'
  | 'remoteCount'
  | 'internSampleCount'
  | 'internWithPayCount'
  | 'internPayDisclosurePct'
  | 'usCountryCount'
  | 'germanyCountryCount'
  | 'unknownCountryCount';

function formatStat(stats: MarketGuideSnapshot, field: StatField): string {
  const value = stats[field];
  return typeof value === 'number' ? value.toLocaleString('en-US') : String(value);
}

export function createMarketGuideMdxComponents(stats: MarketGuideSnapshot, slug: string) {
  const Stat = ({ field }: { field: StatField }) => <>{formatStat(stats, field)}</>;

  const InternPayEmployerSummary = () => {
    if (stats.internWithPayCount === 0) {
      return <>No listings in the intern sample included pay text on the latest snapshot.</>;
    }
    if (stats.internPayByEmployer.length === 1) {
      const only = stats.internPayByEmployer[0]!;
      return (
        <>
          All <Stat field="internWithPayCount" /> intern-sample listings with pay text on the latest snapshot were from{' '}
          <strong>{only.name}</strong>.
        </>
      );
    }
    return (
      <>
        <Stat field="internWithPayCount" /> intern-sample listings included pay text, spread across{' '}
        {stats.internPayByEmployer.length} employers.
      </>
    );
  };

  const HiringQuarterSeries = () => {
    if (slug !== 'robotics-hiring-q1-2027-what-job-posts-show' || HIRING_QUARTER_SERIES.length < 2) {
      return null;
    }
    return (
      <nav className="mt-8 rounded-xl border border-line bg-card p-4 text-sm text-muted">
        <p className="font-semibold text-foreground">Quarterly hiring series</p>
        <ul className="mt-2 flex flex-wrap gap-3">
          {HIRING_QUARTER_SERIES.map((item) => (
            <li key={item.slug}>
              <Link
                href={`/guides/${item.slug}`}
                className={item.slug === slug ? 'font-semibold text-foreground' : 'underline'}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  };

  return {
    Stat,
    InternPayEmployerSummary,
    HiringQuarterSeries,
  };
}

export function GuideSnapshotDataLine({ stats }: { stats: MarketGuideSnapshot }) {
  return (
    <p className="font-mono text-xs text-muted">
      Data as of {formatMarketGuideDataDate(stats.generatedAt)} ·{' '}
      {stats.activeRoleCount.toLocaleString('en-US')} active roles
    </p>
  );
}

export function marketGuideUpdatedDateLabel(stats: MarketGuideSnapshot): string {
  return stats.generatedAt.slice(0, 10);
}