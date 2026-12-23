import { IllegalMoveError } from '@mindorio/core';
import { topCard, turnUncoveredCards, withCards } from './cards';
import type { Card, Pile, SolitaireMove, SolitaireState } from './types';
import { rulesOf } from './variants';

/** The cards a move picks up: the top `count` cards of a pile. Empty when there are not enough. */
function pickUp(pile: Pile, count: number): readonly Card[] {
  if (!Number.isInteger(count) || count < 1 || count > pile.cards.length) return [];
  return pile.cards.slice(-count);
}

/** May the top `count` cards of this pile leave it together? */
export function canPickUp(state: SolitaireState, from: number, count: number): boolean {
  const pile = state.piles[from];
  const rules = rulesOf(state.config);
  if (!pile || pile.kind === 'stock') return false;
  const cards = pickUp(pile, count);
  if (cards.length === 0 || !cards.every((card) => card.faceUp)) return false;
  if (pile.kind === 'waste') return count === 1;
  if (pile.kind === 'foundation') return rules.buildsFoundations && count === 1;
  return cards.every((card, i) => {
    const below = cards[i - 1];
    return below === undefined || rules.movesWith(card, below);
  });
}

/** May these cards be put down on this pile? */
export function canPutDown(state: SolitaireState, cards: readonly Card[], pile: Pile): boolean {
  const rules = rulesOf(state.config);
  const [first] = cards;
  const top = topCard(pile);
  if (!first) return false;
  if (pile.kind === 'column') return top ? rules.fitsOn(first, top) : rules.fitsOnEmpty(first);
  if (pile.kind !== 'foundation' || !rules.buildsFoundations) return false;
  // A foundation grows by one card at a time: Ace, 2, 3 and so on, all of its own suit.
  return cards.length === 1 && first.suit === pile.suit && first.rank === pile.cards.length + 1;
}

export function isValidMove(state: SolitaireState, move: SolitaireMove): boolean {
  if (move.kind === 'stock')
    return rulesOf(state.config).useStock(state.piles, state.config) !== null;
  const from = state.piles[move.from];
  const to = state.piles[move.to];
  if (move.kind !== 'cards' || !from || !to || from === to) return false;
  return canPickUp(state, move.from, move.count) && canPutDown(state, pickUp(from, move.count), to);
}

/** The piles right after the move, before cards turn over or finished runs leave. */
function movedPiles(state: SolitaireState, move: SolitaireMove): readonly Pile[] {
  if (move.kind === 'stock')
    return rulesOf(state.config).useStock(state.piles, state.config) ?? state.piles;
  const cards = state.piles[move.from]?.cards.slice(-move.count) ?? [];
  return state.piles.map((pile, index) => {
    if (index === move.from) return withCards(pile, pile.cards.slice(0, -move.count));
    if (index === move.to) return withCards(pile, [...pile.cards, ...cards]);
    return pile;
  });
}

const filledFoundations = (piles: readonly Pile[]): number =>
  piles.filter((pile) => pile.kind === 'foundation' && pile.cards.length > 0).length;

const faceDownInColumns = (piles: readonly Pile[]): number =>
  piles
    .filter((pile) => pile.kind === 'column')
    .flatMap((pile) => pile.cards)
    .filter((card) => !card.faceUp).length;

/** The points for one move, found by comparing the table before and after it. */
function pointsFor(state: SolitaireState, move: SolitaireMove, after: readonly Pile[]): number {
  const { score } = rulesOf(state.config);
  const before = state.piles;
  let points = score.everyMove;
  if (move.kind === 'cards') {
    if (before[move.to]?.kind === 'foundation') points += score.toFoundation;
    if (before[move.from]?.kind === 'foundation') points += score.fromFoundation;
  }
  points += score.turnedCard * (faceDownInColumns(before) - faceDownInColumns(after));
  points += score.finishedRun * (filledFoundations(after) - filledFoundations(before));
  return points;
}

/** Plays a move and returns the new state. The old state is never changed. */
export function applyMove(state: SolitaireState, move: SolitaireMove): SolitaireState {
  if (!isValidMove(state, move)) throw new IllegalMoveError('solitaire: that move is not allowed');
  const moved = movedPiles(state, move);
  const withoutRuns = rulesOf(state.config).afterMove?.(moved) ?? moved;
  const piles = turnUncoveredCards(withoutRuns);
  return { ...state, piles, score: state.score + pointsFor(state, move, piles) };
}

export const isWon = (state: SolitaireState): boolean => rulesOf(state.config).isWon(state.piles);
