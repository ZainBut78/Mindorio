import {
  dealColumns,
  isRed,
  KING,
  makeDeck,
  SUITS,
  topCard,
  turnDown,
  turnUp,
  withCards,
} from './cards';
import type { Card, Pile, SolitaireConfig, VariantName } from './types';

/** Points for what a move does. */
interface ScoreRules {
  readonly start: number;
  readonly everyMove: number;
  readonly toFoundation: number;
  readonly fromFoundation: number;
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
  /** The piles after using the stock, or null when the stock cannot be used now. */
  useStock(piles: readonly Pile[], config: SolitaireConfig): Pile[] | null;
  /** Optional rule that runs after every move. Spider takes finished runs off the board. */
  afterMove?(piles: readonly Pile[]): Pile[];
  isWon(piles: readonly Pile[]): boolean;
}

const emptyPile = (kind: Pile['kind']): Pile => ({ kind, cards: [] });
const isOneLower = (card: Card, below: Card): boolean => card.rank === below.rank - 1;
const isAlternatingRun = (card: Card, below: Card): boolean =>
  isOneLower(card, below) && isRed(card) !== isRed(below);
const isSameSuitRun = (card: Card, below: Card): boolean =>
  isOneLower(card, below) && card.suit === below.suit;

/** Both games are won when every card is on a foundation. */
const allOnFoundations = (piles: readonly Pile[]): boolean =>
  piles.every((pile) => pile.kind === 'foundation' || pile.cards.length === 0);

/** Klondike: turns cards onto the waste. When the stock is empty, the waste becomes the stock. */
function turnStock(piles: readonly Pile[], { drawCount }: SolitaireConfig): Pile[] | null {
  const [stock, waste, ...rest] = piles;
  if (!stock || !waste) return null;
  if (stock.cards.length > 0) {
    const drawn = stock.cards.slice(-drawCount).reverse().map(turnUp);
    const left = stock.cards.slice(0, -drawCount);
    return [withCards(stock, left), withCards(waste, [...waste.cards, ...drawn]), ...rest];
  }
  if (waste.cards.length === 0) return null;
  // Turning the whole waste over puts the first drawn card on top again.
  const turnedBack = [...waste.cards].reverse().map(turnDown);
  return [withCards(stock, turnedBack), withCards(waste, []), ...rest];
}

/** Spider: one card face up on every column. Not allowed while a column is empty. */
function dealRow(piles: readonly Pile[]): Pile[] | null {
  const stock = piles.find((pile) => pile.kind === 'stock');
  const columns = piles.filter((pile) => pile.kind === 'column');
  if (!stock || stock.cards.length === 0) return null;
  if (columns.some((column) => column.cards.length === 0)) return null;
  const row = stock.cards.slice(-columns.length).reverse().map(turnUp);
  const stockLeft = stock.cards.slice(0, -columns.length);
  return piles.map((pile) => {
    if (pile.kind === 'stock') return withCards(pile, stockLeft);
    const dealt = pile.kind === 'column' ? row[columns.indexOf(pile)] : undefined;
    return dealt ? withCards(pile, [...pile.cards, dealt]) : pile;
  });
}

/** True when the column ends with King to Ace of one suit, all face up. */
function endsWithFullRun(column: Pile): boolean {
  const run = column.cards.slice(-KING);
  if (run.length < KING || run[0]?.rank !== KING || !run[0].faceUp) return false;
  return run.every((card, i) => {
    const below = run[i - 1];
    return below === undefined || isSameSuitRun(card, below);
  });
}

/** Spider: a finished run leaves its column and goes to an empty foundation. */
function removeFullRuns(piles: readonly Pile[]): Pile[] {
  const next = [...piles];
  piles.forEach((column, index) => {
    if (column.kind !== 'column' || !endsWithFullRun(column)) return;
    const home = next.findIndex((pile) => pile.kind === 'foundation' && !topCard(pile));
    next[home] = { kind: 'foundation', cards: column.cards.slice(-KING) };
    next[index] = withCards(column, column.cards.slice(0, -KING));
  });
  return next;
}

const klondike: VariantRules = {
  score: {
    start: 0,
    everyMove: 0,
    toFoundation: 10,
    fromFoundation: -15,
    turnedCard: 5,
    finishedRun: 0,
  },
  createDeck: () => makeDeck(SUITS),
  deal: (deck) => [
    // 28 cards go to the columns, the other 24 are the stock.
    { kind: 'stock', cards: deck.slice(28) },
    emptyPile('waste'),
    ...SUITS.map((suit): Pile => ({ kind: 'foundation', suit, cards: [] })),
    ...dealColumns(deck, [1, 2, 3, 4, 5, 6, 7]),
  ],
  fitsOn: isAlternatingRun,
  fitsOnEmpty: (card) => card.rank === KING,
  movesWith: isAlternatingRun,
  buildsFoundations: true,
  useStock: turnStock,
  isWon: allOnFoundations,
};

const spider: VariantRules = {
  score: {
    start: 500,
    everyMove: -1,
    toFoundation: 0,
    fromFoundation: 0,
    turnedCard: 0,
    finishedRun: 100,
  },
  // Always 8 suits of 13 cards: the same suit 8 times, 2 suits 4 times, or 4 suits twice.
  createDeck: ({ suits }) => makeDeck(Array.from({ length: 8 }, (_, i) => SUITS[i % suits] ?? 'S')),
  deal: (deck) => [
    // 54 cards go to the columns, the other 50 are the stock: 5 rows of 10.
    { kind: 'stock', cards: deck.slice(54) },
    ...Array.from({ length: 8 }, () => emptyPile('foundation')),
    ...dealColumns(deck, [6, 6, 6, 6, 5, 5, 5, 5, 5, 5]),
  ],
  fitsOn: isOneLower,
  fitsOnEmpty: () => true,
  movesWith: isSameSuitRun,
  buildsFoundations: false,
  useStock: dealRow,
  afterMove: removeFullRuns,
  isWon: allOnFoundations,
};

const VARIANTS: Record<VariantName, VariantRules> = { klondike, spider };

export const rulesOf = (config: SolitaireConfig): VariantRules => VARIANTS[config.variant];
export const VARIANT_NAMES = Object.keys(VARIANTS) as VariantName[];
