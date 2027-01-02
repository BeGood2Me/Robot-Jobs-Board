import type { CompareFile, MarketOverview, SkillsAnalytics } from '@robot-jobs-board/intel';
import Link from 'next/link';
import {
  basedOnJobs,
  labelCategory,
  labelLevel,
  pct,
  payListedShort,
  medianPaySubtext,
  vsMarketLabel,
} from '@/lib/intelligence/format';
import { IntelBarRow, IntelKpi, IntelKpiGrid } from './intel-kpi';
import { TypicalPayInline, TypicalPayValue } from './typical-pay';

export function MarketOverviewPanel({
  overview,
  skills,
  compare,
}: {
  overview: MarketOverview;
  skills: SkillsAnalytics;
  compare: CompareFile;
}) {
  const geo = overview.countries.filter((c) => c.country !== 'Unspecified').slice(0, 8);
  const geoMax = geo[0]?.count ?? 1;
  const skillBars = skills.topSkills.slice(0, 8);
  const skillMax = skillBars[0]?.count ?? 1;
  const rolePay = compare.roles
    .filter((r) => r.pay.publishable && r.pay.median != null)
    .sort((a, b) => (b.pay.median ?? 0) - (a.pay.median ?? 0))
    .slice(0, 6);
  const expMax = overview.experienceLevels[0]?.count ?? 1;
  const usOpenings = overview.countries.find((c) => c.country === 'United States')?.count ?? 0;
  const remoteHybrid = overview.remote.remote + overview.remote.hybrid;

  return (
    <div className="space-y-10">
      <IntelKpiGrid>
        <IntelKpi
          value={overview.roboticsRelevantJobs.toLocaleString('en-US')}
          label="Active robotics roles"
          sub={`${pct(overview.roboticsRelevantJobs, overview.activeJobs)} of indexed listings`}
        />
        <IntelKpi
          value={<TypicalPayValue slice={overview.usPay} openings={usOpenings} />}
          label="US Median pay"
          sub={`${medianPaySubtext(overview.usPay, { openings: usOpenings, fallback: basedOnJobs(overview.usPay.n) }) ?? basedOnJobs(overview.usPay.n)} · ${payListedShort}`}
        />
        <IntelKpi
          value={overview.withSalary.toLocaleString('en-US')}
          label="Jobs with pay in the ad"
          sub={`${pct(overview.withSalary, overview.roboticsRelevantJobs)} disclose compensation`}
        />
        <IntelKpi value={overview.topSkill ?? '—'} label="Most common skill" sub={basedOnJobs(skills.sampleSize)} />
        <IntelKpi
          value={overview.topCountry ?? '—'}
          label="Top hiring country"
          sub={`${overview.unspecifiedLocations} listings without country`}
        />
        <IntelKpi
          value={remoteHybrid.toLocaleString('en-US')}
          label="Remote & hybrid roles"
          sub={
            <>
              {pct(remoteHybrid, overview.roboticsRelevantJobs)} of active listings ·{' '}
              <Link href="/locations/remote-robotics-jobs" className="font-semibold text-accent hover:underline">
                Remote jobs →
              </Link>
            </>
          }
        />
      </IntelKpiGrid>

      {overview.brief.length ? (
        <section className="rounded-2xl border border-line bg-chip/30 p-6">
          <h2 className="text-lg font-bold text-foreground">Market snapshot</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted">
            {overview.brief.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-2">
        <IntelPanel title="Hiring by country">
          <div className="space-y-3">
            {geo.map((row) => (
              <IntelBarRow key={row.slug} label={row.country} value={row.count} max={geoMax} />
            ))}
          </div>
          <IntelCta href="/intelligence/locations" label="All locations →" />
        </IntelPanel>
        <IntelPanel title="Top skills in job posts">
          <div className="space-y-3">
            {skillBars.map((row) => (
              <IntelBarRow key={row.slug} label={row.skill} value={row.count} max={skillMax} />
            ))}
          </div>
          <IntelCta href="/intelligence/skills" label="Skills intelligence →" />
        </IntelPanel>
        <IntelPanel title="Listed pay by robot domain">
          <div className="space-y-2">
            {rolePay.length ? (
              rolePay.map((row) => (
                <div key={row.role} className="flex items-center justify-between gap-2 text-sm">
                  <Link href={`/intelligence/pay/${row.role}`} className="font-medium text-accent hover:underline">
                    {labelCategory(row.role)}
                  </Link>
                  <span className="tabular-nums text-muted">
                    <TypicalPayInline slice={row.pay} openings={row.openings} /> ·{' '}
                    {vsMarketLabel(row.vsMarket, row.pay.currency)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">Not enough listings with USD annual pay yet.</p>
            )}
          </div>
          <IntelCta href="/intelligence/pay" label="Pay intelligence →" />
        </IntelPanel>
        <IntelPanel title="Experience mix">
          <div className="space-y-3">
            {(overview.experienceLevels ?? []).slice(0, 8).map((row) => (
              <IntelBarRow key={row.level} label={labelLevel(row.level)} value={row.count} max={expMax} />
            ))}
          </div>
        </IntelPanel>
      </div>
    </div>
  );
}

function IntelPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line p-6">
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function IntelCta({ href, label }: { href: string; label: string }) {
  return (
    <p className="mt-4">
      <Link href={href} className="text-sm font-semibold text-accent hover:underline">
        {label}
      </Link>
    </p>
  );
}