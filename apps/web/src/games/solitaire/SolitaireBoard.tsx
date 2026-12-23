import { Fragment, type CSSProperties, type KeyboardEvent, type Ref } from 'react';
import {
  canPickUp,
  solitaireEngine,
  type Card,
  type Pile,
  type PileKind,
  type SolitaireMove,
  type SolitaireState,
  type VariantName,
} from '@mindorio/engine-solitaire';
import { cn } from '@mindorio/ui';
import { SUIT_SIGN } from '@/lib/suits';
import { CardFace } from './CardFace';
import { placeId, type Place } from './cursor';
import { cardName, pileName } from './describe';
import type { SolitaireLabels } from './labels';
import styles from './solitaire.module.css';

/** A face-down card takes less room in a column than a face-up one. */
const FACE_DOWN_STEP = 0.4;

/** Piles that lie next to the columns instead of above them, so that long columns get more room. */
const SIDE_PILES: Partial<Record<VariantName, PileKind>> = {
  scorpion: 'stock',
  'eight-off': 'foundation',
  russian: 'foundation',
};

export interface BoardProps {
  state: SolitaireState;
  /** The card the keyboard is on: the only one the Tab key stops at. */
  cursor: Place;
  /** The card picked up with the space bar. */
  held: Place | null;
  hint: SolitaireMove | null;
  labels: SolitaireLabels;
  onPick: (place: Place) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  ref: Ref<HTMLDivElement>;
}

/** Is this card (or empty pile) part of the hint: a card to move, or the pile it goes to? */
function isInHint(state: SolitaireState, hint: SolitaireMove | null, place: Place): boolean {
  const pile = state.piles[place.pile];
  if (!hint || !pile) return false;
  if (hint.kind === 'stock') return pile.kind === 'stock';
  if (place.pile === hint.from) return place.card >= pile.cards.length - hint.count;
  return place.pile === hint.to && place.card >= pile.cards.length - 1;
}

/** How many steps down each card of a column lies. The last number is the length of the column. */
function stepsDown(cards: readonly Card[]): number[] {
  const steps: number[] = [];
  let next = 0;
  for (const card of cards) {
    steps.push(next);
    next += card.faceUp ? 1 : FACE_DOWN_STEP;
  }
  return steps;
}

/** One card, or the frame of an empty pile. Only a card that can be used is a button. */
function CardButton({
  board,
  place,
  card,
  label,
  className,
  style,
}: {
  board: BoardProps;
  place: Place;
  card: Card | undefined;
  label: string;
  className?: string;
  style?: CSSProperties;
}) {
  const { state, cursor, held, hint, onPick } = board;
  const pile = state.piles[place.pile];
  const canDrag =
    card !== undefined && canPickUp(state, place.pile, (pile?.cards.length ?? 0) - place.card);
  const isHeld = held !== null && held.pile === place.pile && place.card >= held.card;
  return (
    <button
      type="button"
      data-place={placeId(place)}
      data-draggable={canDrag ? '' : undefined}
      data-hint={isInHint(state, hint, place) ? '' : undefined}
      tabIndex={placeId(cursor) === placeId(place) ? 0 : -1}
      aria-label={label}
      aria-pressed={isHeld ? true : undefined}
      onClick={() => onPick(place)}
      style={style}
      className={cn(
        card ? styles.card : styles.slot,
        card && !card.faceUp && styles.back,
        canDrag && styles.draggable,
        (isHeld || isInHint(state, hint, place)) && styles.marked,
        className,
      )}
    >
      {card?.faceUp ? <CardFace card={card} /> : null}
      {card ? null : <EmptySign state={state} pile={pile} />}
    </button>
  );
}

/** What an empty pile shows: its suit, or a circle when the waste can go back to the stock. */
function EmptySign({ state, pile }: { state: SolitaireState; pile: Pile | undefined }) {
  if (pile?.suit) return <span aria-hidden="true">{SUIT_SIGN[pile.suit]}</span>;
  const canTurnBack =
    pile?.kind === 'stock' && solitaireEngine.isValidMove(state, { kind: 'stock' });
  return canTurnBack ? <span aria-hidden="true">↻</span> : null;
}

/** A card that is only there to look at, because another card lies on it. */
function StillCard({
  place,
  card,
  className,
  style,
}: {
  place: Place;
  card: Card;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      data-place={placeId(place)}
      style={style}
      className={cn(styles.card, !card.faceUp && styles.back, className)}
    >
      {card.faceUp ? <CardFace card={card} /> : null}
    </div>
  );
}

function Column({ board, index, pile }: { board: BoardProps; index: number; pile: Pile }) {
  const { state, labels } = board;
  const steps = stepsDown(pile.cards);
  return (
    <div
      role="group"
      data-pile={index}
      aria-label={pileName(state, index, labels)}
      className={cn(styles.pile, styles.column)}
    >
      {pile.cards.length === 0 ? (
        <CardButton
          key="empty"
          board={board}
          place={{ pile: index, card: 0 }}
          card={undefined}
          label={pileName(state, index, labels)}
        />
      ) : null}
      {pile.cards.map((card, i) => {
        const shared = {
          place: { pile: index, card: i },
          card,
          // See .inColumn in the style file.
          style: { '--offset': steps[i], '--steps': steps.at(-1) } as CSSProperties,
          className: styles.inColumn,
        };
        return card.faceUp ? (
          <CardButton key={i} board={board} label={cardName(card, labels)} {...shared} />
        ) : (
          <StillCard key={i} {...shared} />
        );
      })}
    </div>
  );
}

/** Stock, waste, a cell or a foundation. Only the top card can be used. */
function TopPile({ board, index, pile }: { board: BoardProps; index: number; pile: Pile }) {
  const { state, labels } = board;
  const top = pile.cards.length - 1;
  // Draw 3 shows the last three cards of the waste. Every other pile shows only its top card,
  // with one more under it so that the pile is not empty while the top card is dragged.
  const shown = pile.kind === 'waste' ? state.config.drawCount : 1;
  const firstShown = Math.max(0, top - shown + 1);
  const under = pile.cards[firstShown - 1];
  const topCard = pile.cards[top];
  const name = pileName(state, index, labels);
  return (
    <div role="group" data-pile={index} aria-label={name} className={styles.pile}>
      {under ? (
        <StillCard key="under" place={{ pile: index, card: firstShown - 1 }} card={under} />
      ) : null}
      {pile.cards.slice(firstShown, Math.max(firstShown, top)).map((card, i) => (
        <StillCard
          key={firstShown + i}
          place={{ pile: index, card: firstShown + i }}
          card={card}
          className={styles.fanned}
          style={{ '--offset': i } as CSSProperties}
        />
      ))}
      <CardButton
        key={top}
        board={board}
        place={{ pile: index, card: Math.max(0, top) }}
        card={topCard}
        label={topCard?.faceUp ? cardName(topCard, labels) : name}
        className={styles.fanned}
        style={{ '--offset': Math.max(0, top - firstShown) } as CSSProperties}
      />
    </div>
  );
}

/** Spider's finished runs: eight places to look at, not to play on. */
function FinishedRuns({ state, labels }: { state: SolitaireState; labels: SolitaireLabels }) {
  const homes = state.piles.filter((pile) => pile.kind === 'foundation');
  const finished = homes.filter((pile) => pile.cards.length > 0).length;
  return (
    <div
      role="img"
      aria-label={`${labels.finishedRuns}: ${finished}/${homes.length}`}
      data-finished-runs={finished}
      className="contents"
    >
      {homes.map((pile, i) => {
        const top = pile.cards.at(-1);
        return (
          <div key={i} className={styles.pile} style={i === 0 ? { gridColumnStart: 3 } : undefined}>
            {top ? (
              <div className={styles.card}>
                <CardFace card={top} />
              </div>
            ) : (
              <div className={styles.slot} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/** The piles above the columns. */
function TopRow({ board, columnCount }: { board: BoardProps; columnCount: number }) {
  const { state, labels } = board;
  const shown = state.piles
    .map((pile, index) => ({ pile, index }))
    .filter(({ pile }) => pile.kind !== 'column')
    .filter(({ pile }) => pile.kind !== SIDE_PILES[state.config.variant])
    // Spider's foundations have no suit: FinishedRuns draws them.
    .filter(({ pile }) => pile.kind !== 'foundation' || pile.suit);
  if (shown.length === 0) return null;
  const firstFoundation = shown.find(({ pile }) => pile.kind === 'foundation');
  return (
    <div className={styles.row}>
      {shown.map(({ pile, index }) => (
        <Fragment key={index}>
          {/* Free places go between the waste and the foundations. */}
          {index === firstFoundation?.index && shown.length < columnCount ? (
            <div aria-hidden="true" />
          ) : null}
          <TopPile board={board} index={index} pile={pile} />
        </Fragment>
      ))}
      {state.config.variant === 'spider' ? <FinishedRuns state={state} labels={labels} /> : null}
    </div>
  );
}

/** The whole table: the columns, with the other piles above them or next to them. */
export function SolitaireBoard(props: BoardProps) {
  const { state, onKeyDown, ref } = props;
  const piles = state.piles.map((pile, index) => ({ pile, index }));
  const columns = piles.filter(({ pile }) => pile.kind === 'column');
  const side = piles.filter(({ pile }) => pile.kind === SIDE_PILES[state.config.variant]);
  const longest = Math.max(...columns.map(({ pile }) => stepsDown(pile.cards).at(-1) ?? 0));
  return (
    <div
      ref={ref}
      onKeyDown={onKeyDown}
      className={cn(styles.table, side.length > 0 && styles.withSide)}
      style={{ '--columns': columns.length, '--longest': longest } as CSSProperties}
    >
      <div className={styles.main}>
        <TopRow board={props} columnCount={columns.length} />
        <div className={cn(styles.row, styles.columns)}>
          {columns.map(({ pile, index }) => (
            <Column key={index} board={props} index={index} pile={pile} />
          ))}
        </div>
      </div>
      {side.length > 0 ? (
        <div className={styles.side}>
          {side.map(({ pile, index }) => (
            <TopPile key={index} board={props} index={index} pile={pile} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
