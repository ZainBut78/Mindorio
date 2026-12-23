'use client';

import type { ReactNode } from 'react';
import { createRng } from '@mindorio/core';
import { BoardThemePicker, Button, cn, GameBoard, GameToolbar } from '@mindorio/ui';
import { ToolIcon, type ToolIconName } from './ToolIcon';
import type { GameLabels, GameLink } from './types';
import type { GameSession } from './useGameSession';

export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** One number of the stats line, for example "Moves 12". `name` lets the tests find it. */
export function Stat({
  name,
  label,
  children,
}: {
  name: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <span>
      {label}{' '}
      <span data-stat={name} className="font-serif text-sm text-text sm:text-base">
        {children}
      </span>
    </span>
  );
}

/** Icon only on small screens, icon and text on desktop. The label is always the aria-label. */
function ToolButton({
  icon,
  label,
  compact,
  onClick,
  disabled,
}: {
  icon: ToolIconName;
  label: string;
  compact: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      size={compact ? 'icon' : 'default'}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
    >
      <ToolIcon name={icon} />
      {compact ? null : <span>{label}</span>}
    </Button>
  );
}

/** The game buttons and the table colour picker. */
function Controls<State, Move>({
  session,
  labels,
  onHint,
  compact,
}: {
  session: GameSession<State, Move>;
  labels: GameLabels;
  onHint?: () => void;
  compact: boolean;
}) {
  const ended = session.won || session.lost;
  const paused = session.status === 'paused';
  const live = session.status === 'running' || paused;
  return (
    <GameToolbar label={labels.controls}>
      <div className="flex flex-wrap gap-0.5 xl:gap-2 xl:[&>button]:grow">
        <ToolButton
          icon="new"
          label={labels.newGame}
          compact={compact}
          onClick={() => session.newGame()}
        />
        <ToolButton
          icon="undo"
          label={labels.undo}
          compact={compact}
          onClick={session.undo}
          disabled={!session.canUndo || ended}
        />
        {session.canHint ? (
          <ToolButton
            icon="hint"
            label={labels.hint}
            compact={compact}
            onClick={onHint ?? session.showHint}
            disabled={ended || paused}
          />
        ) : null}
        <ToolButton
          icon={paused ? 'play' : 'pause'}
          label={paused ? labels.resume : labels.pause}
          compact={compact}
          onClick={session.togglePause}
          disabled={!live || ended}
        />
      </div>
      <BoardThemePicker label={labels.tableColor} names={labels.felt} />
    </GameToolbar>
  );
}

/** Two games to play next: one of the same family, then one of another family. */
function pickNextGames({ sameFamily, otherFamilies }: GameLabels, seed: number): GameLink[] {
  const random = createRng(seed);
  const first = random.pick(sameFamily.length > 0 ? sameFamily : otherFamilies);
  return [first, random.pick(otherFamilies.filter((link) => link !== first))];
}

/** "Try next" with two other games. The seed decides which ones. */
export function NextGames({ labels, seed }: { labels: GameLabels; seed: number }) {
  return (
    <nav aria-label={labels.tryNext} className="flex flex-wrap items-center justify-center gap-x-4">
      <span aria-hidden="true">{labels.tryNext}:</span>
      {pickNextGames(labels, seed).map(({ name, href }) => (
        <a
          key={href}
          href={href}
          className="inline-flex min-h-[2.75rem] items-center font-semibold text-gold-light underline"
        >
          {name}
        </a>
      ))}
    </nav>
  );
}

/** What the player sees over the board when the game is over. */
function EndScreen<State, Move>({
  session,
  labels,
  info,
}: {
  session: GameSession<State, Move>;
  labels: GameLabels;
  info: ReactNode;
}) {
  const numbers = [
    [labels.time, formatTime(session.elapsedMs)],
    [labels.moves, session.moves],
    [labels.score, session.score],
  ];
  return (
    <div
      role="status"
      data-game-result={session.won ? 'won' : 'lost'}
      className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-bg/95 p-4 text-center text-card"
    >
      <p className="font-serif text-3xl font-bold text-gold-light">
        {session.won ? labels.won : labels.noMoves}
      </p>
      <p className="flex flex-wrap justify-center gap-x-5">
        {numbers.map(([label, value]) => (
          <span key={label}>
            {label} <span className="font-serif text-xl text-gold-light">{value}</span>
          </span>
        ))}
      </p>
      {info}
      <Button variant="gold" onClick={() => session.newGame()}>
        {labels.playAgain}
      </Button>
      {/* The playing time is the seed: it is different after every game. */}
      <NextGames labels={labels} seed={session.elapsedMs} />
    </div>
  );
}

/**
 * Standard chrome around every game: stats line, buttons, board and end screen.
 * Desktop shows the buttons above the board, or above `side` when there is one. Small screens
 * show them below the board and `side`, so that the board gets the space. They are in the page twice and CSS hides one, so that the Tab order
 * always matches what you see.
 * `endInfo` adds game-specific text (for example the best score) to the end screen.
 */
export function GameFrame<State, Move>({
  session,
  labels,
  endInfo,
  stats,
  hideMoves = false,
  onHint,
  options,
  side,
  boardClassName,
  children,
}: {
  session: GameSession<State, Move>;
  labels: GameLabels;
  endInfo?: ReactNode;
  /** Game-specific items added to the stats line (for example next balls and best score). */
  stats?: ReactNode;
  /** For a game where another number of the stats line already says the same. */
  hideMoves?: boolean;
  /** Replaces the default Hint (which only highlights a move), for games where a hint fills a cell. */
  onHint?: () => void;
  /** Game settings the player can change. Above the board on desktop, below it on small screens. */
  options?: ReactNode;
  /** Something that belongs to the board: right of it on desktop, directly below it on small screens. */
  side?: ReactNode;
  boardClassName?: string;
  children: ReactNode;
}) {
  const ended = session.won || session.lost;
  const paused = session.status === 'paused';

  const desktopControls = (
    <div className="hidden xl:block">
      <Controls session={session} labels={labels} onHint={onHint} compact={false} />
    </div>
  );

  // Busy until the saved or new game has replaced the table that every page starts with.
  return (
    <div aria-busy={!session.ready} className="flex flex-col gap-2 sm:gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs text-muted sm:text-sm xl:justify-end xl:gap-x-5">
        {options ? <div className="mr-auto hidden xl:block">{options}</div> : null}
        {session.isDaily ? (
          <span
            data-daily
            className="rounded-full border border-gold px-2 font-semibold text-gold-light"
          >
            {labels.daily}
          </span>
        ) : null}
        <Stat name="time" label={labels.time}>
          {formatTime(session.elapsedMs)}
        </Stat>
        {hideMoves ? null : (
          <Stat name="moves" label={labels.moves}>
            {session.moves}
          </Stat>
        )}
        <Stat name="score" label={labels.score}>
          {session.score}
        </Stat>
        {stats}
      </div>
      {side ? null : desktopControls}

      <div
        className={cn(
          'flex flex-col gap-2 sm:gap-3',
          side ? 'xl:grid xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start' : undefined,
        )}
      >
        <div className={boardClassName}>
          <GameBoard label={labels.board} className="p-1.5 sm:p-4">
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
            {ended ? <EndScreen session={session} labels={labels} info={endInfo} /> : null}
          </GameBoard>
        </div>
        {side ? (
          <div className="flex flex-col gap-3">
            {desktopControls}
            {side}
          </div>
        ) : null}
        <div className="xl:hidden">
          <Controls session={session} labels={labels} onHint={onHint} compact />
        </div>
      </div>
      {options ? <div className="flex justify-center xl:hidden">{options}</div> : null}
    </div>
  );
}
