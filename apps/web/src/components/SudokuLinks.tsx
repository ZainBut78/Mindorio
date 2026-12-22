import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import { hasLocale, pathOf, registry, routeFor, type RouteEntry } from '@mindorio/content';
import { cn } from '@mindorio/ui';

/** Links between all sudoku pages of one language: classic, its levels and killer. */
export async function SudokuLinks({ current, locale }: { current: RouteEntry; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'sudoku' });
  const pages = registry.filter((e) => e.engine?.id === 'sudoku' && hasLocale(e, locale));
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
