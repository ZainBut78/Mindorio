import { NextIntlClientProvider } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import { getEntryById, pathOf } from '@mindorio/content';
import { Label, Panel, RightRail } from '@mindorio/ui';
import { StreakCounter } from './StreakCounter';

const href = (id: string, locale: Locale): string => {
  const e = getEntryById(id);
  if (!e) throw new Error(`Unknown route id ${id}`);
  return pathOf(e, locale);
};

/** Shared right rail: ad 300×250, today's challenges, streak. */
export async function SiteRail({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'home' });
  const c = await getTranslations({ locale, namespace: 'common' });

  const challenges = [
    { label: t('todaySpider'), to: href('hub-games', locale) },
    { label: t('todayKiller'), to: href('game-sudoku-killer', locale) },
    { label: t('todayRiddle'), to: href('quiz-riddles', locale) },
  ];

  return (
    <RightRail adLabel={c('advertisement')}>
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
    </RightRail>
  );
}
