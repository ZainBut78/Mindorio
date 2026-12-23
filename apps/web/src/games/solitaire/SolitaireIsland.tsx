'use client';

import { useEffect, useEffectEvent, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  bestMoveFor,
  finishMoves,
  isStuck,
  solitaireEngine,
  type SolitaireConfig,
  type SolitaireMove,
} from '@mindorio/engine-solitaire';
import { Button } from '@mindorio/ui';
import { GameFrame } from '../shell/GameFrame';
import type { GameLabels } from '../shell/types';
import { useGameSession } from '../shell/useGameSession';
import { movePlace, nearestPlace, placeId, type Place } from './cursor';
import { cardName } from './describe';
import type { SolitaireLabels } from './labels';
import { SolitaireBoard } from './SolitaireBoard';
import styles from './solitaire.module.css';
import { useCardAnimation } from './useCardAnimation';
import { useCardDrag } from './useCardDrag';
import { hasOptions, VariantOptions } from './VariantOptions';

/** Time between two cards when the game finishes by itself. */
const FINISH_DELAY_MS = 110;

/**
 * The screen of every solitaire game. The engine decides the rules; this component turns taps,
 * drags and keys into moves: a tap sends a card to its best place, the space bar picks it up.
 */
export function SolitaireIsland({
  gameId,
  config: pageConfig,
  labels,
  text,
}: {
  gameId: string;
  config: SolitaireConfig;
  labels: GameLabels;
  text: SolitaireLabels;
}) {
  const session = useGameSession({
    engine: solitaireEngine,
    config: pageConfig,
    // Not the draw count or suits: the player may change them, and the saved state holds them.
    saveSettings: { variant: pageConfig.variant },
    gameId,
  });
  const { state } = session;
  const boardRef = useRef<HTMLDivElement>(null);
  const hadFocusRef = useRef(false);
  const beforeMove = useCardAnimation(boardRef, state);
  const [cursor, setCursor] = useState<Place>({ pile: 0, card: 0 });
  const [held, setHeld] = useState<Place | null>(null);
  const [message, setMessage] = useState('');
  const [finishing, setFinishing] = useState(false);
  const canFinish = useMemo(() => finishMoves(state).length > 0, [state]);
  const stuck = useMemo(() => isStuck(state), [state]);
  const place = nearestPlace(state, cursor);

  function playMove(move: SolitaireMove | null): boolean {
    setHeld(null);
    hadFocusRef.current = boardRef.current?.contains(document.activeElement) ?? false;
    if (move) beforeMove(state, move);
    const played = move !== null && session.play(move);
    setMessage(played ? '' : text.cannotMove);
    return played;
  }

  /** Cards dropped on any foundation go to the one that takes them. */
  function moveCards(from: number, count: number, to: number): void {
    const move: SolitaireMove = { kind: 'cards', from, count, to };
    if (state.piles[to]?.kind !== 'foundation') {
      playMove(move);
      return;
    }
    const target = state.piles.findIndex(
      (pile, index) =>
        pile.kind === 'foundation' && solitaireEngine.isValidMove(state, { ...move, to: index }),
    );
    playMove(target === -1 ? move : { ...move, to: target });
  }
  useCardDrag(boardRef, moveCards);

  const countFrom = ({ pile, card }: Place): number =>
    (state.piles[pile]?.cards.length ?? 0) - card;

  /** A tap, a click or Enter. */
  function pick(target: Place): void {
    setCursor(target);
    if (held && held.pile !== target.pile) {
      moveCards(held.pile, countFrom(held), target.pile);
      return;
    }
    if (held) {
      // Putting a card back where it was.
      setHeld(null);
      setMessage('');
      return;
    }
    const pile = state.piles[target.pile];
    if (pile?.kind === 'stock') {
      if (!playMove({ kind: 'stock' }) && pile.cards.length > 0) setMessage(text.fillColumns);
      return;
    }
    // Taking a card back costs points, so it needs a drag or the space bar, never a single tap.
    if (pile?.kind === 'foundation') return;
    if (pile && pile.cards.length > 0) playMove(bestMoveFor(state, target.pile, countFrom(target)));
  }

  /** The space bar: picks up a card, or puts the picked up card down here. */
  function pickUpOrPutDown(): void {
    const card = state.piles[place.pile]?.cards[place.card];
    if (held || !card?.faceUp) {
      pick(place);
      return;
    }
    setHeld(place);
    setMessage(text.pickedUp.replace('{card}', cardName(card, text)));
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    const next = movePlace(state, place, event.key);
    if (next) {
      event.preventDefault();
      setCursor(next);
      boardRef.current?.querySelector<HTMLElement>(`[data-place="${placeId(next)}"]`)?.focus();
      return;
    }
    if (event.key === ' ') {
      // Otherwise the browser also clicks the button.
      event.preventDefault();
      pickUpOrPutDown();
      return;
    }
    if (event.key === 'Escape') {
      setHeld(null);
      setMessage('');
    }
  }

  // A card that had the focus can leave its place. Then the focus goes to the nearest card.
  const focusPlace = useEffectEvent(() => {
    if (!hadFocusRef.current || boardRef.current?.contains(document.activeElement)) return;
    boardRef.current?.querySelector<HTMLElement>(`[data-place="${placeId(place)}"]`)?.focus();
  });
  useEffect(() => focusPlace(), [state]);

  const playNextFinishMove = useEffectEvent(() => {
    const move = solitaireEngine.hint?.(state) ?? null;
    if (!move || !playMove(move)) setFinishing(false);
  });
  useEffect(() => {
    if (!finishing) return;
    const id = window.setTimeout(() => playNextFinishMove(), FINISH_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [finishing, state]);

  function clearTable(): void {
    setHeld(null);
    setMessage('');
    setFinishing(false);
  }

  function newGame(config: SolitaireConfig = state.config): void {
    clearTable();
    session.newGame(config);
  }

  function undo(): void {
    clearTable();
    session.undo();
  }

  function changeOption(option: Partial<SolitaireConfig>): void {
    const inProgress = session.moves > 0 && !session.won;
    if (inProgress && !window.confirm(text.confirmNew)) return;
    newGame({ ...state.config, ...option });
  }

  function showHint(): void {
    session.showHint();
    setMessage(solitaireEngine.hint?.(state) ? '' : text.noHint);
  }

  return (
    <>
      <GameFrame
        session={{
          ...session,
          newGame: () => newGame(),
          undo,
        }}
        labels={labels}
        onHint={showHint}
        // Everyone gets the same daily game, so its settings cannot be changed.
        options={
          session.isDaily || !hasOptions(state.config) ? null : (
            <VariantOptions config={state.config} labels={text} onChoose={changeOption} />
          )
        }
        boardClassName="-mx-2 sm:mx-0"
      >
        <div className={styles.board}>
          <SolitaireBoard
            ref={boardRef}
            state={state}
            cursor={place}
            held={held}
            hint={session.hint}
            labels={text}
            onPick={pick}
            onKeyDown={onKeyDown}
          />
          {canFinish && !finishing ? (
            <div className="flex justify-center pt-2">
              <Button variant="gold" onClick={() => setFinishing(true)}>
                {text.finish}
              </Button>
            </div>
          ) : null}
        </div>
        {stuck ? (
          <div
            role="status"
            data-stuck
            className="absolute inset-x-0 bottom-2 z-20 mx-auto flex w-fit flex-col items-center gap-2 rounded-lg border border-gold bg-black/85 px-4 py-3 text-card"
          >
            <p className="font-serif text-xl font-bold text-gold-light">{labels.noMoves}</p>
            <div className="flex gap-2">
              <Button onClick={undo} disabled={!session.canUndo}>
                {labels.undo}
              </Button>
              <Button variant="gold" onClick={() => newGame()}>
                {labels.newGame}
              </Button>
            </div>
          </div>
        ) : null}
        <p
          role="status"
          className="pointer-events-none absolute inset-x-0 bottom-1 z-40 text-center text-sm text-card"
        >
          {message ? <span className="rounded-full bg-black/75 px-3 py-1">{message}</span> : null}
        </p>
      </GameFrame>
      <p className="hidden text-sm text-muted sm:block">{text.howTo}</p>
    </>
  );
}
