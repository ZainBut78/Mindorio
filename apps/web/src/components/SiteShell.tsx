import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import { LOCALES } from '@mindorio/core';
import type { RouteEntry } from '@mindorio/content';
import { ancestry, getEntryById, hasPage, pathOf, routeFor, switchPath } from '@mindorio/content';
import { HREFLANG } from '@mindorio/seo';
import { Footer, Header, LanguageSwitcher, LargeTextToggle } from '@mindorio/ui';
import { LOCALE_LABELS } from '@/lib/site';

const ALL_HUBS: { hubId: string; key: 'games' | 'quiz' | 'brain' }[] = [
  { hubId: 'hub-games', key: 'games' },
  { hubId: 'hub-quiz', key: 'quiz' },
  { hubId: 'hub-brain', key: 'brain' },
];

/** Hubs that are not ready are not in the menu. */
const NAV = ALL_HUBS.filter(({ hubId }) => hasPage(hubId));

/** The best known games, for the footer. */
const FOOTER_GAMES = ['game-sudoku', 'game-klondike', 'game-wordsearch', 'game-typing'];

const footerPath = (id: string, locale: Locale): string => {
  const e = getEntryById(id);
  if (!e) throw new Error(`Unknown route id ${id}`);
  return pathOf(e, locale);
};

/** Header + footer around a page. Server component: language links are plain anchors to the same page. */
export async function SiteShell({
  entry,
  locale,
  children,
}: {
  entry: RouteEntry;
  locale: Locale;
  children: ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: 'common' });
  const tf = await getTranslations({ locale, namespace: 'footer' });
  const chain = ancestry(entry).map((e) => e.id);

  const nav = NAV.map(({ hubId, key }) => ({
    label: t(`nav.${key}`),
    href: footerPath(hubId, locale),
    active: chain.includes(hubId),
  }));

  const languages = LOCALES.map((l) => ({
    locale: l,
    hreflang: HREFLANG[l],
    label: LOCALE_LABELS[l],
    href: switchPath(entry, l),
  }));

  const link = (id: string) => {
    const e = getEntryById(id);
    return { label: e ? routeFor(e, locale).h1 : id, href: footerPath(id, locale) };
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        brand={t('brand')}
        homeHref={`/${locale}/`}
        nav={nav}
        menuLabel={t('menu')}
        navLabel={t('mainNav')}
        skipLabel={t('skipToContent')}
        toggle={<LargeTextToggle label={t('largeText')} shortLabel={t('largeTextShort')} />}
        languageMenu={
          <LanguageSwitcher current={locale} options={languages} label={t('language')} />
        }
        languageInline={
          <LanguageSwitcher
            current={locale}
            options={languages}
            label={t('language')}
            variant="inline"
          />
        }
      />
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer
        brand={t('brand')}
        tagline={tf('tagline')}
        copyright={tf('copyright', { year: new Date().getFullYear() })}
        columns={[
          {
            heading: tf('explore'),
            links: [
              ...NAV.map(({ hubId, key }) => ({
                label: t(`nav.${key}`),
                href: footerPath(hubId, locale),
              })),
              ...FOOTER_GAMES.map(link),
            ],
          },
          {
            heading: tf('legal'),
            links: ['legal-privacy', 'legal-cookies', 'legal-terms'].map(link),
          },
          {
            heading: tf('company'),
            links: ['legal-about', 'legal-contact', 'legal-licenses'].map(link),
          },
        ]}
      />
    </div>
  );
}
