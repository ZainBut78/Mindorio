import type { Difficulty, GameEngine, Seed } from '@mindorio/core';

/**
 * Lines engine — types.
 * Line-clearing ball puzzle (Color Lines style).
 *
 * Config, State and Move must be JSON-safe (no functions, Map, Set or Date): they are saved to
 * localStorage and sent through the route registry.
 */
export const ENGINE_ID = 'lines' as const;

/** Chosen per page/route in content/routes.json (`engine.config`). */
export interface LinesConfig {
  mode: 'classic';
  /** Board edge length. */
  boardSize?: number;
  difficulty?: Difficulty;
}

/** Full game state. Replace the placeholder fields when you build the engine. */
export interface LinesState {
  readonly seed: Seed;
}

/** A single player action. Add your move kinds here (discriminated by `kind`). */
export interface LinesMove {
  readonly kind: 'noop';
}

export type LinesEngine = GameEngine<LinesConfig, LinesState, LinesMove>;
