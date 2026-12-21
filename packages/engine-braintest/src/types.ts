import type { GameEngine, Locale, Seed } from '@mindorio/core';

/**
 * BrainTest engine — types.
 * IQ-style brain test: item selection, scoring, result bands.
 *
 * Config, State and Move must be JSON-safe (no functions, Map, Set or Date): they are saved to
 * localStorage and sent through the route registry.
 */
export const ENGINE_ID = 'braintest' as const;

/** Chosen per page/route in content/routes.json (`engine.config`). */
export interface BrainTestConfig {
  form: 'quick';
  locale?: Locale;
}

/** Full game state. Replace the placeholder fields when you build the engine. */
export interface BrainTestState {
  readonly seed: Seed;
}

/** A single player action. Add your move kinds here (discriminated by `kind`). */
export interface BrainTestMove {
  readonly kind: 'noop';
}

export type BrainTestEngine = GameEngine<BrainTestConfig, BrainTestState, BrainTestMove>;
