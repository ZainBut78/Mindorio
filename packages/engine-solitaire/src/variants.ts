import { dealColumns, KING, makeDeck, SUITS, turnUp } from './cards';
import {
  endsWithFullRun,
  isAlternatingRun,
  isOneLower,
  isSameSuitRun,
  removeFullRuns,
} from './runs';
import { dealLastThree, dealRow, noStock, turnStock, turnStockOnce } from './stock';
import type { Card, Pile, SolitaireConfig, VariantName } from './types';

/** Points for what a move does. */
interface ScoreRules {
  readonly start: number;
  readonly everyMove: number;
  readonly toFoundation: number;
  readonly fromFoundation: number;
  readonly toWaste: number;
  readonly turnedCard: number;
  readonly finishedRun: number;
}

/** Everything that differs between the solitaire games. To add a game, add one object like these. */
export interface VariantRules {
  readonly score: ScoreRules;
  /** All cards of the game, not shuffled yet. */
  createDeck(config: SolitaireConfig): Card[];
  /** Puts the shuffled deck on the table. */
  deal(deck: readonly Card[]): Pile[];
  /** May `card` lie on `below` in a column? */
  fitsOn(card: Card, below: Card): boolean;
  /** May `card` be the first card of an empty column? */
  fitsOnEmpty(card: Card): boolean;
  /** May `card` move together with `below`, the card it lies on? */
  movesWith(card: Card, below: Card): boolean;
  /** May the player build the foundations card by card? */
  readonly buildsFoundations: boolean;
  /** Golf: may the top card of a column go on `top`, the last card of the waste? */
  fitsOnWaste?(card: Card, top: Card): boolean;
  /** Eight Off: a run is moved card by card, so it needs an empty cell for every card but one. */
  readonly runNeedsCells?: true;
  /** Klondike: a button plays the last cards when every card is face up. */
  readonly canFinishByItself?: true;
  /** The player can be left without any move. The screen then says so. */
  readonly canGetStuck?: true;
  /** The piles after using the stock, or null when the stock cannot be used now. */
  useStock(piles: readonly Pile[], config: SolitaireConfig): Pile[] | null;
  /** Optional rule that runs after every move. Spider takes finished runs off the board. */
  afterMove?(piles: readonly Pile[]): Pile[];
  isWon(piles: readonly Pile[]): boolean;
}

/** Each game changes only the points it uses. */
const NO_POINTS: ScoreRules = {
  start: 0,
  everyMove: 0,
  toFoundation: 0,
  fromFoundation: 0,
  toWaste: 0,
  turnedCard: 0,
  finishedRun: 0,
};

const emptyPiles = (kind: Pile['kind'], count: number): Pile[] =>
  Array.from({ length: count }, () => ({ kind, cards: [] }));
const suitFoundations = (): Pile[] =>
  SUITS.map((suit) => ({ kind: 'foundation', suit, cards: [] }));

const isKing = (card: Card): boolean => card.rank === KING;
const always = (): boolean => true;
const never = (): boolean => false;

const allOnFoundations = (piles: readonly Pile[]): boolean =>
  piles.every((pile) => pile.kind === 'foundation' || pile.cards.length === 0);

const klondike: VariantRules = {
  score: { ...NO_POINTS, toFoundation: 10, fromFoundation: -15, turnedCard: 5 },
  createDeck: () => makeDeck(SUITS),
  deal: (deck) => [
    // 28 cards go to the columns, the other 24 are the stock.
    { kind: 'stock', cards: deck.slice(28) },
    ...emptyPiles('waste', 1),
    ...suitFoundations(),
    ...dealColumns(deck, [1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6]),
  ],
  fitsOn: isAlternatingRun,
  fitsOnEmpty: isKing,
  movesWith: isAlternatingRun,
  buildsFoundations: true,
  canFinishByItself: true,
  useStock: turnStock,
  isWon: allOnFoundations,
};

const spider: VariantRules = {
  score: { ...NO_POINTS, start: 500, everyMove: -1, finishedRun: 100 },
  // Always 8 suits of 13 cards: the same suit 8 times, 2 suits 4 times, or 4 suits twice.
  createDeck: ({ suits }) => makeDeck(Array.from({ length: 8 }, (_, i) => SUITS[i % suits] ?? 'S')),
  deal: (deck) => [
    // 54 cards go to the columns, the other 50 are the stock: 5 rows of 10.
    { kind: 'stock', cards: deck.slice(54) },
    ...emptyPiles('foundation', 8),
    ...dealColumns(deck, [6, 6, 6, 6, 5, 5, 5, 5, 5, 5], [5, 5, 5, 5, 4, 4, 4, 4, 4, 4]),
  ],
  fitsOn: isOneLower,
  fitsOnEmpty: always,
  movesWith: isSameSuitRun,
  buildsFoundations: false,
  useStock: dealRow,
  afterMove: removeFullRuns,
  isWon: allOnFoundations,
};

const golf: VariantRules = {
  score: { ...NO_POINTS, toWaste: 10 },
  createDeck: () => makeDeck(SUITS),
  deal: (deck) => [
    // 35 cards go to the columns, the next one starts the waste, the last 16 are the stock.
    { kind: 'stock', cards: deck.slice(36) },
    { kind: 'waste', cards: deck.slice(35, 36).map(turnUp) },
    ...dealColumns(deck, [5, 5, 5, 5, 5, 5, 5], []),
  ],
  fitsOn: never,
  fitsOnEmpty: never,
  movesWith: never,
  buildsFoundations: false,
  // King (13) and Ace (1) are 12 apart, so they never connect.
  fitsOnWaste: (card, top) => Math.abs(card.rank - top.rank) === 1,
  canGetStuck: true,
  useStock: turnStockOnce,
  isWon: (piles) => piles.every((pile) => pile.kind !== 'column' || pile.cards.length === 0),
};

const scorpion: VariantRules = {
  score: { ...NO_POINTS, turnedCard: 5, finishedRun: 100 },
  createDeck: () => makeDeck(SUITS),
  deal: (deck) => [
    { kind: 'stock', cards: deck.slice(49) },
    ...dealColumns(deck, [7, 7, 7, 7, 7, 7, 7], [3, 3, 3, 3]),
  ],
  fitsOn: isSameSuitRun,
  fitsOnEmpty: isKing,
  movesWith: always,
  buildsFoundations: false,
  canGetStuck: true,
  useStock: dealLastThree,
  // Finished runs stay on the table. Four of them are all 52 cards.
  isWon: (piles) => piles.filter(endsWithFullRun).length === 4,
};

const fortyThieves: VariantRules = {
  score: { ...NO_POINTS, toFoundation: 10, fromFoundation: -15 },
  createDeck: () => makeDeck([...SUITS, ...SUITS]),
  deal: (deck) => [
    { kind: 'stock', cards: deck.slice(40) },
    ...emptyPiles('waste', 1),
    ...suitFoundations(),
    ...suitFoundations(),
    ...dealColumns(deck, [4, 4, 4, 4, 4, 4, 4, 4, 4, 4], []),
  ],
  fitsOn: isSameSuitRun,
  fitsOnEmpty: always,
  movesWith: never,
  buildsFoundations: true,
  canGetStuck: true,
  useStock: turnStockOnce,
  isWon: allOnFoundations,
};

const eightOff: VariantRules = {
  score: { ...NO_POINTS, toFoundation: 10, fromFoundation: -15 },
  createDeck: () => makeDeck(SUITS),
  deal: (deck) => [
    // The last 4 cards start in the first 4 cells.
    ...deck.slice(48).map((card): Pile => ({ kind: 'cell', cards: [turnUp(card)] })),
    ...emptyPiles('cell', 4),
    ...suitFoundations(),
    ...dealColumns(deck, [6, 6, 6, 6, 6, 6, 6, 6], []),
  ],
  fitsOn: isSameSuitRun,
  fitsOnEmpty: isKing,
  movesWith: isSameSuitRun,
  buildsFoundations: true,
  runNeedsCells: true,
  canGetStuck: true,
  useStock: noStock,
  isWon: allOnFoundations,
};

const russian: VariantRules = {
  score: { ...NO_POINTS, toFoundation: 10, fromFoundation: -15, turnedCard: 5 },
  createDeck: () => makeDeck(SUITS),
  deal: (deck) => [
    ...suitFoundations(),
    ...dealColumns(deck, [1, 6, 7, 8, 9, 10, 11], [0, 1, 2, 3, 4, 5, 6]),
  ],
  fitsOn: isSameSuitRun,
  fitsOnEmpty: isKing,
  movesWith: always,
  buildsFoundations: true,
  canGetStuck: true,
  useStock: noStock,
  isWon: allOnFoundations,
};

const VARIANTS: Record<VariantName, VariantRules> = {
  klondike,
  spider,
  golf,
  scorpion,
  'forty-thieves': fortyThieves,
  'eight-off': eightOff,
  russian,
};

export const rulesOf = (config: SolitaireConfig): VariantRules => VARIANTS[config.variant];
export const VARIANT_NAMES = Object.keys(VARIANTS) as VariantName[];
