import { intelFaqJsonLd } from '@/lib/intelligence/jsonld';

export function IntelFaqSection({ faqs }: { faqs: Array<{ question: string; answer: string }> }) {
  if (!faqs.length) return null;
  const jsonLd = intelFaqJsonLd(faqs);
  return (
    <section className="mt-12 rounded-2xl border border-line p-6">
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} /> : null}
      <h2 className="text-lg font-bold text-foreground">Common questions</h2>
      <dl className="mt-4 space-y-4">
        {faqs.map((faq) => (
          <div key={faq.question}>
            <dt className="font-semibold text-foreground">{faq.question}</dt>
            <dd className="mt-1 text-sm text-muted">{faq.answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}