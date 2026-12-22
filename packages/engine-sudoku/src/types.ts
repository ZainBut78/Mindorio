import type { Difficulty, GameEngine, Seed } from '@mindorio/core';

/**
 * Sudoku engine: types. Classic sudoku with pencil notes, shown mistakes and an optional mistake limit.
 * Config, State and Move are JSON-safe: they are saved to localStorage and sent through the route registry.
 */
export const ENGINE_ID = 'sudoku' as const;

/** One puzzle from the bank. Each string is 81 characters, row by row; '.' is an empty cell. */
export interface Puzzle {
  readonly givens: string;
  readonly solution: string;
}

/** A cell: a digit 1–9, or null when the cell is empty. */
export type Cell = number | null;

export interface SudokuConfig {
  readonly difficulty: Difficulty;
  /** The game ends at this many wrong digits. null = no limit (the default). */
  readonly mistakeLimit: number | null;
  /** The puzzle bank for `difficulty`. The page adds it, so it is not stored in the registry. */
  readonly puzzles: readonly Puzzle[];
}

/** What a page stores in content/routes.json: the config without the puzzle bank. */
export type SudokuPageConfig = Omit<SudokuConfig, 'puzzles'>;

export interface SudokuState {
  readonly seed: Seed;
  /** The answer, with the digits relabelled for this game. */
  readonly solution: readonly number[];
  /** The clues. null where the puzzle cell was empty. */
  readonly givens: readonly Cell[];
  /** What the player sees: the clues plus placed digits, right or wrong. */
  readonly digits: readonly Cell[];
  /** Pencil marks per cell. Bit (digit - 1) is set when that digit is noted. */
  readonly notes: readonly number[];
  readonly mistakes: number;
  readonly mistakeLimit: number | null;
}

/** One player action. `cell` is 0–80, row by row. `digit` is 1–9. */
export type SudokuMove =
  | { readonly kind: 'place'; readonly cell: number; readonly digit: number }
  | { readonly kind: 'erase'; readonly cell: number }
  | { readonly kind: 'note'; readonly cell: number; readonly digit: number };

export type SudokuEngine = GameEngine<SudokuConfig, SudokuState, SudokuMove>;
