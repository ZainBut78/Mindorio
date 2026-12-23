import type { Locale } from '@mindorio/core';
import en from './words/en.json';
import it from './words/it.json';
import pl from './words/pl.json';
import ptBr from './words/pt-br.json';
import tr from './words/tr.json';
import type { Theme } from './types';

export type WordLists = Record<Theme, readonly string[]>;

/**
 * Our own word lists, 40 words for each theme. Only the server imports this module (package export
 * "./words"), so a page never ships the lists of the other languages.
 * A file with "translation": "todo" still has to be checked by a native speaker.
 */
const FILES: Record<Locale, { translation?: string; themes: WordLists }> = {
  en,
  tr,
  it,
  pl,
  'pt-br': ptBr,
};

export const wordLists = (language: Locale): WordLists => FILES[language].themes;

export const needsNativeReview = (language: Locale): boolean =>
  FILES[language].translation === 'todo';
