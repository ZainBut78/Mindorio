import type { GameEngine, Seed } from '@mindorio/core';

/**
 * Sudoku engine — TYPES ONLY (Phase 1 skeleton, no game logic yet).
 * Classic and Killer sudoku (generator, solver, validator; will use sudoku-core).
 */
export const ENGINE_ID = 'sudoku' as const;

export type SudokuVariant = 'classic' | 'killer';

/** Options to start a game. Same seed + same config → same game. */
export interface SudokuConfig {
  variant?: SudokuVariant;
  seed: Seed;
}

/** Serialisable game state. Filled in when the engine is built. */
export interface SudokuState {
  readonly seed: Seed;
}

/** A single player action. Filled in when the engine is built. */
export interface SudokuMove {
  readonly kind: string;
}

export type SudokuEngine = GameEngine<SudokuConfig, SudokuState, SudokuMove>;
