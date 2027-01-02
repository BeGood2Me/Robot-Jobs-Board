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

export function toolsFaqJsonLd(faqs: Array<{ question: string; answer: string }>) {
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

export function toolsDatasetJsonLd(input: {
  name: string;
  description: string;
  path: string;
  dateModified: string;
  variableMeasured: string[];
  distribution?: string;
}) {
  const site = getSiteUrl();
  const url = `${site}${input.path}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: input.name,
    description: input.description,
    url,
    dateModified: input.dateModified.slice(0, 10),
    creator: { '@type': 'Organization', name: 'RobotJobsBoard.com', url: site },
    variableMeasured: input.variableMeasured.map((name) => ({
      '@type': 'PropertyValue',
      name,
    })),
    ...(input.distribution ? { distribution: [{ '@type': 'DataDownload', contentUrl: url }] } : {}),
  };
}

export function toolsPageGraph(input: {
  title: string;
  description: string;
  path: string;
  dateModified: string;
  crumbs: Crumb[];
  faqs: Array<{ question: string; answer: string }>;
  dataset?: {
    variableMeasured: string[];
    distribution?: string;
  };
}) {
  const graph: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: input.title,
      description: input.description,
      url: `${getSiteUrl()}${input.path}`,
      dateModified: input.dateModified.slice(0, 10),
    },
    { '@context': 'https://schema.org', ...breadcrumbs(input.crumbs) },
  ];
  if (input.dataset) {
    graph.push(
      toolsDatasetJsonLd({
        name: input.title,
        description: input.description,
        path: input.path,
        dateModified: input.dateModified,
        variableMeasured: input.dataset.variableMeasured,
        distribution: input.dataset.distribution,
      }),
    );
  }
  const faq = toolsFaqJsonLd(input.faqs);
  if (faq) graph.push(faq);
  return graph;
}