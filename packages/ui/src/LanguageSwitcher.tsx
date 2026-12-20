export interface LanguageOption {
  /** Locale code, e.g. "pt-br". */
  locale: string;
  /** BCP 47 tag for hreflang/lang attributes, e.g. "pt-BR". */
  hreflang: string;
  /** Native name, e.g. "Português (BR)". */
  label: string;
  /** Link to the SAME page in that locale. */
  href: string;
}

/**
 * Zero-JS language menu (<details>) linking to the same page in every locale — plain, crawlable anchors.
 * No automatic language redirect anywhere: the user chooses.
 */
export function LanguageSwitcher({
  current,
  options,
  label,
  variant = 'menu',
}: {
  current: string;
  options: LanguageOption[];
  label: string;
  /** "menu" = dropdown button (header); "inline" = plain list (inside the mobile menu). */
  variant?: 'menu' | 'inline';
}) {
  const active = options.find((o) => o.locale === current);
  if (variant === 'inline') {
    return (
      <div data-language-inline className="flex flex-col">
        <div className="px-3 pt-2 text-xs font-bold uppercase tracking-[0.16em] text-gold">
          {label}
        </div>
        <ul>
          {options.map((o) => (
            <li key={o.locale}>
              <a
                href={o.href}
                lang={o.hreflang}
                hrefLang={o.hreflang}
                aria-current={o.locale === active?.locale ? 'true' : undefined}
                className={
                  'flex min-h-[2.75rem] items-center rounded-md px-3 text-sm no-underline hover:bg-wood ' +
                  (o.locale === current ? 'font-bold text-gold-light' : 'text-text')
                }
              >
                {o.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <details data-language-menu className="group relative">
      <summary className="inline-flex min-h-[2.75rem] cursor-pointer list-none items-center justify-center gap-2 rounded-md border border-border-strong bg-surface px-3 text-sm font-semibold tracking-[0.04em] text-text box-border hover:border-gold [&::-webkit-details-marker]:hidden">
        <span className="sr-only">{label}: </span>
        {current.toUpperCase()}
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          aria-hidden="true"
          className="transition-transform group-open:rotate-180"
        >
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </summary>
      <ul className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-border-strong bg-surface p-1 shadow-lg">
        {options.map((o) => (
          <li key={o.locale}>
            <a
              href={o.href}
              lang={o.hreflang}
              hrefLang={o.hreflang}
              aria-current={o.locale === active?.locale ? 'true' : undefined}
              className={
                'flex min-h-[2.75rem] items-center rounded-md px-3 text-sm no-underline hover:bg-wood ' +
                (o.locale === current ? 'font-bold text-gold-light' : 'text-text')
              }
            >
              {o.label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
