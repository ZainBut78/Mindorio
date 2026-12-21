import type { Difficulty, GameEngine, Seed } from '@mindorio/core';

/**
 * Solitaire engine — types.
 * Klondike, Spider, FreeCell and other card solitaires.
 *
 * Config, State and Move must be JSON-safe (no functions, Map, Set or Date): they are saved to
 * localStorage and sent through the route registry.
 */
export const ENGINE_ID = 'solitaire' as const;

/** Chosen per page/route in content/routes.json (`engine.config`). */
export interface SolitaireConfig {
  variant: 'klondike' | 'spider' | 'freecell';
  /** Cards turned from the stock at a time (Klondike). */
  drawCount?: 1 | 3;
  /** Suits in play (Spider). */
  suits?: 1 | 2 | 4;
  difficulty?: Difficulty;
}

/** Full game state. Replace the placeholder fields when you build the engine. */
export interface SolitaireState {
  readonly seed: Seed;
}

/** A single player action. Add your move kinds here (discriminated by `kind`). */
export interface SolitaireMove {
  readonly kind: 'noop';
}

export type SolitaireEngine = GameEngine<SolitaireConfig, SolitaireState, SolitaireMove>;
