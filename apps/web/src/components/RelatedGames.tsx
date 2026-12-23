import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import type { RouteEntry } from '@mindorio/content';
import { relatedGames } from '@/lib/links';

/** Links to other games, right below the text of a game page. */
export async function RelatedGames({ current, locale }: { current: RouteEntry; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'page' });
  return (
    <nav aria-labelledby="related-games" className="flex flex-col gap-2">
      <h2 id="related-games" className="font-serif text-[1.375rem] text-text">
        {t('tryNext')}
      </h2>
      <ul className="flex flex-wrap gap-x-6">
        {relatedGames(current, locale).map(({ name, href }) => (
          <li key={href}>
            <a href={href} className="inline-flex min-h-[2.75rem] items-center">
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
