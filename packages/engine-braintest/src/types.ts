import type { GameEngine, Seed } from '@mindorio/core';

/**
 * Brain Test engine — TYPES ONLY (Phase 1 skeleton, no game logic yet).
 * IQ-style brain test: item selection, scoring, result bands.
 */
export const ENGINE_ID = 'braintest' as const;

export type BrainTestForm = 'quick';

/** Options to start a game. Same seed + same config → same game. */
export interface BrainTestConfig {
  variant?: BrainTestForm;
  seed: Seed;
}

/** Serialisable game state. Filled in when the engine is built. */
export interface BrainTestState {
  readonly seed: Seed;
}

/** A single player action. Filled in when the engine is built. */
export interface BrainTestMove {
  readonly kind: string;
}

export type BrainTestEngine = GameEngine<BrainTestConfig, BrainTestState, BrainTestMove>;
