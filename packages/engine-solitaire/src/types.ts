import type { GameEngine, Seed } from '@mindorio/core';

/**
 * Solitaire engine — TYPES ONLY (Phase 1 skeleton, no game logic yet).
 * Klondike, Spider, FreeCell and other card solitaires.
 */
export const ENGINE_ID = 'solitaire' as const;

export type SolitaireVariant = 'klondike' | 'spider' | 'freecell';

/** Options to start a game. Same seed + same config → same game. */
export interface SolitaireConfig {
  variant?: SolitaireVariant;
  seed: Seed;
}

/** Serialisable game state. Filled in when the engine is built. */
export interface SolitaireState {
  readonly seed: Seed;
}

/** A single player action. Filled in when the engine is built. */
export interface SolitaireMove {
  readonly kind: string;
}

export type SolitaireEngine = GameEngine<SolitaireConfig, SolitaireState, SolitaireMove>;
