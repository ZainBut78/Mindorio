import type { Difficulty, GameEngine, Seed } from '@mindorio/core';

/**
 * Typing engine — types.
 * Typing-speed games and text scoring.
 *
 * Config, State and Move must be JSON-safe (no functions, Map, Set or Date): they are saved to
 * localStorage and sent through the route registry.
 */
export const ENGINE_ID = 'typing' as const;

/** Chosen per page/route in content/routes.json (`engine.config`). */
export interface TypingConfig {
  mode: 'practice' | 'test';
  /** Test length in seconds. */
  durationSec?: number;
  difficulty?: Difficulty;
}

/** Full game state. Replace the placeholder fields when you build the engine. */
export interface TypingState {
  readonly seed: Seed;
}

/** A single player action. Add your move kinds here (discriminated by `kind`). */
export interface TypingMove {
  readonly kind: 'noop';
}

export type TypingEngine = GameEngine<TypingConfig, TypingState, TypingMove>;
