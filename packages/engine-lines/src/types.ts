import type { GameEngine, Seed } from '@mindorio/core';

/**
 * Lines engine — TYPES ONLY (Phase 1 skeleton, no game logic yet).
 * Line-clearing ball puzzle (Color Lines style).
 */
export const ENGINE_ID = 'lines' as const;

export type LinesMode = 'classic';

/** Options to start a game. Same seed + same config → same game. */
export interface LinesConfig {
  variant?: LinesMode;
  seed: Seed;
}

/** Serialisable game state. Filled in when the engine is built. */
export interface LinesState {
  readonly seed: Seed;
}

/** A single player action. Filled in when the engine is built. */
export interface LinesMove {
  readonly kind: string;
}

export type LinesEngine = GameEngine<LinesConfig, LinesState, LinesMove>;
