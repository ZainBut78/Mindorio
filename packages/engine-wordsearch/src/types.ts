import type { GameEngine, Seed } from '@mindorio/core';

/**
 * Word Search engine — TYPES ONLY (Phase 1 skeleton, no game logic yet).
 * Word-search grid generation and word detection.
 */
export const ENGINE_ID = 'wordsearch' as const;

export type WordSearchTheme = string;

/** Options to start a game. Same seed + same config → same game. */
export interface WordSearchConfig {
  variant?: WordSearchTheme;
  seed: Seed;
}

/** Serialisable game state. Filled in when the engine is built. */
export interface WordSearchState {
  readonly seed: Seed;
}

/** A single player action. Filled in when the engine is built. */
export interface WordSearchMove {
  readonly kind: string;
}

export type WordSearchEngine = GameEngine<WordSearchConfig, WordSearchState, WordSearchMove>;
