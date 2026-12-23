import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import { hasLocale, pathOf, registry, routeFor, type RouteEntry } from '@mindorio/content';
import { cn } from '@mindorio/ui';

/** Links between all pages of one language that use the same engine, for example every solitaire. */
export async function SisterPages({
  current,
  engineId,
  locale,
}: {
  current: RouteEntry;
  engineId: 'solitaire' | 'sudoku' | 'wordsearch' | 'typing';
  locale: Locale;
}) {
  const t = await getTranslations({ locale, namespace: engineId });
  const pages = registry.filter((e) => e.engine?.id === engineId && hasLocale(e, locale));
  // A language with only one page has nothing to link to.
  if (pages.length < 2) return null;
  return (
    <nav aria-label={t('morePages')} className="flex flex-wrap gap-2">
      {pages.map((page) => (
        <a
          key={page.id}
          href={pathOf(page, locale)}
          aria-current={page.id === current.id ? 'page' : undefined}
          className={cn(
            'inline-flex min-h-[2.75rem] items-center rounded-full border px-4 text-sm font-semibold no-underline',
            page.id === current.id
              ? 'border-gold bg-gold text-surface hover:text-surface'
              : 'border-border text-muted hover:border-gold',
          )}
        >
          {routeFor(page, locale).h1}
        </a>
      ))}
    </nav>
  );
}
