import { CONTACT_EMAIL, type PageText, type TextTable } from '@mindorio/content';

/** A paragraph in which our email address is a link. */
function Paragraph({ text }: { text: string }) {
  const [before, after] = text.split(CONTACT_EMAIL);
  if (after === undefined) return <p>{text}</p>;
  return (
    <p>
      {before}
      <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      {after}
    </p>
  );
}

function Table({ table }: { table: TextTable }) {
  return (
    <table className="w-full max-w-3xl text-left text-[0.9375rem]">
      <thead>
        <tr className="border-b border-border-strong text-text">
          {table.head.map((name) => (
            <th key={name} scope="col" className="py-2 pr-4 last:pr-0">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map(([name, ...cells]) => (
          <tr key={name} className="border-b border-border align-top">
            <th scope="row" className="py-2 pr-4 font-semibold text-text">
              {name}
            </th>
            {cells.map((cell) => (
              <td key={cell} className="py-2 pr-4 last:pr-0">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Page body copy as plain, crawlable HTML (sections + FAQ). Never rendered client-side. */
export function Prose({ text, faqHeading }: { text: PageText; faqHeading: string }) {
  return (
    <div className="flex flex-col gap-6 text-[1rem] leading-relaxed text-muted">
      {text.sections.map((s) => (
        <section key={s.h2} className="flex flex-col gap-2">
          <h2 className="font-serif text-[1.375rem] text-text">{s.h2}</h2>
          {s.paragraphs.map((p) => (
            <Paragraph key={p} text={p} />
          ))}
          {s.table ? <Table table={s.table} /> : null}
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
