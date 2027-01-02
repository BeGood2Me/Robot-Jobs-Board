import type {
  EmployerProfile,
  IntelDashboard,
  LocationProfile,
  RoleProfile,
  SkillProfile,
} from '@robot-jobs-board/intel';
import { formatPayLocalized, labelCategory, pct } from '@/lib/intelligence/format';

export function locationInsight(location: LocationProfile, data: IntelDashboard): string {
  const topSkill = location.skills[0];
  const topDomain = location.categories[0];
  const topCity = location.cities[0];
  const median =
    location.pay.publishable && location.pay.median != null
      ? formatPayLocalized(location.pay.median, location.pay.currency ?? 'USD')
      : null;
  const parts = [
    `${location.country} accounts for ${location.openings} of ${data.activeRoleCount.toLocaleString('en-US')} active board roles (${pct(location.openings, data.activeRoleCount)}).`,
    topDomain
      ? `Roles skew toward ${labelCategory(topDomain.category)} (${topDomain.count} listings).`
      : null,
    topSkill ? `The most common skill tag is ${topSkill.skill} (${topSkill.count} posts).` : null,
    topCity ? `${topCity.city} is the busiest city in this snapshot (${topCity.count} roles).` : null,
    median
      ? `Median pay among posts that disclose annual salary in local currency is about ${median} (${location.pay.n} of ${location.openings} listings).`
      : `Fewer than five posts here list a comparable full-year salary, so Median pay is not shown.`,
  ].filter(Boolean);
  return parts.join(' ');
}

export function skillInsight(profile: SkillProfile, data: IntelDashboard): string {
  const topCo = profile.companies[0];
  const topDomain = profile.categories[0];
  const share = Math.round(profile.share * 100);
  const median =
    profile.pay.publishable && profile.pay.median != null
      ? formatPayLocalized(profile.pay.median, profile.pay.currency ?? 'USD')
      : null;
  return [
    `${profile.skill} appears in ${profile.demand} active listings (${share}% of the ${data.activeRoleCount.toLocaleString('en-US')} roles on the board).`,
    topCo ? `${topCo.companyName} mentions it most often among employers (${topCo.count} jobs).` : null,
    topDomain ? `It is especially common in ${labelCategory(topDomain.category)} roles (${topDomain.count}).` : null,
    median
      ? `Median pay on posts that mention ${profile.skill} and disclose annual salary is about ${median} (${profile.pay.n} listings).`
      : null,
  ]
    .filter(Boolean)
    .join(' ');
}

export function employerInsight(employer: EmployerProfile): string {
  const topSkill = employer.skills[0];
  const topCountry = employer.countries[0];
  const median =
    employer.pay.publishable && employer.pay.median != null
      ? formatPayLocalized(employer.pay.median, employer.pay.currency ?? 'USD')
      : null;
  return [
    `${employer.companyName} has ${employer.openings} robotics roles on the board right now.`,
    topSkill ? `The strongest skill signal is ${topSkill.skill} (${topSkill.count} posts).` : null,
    topCountry ? `Most roles are tied to ${topCountry.country} (${topCountry.count}).` : null,
    median ? `Median pay among their posts that disclose annual salary is about ${median} (${employer.pay.n} of ${employer.openings} roles).` : null,
  ]
    .filter(Boolean)
    .join(' ');
}

export function roleInsight(profile: RoleProfile, data: IntelDashboard): string {
  const label = labelCategory(profile.role);
  const topSkill = profile.skills[0];
  const median =
    profile.pay.publishable && profile.pay.median != null
      ? formatPayLocalized(profile.pay.median, profile.pay.currency ?? 'USD')
      : null;
  return [
    `${label} roles make up ${profile.openings} active listings (${pct(profile.openings, data.activeRoleCount)} of the board).`,
    topSkill ? `${topSkill.skill} is the top skill tag in this group (${topSkill.count}).` : null,
    median ? `Median pay among posts that disclose USD annual salary is about ${median} (${profile.pay.n} of ${profile.openings} roles).` : null,
  ]
    .filter(Boolean)
    .join(' ');
}

export function intelFaqsForHub(hub: 'overview' | 'pay' | 'skills' | 'locations' | 'companies'): Array<{
  question: string;
  answer: string;
}> {
  const common = {
    question: 'Where does this data come from?',
    answer:
      'Robot Jobs Board ingests public ATS feeds daily. Intelligence recomputes from the same snapshot as the job board — no separate surveys or third-party salary databases.',
  };
  const payGate = {
    question: 'Why is Median pay sometimes missing?',
    answer:
      'Median pay needs at least five job posts in a group with parseable full-year salary text. Hourly-only, equity-only, or vague posts are excluded. It describes disclosed pay on our board, not total compensation or the whole market.',
  };
  if (hub === 'overview') {
    return [
      common,
      payGate,
      {
        question: 'Why is there no global median salary?',
        answer:
          'Most employers outside the US do not list pay in job posts. Overview shows US Median pay when enough US listings disclose USD annual salary. Country pages under Locations show local-currency medians only where posts disclose pay.',
      },
      {
        question: 'How often does Intel update?',
        answer:
          'After each daily snapshot ingest, the same refresh cycle that updates live job listings refreshes these analytics.',
      },
    ];
  }
  if (hub === 'pay') {
    return [
      common,
      payGate,
      {
        question: 'Why does Pay focus on the United States?',
        answer:
          'USD annual salary text appears mostly on US postings. This page aggregates those listings. For Germany, UK, and other markets, open Locations — many countries will show “No salary shown” or “Too few salaries listed” because ads omit pay.',
      },
    ];
  }
  if (hub === 'skills') {
    return [
      common,
      { question: 'How are skills detected?', answer: 'Skills come from curated tags on each job (ROS 2, Python, CUDA, etc.), aligned with filters on the main job board.' },
    ];
  }
  if (hub === 'locations') {
    return [
      common,
      payGate,
      { question: 'Do remote jobs count toward a country?', answer: 'Jobs are grouped by the country on the posting. Remote roles appear under the country the employer lists.' },
    ];
  }
  return [common, payGate, { question: 'Is this the same as the company job page?', answer: 'Company hubs list individual jobs. This employer intelligence page summarizes skills, geography, and pay disclosure across all their open robotics roles.' }];
}