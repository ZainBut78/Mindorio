import { elapsedMs } from './moves';
import type { TypingState } from './types';

export interface TypingResults {
  /** Words per minute. */
  readonly wpm: number;
  /** Percent of the keys that were right. A corrected mistake still counts as a mistake. */
  readonly accuracy: number;
  readonly mistakes: number;
  /** The keys with the most mistakes, the worst first. */
  readonly weakKeys: readonly string[];
}

const WEAK_KEYS_SHOWN = 5;

/** The usual formula for all languages: a "word" is 5 correct characters, spaces included. */
export function wordsPerMinute(correctCharacters: number, milliseconds: number): number {
  if (milliseconds <= 0) return 0;
  const minutes = milliseconds / 60_000;
  return Math.round(correctCharacters / 5 / minutes);
}

/** Letters that are right now, after all corrections. */
export function correctCharacters({ text, typed }: TypingState): number {
  let correct = 0;
  for (let i = 0; i < typed.length; i += 1) if (typed[i] === text[i]) correct += 1;
  return correct;
}

export function resultsOf(state: TypingState): TypingResults {
  const keys = Object.entries(state.wrongKeys).sort(([, a], [, b]) => b - a);
  const mistakes = keys.reduce((sum, [, count]) => sum + count, 0);
  const allKeys = state.rightKeys + mistakes;
  return {
    wpm: wordsPerMinute(correctCharacters(state), elapsedMs(state)),
    accuracy: allKeys === 0 ? 100 : Math.round((state.rightKeys / allKeys) * 100),
    mistakes,
    weakKeys: keys.slice(0, WEAK_KEYS_SHOWN).map(([key]) => key),
  };
}
