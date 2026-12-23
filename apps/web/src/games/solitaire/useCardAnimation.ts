import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';
import { animate } from 'motion/mini';
import type { SolitaireMove, SolitaireState } from '@mindorio/engine-solitaire';
import { placeId, type Place } from './cursor';

const SECONDS = 0.18;

const cardElement = (board: HTMLElement | null, place: Place): HTMLElement | null =>
  board?.querySelector<HTMLElement>(`[data-place="${placeId(place)}"]`) ?? null;

/** For each card that a move takes along: the place it leaves and the place it gets. */
function travellers(state: SolitaireState, move: SolitaireMove): { from: Place; to: Place }[] {
  const sizeOf = (pile: number): number => state.piles[pile]?.cards.length ?? 0;
  if (move.kind === 'cards') {
    return Array.from({ length: move.count }, (_, i) => ({
      from: { pile: move.from, card: sizeOf(move.from) - move.count + i },
      to: { pile: move.to, card: sizeOf(move.to) + i },
    }));
  }
  const stock = state.piles.findIndex((pile) => pile.kind === 'stock');
  if (sizeOf(stock) === 0) return [];
  const from = { pile: stock, card: sizeOf(stock) - 1 };
  const waste = state.piles.findIndex((pile) => pile.kind === 'waste');
  if (waste !== -1) {
    const drawn = Math.min(state.config.drawCount, sizeOf(stock));
    return Array.from({ length: drawn }, (_, i) => ({
      from,
      to: { pile: waste, card: sizeOf(waste) + i },
    }));
  }
  return state.piles.flatMap((pile, index) =>
    pile.kind === 'column' ? [{ from, to: { pile: index, card: pile.cards.length } }] : [],
  );
}

/**
 * Lets cards glide to their new place. Call the returned function right before a move: it notes
 * where the cards are. After the board has changed, each card starts from that spot.
 */
export function useCardAnimation(boardRef: RefObject<HTMLElement | null>, state: SolitaireState) {
  const startsRef = useRef<{ to: Place; start: DOMRect }[]>([]);

  const beforeMove = useCallback(
    (before: SolitaireState, move: SolitaireMove): void => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      startsRef.current = travellers(before, move).flatMap(({ from, to }) => {
        const element = cardElement(boardRef.current, from);
        return element ? [{ to, start: element.getBoundingClientRect() }] : [];
      });
    },
    [boardRef],
  );

  useLayoutEffect(() => {
    for (const { to, start } of startsRef.current) {
      const element = cardElement(boardRef.current, to);
      if (!element) continue;
      const end = element.getBoundingClientRect();
      const offset = `translate(${start.left - end.left}px, ${start.top - end.top}px)`;
      element.style.zIndex = '20';
      void animate(
        element,
        { transform: [offset, 'translate(0px, 0px)'] },
        { duration: SECONDS, ease: 'easeOut' },
      ).then(() => {
        element.style.zIndex = '';
        element.style.transform = '';
      });
    }
    startsRef.current = [];
  }, [boardRef, state]);

  return beforeMove;
}
