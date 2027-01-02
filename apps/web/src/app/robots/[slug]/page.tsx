import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SeoJobList } from '@/components/seo-job-list';
import {
  domainCopy,
  getDomainBySlug,
  listingIsIndexable,
  loadListing,
  parseDomainSlug,
} from '@/lib/programmatic';
import { loadHubFacets } from '@/lib/hub-facets';
import { mergeRssAlternates } from '@/lib/rss/metadata';
import { domainStaticParams } from '@/lib/snapshot/static-params';

const FACET_DOMAIN_SLUGS = new Set(['amr', 'humanoid', 'drone']);

export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return domainStaticParams();
}

export async function generateMetadata({ params }: PageProps<'/robots/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const domainSlug = parseDomainSlug(slug);
  const domain = domainSlug ? await getDomainBySlug(domainSlug) : null;
  if (!domain) return { title: 'Robot jobs' };
  const filter = { kind: 'domain' as const, domainId: domain.id };
  const listing = await loadListing(filter, `domain-${domain.id}`);
  const indexable = listing.indexable || (await listingIsIndexable(filter, `domain-${domain.id}`));
  const copy = domainCopy(domain.slug, domain.name, domain.description, listing.total);
  const canonical = `/robots/${slug}`;
  return {
    title: copy.title,
    description: copy.description,
    alternates: indexable ? mergeRssAlternates(canonical) : { canonical },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: {
      title: copy.title,
      description: copy.description,
      url: canonical,
      type: 'website',
    },
  };
}

export default async function DomainJobsPage({ params }: PageProps<'/robots/[slug]'>) {
  const { slug } = await params;
  const domainSlug = parseDomainSlug(slug);
  if (!domainSlug) notFound();
  const domain = await getDomainBySlug(domainSlug);
  if (!domain) notFound();
  const filter = { kind: 'domain' as const, domainId: domain.id };
  const listing = await loadListing(filter, `domain-${domain.id}`);
  const copy = domainCopy(domain.slug, domain.name, domain.description, listing.total);
  const path = `/robots/${slug}`;
  const facets =
    domainSlug && FACET_DOMAIN_SLUGS.has(domainSlug)
      ? await loadHubFacets(filter, { showCities: false })
      : undefined;
  return (
    <SeoJobList
      h1={copy.h1}
      intro={copy.intro}
      jobs={listing.jobs}
      indexable={listing.indexable}
      total={listing.total}
      breadcrumbLabel={copy.h1}
      path={path}
      description={copy.description}
      facets={facets}
      intelHref={`/intelligence/pay/${domainSlug}`}
      intelLabel={`Listed pay and skills for ${domain.name} roles`}
    />
  );
}
