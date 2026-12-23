import type { GameEngine, Locale, Seed } from '@mindorio/core';

/** Config, State and Move must be JSON-safe: no functions, Map, Set or Date. */
export const ENGINE_ID = 'typing' as const;

/** The lengths of a test, in seconds: 1, 3 and 5 minutes. */
export const DURATIONS = [60, 180, 300] as const;
export type Duration = (typeof DURATIONS)[number];

export interface TypingConfig {
  readonly language: Locale;
  /** The texts, or the single words in the word mode. A test puts them in a random order. */
  readonly texts: readonly string[];
  /** How long the test takes. Null for a lesson: it is over when its text is typed. */
  readonly seconds: number | null;
}

export interface TypingState {
  readonly seed: Seed;
  readonly language: Locale;
  readonly seconds: number | null;
  /** Everything the player should type. Grows by itself during a test. */
  readonly text: string;
  /** What the player has typed so far, mistakes included. */
  readonly typed: string;
  /** The time of the first key. Null before it. */
  readonly startedAt: number | null;
  /** The time of the last move. The engine has no clock: every move brings the time. */
  readonly now: number;
  /** How many keys were right. Backspace does not change this number. */
  readonly rightKeys: number;
  /** For each key, how often another key was pressed instead of it. Backspace does not change it. */
  readonly wrongKeys: Readonly<Record<string, number>>;
  readonly finished: boolean;
}

/** `at` is the time in milliseconds. Only the differences count, so any clock will do. */
export type TypingMove =
  | { readonly kind: 'letter'; readonly letter: string; readonly at: number }
  | { readonly kind: 'backspace'; readonly at: number }
  /** Nothing was typed, but time went by. */
  | { readonly kind: 'time'; readonly at: number };

export type TypingEngine = GameEngine<TypingConfig, TypingState, TypingMove>;
