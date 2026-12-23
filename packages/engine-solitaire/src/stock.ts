import { turnDown, turnUp, withCards } from './cards';
import type { Pile, SolitaireConfig } from './types';

/**
 * What happens when the player uses the stock. Every function returns the new piles, or null when
 * the stock cannot be used now.
 */

/** Klondike: turns cards onto the waste. When the stock is empty, the waste becomes the stock. */
export function turnStock(piles: readonly Pile[], { drawCount }: SolitaireConfig): Pile[] | null {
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

/** Golf and Forty Thieves: like Klondike, but the waste never becomes the stock again. */
export function turnStockOnce(piles: readonly Pile[], config: SolitaireConfig): Pile[] | null {
  return piles[0]?.cards.length ? turnStock(piles, config) : null;
}

/** Puts one card of the stock face up on each of the first `count` columns. */
function dealOnColumns(piles: readonly Pile[], count: number): Pile[] | null {
  const stock = piles.find((pile) => pile.kind === 'stock');
  if (!stock || stock.cards.length === 0) return null;
  const columns = piles.filter((pile) => pile.kind === 'column');
  const row = stock.cards.slice(-count).reverse().map(turnUp);
  return piles.map((pile) => {
    if (pile.kind === 'stock') return withCards(pile, stock.cards.slice(0, -count));
    const dealt = pile.kind === 'column' ? row[columns.indexOf(pile)] : undefined;
    return dealt ? withCards(pile, [...pile.cards, dealt]) : pile;
  });
}

/** Spider: one card on every column. Not allowed while a column is empty. */
export function dealRow(piles: readonly Pile[]): Pile[] | null {
  const columns = piles.filter((pile) => pile.kind === 'column');
  if (columns.some((column) => column.cards.length === 0)) return null;
  return dealOnColumns(piles, columns.length);
}

/** Scorpion: the last three cards go on the first three columns, also when one is empty. */
export const dealLastThree = (piles: readonly Pile[]): Pile[] | null => dealOnColumns(piles, 3);

/** Eight Off and Russian have no stock. */
export const noStock = (): null => null;
