import type { Card, Pile, SolitaireState } from '@mindorio/engine-solitaire';
import type { SolitaireLabels } from './labels';

/** "Queen of hearts" in the player's language. */
export function cardName(card: Card, labels: SolitaireLabels): string {
  return labels.card
    .replace('{rank}', labels.ranks[card.rank] ?? String(card.rank))
    .replace('{suit}', labels.suits[card.suit]);
}

/** What a screen reader says for a pile, for example "Column 3, cards: 5, face down: 2". */
export function pileName(state: SolitaireState, index: number, labels: SolitaireLabels): string {
  const pile = state.piles[index];
  if (!pile) return '';
  const place = placeName(state, index, pile, labels);
  if (pile.cards.length === 0) return `${place}, ${labels.empty}`;
  const parts = [place, labels.cards.replace('{count}', String(pile.cards.length))];
  const faceDown = pile.cards.filter((card) => !card.faceUp).length;
  if (pile.kind === 'column' && faceDown > 0)
    parts.push(labels.faceDown.replace('{count}', String(faceDown)));
  return parts.join(', ');
}

function placeName(
  state: SolitaireState,
  index: number,
  pile: Pile,
  labels: SolitaireLabels,
): string {
  if (pile.kind === 'stock') return labels.stock;
  if (pile.kind === 'waste') return labels.waste;
  if (pile.kind === 'foundation')
    return pile.suit ? `${labels.foundation} ${labels.suits[pile.suit]}` : labels.finishedRuns;
  const firstColumn = state.piles.findIndex((other) => other.kind === 'column');
  return `${labels.column} ${index - firstColumn + 1}`;
}
