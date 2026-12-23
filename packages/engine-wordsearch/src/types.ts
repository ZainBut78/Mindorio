import type { Difficulty, GameEngine, Locale, Seed } from '@mindorio/core';

/**
 * Config, State and Move must be JSON-safe (no functions, Map, Set or Date): they are saved to
 * localStorage.
 */
export const ENGINE_ID = 'wordsearch' as const;

export const THEMES = [
  'nature',
  'animals',
  'food',
  'countries',
  'sports',
  'home',
  'jobs',
  'colours',
  'travel',
  'music',
] as const;
export type Theme = (typeof THEMES)[number];

export const LEVELS = ['easy', 'medium', 'hard'] as const satisfies readonly Difficulty[];
export type Level = (typeof LEVELS)[number];

/** What the player can choose, and the language of the page. */
export interface WordSearchSettings {
  readonly language: Locale;
  readonly theme: Theme;
  readonly level: Level;
}

export interface WordSearchConfig extends WordSearchSettings {
  /** The word list of the theme, in small letters. The engine picks some of these words. */
  readonly words: readonly string[];
}

/** One word that is hidden in the grid. */
export interface HiddenWord {
  /** In capital letters, as in the grid. */
  readonly text: string;
  /** The cells of its letters, from the first letter to the last. */
  readonly cells: readonly number[];
  readonly found: boolean;
}

export interface WordSearchState {
  readonly seed: Seed;
  readonly settings: WordSearchSettings;
  /** Cells per side. Cell numbers go row by row: 0 is the top left cell. */
  readonly size: number;
  /** One capital letter per cell. */
  readonly letters: readonly string[];
  readonly words: readonly HiddenWord[];
}

/** The player marks a straight line, from one end of a word to the other. */
export interface WordSearchMove {
  readonly kind: 'select';
  readonly from: number;
  readonly to: number;
}

export type WordSearchEngine = GameEngine<WordSearchConfig, WordSearchState, WordSearchMove>;
