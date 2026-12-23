import type { GameEngine, Seed } from '@mindorio/core';

/**
 * Solitaire engine: types. One engine plays every variant. What differs between them is in variants.ts.
 *
 * Config, State and Move must be JSON-safe (no functions, Map, Set or Date): they are saved to
 * localStorage and sent through the route registry.
 */
export const ENGINE_ID = 'solitaire' as const;

export type VariantName =
  'klondike' | 'spider' | 'golf' | 'scorpion' | 'forty-thieves' | 'eight-off' | 'russian';

/** Spades, hearts, diamonds, clubs. */
export type Suit = 'S' | 'H' | 'D' | 'C';

export interface Card {
  readonly suit: Suit;
  /** 1 is the Ace, 11 the Jack, 12 the Queen, 13 the King. */
  readonly rank: number;
  readonly faceUp: boolean;
}

/**
 * stock: face-down cards to deal from. waste: cards turned from the stock.
 * foundation: finished cards. column: the piles the player builds on.
 * cell: a free place for one card (Eight Off).
 */
export type PileKind = 'stock' | 'waste' | 'foundation' | 'cell' | 'column';

export interface Pile {
  readonly kind: PileKind;
  /** The last card lies on top. */
  readonly cards: readonly Card[];
  /** Only on foundations that the player builds: the one suit this pile collects. */
  readonly suit?: Suit;
}

/** Chosen per page in content/routes.json (`engine.config`), and changed by the player's options. */
export interface SolitaireConfig {
  readonly variant: VariantName;
  /** Klondike: cards turned from the stock at a time. */
  readonly drawCount: 1 | 3;
  /** Spider: how many different suits are in the 104 cards. */
  readonly suits: 1 | 2 | 4;
}

export interface SolitaireState {
  readonly seed: Seed;
  readonly config: SolitaireConfig;
  /** Every card of the game is in exactly one of these piles. */
  readonly piles: readonly Pile[];
  readonly score: number;
}

/**
 * cards: take the top `count` cards of pile `from` and put them on pile `to`.
 * stock: turn cards onto the waste (Klondike, Golf) or deal cards on the columns (Spider).
 */
export type SolitaireMove =
  | { readonly kind: 'cards'; readonly from: number; readonly to: number; readonly count: number }
  | { readonly kind: 'stock' };

export type SolitaireEngine = GameEngine<SolitaireConfig, SolitaireState, SolitaireMove>;
