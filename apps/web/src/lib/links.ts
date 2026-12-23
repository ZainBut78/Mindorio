import type { Locale } from '@mindorio/core';
import { getEntryById, pathOf } from '@mindorio/content';

/** The path of a page in one language, for example "/en/games/sudoku/". */
export function pageHref(id: string, locale: Locale): string {
  const entry = getEntryById(id);
  if (!entry) throw new Error(`Unknown route id ${id}`);
  return pathOf(entry, locale);
}

/** Opens a game page with today's game. useGameSession reads the "daily" part. */
export function dailyHref(id: string, locale: Locale): string {
  return `${pageHref(id, locale)}?daily=1`;
}
