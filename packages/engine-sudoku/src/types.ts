import type { Difficulty, GameEngine, Seed } from '@mindorio/core';

/**
 * Sudoku engine — types.
 * Classic and Killer sudoku (generator, solver, validator; will use sudoku-core).
 *
 * Config, State and Move must be JSON-safe (no functions, Map, Set or Date): they are saved to
 * localStorage and sent through the route registry.
 */
export const ENGINE_ID = 'sudoku' as const;

/** Chosen per page/route in content/routes.json (`engine.config`). */
export interface SudokuConfig {
  variant: 'classic' | 'killer';
  difficulty: Difficulty;
}

/** Full game state. Replace the placeholder fields when you build the engine. */
export interface SudokuState {
  readonly seed: Seed;
}

/** A single player action. Add your move kinds here (discriminated by `kind`). */
export interface SudokuMove {
  readonly kind: 'noop';
}

export type SudokuEngine = GameEngine<SudokuConfig, SudokuState, SudokuMove>;
