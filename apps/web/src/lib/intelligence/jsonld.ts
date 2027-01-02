import { getSiteUrl } from '@/lib/site';

type Crumb = { name: string; path: string };

function breadcrumbs(items: Crumb[]) {
  const site = getSiteUrl();
  return {
    '@type': 'BreadcrumbList' as const,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem' as const,
      position: index + 1,
      name: item.name,
      item: `${site}${item.path.startsWith('/') ? item.path : `/${item.path}`}`,
    })),
  };
}

export function intelHubJsonLd(input: {
  title: string;
  description: string;
  path: string;
  dateModified: string;
  crumbs: Crumb[];
}) {
  const site = getSiteUrl();
  const url = `${site}${input.path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: input.title,
        description: input.description,
        url,
        dateModified: input.dateModified,
      },
      breadcrumbs(input.crumbs),
    ],
  };
}

export function intelFaqJsonLd(faqs: Array<{ question: string; answer: string }>) {
  if (!faqs.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}