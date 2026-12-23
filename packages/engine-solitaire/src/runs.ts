import { isRed, KING, topCard, withCards } from './cards';
import type { Card, Pile } from './types';

/** Which card may follow which. `below` is the card that `card` lies on. */
export const isOneLower = (card: Card, below: Card): boolean => card.rank === below.rank - 1;
export const isAlternatingRun = (card: Card, below: Card): boolean =>
  isOneLower(card, below) && isRed(card) !== isRed(below);
export const isSameSuitRun = (card: Card, below: Card): boolean =>
  isOneLower(card, below) && card.suit === below.suit;

/** True when the pile ends with King to Ace of one suit, all face up. */
export function endsWithFullRun(pile: Pile): boolean {
  const run = pile.cards.slice(-KING);
  if (run.length < KING || run[0]?.rank !== KING || !run[0].faceUp) return false;
  return run.every((card, i) => {
    const below = run[i - 1];
    return below === undefined || isSameSuitRun(card, below);
  });
}

/** Spider: a finished run leaves its column and goes to an empty foundation. */
export function removeFullRuns(piles: readonly Pile[]): Pile[] {
  const next = [...piles];
  piles.forEach((column, index) => {
    if (column.kind !== 'column' || !endsWithFullRun(column)) return;
    const home = next.findIndex((pile) => pile.kind === 'foundation' && !topCard(pile));
    next[home] = { kind: 'foundation', cards: column.cards.slice(-KING) };
    next[index] = withCards(column, column.cards.slice(0, -KING));
  });
  return next;
}
