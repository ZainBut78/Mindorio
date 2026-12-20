import type { GameEngine, Seed } from '@mindorio/core';

/**
 * Quiz engine — TYPES ONLY (Phase 1 skeleton, no game logic yet).
 * Quizzes and riddles: level progression, hints, answer checking.
 */
export const ENGINE_ID = 'quiz' as const;

export type QuizKind = 'riddle' | 'knowledge' | 'flags';

/** Options to start a game. Same seed + same config → same game. */
export interface QuizConfig {
  variant?: QuizKind;
  seed: Seed;
}

/** Serialisable game state. Filled in when the engine is built. */
export interface QuizState {
  readonly seed: Seed;
}

/** A single player action. Filled in when the engine is built. */
export interface QuizMove {
  readonly kind: string;
}

export type QuizEngine = GameEngine<QuizConfig, QuizState, QuizMove>;
