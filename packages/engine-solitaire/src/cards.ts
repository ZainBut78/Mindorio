import type { Card, Pile, Suit } from './types';

export const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C'];
export const KING = 13;
export const RANKS: readonly number[] = Array.from({ length: KING }, (_, index) => index + 1);

export const isRed = (card: Card): boolean => card.suit === 'H' || card.suit === 'D';

/** Ace to King for each suit in the list, all face down. */
export function makeDeck(suits: readonly Suit[]): Card[] {
  return suits.flatMap((suit) => RANKS.map((rank) => ({ suit, rank, faceUp: false })));
}

export const topCard = (pile: Pile): Card | undefined => pile.cards.at(-1);

/** The same pile with other cards. */
export const withCards = (pile: Pile, cards: readonly Card[]): Pile => ({ ...pile, cards });

export const turnUp = (card: Card): Card => ({ ...card, faceUp: true });
export const turnDown = (card: Card): Card => ({ ...card, faceUp: false });

/** Turns over the top card of every column where it is face down. */
export function turnUncoveredCards(piles: readonly Pile[]): Pile[] {
  return piles.map((pile) => {
    const top = topCard(pile);
    if (pile.kind !== 'column' || !top || top.faceUp) return pile;
    return withCards(pile, [...pile.cards.slice(0, -1), turnUp(top)]);
  });
}

/** Piles of cards from the deck for the columns: `sizes` says how many cards each column gets. */
export function dealColumns(deck: readonly Card[], sizes: readonly number[]): Pile[] {
  let next = 0;
  const columns = sizes.map((size): Pile => {
    const cards = deck.slice(next, next + size);
    next += size;
    return { kind: 'column', cards };
  });
  return turnUncoveredCards(columns);
}
