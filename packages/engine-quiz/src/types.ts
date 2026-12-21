import type { Difficulty, GameEngine, Locale, Seed } from '@mindorio/core';

/**
 * Quiz engine — types.
 * Quizzes and riddles: level progression, hints, answer checking.
 *
 * Config, State and Move must be JSON-safe (no functions, Map, Set or Date): they are saved to
 * localStorage and sent through the route registry.
 */
export const ENGINE_ID = 'quiz' as const;

/** Chosen per page/route in content/routes.json (`engine.config`). */
export interface QuizConfig {
  kind: 'riddle' | 'knowledge' | 'flags';
  /** Content language of the questions. */
  locale?: Locale;
  difficulty?: Difficulty;
}

/** Full game state. Replace the placeholder fields when you build the engine. */
export interface QuizState {
  readonly seed: Seed;
}

/** A single player action. Add your move kinds here (discriminated by `kind`). */
export interface QuizMove {
  readonly kind: 'noop';
}

export type QuizEngine = GameEngine<QuizConfig, QuizState, QuizMove>;
