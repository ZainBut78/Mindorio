/** Locales supported by the site. Every locale is URL-prefixed (/en/, /tr/, …). */
export const LOCALES = ['en', 'tr', 'it', 'pl', 'pt-br'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Identifier of a game engine package (engine-<id>). */
export type EngineId =
  'solitaire' | 'sudoku' | 'wordsearch' | 'typing' | 'lines' | 'quiz' | 'braintest';

/**
 * Contract every engine plugs into. Engines are plain TypeScript (no React / Next):
 * pure functions over serialisable state so the UI layer, tests and workers can share them.
 */
export interface GameEngine<Config, State, Move> {
  readonly id: EngineId;
  /** Create a fresh game from a config and a seed (same seed → same game). */
  create(config: Config, seed: number | string): State;
  /** Apply a move. Must not mutate `state`; returns the next state or null when illegal. */
  apply(state: State, move: Move): State | null;
  /** True when the game is won / finished. */
  isComplete(state: State): boolean;
}
