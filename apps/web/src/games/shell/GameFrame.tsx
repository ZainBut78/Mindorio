'use client';

import type { ReactNode } from 'react';
import { BoardThemePicker, Button, GameBoard, GameToolbar } from '@mindorio/ui';
import type { GameLabels } from './types';
import type { GameSession } from './useGameSession';

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Standard chrome around every game: toolbar (new / undo / hint / pause, stats, table colour)
 * above the casino-table board. The engine-specific view is passed as `children`.
 * `endInfo` adds game-specific text (for example the score) to the end screen.
 * Rendered inside <GameLayout game={…}>; everything around it stays server-rendered.
 */
export function GameFrame<State, Move>({
  session,
  labels,
  endInfo,
  children,
}: {
  session: GameSession<State, Move>;
  labels: GameLabels;
  endInfo?: ReactNode;
  children: ReactNode;
}) {
  const { status, won, lost } = session;
  const ended = won || lost;
  const paused = status === 'paused';
  const live = status === 'running' || paused;

  return (
    <div className="flex flex-col gap-3">
      <GameToolbar label={labels.controls}>
        <Button onClick={session.newGame}>{labels.newGame}</Button>
        <Button onClick={session.undo} disabled={!session.canUndo || ended}>
          {labels.undo}
        </Button>
        {session.canHint ? (
          <Button onClick={session.showHint} disabled={ended || paused}>
            {labels.hint}
          </Button>
        ) : null}
        <Button onClick={session.togglePause} disabled={!live || ended}>
          {paused ? labels.resume : labels.pause}
        </Button>
        <div className="ml-auto flex flex-wrap items-center gap-x-5 text-sm text-muted">
          <span>
            {labels.time}{' '}
            <span data-stat="time" className="font-serif text-base text-text">
              {formatTime(session.elapsedMs)}
            </span>
          </span>
          <span>
            {labels.moves}{' '}
            <span data-stat="moves" className="font-serif text-base text-text">
              {session.moves}
            </span>
          </span>
          <span>
            {labels.score}{' '}
            <span data-stat="score" className="font-serif text-base text-text">
              {session.score}
            </span>
          </span>
          <BoardThemePicker
            label={labels.tableColor}
            names={{ red: labels.felt.red, green: labels.felt.green, navy: labels.felt.navy }}
          />
        </div>
      </GameToolbar>

      <GameBoard label={labels.board} className="p-4 sm:p-8">
        {children}
        {paused && !ended ? (
          <div
            role="status"
            className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <Button variant="gold" onClick={session.togglePause}>
              {labels.paused} · {labels.resume}
            </Button>
          </div>
        ) : null}
        {ended ? (
          <div
            role="status"
            data-game-result={won ? 'won' : 'lost'}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-black/60 p-4 text-center"
          >
            <p className="font-serif text-3xl font-bold text-gold-light">
              {won ? labels.won : labels.noMoves}
            </p>
            {endInfo}
            <Button variant="gold" onClick={session.newGame}>
              {labels.playAgain}
            </Button>
          </div>
        ) : null}
      </GameBoard>
    </div>
  );
}
