import type { Locale } from '@mindorio/core';
import {
  getEntryById,
  hasLocale,
  pathOf,
  registry,
  routeFor,
  type RouteEntry,
} from '@mindorio/content';
import type { GameLink } from '@/games/shell/types';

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

/** Two games of another kind to play next: the first page of each other engine in this language. */
export function otherGames(current: RouteEntry, locale: Locale): GameLink[] {
  const seenEngines = [current.engine?.id];
  const pages: RouteEntry[] = [];
  for (const entry of registry) {
    if (entry.type !== 'game' || !hasLocale(entry, locale)) continue;
    if (seenEngines.includes(entry.engine?.id)) continue;
    seenEngines.push(entry.engine?.id);
    pages.push(entry);
  }
  return pages
    .slice(0, 2)
    .map((entry) => ({ name: routeFor(entry, locale).h1, href: pathOf(entry, locale) }));
}
