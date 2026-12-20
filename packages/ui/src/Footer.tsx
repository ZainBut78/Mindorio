export interface FooterColumn {
  heading: string;
  links: { label: string; href: string }[];
}

export function Footer({
  brand,
  tagline,
  columns,
  copyright,
}: {
  brand: string;
  tagline: string;
  columns: FooterColumn[];
  copyright: string;
}) {
  return (
    <footer className="mt-8 border-t border-border">
      <div className="mx-auto grid w-full max-w-[1280px] gap-8 px-4 py-10 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="flex flex-col gap-2">
          <div className="font-serif text-[1.25rem] font-bold tracking-[0.12em] text-gold-light">
            {brand}
          </div>
          <p className="max-w-xs text-sm text-muted">{tagline}</p>
        </div>
        {columns.map((col) => (
          <nav key={col.heading} aria-label={col.heading} className="flex flex-col">
            <div className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-gold">
              {col.heading}
            </div>
            {col.links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="inline-flex min-h-[2.75rem] items-center text-sm text-muted hover:text-gold-light"
              >
                {l.label}
              </a>
            ))}
          </nav>
        ))}
      </div>
      <div className="border-t border-border px-4 py-5 text-center text-xs text-faint sm:px-8">
        {copyright}
      </div>
    </footer>
  );
}
