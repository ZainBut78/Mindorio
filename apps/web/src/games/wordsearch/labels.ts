import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import type { Level, Theme } from '@mindorio/engine-wordsearch';

/** Text the word search needs. Built on the server; `{placeholders}` are filled in on the client. */
export interface WordSearchLabels {
  title: string;
  theme: string;
  themes: Record<Theme, string>;
  level: string;
  levels: Record<Level, string>;
  findWords: string;
  found: string;
  /** Template with {letter}, {row} and {column}. */
  cell: string;
  /** Template with {letter}. */
  firstLetter: string;
  /** Template with {word}. */
  foundWord: string;
  noWord: string;
  /** Template with {word}. */
  hint: string;
  print: string;
  answers: string;
  confirmNew: string;
  howTo: string;
}

export async function getWordSearchLabels(locale: Locale): Promise<WordSearchLabels> {
  const t = await getTranslations({ locale, namespace: 'wordsearch' });
  return {
    title: t('title'),
    theme: t('theme'),
    themes: {
      nature: t('nature'),
      animals: t('animals'),
      food: t('food'),
      countries: t('countries'),
      sports: t('sports'),
      home: t('home'),
      jobs: t('jobs'),
      colours: t('colours'),
      travel: t('travel'),
      music: t('music'),
    },
    level: t('level'),
    levels: { easy: t('easy'), medium: t('medium'), hard: t('hard') },
    findWords: t('findWords'),
    found: t('found'),
    cell: t('cell'),
    firstLetter: t('firstLetter'),
    foundWord: t('foundWord'),
    noWord: t('noWord'),
    hint: t('hint'),
    print: t('print'),
    answers: t('answers'),
    confirmNew: t('confirmNew'),
    howTo: t('howTo'),
  };
}
