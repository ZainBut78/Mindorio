import { getTranslations } from 'next-intl/server';
import { getSiteStats, getText, hasPage, routeFor } from '@mindorio/content';
import { organizationJsonLd, websiteJsonLd } from '@mindorio/seo';
import { Button, Label, PageLayout, Panel } from '@mindorio/ui';
import { JsonLd } from '@/components/JsonLd';
import {
  KlondikeThumb,
  SpiderThumb,
  SudokuThumb,
  TypingThumb,
  WordSearchThumb,
} from '@/components/GameThumbs';
import { PlayingCard } from '@/components/PlayingCard';
import { Prose } from '@/components/Prose';
import { SiteRail } from '@/components/RailPanels';
import { dailyHref, pageHref } from '@/lib/links';
import { adLabelFor } from '@/lib/ads';
import { SITE_URL } from '@/lib/site';
import type { ViewProps } from './shared';

export async function HomeView({ entry, locale, todoTranslate }: ViewProps) {
  const t = await getTranslations({ locale, namespace: 'home' });
  const c = await getTranslations({ locale, namespace: 'common' });
  const { text } = getText(locale, entry.id);
  const route = routeFor(entry, locale);
  // Counts come from the route registry / content config, never typed into copy.
  const stats = getSiteStats(locale);

  // There is room for three. Sudoku and solitaire fill the places of hubs that are not ready.
  const categories = [
    {
      id: 'hub-games',
      label: c('nav.games'),
      title: t('catGamesTitle'),
      sub: t('catGamesSub', { count: stats.games }),
    },
    {
      id: 'hub-quiz',
      label: c('nav.quiz'),
      title:
        stats.riddleLevels > 0
          ? t('catQuizTitleLevels', { count: stats.riddleLevels })
          : t('catQuizTitle'),
      sub: t('catQuizSub'),
    },
    {
      id: 'hub-brain',
      label: `${c('nav.brain')} · ${t('beta')}`,
      title: t('catBrainTitle'),
      sub: t('catBrainSub'),
    },
    {
      id: 'game-sudoku',
      label: t('catSudoku'),
      title: t('catSudokuTitle'),
      sub: t('catSudokuSub'),
    },
    {
      id: 'game-klondike',
      label: t('catCards'),
      title: t('catCardsTitle'),
      sub: t('catCardsSub'),
    },
  ]
    .filter(({ id }) => hasPage(id))
    .slice(0, 3);

  const popular = [
    { key: 'klondike', href: pageHref('game-klondike', locale), thumb: <KlondikeThumb /> },
    { key: 'spider', href: pageHref('game-spider', locale), thumb: <SpiderThumb /> },
    { key: 'killer', href: pageHref('game-sudoku-killer', locale), thumb: <SudokuThumb /> },
    { key: 'wordsearch', href: pageHref('game-wordsearch', locale), thumb: <WordSearchThumb /> },
    { key: 'typing', href: pageHref('game-typing', locale), thumb: <TypingThumb /> },
  ] as const;

  return (
    <PageLayout rail={<SiteRail locale={locale} />} adLabel={await adLabelFor(locale)}>
      <JsonLd
        data={[
          organizationJsonLd(SITE_URL, `${SITE_URL}/icon.svg`),
          websiteJsonLd(SITE_URL, locale, route.description),
        ]}
      />

      <section className="flex items-center gap-7 py-2">
        <div className="flex flex-1 flex-col gap-3.5">
          <Label>{t('eyebrow')}</Label>
          <h1 className="max-w-[20ch] text-balance font-serif text-[2.25rem] leading-[1.1] text-text sm:text-[2.75rem]">
            {route.h1}
          </h1>
          <p className="max-w-[32.5rem] text-base leading-relaxed text-muted">{t('lead')}</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="gold" href={dailyHref('game-spider', locale)}>
              {t('ctaDaily')}
            </Button>
            {hasPage('hub-brain') ? (
              <Button href={pageHref('hub-brain', locale)}>{t('ctaBrain')}</Button>
            ) : (
              <Button href={pageHref('hub-games', locale)}>{t('seeAll')}</Button>
            )}
          </div>
        </div>
        <div aria-hidden="true" className="hidden shrink-0 -rotate-4 gap-2 md:flex">
          <PlayingCard rank="A" suit="S" />
          <PlayingCard rank="K" suit="H" />
          <PlayingCard rank="Q" suit="D" />
          <PlayingCard rank="J" suit="C" />
        </div>
      </section>

      <section className="grid gap-3.5 sm:grid-cols-3">
        {categories.map(({ id, label, title, sub }) => (
          <Panel
            key={id}
            as="a"
            href={pageHref(id, locale)}
            className="flex flex-col gap-1 px-[1.125rem] py-4"
          >
            <Label>{label}</Label>
            <span className="font-serif text-xl font-bold text-text">{title}</span>
            <span className="text-[0.8125rem] text-muted">{sub}</span>
          </Panel>
        ))}
      </section>

      <section className="flex flex-col gap-3.5">
        <div className="flex items-baseline gap-3">
          <h2 className="font-serif text-[1.375rem] text-text">{t('popular')}</h2>
          <a
            href={pageHref('hub-games', locale)}
            className="inline-flex min-h-[2.75rem] items-center text-sm no-underline hover:underline"
          >
            {t('seeAll')}
          </a>
        </div>
        <div className="grid grid-cols-2 gap-3.5 md:grid-cols-5">
          {popular.map((g) => (
            <a
              key={g.key}
              href={g.href}
              className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface text-text no-underline transition-colors last:col-span-2 hover:border-gold md:last:col-span-1"
            >
              {g.thumb}
              <span className="flex flex-col gap-1 px-4 py-3.5">
                <span className="font-serif text-lg font-bold">{t(g.key)}</span>
                <span className="text-[0.8125rem] text-muted">{t(`${g.key}Sub`)}</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="mt-4 flex flex-col gap-4 border-t border-border pt-8">
        <p className="max-w-3xl text-[1.0625rem] leading-relaxed text-muted">{text.lead}</p>
        {todoTranslate && (
          <p
            role="note"
            className="rounded-md border border-dashed border-border-strong p-3 text-sm text-faint"
          >
            {c('todoTranslate')}
          </p>
        )}
        <Prose text={text} faqHeading={t('faq')} />
      </section>
    </PageLayout>
  );
}
