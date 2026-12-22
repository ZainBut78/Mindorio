import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';

/** Text the Lines screen needs. Built on the server, passed to the client island as props. */
export interface LinesLabels {
  /** Colour names, index = colour number. */
  colours: readonly string[];
  empty: string;
  nextColours: string;
  finalScore: string;
  bestScore: string;
  gameOver: string;
  howTo: string;
  /** Shown when the chosen ball cannot reach the chosen square. */
  unreachable: string;
  /** Template with {row}, {column} and {state} placeholders. */
  cell: string;
}

export async function getLinesLabels(locale: Locale): Promise<LinesLabels> {
  const t = await getTranslations({ locale, namespace: 'lines' });
  return {
    colours: [
      t('colour0'),
      t('colour1'),
      t('colour2'),
      t('colour3'),
      t('colour4'),
      t('colour5'),
      t('colour6'),
    ],
    empty: t('empty'),
    nextColours: t('nextColours'),
    finalScore: t('finalScore'),
    bestScore: t('bestScore'),
    gameOver: t('gameOver'),
    howTo: t('howTo'),
    unreachable: t('unreachable'),
    cell: t('cell'),
  };
}
