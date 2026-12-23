import type { WordSearchConfig, WordSearchSettings, WordSearchState } from './types';
import { wordLists } from './words';

/** For tests: a config with the real word list. Medium English nature, unless told otherwise. */
export function configFor(settings: Partial<WordSearchSettings>): WordSearchConfig {
  const all = { language: 'en', theme: 'nature', level: 'medium', ...settings } as const;
  return { ...all, words: wordLists(all.language)[all.theme] };
}

/** For tests: a grid of 4 by 4 that is small enough to check by eye. */
export const smallState = (): WordSearchState => ({
  seed: 1,
  settings: { language: 'en', theme: 'nature', level: 'easy' },
  size: 4,
  letters: [...'SUNX', ...'CXXX', ...'XAXX', ...'XXTX'],
  words: [
    { text: 'SUN', cells: [0, 1, 2], found: false },
    { text: 'CAT', cells: [4, 9, 14], found: false },
  ],
});
