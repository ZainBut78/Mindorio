import type { Locale } from '@mindorio/core';

const LATIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** The letters that fill the empty cells. */
export const ALPHABETS: Record<Locale, string> = {
  en: LATIN,
  tr: 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ',
  it: 'ABCDEFGHILMNOPQRSTUVZ',
  pl: 'AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ',
  // Plain letters are in twice: with too many accents around, the grid is hard to read.
  'pt-br': LATIN + LATIN + 'ÁÂÃÇÉÊÍÓÔÕÚ',
};

/** Capital letters by the rules of the language: Turkish "i" becomes "İ" and "ı" becomes "I". */
export const toCapitals = (word: string, language: Locale): string =>
  word.toLocaleUpperCase(language);
