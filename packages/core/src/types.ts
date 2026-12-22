/** Locales supported by the site. Every locale is URL-prefixed (/en/, /tr/, …). */
export const LOCALES = ['en', 'tr', 'it', 'pl', 'pt-br'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Identifier of a game engine package (engine-<id>). */
export const ENGINE_IDS = [
  'solitaire',
  'sudoku',
  'wordsearch',
  'typing',
  'lines',
  'quiz',
  'braintest',
] as const;
export type EngineId = (typeof ENGINE_IDS)[number];

export function isEngineId(value: unknown): value is EngineId {
  return typeof value === 'string' && (ENGINE_IDS as readonly string[]).includes(value);
}

/** Shared difficulty scale. Engines may support only a subset (see their README). */
export const DIFFICULTIES = ['easy', 'medium', 'hard', 'expert', 'evil'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === 'string' && (DIFFICULTIES as readonly string[]).includes(value);
}

/** Seed accepted by every engine. Same seed + same config → the exact same game. */
export type Seed = number | string;

/**
 * Daily challenge descriptor: everybody gets the same puzzle for a given (game, date).
 * `date` is the UTC calendar day (YYYY-MM-DD); `seed` is derived from it, see `dailyChallenge()`.
 */
export interface DailyChallenge {
  gameId: string;
  date: string;
  seed: number;
}

/** What the UI stores / shows when a game ends. No personal data. */
export interface ResultSummary {
  /** Route registry id of the page, e.g. "game-klondike". */
  gameId: string;
  engine: EngineId;
  won: boolean;
  score: number;
  moves: number;
  durationMs: number;
  seed: Seed;
  difficulty?: Difficulty;
  /** Set (YYYY-MM-DD) when the game was the daily challenge. */
  daily?: string;
  /** ISO timestamp. */
  finishedAt: string;
}

/** Thrown by `GameEngine.apply` when it is called with a move that `isValidMove` rejects. */
export class IllegalMoveError extends Error {
  constructor(message = 'Illegal move') {
    super(message);
    this.name = 'IllegalMoveError';
  }
}

/**
 * THE engine contract. Every engine package exports one object implementing this interface.
 * Rules (enforced by lint + `checkEngineContract`): pure TypeScript, no DOM/React, deterministic
 * from the seed (use `createRng`), never mutate the state you are given, never call Math.random.
 *
 * @typeParam Config  Serialisable settings chosen per page/route (variant, difficulty, theme …).
 * @typeParam State   Full serialisable game state (JSON-safe: no functions, Map, Set, Date).
 * @typeParam Move    A single player action (JSON-safe, discriminated by `kind` by convention).
 */
export interface GameEngine<Config, State, Move> {
  readonly id: EngineId;

  /** Create a fresh game. Same (config, seed) must always give an identical state. */
  create(config: Config, seed: Seed): State;

  /**
   * Apply a move and return the NEXT state. Pure and immutable: `state` must not be modified.
   * Must throw `IllegalMoveError` if `isValidMove(state, move)` is false.
   */
  apply(state: State, move: Move): State;

  isValidMove(state: State, move: Move): boolean;

  /** True when the game is won / the puzzle is solved. */
  isWon(state: State): boolean;

  /** True when no further progress is possible (optional; omit for games that cannot be lost). */
  isLost?(state: State): boolean;

  /** A good next move, or null when none exists (optional). Must be a valid move. */
  hint?(state: State): Move | null;

  /**
   * All currently valid moves (optional but strongly recommended: it powers the
   * "simulate N random games" test and can back `hint`).
   */
  legalMoves?(state: State): Move[];

  /** Current score (higher is better, finite). */
  score(state: State): number;

  /** State → JSON string (for localStorage). Must round-trip with `deserialize`. */
  serialize(state: State): string;

  /** JSON string → State. Must throw on corrupt input rather than return garbage. */
  deserialize(json: string): State;
}
