import type { BlogFaq } from '@/lib/blog';
import type { MarketGuideSnapshot } from './snapshot-stats';

export const MARKET_DATA_GUIDE_SLUGS = new Set([
  'robotics-intern-pay-what-job-posts-show-2027',
  'robotics-hiring-q1-2027-what-job-posts-show',
]);

export type HiringQuarterLink = {
  slug: string;
  label: string;
};

/**
 * Quarterly hiring series — in April, add Q2 MDX and append:
 * `{ slug: 'robotics-hiring-q2-2027-what-job-posts-show', label: 'Q2 2027' }`.
 */
export const HIRING_QUARTER_SERIES: HiringQuarterLink[] = [
  { slug: 'robotics-hiring-q1-2027-what-job-posts-show', label: 'Q1 2027' },
];

export function usesMarketGuideData(slug: string): boolean {
  return MARKET_DATA_GUIDE_SLUGS.has(slug);
}

export function marketGuideFaqs(slug: string, stats: MarketGuideSnapshot): BlogFaq[] {
  if (slug === 'robotics-intern-pay-what-job-posts-show-2027') {
    const topEmployer = stats.internPayByEmployer[0];
    const payEmployerNote = topEmployer
      ? ` On the latest snapshot, ${stats.internWithPayCount} listings included pay text; ${topEmployer.count} of those were from ${topEmployer.name}.`
      : '';
    return [
      {
        question: 'Do robotics internship job posts include salary?',
        answer: `Usually no. On the latest Robot Jobs Board snapshot, ${stats.internSampleCount} active listings matched intern or co-op style titles, but only ${stats.internWithPayCount} listed explicit pay in the ATS text we ingest.${payEmployerNote} That is disclosure from postings, not a salary survey.`,
      },
      {
        question: 'What pay do disclosed robotics intern posts show?',
        answer:
          'It varies by employer. Where pay appears, it is often an hourly band on U.S. co-op and summer programs, or an annual figure on new-grad roles on the same careers site. Quote the employer and listing; do not treat one band as a market median.',
      },
      {
        question: 'How should journalists cite robotics intern pay?',
        answer:
          'Cite the employer and the board snapshot date line on this page, note whether pay is hourly or annual, and avoid treating one company’s band as industry standard.',
      },
      {
        question: 'Where can I find robotics internships hiring for 2027?',
        answer:
          'Search the live board for intern or co-op titles and follow company hubs that publish dated program calendars in Q4 and Q1.',
      },
    ];
  }

  if (slug === 'robotics-hiring-q1-2027-what-job-posts-show') {
    return [
      {
        question: 'Is robotics hiring slowing or growing in early 2027?',
        answer: `Job posts are a lagging signal. On the latest snapshot, ${stats.postedLast90Days} of ${stats.activeRoleCount} active listings had a posted date within the prior 90 days when the ATS supplied dates — steady refresh, not a macro forecast.`,
      },
      {
        question: 'What robotics roles are employers hiring for in Q1 2027?',
        answer:
          'Warehouse AMR, field and drone autonomy, industrial applications, and humanoid R&D all appear in live posts. Q1 calendars often emphasize co-ops, field deployment, and production engineering.',
      },
      {
        question: 'Which countries post the most robotics jobs?',
        answer: `On the latest snapshot, the United States led country tags (${stats.usCountryCount}), followed by Germany (${stats.germanyCountryCount}) and smaller clusters elsewhere. Many feeds omit country metadata (${stats.unknownCountryCount} listings).`,
      },
      {
        question: 'Are robotics internships part of Q1 hiring?',
        answer: `Yes. On the same snapshot, ${stats.internSampleCount} titles matched intern or co-op language and ${stats.titlesMentioning2027} mentioned 2027 program dates. See the companion piece on intern pay disclosure.`,
      },
    ];
  }

  return [];
}