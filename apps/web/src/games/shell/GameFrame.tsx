'use client';

import type { ReactNode } from 'react';
import { BoardThemePicker, Button, GameBoard, GameToolbar } from '@mindorio/ui';
import { ToolIcon, type ToolIconName } from './ToolIcon';
import type { GameLabels } from './types';
import type { GameSession } from './useGameSession';

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Icon-only 44px button on phones; icon + text from 640px up. The label is always the aria-label. */
function ToolButton({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: ToolIconName;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="size-11 px-0 sm:size-auto sm:px-[1.125rem]"
    >
      <ToolIcon name={icon} />
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
}

/**
 * Standard chrome around every game. On phones: a stats line, one row of icon buttons, then the
 * table colour picker. From 640px up: buttons on the left, stats and picker on the right.
 * `endInfo` adds game-specific text (for example the score) to the end screen.
 */
export function GameFrame<State, Move>({
  session,
  labels,
  endInfo,
  stats,
  onHint,
  children,
}: {
  session: GameSession<State, Move>;
  labels: GameLabels;
  endInfo?: ReactNode;
  /** Game-specific items added to the stats line (for example next balls and best score). */
  stats?: ReactNode;
  /** Replaces the default Hint (which only highlights a move), for games where a hint fills a cell. */
  onHint?: () => void;
  children: ReactNode;
}) {
  const { status, won, lost } = session;
  const ended = won || lost;
  const paused = status === 'paused';
  const live = status === 'running' || paused;

  return (
    <div className="flex flex-col gap-3">
      <GameToolbar label={labels.controls}>
        <div className="order-2 flex w-full justify-center gap-1 sm:order-first sm:w-auto sm:justify-start sm:gap-2">
          <ToolButton icon="new" label={labels.newGame} onClick={session.newGame} />
          <ToolButton
            icon="undo"
            label={labels.undo}
            onClick={session.undo}
            disabled={!session.canUndo || ended}
          />
          {session.canHint ? (
            <ToolButton
              icon="hint"
              label={labels.hint}
              onClick={onHint ?? session.showHint}
              disabled={ended || paused}
            />
          ) : null}
          <ToolButton
            icon={paused ? 'play' : 'pause'}
            label={paused ? labels.resume : labels.pause}
            onClick={session.togglePause}
            disabled={!live || ended}
          />
        </div>
        <div className="order-first flex w-full flex-wrap items-center justify-between gap-x-4 text-xs text-muted sm:order-last sm:ml-auto sm:w-auto sm:gap-x-5 sm:text-sm">
          <span>
            {labels.time}{' '}
            <span data-stat="time" className="font-serif text-sm text-text sm:text-base">
              {formatTime(session.elapsedMs)}
            </span>
          </span>
          <span>
            {labels.moves}{' '}
            <span data-stat="moves" className="font-serif text-sm text-text sm:text-base">
              {session.moves}
            </span>
          </span>
          <span>
            {labels.score}{' '}
            <span data-stat="score" className="font-serif text-sm text-text sm:text-base">
              {session.score}
            </span>
          </span>
          {stats}
        </div>
        <div className="order-3 flex w-full justify-center sm:order-last sm:w-auto">
          <BoardThemePicker
            label={labels.tableColor}
            names={{ red: labels.felt.red, green: labels.felt.green, navy: labels.felt.navy }}
          />
        </div>
      </GameToolbar>

      <GameBoard label={labels.board} className="p-2 sm:p-6">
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
