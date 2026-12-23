import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import type { RouteEntry } from '@mindorio/content';
import { otherFamilyGames, sameFamilyGames } from '@/lib/links';
import type { GameLabels } from './shell/types';

/** Server-side: builds the localised strings a game island needs (islands never load message files). */
export async function getGameLabels(entry: RouteEntry, locale: Locale): Promise<GameLabels> {
  const t = await getTranslations({ locale, namespace: 'page' });
  return {
    board: t('gameArea'),
    controls: t('toolbarLabel'),
    newGame: t('toolbarNew'),
    undo: t('toolbarUndo'),
    hint: t('toolbarHint'),
    pause: t('toolbarPause'),
    resume: t('toolbarResume'),
    paused: t('paused'),
    time: t('time'),
    moves: t('moves'),
    score: t('score'),
    daily: t('daily'),
    tableColor: t('tableColor'),
    felt: { red: t('feltRed'), green: t('feltGreen'), navy: t('feltNavy') },
    won: t('wonTitle'),
    playAgain: t('playAgain'),
    tryNext: t('tryNext'),
    sameFamily: sameFamilyGames(entry, locale),
    otherFamilies: otherFamilyGames(entry, locale),
    noMoves: t('noMoves'),
  };
}
