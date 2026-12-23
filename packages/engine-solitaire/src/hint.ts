import { topCard } from './cards';
import { applyMove, canPickUp, canPutDown, isValidMove, isWon } from './moves';
import type { Card, Pile, SolitaireMove, SolitaireState } from './types';
import { rulesOf } from './variants';

type CardsMove = Extract<SolitaireMove, { kind: 'cards' }>;
const STOCK: SolitaireMove = { kind: 'stock' };

/** Every allowed way to move the top `count` cards of one pile. */
function movesOf(state: SolitaireState, from: number, count: number): CardsMove[] {
  return state.piles
    .map((_, to): CardsMove => ({ kind: 'cards', from, to, count }))
    .filter((move) => isValidMove(state, move));
}

function movesFromPile(state: SolitaireState, from: number): CardsMove[] {
  const moves: CardsMove[] = [];
  for (let count = 1; canPickUp(state, from, count); count += 1)
    moves.push(...movesOf(state, from, count));
  return moves;
}

export function legalMoves(state: SolitaireState): SolitaireMove[] {
  const cardMoves = state.piles.flatMap((_, from) => movesFromPile(state, from));
  return isValidMove(state, STOCK) ? [...cardMoves, STOCK] : cardMoves;
}

const isSameSuitNext = (card: Card, below: Card | undefined): boolean =>
  below !== undefined && below.suit === card.suit && below.rank === card.rank + 1;

/** Golf: how many cards can go to the waste one after another from here? */
function longestChain(state: SolitaireState): number {
  const next = state.piles.flatMap((_, from) => movesFromPile(state, from));
  return Math.max(0, ...next.map((move) => 1 + longestChain(applyMove(state, move))));
}

/** Eight Off: a card in a cell only helps when the card below it can then go somewhere. */
function helpOfCell(state: SolitaireState, below: Card | undefined, card: Card): number {
  if (!below || rulesOf(state.config).fitsOn(card, below)) return 0;
  const places = state.piles.filter((pile) => canPutDown(state, [below], pile));
  if (places.some((pile) => pile.kind === 'foundation')) return 20;
  return places.some((pile) => pile.kind === 'column') ? 12 : 5;
}

/**
 * How much a move helps. 0 means it only goes back and forth, so it is never suggested.
 * Each reason brings the game forward for good: following hints can never end up in a circle.
 */
function helpOf(state: SolitaireState, move: CardsMove): number {
  const from = state.piles[move.from];
  const to = state.piles[move.to];
  const card = from?.cards.at(-move.count);
  if (!from || !to || !card || from.kind === 'foundation') return 0;
  const below = from.cards.at(-move.count - 1);
  if (to.kind === 'waste') return 50 + longestChain(applyMove(state, move));
  if (to.kind === 'cell') return helpOfCell(state, below, card);
  const target = topCard(to);
  const joinsSuit = isSameSuitNext(card, target) && !isSameSuitNext(card, below);

  if (from.kind === 'column' && below && !below.faceUp) return joinsSuit ? 110 : 100;
  if (to.kind === 'foundation') return 50;
  if (joinsSuit) return 40;
  if (from.kind === 'waste') return 30;
  // The card below can go to a foundation as soon as it is free.
  if (
    below &&
    state.piles.some((pile) => pile.kind === 'foundation' && canPutDown(state, [below], pile))
  )
    return 20;
  // The card lies on one it does not belong on, or it leaves an empty column behind.
  if (below && !rulesOf(state.config).fitsOn(card, below)) return target ? 15 : 5;
  // A whole column that joins another one, or a King that leaves its cell.
  return !below && (target || from.kind === 'cell') ? 10 : 0;
}

/** Games with a waste: will turning the stock, at most once around, make a move possible that helps? */
function stockBringsHelp(state: SolitaireState): boolean {
  let next = state;
  const cardCount = state.piles
    .filter((pile) => pile.kind === 'stock' || pile.kind === 'waste')
    .reduce((sum, pile) => sum + pile.cards.length, 0);
  // Two rounds and a bit: enough to finish this round and to see the next one completely.
  for (let turn = 0; turn < 2 * cardCount + 2; turn += 1) {
    if (!isValidMove(next, STOCK)) return false;
    next = applyMove(next, STOCK);
    if (bestCardsMove(next)) return true;
  }
  return false;
}

/** The card move that helps most, or null when none of them helps. */
function bestCardsMove(state: SolitaireState): CardsMove | null {
  let best: CardsMove | null = null;
  let mostHelp = 0;
  for (const move of state.piles.flatMap((_, from) => movesFromPile(state, from))) {
    const help = helpOf(state, move);
    if (help > mostHelp) {
      best = move;
      mostHelp = help;
    }
  }
  return best;
}

/** The most helpful move, or null when no move brings the game forward. */
export function hintMove(state: SolitaireState): SolitaireMove | null {
  const best = bestCardsMove(state);
  if (best) return best;
  if (!isValidMove(state, STOCK)) return null;
  const hasWaste = state.piles.some((pile) => pile.kind === 'waste');
  // Spider and Scorpion have no waste: dealing always changes the columns, and never forever.
  return !hasWaste || stockBringsHelp(state) ? STOCK : null;
}

/** Taking a card back from a foundation, or a whole column to an empty one, solves nothing. */
function isPointless(state: SolitaireState, move: SolitaireMove): boolean {
  if (move.kind === 'stock') return false;
  const from = state.piles[move.from];
  const to = state.piles[move.to];
  if (from?.kind === 'foundation') return true;
  const toEmptyColumn = to?.kind === 'column' && to.cards.length === 0;
  return from?.kind === 'column' && toEmptyColumn && move.count === from.cards.length;
}

/** True when the player can only undo or start again. */
export function isStuck(state: SolitaireState): boolean {
  if (!rulesOf(state.config).canGetStuck || isWon(state)) return false;
  return legalMoves(state).every((move) => isPointless(state, move));
}

/**
 * Where a tapped card goes. The best place is a foundation (in Golf the waste), then its own suit,
 * any other column, an empty column, and last a cell.
 */
export function bestMoveFor(
  state: SolitaireState,
  from: number,
  count: number,
): SolitaireMove | null {
  const card = state.piles[from]?.cards.at(-count);
  if (!card || !canPickUp(state, from, count)) return null;
  const wish = (pile: Pile | undefined): number => {
    if (pile?.kind === 'foundation' || pile?.kind === 'waste') return 3;
    if (pile?.kind === 'cell') return -1;
    const top = pile && topCard(pile);
    if (!top) return 0;
    return isSameSuitNext(card, top) ? 2 : 1;
  };
  const [best] = movesOf(state, from, count).sort(
    (a, b) => wish(state.piles[b.to]) - wish(state.piles[a.to]),
  );
  return best ?? null;
}

/**
 * Klondike's "finish" button: all moves that bring the last cards to the foundations.
 * Empty while a card is still face down, and in every other game.
 */
export function finishMoves(state: SolitaireState): SolitaireMove[] {
  const allFaceUp = state.piles.every((pile) => pile.cards.every((card) => card.faceUp));
  if (!allFaceUp || !rulesOf(state.config).canFinishByItself) return [];
  const moves: SolitaireMove[] = [];
  let next = state;
  while (!isWon(next)) {
    const move = hintMove(next);
    if (!move) return [];
    moves.push(move);
    next = applyMove(next, move);
  }
  return moves;
}
