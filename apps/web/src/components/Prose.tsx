import type { PageText } from '@mindorio/content';

/** Page body copy as plain, crawlable HTML (sections + FAQ). Never rendered client-side. */
export function Prose({ text, faqHeading }: { text: PageText; faqHeading: string }) {
  return (
    <div className="flex flex-col gap-6 text-[1rem] leading-relaxed text-muted">
      {text.sections.map((s) => (
        <section key={s.h2} className="flex flex-col gap-2">
          <h2 className="font-serif text-[1.375rem] text-text">{s.h2}</h2>
          {s.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      ))}
      {text.faq && text.faq.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-serif text-[1.375rem] text-text">{faqHeading}</h2>
          {text.faq.map((item) => (
            <div key={item.q} className="flex flex-col gap-1">
              <h3 className="font-serif text-[1.0625rem] text-text">{item.q}</h3>
              <p>{item.a}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
