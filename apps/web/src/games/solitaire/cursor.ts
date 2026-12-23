import type { Pile, SolitaireState } from '@mindorio/engine-solitaire';
import { arrowStep } from '../boardKeys';

/** One card on the table: pile number and card number. An empty pile is used as card 0. */
export interface Place {
  readonly pile: number;
  readonly card: number;
}

/** The name of a place in the page, so that code can find the element of a card. */
export const placeId = (place: Place): string => `${place.pile}-${place.card}`;

/** The keyboard skips places where the player can never do anything (Spider's finished runs). */
const canBeReached = (pile: Pile): boolean => pile.kind !== 'foundation' || pile.suit !== undefined;

/** The closest place that still exists. Only columns have cards below the top one to stop at. */
export function nearestPlace(state: SolitaireState, { pile, card }: Place): Place {
  const cards = state.piles[pile]?.cards ?? [];
  const top = Math.max(0, cards.length - 1);
  if (state.piles[pile]?.kind !== 'column') return { pile, card: top };
  const firstFaceUp = Math.max(
    0,
    cards.findIndex((c) => c.faceUp),
  );
  return { pile, card: Math.min(top, Math.max(firstFaceUp, card)) };
}

/** Where an arrow key goes: up and down inside a column, then to the other row; left and right to the next pile. */
export function movePlace(state: SolitaireState, from: Place, key: string): Place | null {
  const step = arrowStep(key);
  if (!step) return null;
  const [down, right] = step;
  const piles = state.piles.map((pile, index) => ({ pile, index }));
  const columns = piles.filter(({ pile }) => pile.kind === 'column').map(({ index }) => index);
  const topRow = piles
    .filter(({ pile }) => pile.kind !== 'column' && canBeReached(pile))
    .map(({ index }) => index);
  const inColumns = columns.includes(from.pile);
  const row = inColumns ? columns : topRow;
  const position = row.indexOf(from.pile);
  const topOf = (pile: number | undefined): Place =>
    nearestPlace(state, { pile: pile ?? from.pile, card: Infinity });

  if (right !== 0) return topOf(row[position + right]);
  const inside = nearestPlace(state, { pile: from.pile, card: from.card + down });
  if (inColumns && inside.card !== from.card) return inside;
  if (inColumns === down > 0) return from;
  // To the pile of the other row that lies about above or below this one.
  const other = inColumns ? topRow : columns;
  const share = position / Math.max(1, row.length - 1);
  return topOf(other[Math.round(share * (other.length - 1))]);
}
