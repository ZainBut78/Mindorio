import type { Suit } from '@mindorio/engine-solitaire';

/** Suit signs. The last character asks for plain text, so phones do not draw a colour emoji. */
export const SUIT_SIGN: Record<Suit, string> = {
  S: '♠\uFE0E',
  H: '♥\uFE0E',
  D: '♦\uFE0E',
  C: '♣\uFE0E',
};

export const isRedSuit = (suit: Suit): boolean => suit === 'H' || suit === 'D';
