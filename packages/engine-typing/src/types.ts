import type { GameEngine, Seed } from '@mindorio/core';

/**
 * Typing engine — TYPES ONLY (Phase 1 skeleton, no game logic yet).
 * Typing-speed games and text scoring.
 */
export const ENGINE_ID = 'typing' as const;

export type TypingMode = 'practice' | 'test';

/** Options to start a game. Same seed + same config → same game. */
export interface TypingConfig {
  variant?: TypingMode;
  seed: Seed;
}

/** Serialisable game state. Filled in when the engine is built. */
export interface TypingState {
  readonly seed: Seed;
}

/** A single player action. Filled in when the engine is built. */
export interface TypingMove {
  readonly kind: string;
}

export type TypingEngine = GameEngine<TypingConfig, TypingState, TypingMove>;
