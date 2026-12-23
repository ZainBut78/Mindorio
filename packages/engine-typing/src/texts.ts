import type { Locale } from '@mindorio/core';
import en from './texts/en.json';
import it from './texts/it.json';
import pl from './texts/pl.json';
import ptBr from './texts/pt-br.json';
import tr from './texts/tr.json';

export interface TypingTexts {
  /** 30 short texts of 60 to 100 words. */
  readonly texts: readonly string[];
  /** 200 common words. */
  readonly words: readonly string[];
}

/**
 * Our own texts. Only the server imports this module (package export "./texts"), so a page never
 * ships the texts of the other languages.
 * A file with "translation": "todo" still has to be checked by a native speaker.
 */
const FILES: Record<Locale, TypingTexts & { translation?: string }> = {
  en,
  tr,
  it,
  pl,
  'pt-br': ptBr,
};

export const typingTexts = (language: Locale): TypingTexts => ({
  texts: FILES[language].texts,
  words: FILES[language].words,
});

export const needsNativeReview = (language: Locale): boolean =>
  FILES[language].translation === 'todo';
