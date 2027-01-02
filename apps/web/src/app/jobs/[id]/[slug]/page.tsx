import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { directApplyUrl } from '@robot-jobs-board/ingestion/apply-url';
import { ApplyNowLink } from '@/components/apply-now-link';
import { FeatureJobButton } from '@/components/feature-job-button';
import { JobCard } from '@/components/job-card';
import { jobPostingJsonLd } from '@/lib/jsonld';
import { resolveJobPostingPostalCode } from '@/lib/job-posting-postal';
import { getJobById, getGoneJobById, getGoneJobBySlug, relatedJobs } from '@/lib/jobs';
import { sanitizeJobHtml } from '@/lib/sanitize';
import { formatCompensationDisplay } from '@/lib/compensation';
import { jobPageDescription, jobPagePath, jobPageTitle } from '@/lib/seo';
import {
  isEmployerFeaturedUpsellEligible,
  isPaidFeatured,
  isPartnerFeatured,
} from '@/lib/is-featured';
import { employmentLabel, formatJobListedAt, seniorityLabel, workplaceLabel } from '@/lib/site';
import { JobListingBadge } from '@/components/job-listing-badge';
import { PartnerSponsoredDisclosure } from '@/components/partner-sponsored-disclosure';
import { SponsorshipPostBadge } from '@/components/tools/sponsorship-post-badge';
import { classifySponsorshipMention } from '@/lib/tools/load-visa';

export const revalidate = 86400;

async function resolveGoneJob(id: string, slug: string) {
  return (await getGoneJobById(id)) ?? (await getGoneJobBySlug(slug));
}

export async function generateMetadata({ params }: PageProps<'/jobs/[id]/[slug]'>): Promise<Metadata> {
  const { id, slug } = await params;
  const job = await getJobById(id, slug);
  if (job) {
    const canonical = jobPagePath(job);
    const title = jobPageTitle(job);
    const description = jobPageDescription(job);
    return {
      title,
      description,
      alternates: { canonical },
      openGraph: {
        title,
        description,
        url: canonical,
        type: 'website',
      },
      twitter: {
        card: 'summary',
        title,
        description,
      },
    };
  }

  const gone = await resolveGoneJob(id, slug);
  if (gone) {
    return {
      title: `${gone.title} – Job closed`,
      robots: { index: false, follow: true },
    };
  }

  return {
    title: 'Job not found',
    robots: { index: false, follow: false },
  };
}

export default async function JobDetailPage({ params }: PageProps<'/jobs/[id]/[slug]'>) {
  const { id, slug } = await params;
  const job = await getJobById(id, slug);
  if (!job) {
    const gone = await resolveGoneJob(id, slug);
    if (gone) permanentRedirect(`/companies/${gone.company.slug}`);
    notFound();
  }
  if (job.slug !== slug || job.id !== id) permanentRedirect(`/jobs/${job.id}/${job.slug}`);

  const related = await relatedJobs(job);
  const html = sanitizeJobHtml(job.descriptionHtml || `<p>${job.descriptionPlain}</p>`);
  const applyHref = directApplyUrl(job);
  const partnerListing = isPartnerFeatured(job);
  const applyProps = {
    href: applyHref,
    jobId: job.id,
    jobTitle: job.title,
    companySlug: job.company.slug,
    companyName: job.company.name,
    sponsored: partnerListing,
  };
  const compensationLabel = formatCompensationDisplay(job.compensationText, {
    country: job.country,
  });
  const facts = [
    job.locationRaw,
    workplaceLabel(job.workplaceType, job.isRemote),
    employmentLabel(job.employmentType),
    job.department,
  ].filter(Boolean);
  const postalCode = await resolveJobPostingPostalCode(job);
  const sponsorshipMention = classifySponsorshipMention(
    [job.title, job.descriptionPlain ?? '', job.compensationText ?? ''].join('\n'),
  );

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingJsonLd(job, { postalCode })) }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap gap-2">
          <li>
            <Link href="/" className="underline hover:text-accent">
              Robotics jobs
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href={`/companies/${job.company.slug}`} className="underline hover:text-accent">
              {job.company.name} jobs
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li className="text-foreground">{job.title}</li>
        </ol>
      </nav>
      <JobListingBadge job={job} className="mt-3" />
      {sponsorshipMention != null ? (
        <div className="mt-2">
          <SponsorshipPostBadge mention={sponsorshipMention} />
        </div>
      ) : null}
      {partnerListing ? <PartnerSponsoredDisclosure className="mt-2" /> : null}
      <h1 className="mt-4 max-w-[680px] text-4xl font-semibold">{job.title}</h1>
      <p className="mt-4 text-muted">{facts.join(' · ')}</p>
      {compensationLabel ? (
        <p className="mt-2 text-base font-medium text-foreground">{compensationLabel}</p>
      ) : null}
      <p className="mt-2 font-mono text-xs text-muted">{formatJobListedAt(job)}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {job.robotDomains.map(({ domain }) => (
          <Link key={domain.id} href={`/robots/${domain.slug}-jobs`} className="rounded-lg bg-chip px-3 py-1 text-sm">
            {domain.name}
          </Link>
        ))}
        {job.techTags.map(({ techTag }) => (
          <Link
            key={techTag.id}
            href={`/?tag=${techTag.slug}`}
            className="rounded-lg border border-line px-3 py-1 text-sm"
          >
            {techTag.label}
          </Link>
        ))}
        {job.seniorities.map(({ seniority }) => (
          <Link
            key={seniority.id}
            href={seniority.slug === 'junior' ? '/?entry=1' : `/?seniority=${seniority.slug}`}
            className="rounded-lg bg-chip px-3 py-1 text-sm"
          >
            {seniorityLabel(seniority.slug, seniority.label)}
          </Link>
        ))}
      </div>
      <div className="mt-8 flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <ApplyNowLink {...applyProps} />
          <Link href={`/companies/${job.company.slug}`} className="text-sm underline hover:text-accent">
            View all {job.company.name} jobs
          </Link>
        </div>
        {partnerListing ? <PartnerSponsoredDisclosure className="mt-1" /> : null}
      </div>
      <article className="job-html mt-12 max-w-3xl" dangerouslySetInnerHTML={{ __html: html }} />
      {partnerListing ? <PartnerSponsoredDisclosure className="mt-6" /> : null}
      <div className="mt-12 flex flex-wrap items-center gap-x-4 gap-y-2">
        <ApplyNowLink {...applyProps} />
        <Link href={`/companies/${job.company.slug}`} className="text-sm underline hover:text-accent">
          View all {job.company.name} jobs
        </Link>
      </div>
      {isEmployerFeaturedUpsellEligible(job) ? (
        <div className="mt-10 max-w-3xl">
          <FeatureJobButton
            jobId={job.id}
            jobTitle={job.title}
            companyName={job.company.name}
            locationLine={facts[0] ?? job.locationRaw}
            compensationLine={compensationLabel}
            alreadyFeatured={isPaidFeatured(job)}
          />
        </div>
      ) : null}
      <section className="mt-16">
        <h2 className="text-2xl font-semibold">Related jobs</h2>
        <div className="mt-6 grid gap-4">
          {related.map((item) => (
            <JobCard key={item.id} job={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
