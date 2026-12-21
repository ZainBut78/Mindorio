import type { DailyChallenge } from './types';
import { hashSeed } from './rng';

/** UTC calendar date as YYYY-MM-DD — the same for every visitor on a given day. */
export function dateKey(date: Date | string = new Date()): string {
  if (typeof date === 'string') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new RangeError(`Invalid date key: ${date}`);
    return date;
  }
  return date.toISOString().slice(0, 10);
}

/**
 * Stable seed for a daily challenge. `salt` separates games (e.g. "klondike", "sudoku"),
 * so each game has its own daily puzzle while all visitors share it.
 */
export function dailySeed(date: Date | string = new Date(), salt = ''): number {
  return hashSeed(`mindorio|${salt}|${dateKey(date)}`);
}

/** The daily challenge of `gameId` for `date` (default: today, UTC). Same for every visitor. */
export function dailyChallenge(gameId: string, date: Date | string = new Date()): DailyChallenge {
  const key = dateKey(date);
  return { gameId, date: key, seed: dailySeed(key, gameId) };
}
