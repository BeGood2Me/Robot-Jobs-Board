export function ToolFaqs({ faqs }: { faqs: Array<{ question: string; answer: string }> }) {
  if (!faqs.length) return null;
  return (
    <section className="mt-12">
      <h2 className="text-xl font-semibold text-foreground">Frequently asked questions</h2>
      <dl className="mt-4 space-y-6">
        {faqs.map((faq) => (
          <div key={faq.question}>
            <dt className="font-semibold text-foreground">{faq.question}</dt>
            <dd className="mt-2 text-sm text-muted">{faq.answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}