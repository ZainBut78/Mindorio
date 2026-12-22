import { dateKey } from './daily';
import { storageGetJSON, storageSetJSON } from './storage';

/**
 * Daily streak, stored on this device only (no account). A day counts when the player finishes
 * at least one game, won or lost. Days are UTC calendar days, like the daily challenges.
 */
export interface StreakData {
  /** Length of the run ending on `last`. */
  count: number;
  /** Last day (YYYY-MM-DD) that counted, or null. */
  last: string | null;
}

export const STREAK_KEY = 'streak';
const EMPTY: StreakData = { count: 0, last: null };

const DAY_MS = 86_400_000;
const dayNumber = (key: string): number => Math.floor(Date.parse(`${key}T00:00:00Z`) / DAY_MS);

function valid(d: unknown): d is StreakData {
  if (typeof d !== 'object' || d === null) return false;
  const o = d as Record<string, unknown>;
  return (
    typeof o['count'] === 'number' &&
    Number.isInteger(o['count']) &&
    o['count'] >= 0 &&
    (o['last'] === null || (typeof o['last'] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o['last'])))
  );
}

export function readStreakData(): StreakData {
  const d = storageGetJSON<unknown>(STREAK_KEY, EMPTY);
  return valid(d) ? d : EMPTY;
}

/** Pure: streak length as of `today` (0 when the run is broken, i.e. last counted day < yesterday). */
export function streakAsOf(data: StreakData, today: Date | string = new Date()): number {
  if (data.last === null || data.count === 0) return 0;
  const gap = dayNumber(dateKey(today)) - dayNumber(data.last);
  return gap === 0 || gap === 1 ? data.count : 0;
}

/** Pure: the data after a day counted. */
export function withActivity(data: StreakData, today: Date | string = new Date()): StreakData {
  const key = dateKey(today);
  if (data.last === key) return data;
  const continues = data.last !== null && dayNumber(key) - dayNumber(data.last) === 1;
  return { count: continues ? data.count + 1 : 1, last: key };
}

export function currentStreak(today: Date | string = new Date()): number {
  return streakAsOf(readStreakData(), today);
}

/** Call once a game is finished, won or lost. Returns the new streak length. */
export function recordActivity(today: Date | string = new Date()): number {
  const next = withActivity(readStreakData(), today);
  storageSetJSON(STREAK_KEY, next);
  return next.count;
}
