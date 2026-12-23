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

const gameLink = (entry: RouteEntry, locale: Locale): GameLink => ({
  name: routeFor(entry, locale).h1,
  href: pathOf(entry, locale),
});

const gamesIn = (locale: Locale): RouteEntry[] =>
  registry.filter((entry) => entry.type === 'game' && hasLocale(entry, locale));

/** The other games on the same engine: another solitaire, another sudoku. */
export function sameFamilyGames(current: RouteEntry, locale: Locale): GameLink[] {
  return gamesIn(locale)
    .filter((entry) => entry.engine?.id === current.engine?.id && entry.id !== current.id)
    .map((entry) => gameLink(entry, locale));
}

/** The first page of each engine: one solitaire, one sudoku and so on. */
function firstOfEachFamily(locale: Locale): RouteEntry[] {
  const games = gamesIn(locale);
  return games.filter(
    (entry) => games.find((game) => game.engine?.id === entry.engine?.id) === entry,
  );
}

export const oneGamePerFamily = (locale: Locale): GameLink[] =>
  firstOfEachFamily(locale).map((entry) => gameLink(entry, locale));

/** One game of every other family. */
export function otherFamilyGames(current: RouteEntry, locale: Locale): GameLink[] {
  return firstOfEachFamily(locale)
    .filter((entry) => entry.engine?.id !== current.engine?.id)
    .map((entry) => gameLink(entry, locale));
}

/** Up to five links for the end of a game page: first the same family, then other kinds of games. */
export function relatedGames(current: RouteEntry, locale: Locale): GameLink[] {
  const sameFamily = sameFamilyGames(current, locale).slice(0, 3);
  return [...sameFamily, ...otherFamilyGames(current, locale)].slice(0, 5);
}
