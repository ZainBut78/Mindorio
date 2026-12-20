import type { ReactNode } from 'react';
import { cn } from './cn';

export interface NavItem {
  label: string;
  href: string;
  active?: boolean;
}

/** 72px header: wordmark · nav · (large text toggle · language switcher). Mobile: menu button. */
export function Header({
  brand,
  homeHref,
  nav,
  menuLabel,
  navLabel,
  skipLabel,
  toggle,
  languageMenu,
  languageInline,
}: {
  brand: string;
  homeHref: string;
  nav: NavItem[];
  menuLabel: string;
  navLabel: string;
  skipLabel: string;
  /** Large text toggle (always visible). */
  toggle: ReactNode;
  /** Language dropdown, shown in the header from the sm breakpoint up. */
  languageMenu: ReactNode;
  /** Language list shown inside the mobile menu below the sm breakpoint. */
  languageInline: ReactNode;
}) {
  return (
    <header className="border-b border-border">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-[60] focus:rounded-md focus:bg-gold focus:px-4 focus:py-2 focus:text-surface"
      >
        {skipLabel}
      </a>
      <div className="mx-auto flex h-[4.5rem] w-full max-w-[1280px] items-center gap-3 px-4 sm:px-8 lg:gap-9">
        <a
          href={homeHref}
          className="inline-flex min-h-[2.75rem] items-center font-serif text-[1.25rem] font-bold tracking-[0.12em] text-gold-light no-underline sm:text-[1.625rem]"
        >
          {brand}
        </a>
        <nav aria-label={navLabel} className="hidden gap-7 text-[0.9375rem] font-semibold md:flex">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              className={cn(
                'relative inline-flex min-h-[2.75rem] items-center no-underline',
                item.active
                  ? 'text-text after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:bg-gold'
                  : 'text-muted hover:text-text',
              )}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {toggle}
          <div className="hidden sm:block">{languageMenu}</div>
          <details className="group relative md:hidden">
            <summary
              aria-label={menuLabel}
              className="inline-flex min-h-[2.75rem] min-w-[2.75rem] cursor-pointer list-none items-center justify-center rounded-md border border-border-strong bg-surface text-text box-border hover:border-gold [&::-webkit-details-marker]:hidden"
            >
              <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
                <path
                  d="M1 1h16M1 7h16M1 13h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </summary>
            <nav
              aria-label={navLabel}
              className="absolute right-0 top-full z-50 mt-2 flex w-60 flex-col rounded-xl border border-border-strong bg-surface p-1 shadow-lg"
            >
              {nav.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={item.active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-[2.75rem] items-center rounded-md px-3 text-[0.9375rem] font-semibold no-underline hover:bg-wood',
                    item.active ? 'text-gold-light' : 'text-text',
                  )}
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-1 border-t border-border pt-1 sm:hidden">{languageInline}</div>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
