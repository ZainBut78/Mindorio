'use client';

import { useEffect, useState, type KeyboardEvent } from 'react';
import { storageGetJSON, storageSetJSON } from '@mindorio/core';
import { BOARD_SIZE, linesEngine, type LinesConfig } from '@mindorio/engine-lines';
import { GameFrame } from '../shell/GameFrame';
import type { GameLabels } from '../shell/types';
import { useGameSession } from '../shell/useGameSession';
import { Ball, LinesBoard } from './LinesBoard';
import type { LinesLabels } from './labels';

/** Best score is kept per game on this device. */
const bestKey = (gameId: string): string => `best:${gameId}`;

function readBest(gameId: string): number {
  const value = storageGetJSON<unknown>(bestKey(gameId), 0);
  return typeof value === 'number' ? value : 0;
}

const LAST_INDEX = BOARD_SIZE - 1;
const clamp = (value: number): number => Math.min(LAST_INDEX, Math.max(0, value));

/** Where the arrow-key cursor goes next. Stays on the board edge. */
function moveCursor(cursor: number, dRow: number, dColumn: number): number {
  const row = clamp(Math.floor(cursor / BOARD_SIZE) + dRow);
  const column = clamp((cursor % BOARD_SIZE) + dColumn);
  return row * BOARD_SIZE + column;
}

const ARROW_STEPS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/**
 * The Lines screen. The engine decides the rules; this component only turns clicks and keys
 * into moves: first pick a ball, then an empty cell.
 */
export function LinesIsland({
  gameId,
  config,
  labels,
  text,
}: {
  gameId: string;
  config: LinesConfig;
  labels: GameLabels;
  text: LinesLabels;
}) {
  const session = useGameSession({ engine: linesEngine, config, gameId });
  const [selected, setSelected] = useState<number | null>(null);
  const [cursor, setCursor] = useState(0);
  const [best, setBest] = useState(0);
  const [message, setMessage] = useState('');

  // Saves a new best as soon as the score passes it, so a reload mid-game keeps it.
  useEffect(() => {
    const stored = readBest(gameId);
    const newBest = Math.max(stored, session.score);
    if (newBest !== stored) storageSetJSON(bestKey(gameId), newBest);
    setBest(newBest);
  }, [session.score, gameId]);

  // A selection on a ball that no longer exists (after New game) is ignored.
  const activeSelected =
    selected !== null && typeof session.state.board[selected] === 'number' ? selected : null;

  function pickCell(index: number): void {
    if (session.lost) return;
    if (typeof session.state.board[index] === 'number') {
      setSelected(index === activeSelected ? null : index);
      setMessage('');
      return;
    }
    if (activeSelected === null) return;
    if (session.play({ kind: 'move', from: activeSelected, to: index })) {
      setSelected(null);
      setMessage('');
    } else {
      setMessage(text.unreachable);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const step = ARROW_STEPS[event.key];
    if (step) {
      event.preventDefault();
      setCursor(moveCursor(cursor, step[0], step[1]));
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      pickCell(cursor);
      return;
    }
    if (event.key === 'Escape') setSelected(null);
  }

  const hintCells = session.hint ? [session.hint.from, session.hint.to] : [];

  const endInfo = session.lost ? (
    <div className="flex flex-col items-center gap-1 text-card">
      <p>
        {text.finalScore}:{' '}
        <span className="font-serif text-2xl text-gold-light">{session.score}</span>
      </p>
      <p>
        {text.bestScore}: <span className="font-serif text-xl text-gold-light">{best}</span>
      </p>
    </div>
  ) : null;

  const stats = (
    <>
      <span className="flex items-center gap-2">
        <span>{text.nextColours}:</span>
        {session.state.next.map((colour, i) => (
          <Ball key={i} colour={colour} className="size-5 sm:size-6" />
        ))}
      </span>
      <span>
        {text.bestScore}:{' '}
        <span data-stat="best" className="font-serif text-sm text-text sm:text-base">
          {best}
        </span>
      </span>
    </>
  );

  return (
    <GameFrame
      session={session}
      labels={{ ...labels, noMoves: text.gameOver }}
      endInfo={endInfo}
      stats={stats}
    >
      <div className="flex w-full flex-col items-center gap-3">
        <div className="w-full max-w-[min(34rem,calc(100svh_-_26rem))]">
          <LinesBoard
            board={session.state.board}
            selected={activeSelected}
            cursor={cursor}
            hintCells={hintCells}
            labels={text}
            onPick={(index) => {
              setCursor(index);
              pickCell(index);
            }}
            onKeyDown={onKeyDown}
          />
        </div>
        <p role="status" aria-live="polite" className="min-h-5 text-center text-sm text-card">
          {message}
        </p>
        <p className="max-w-md text-center text-xs text-card/80">{text.howTo}</p>
      </div>
    </GameFrame>
  );
}
