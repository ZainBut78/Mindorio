import { useEffect, useEffectEvent, type RefObject } from 'react';
import interact from 'interactjs';

/** Area that two boxes share. The pile that a dropped card covers most is the one it goes to. */
function sharedArea(a: DOMRect, b: DOMRect): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return width > 0 && height > 0 ? width * height : 0;
}

const pileOf = (element: Element): number =>
  Number(element.closest<HTMLElement>('[data-pile]')?.dataset['pile'] ?? -1);

/** The pile under a dragged card, or -1 when it is dropped next to the table. */
function pileUnder(board: HTMLElement, card: HTMLElement): number {
  const box = card.getBoundingClientRect();
  let best = -1;
  let mostShared = 0;
  for (const pile of board.querySelectorAll('[data-pile]')) {
    const shared = sharedArea(box, pile.getBoundingClientRect());
    if (shared > mostShared && pileOf(pile) !== pileOf(card)) {
      best = pileOf(pile);
      mostShared = shared;
    }
  }
  return best;
}

/** The grabbed card and every card that lies on it. */
function cardsFrom(card: HTMLElement): HTMLElement[] {
  const all = [...(card.parentElement?.querySelectorAll<HTMLElement>('[data-place]') ?? [])];
  return all.slice(all.indexOf(card));
}

const placeCards = (cards: readonly HTMLElement[], x: number, y: number): void => {
  for (const card of cards) {
    card.style.transform = `translate(${x}px, ${y}px)`;
    card.style.zIndex = '30';
  }
};

const letGo = (cards: readonly HTMLElement[]): void => {
  for (const card of cards) {
    card.style.transform = '';
    card.style.zIndex = '';
  }
};

const stopClick = (event: Event): void => event.stopPropagation();

/**
 * Lets the player drag every card marked `data-draggable`, with the cards on top of it.
 * `onDrop` gets the pile, how many cards were dragged, and the pile they were dropped on.
 */
export function useCardDrag(
  boardRef: RefObject<HTMLElement | null>,
  onDrop: (from: number, count: number, to: number) => void,
): void {
  // Always the newest onDrop, without setting up dragging again after each move.
  const drop = useEffectEvent(onDrop);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    let cards: HTMLElement[] = [];
    let x = 0;
    let y = 0;
    // A small shake of the finger is still a tap.
    interact.pointerMoveTolerance(5);
    const dragging = interact('[data-draggable]', { context: board }).draggable({
      listeners: {
        start(event: { target: HTMLElement }) {
          cards = cardsFrom(event.target);
          x = 0;
          y = 0;
          // Letting go also clicks the card. That click must not move it a second time.
          board.addEventListener('click', stopClick, { capture: true });
        },
        move(event: { dx: number; dy: number }) {
          x += event.dx;
          y += event.dy;
          placeCards(cards, x, y);
        },
        end() {
          const [first] = cards;
          const to = first ? pileUnder(board, first) : -1;
          if (first && to !== -1) drop(pileOf(first), cards.length, to);
          letGo(cards);
          window.setTimeout(() => board.removeEventListener('click', stopClick, true), 0);
        },
      },
    });
    return () => dragging.unset();
  }, [boardRef]);
}
