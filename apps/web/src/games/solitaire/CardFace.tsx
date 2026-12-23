import type { Card } from '@mindorio/engine-solitaire';
import { isRedSuit, SUIT_SIGN } from '@/lib/suits';
import styles from './solitaire.module.css';

const RANK_SIGN: Record<number, string> = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };

/** What is printed on a face-up card. Screen readers use the label of the card button instead. */
export function CardFace({ card }: { card: Card }) {
  const sign = SUIT_SIGN[card.suit];
  return (
    <span aria-hidden="true" className={isRedSuit(card.suit) ? 'text-suit-red' : 'text-suit-black'}>
      <span className={styles.corner} data-card-corner>
        {RANK_SIGN[card.rank] ?? card.rank}
        {sign}
      </span>
      <span className={styles.bigSuit}>{sign}</span>
    </span>
  );
}
