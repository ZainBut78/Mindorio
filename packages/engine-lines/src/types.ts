import type { GameEngine, Seed } from '@mindorio/core';

/**
 * Lines engine (Color Lines): a 9×9 board of coloured balls.
 * Move balls, make a line of 5 or more of one colour, and score. The game never ends with a win.
 *
 * Config, State and Move must be JSON-safe (no functions, Map, Set or Date): they are saved to
 * localStorage and sent through the route registry.
 */
export const ENGINE_ID = 'lines' as const;

/** Chosen per page in content/routes.json (`engine.config`). There is only one mode for now. */
export interface LinesConfig {
  mode: 'classic';
}

/** One cell: a colour number from 0 to 6, or null when the cell is empty. */
export type Cell = number | null;

/** Full game state. Everything the screen needs is in here. */
export interface LinesState {
  /** The seed the game was created with. Later random choices are derived from it. */
  readonly seed: Seed;
  /** Number of moves made so far. Makes each turn's random choices different but repeatable. */
  readonly turn: number;
  /** 81 cells, row by row: the cell at row r and column c is `board[r * 9 + c]`. */
  readonly board: readonly Cell[];
  /** The 3 colours that will appear next. The player sees them before choosing a move. */
  readonly next: readonly number[];
  /** Points so far. */
  readonly score: number;
}

/** Move one ball to an empty cell. `from` and `to` are cell indexes from 0 to 80. */
export interface LinesMove {
  readonly kind: 'move';
  readonly from: number;
  readonly to: number;
}

export type LinesEngine = GameEngine<LinesConfig, LinesState, LinesMove>;
