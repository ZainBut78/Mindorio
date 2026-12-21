import type { Difficulty, GameEngine, Seed } from '@mindorio/core';

/**
 * WordSearch engine — types.
 * Word-search grid generation and word detection.
 *
 * Config, State and Move must be JSON-safe (no functions, Map, Set or Date): they are saved to
 * localStorage and sent through the route registry.
 */
export const ENGINE_ID = 'wordsearch' as const;

/** Chosen per page/route in content/routes.json (`engine.config`). */
export interface WordSearchConfig {
  /** Word list theme id, e.g. "animals". */
  theme: string;
  /** Grid edge length. */
  size?: number;
  difficulty?: Difficulty;
}

/** Full game state. Replace the placeholder fields when you build the engine. */
export interface WordSearchState {
  readonly seed: Seed;
}

/** A single player action. Add your move kinds here (discriminated by `kind`). */
export interface WordSearchMove {
  readonly kind: 'noop';
}

export type WordSearchEngine = GameEngine<WordSearchConfig, WordSearchState, WordSearchMove>;
