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
  const place = placeName(state, pile, labels);
  if (pile.cards.length === 0) return `${place}, ${labels.empty}`;
  const parts = [place, labels.cards.replace('{count}', String(pile.cards.length))];
  const faceDown = pile.cards.filter((card) => !card.faceUp).length;
  if (pile.kind === 'column' && faceDown > 0)
    parts.push(labels.faceDown.replace('{count}', String(faceDown)));
  return parts.join(', ');
}

function placeName(state: SolitaireState, pile: Pile, labels: SolitaireLabels): string {
  if (pile.kind === 'stock') return labels.stock;
  if (pile.kind === 'waste') return labels.waste;
  const alike = state.piles.filter((other) => other.kind === pile.kind && other.suit === pile.suit);
  const number = alike.indexOf(pile) + 1;
  if (pile.kind === 'cell') return `${labels.cell} ${number}`;
  if (pile.kind === 'column') return `${labels.column} ${number}`;
  if (!pile.suit) return labels.finishedRuns;
  const name = `${labels.foundation} ${labels.suits[pile.suit]}`;
  // Forty Thieves has two foundations for each suit.
  return alike.length > 1 ? `${name} ${number}` : name;
}
