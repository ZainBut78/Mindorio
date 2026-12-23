import { topCard } from './cards';
import { applyMove, canPickUp, canPutDown, isValidMove, isWon } from './moves';
import type { Card, Pile, SolitaireMove, SolitaireState } from './types';
import { rulesOf } from './variants';

type CardsMove = Extract<SolitaireMove, { kind: 'cards' }>;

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
  const stock: SolitaireMove = { kind: 'stock' };
  const cardMoves = state.piles.flatMap((_, from) => movesFromPile(state, from));
  return isValidMove(state, stock) ? [...cardMoves, stock] : cardMoves;
}

const isSameSuitNext = (card: Card, below: Card | undefined): boolean =>
  below !== undefined && below.suit === card.suit && below.rank === card.rank + 1;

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
  return !below && target ? 10 : 0;
}

/** Klondike: will turning the stock, at most once around, bring up a card that helps? */
function stockBringsHelp(state: SolitaireState, waste: number): boolean {
  let next = state;
  const cardCount = state.piles
    .filter((pile) => pile.kind === 'stock' || pile.kind === 'waste')
    .reduce((sum, pile) => sum + pile.cards.length, 0);
  // Two rounds and a bit: enough to finish this round and to see the next one completely.
  for (let turn = 0; turn < 2 * cardCount + 2; turn += 1) {
    next = applyMove(next, { kind: 'stock' });
    if (movesFromPile(next, waste).some((move) => helpOf(next, move) > 0)) return true;
  }
  return false;
}

/** The most helpful move, or null when no move brings the game forward. */
export function hintMove(state: SolitaireState): SolitaireMove | null {
  let best: SolitaireMove | null = null;
  let mostHelp = 0;
  for (const move of state.piles.flatMap((_, from) => movesFromPile(state, from))) {
    const help = helpOf(state, move);
    if (help > mostHelp) {
      best = move;
      mostHelp = help;
    }
  }
  if (best) return best;
  const stock: SolitaireMove = { kind: 'stock' };
  if (!isValidMove(state, stock)) return null;
  const waste = state.piles.findIndex((pile) => pile.kind === 'waste');
  // Spider has no waste: its stock only gets smaller, so dealing never goes in a circle.
  return waste === -1 || stockBringsHelp(state, waste) ? stock : null;
}

/** Where a tapped card goes: a foundation first, then its own suit, any column, an empty column. */
export function bestMoveFor(
  state: SolitaireState,
  from: number,
  count: number,
): SolitaireMove | null {
  const card = state.piles[from]?.cards.at(-count);
  if (!card || !canPickUp(state, from, count)) return null;
  const wish = (pile: Pile | undefined): number => {
    if (pile?.kind === 'foundation') return 3;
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
 * Empty while a card is still face down, or in a game where the player does not build foundations.
 */
export function finishMoves(state: SolitaireState): SolitaireMove[] {
  const allFaceUp = state.piles.every((pile) => pile.cards.every((card) => card.faceUp));
  if (!allFaceUp || !rulesOf(state.config).buildsFoundations) return [];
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
