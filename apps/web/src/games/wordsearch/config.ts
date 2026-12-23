import type { Locale } from '@mindorio/core';
import type { RouteEntry } from '@mindorio/content';
import { LEVELS, THEMES, type WordSearchConfig } from '@mindorio/engine-wordsearch';
import { wordLists } from '@mindorio/engine-wordsearch/words';

/** The theme and level that a page starts with, from the registry. The player can change both. */
export function wordSearchConfigFor(entry: RouteEntry, language: Locale): WordSearchConfig {
  const raw = entry.engine?.config ?? {};
  const theme = THEMES.find((name) => name === raw['theme']);
  const level = LEVELS.find((name) => name === raw['level']);
  if (!theme || !level) throw new Error(`${entry.id}: unknown word search theme or level`);
  return { language, theme, level, words: wordLists(language)[theme] };
}
