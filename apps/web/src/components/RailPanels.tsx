import { NextIntlClientProvider } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import { hasPage } from '@mindorio/content';
import { Label, Panel, RightRail } from '@mindorio/ui';
import { adLabelFor } from '@/lib/ads';
import { dailyHref, oneGamePerFamily, pageHref } from '@/lib/links';
import { StreakCounter } from './StreakCounter';

/** Shared right rail: an ad when ads are on, today's challenges, streak and one game of each kind. */
export async function SiteRail({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'home' });
  const c = await getTranslations({ locale, namespace: 'common' });

  const challenges = [
    { label: t('todaySpider'), to: dailyHref('game-spider', locale) },
    { label: t('todayKiller'), to: dailyHref('game-sudoku-killer', locale) },
    hasPage('quiz-riddles')
      ? { label: t('todayRiddle'), to: pageHref('quiz-riddles', locale) }
      : { label: t('todayWordsearch'), to: dailyHref('game-wordsearch', locale) },
  ];

  return (
    <RightRail adLabel={await adLabelFor(locale)}>
      <Panel className="flex flex-col gap-1 p-5">
        <Label>{t('todayTitle')}</Label>
        <ul className="flex flex-col">
          {challenges.map((ch) => (
            <li key={ch.label}>
              <a
                href={ch.to}
                className="flex min-h-[2.75rem] items-center justify-between gap-2 text-[0.9375rem] text-text no-underline hover:text-gold-light"
              >
                <span>{ch.label}</span>
                <span className="text-gold-light">{c('play')}</span>
              </a>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel className="flex flex-col gap-2 p-5">
        <Label>{t('streakTitle')}</Label>
        <NextIntlClientProvider
          locale={locale}
          messages={{ home: { streakDays: t.raw('streakDays'), streakZero: t.raw('streakZero') } }}
        >
          <StreakCounter />
        </NextIntlClientProvider>
        <div className="text-[0.8125rem] text-muted">{t('streakNote')}</div>
      </Panel>
      <Panel className="flex flex-col gap-1 p-5">
        <Label>{c('nav.games')}</Label>
        <ul className="flex flex-col">
          {oneGamePerFamily(locale).map(({ name, href }) => (
            <li key={href}>
              <a
                href={href}
                className="flex min-h-[2.75rem] items-center text-[0.9375rem] text-text no-underline hover:text-gold-light"
              >
                {name}
              </a>
            </li>
          ))}
        </ul>
      </Panel>
    </RightRail>
  );
}
