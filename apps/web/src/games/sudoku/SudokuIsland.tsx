'use client';

import { useState, type KeyboardEvent } from 'react';
import { sudokuEngine, type SudokuConfig, type SudokuMove } from '@mindorio/engine-sudoku';
import { arrowStep, moveCursor } from '../boardKeys';
import { GameFrame } from '../shell/GameFrame';
import type { GameLabels } from '../shell/types';
import { useGameSession } from '../shell/useGameSession';
import { SudokuBoard } from './SudokuBoard';
import { SudokuPad } from './SudokuPad';
import type { SudokuLabels } from './labels';

const SIZE = 9;
const ERASE_KEYS = ['Backspace', 'Delete', '0'];

/**
 * The Sudoku screen. The engine decides the rules; this component turns clicks and keys into
 * moves: pick a cell, then a digit (or erase). Notes mode writes pencil marks instead.
 */
export function SudokuIsland({
  gameId,
  config,
  labels,
  text,
}: {
  gameId: string;
  config: SudokuConfig;
  labels: GameLabels;
  text: SudokuLabels;
}) {
  const session = useGameSession({
    engine: sudokuEngine,
    config,
    gameId,
    difficulty: config.difficulty,
  });
  const [selected, setSelected] = useState<number | null>(null);
  const [cursor, setCursor] = useState(0);
  const [noteMode, setNoteMode] = useState(false);
  const [message, setMessage] = useState('');
  const { state } = session;

  /** Hint fills one correct cell at once. */
  function playHint(): void {
    const move = sudokuEngine.hint?.(state);
    if (move) session.play(move);
  }

  /** Runs a move on the selected cell. Refused moves are explained in the live message. */
  function playOnSelected(make: (cell: number) => SudokuMove): void {
    if (selected === null || session.lost) return;
    setMessage(session.play(make(selected)) ? '' : text.refused);
  }

  function placeDigit(digit: number): void {
    playOnSelected((cell) =>
      noteMode ? { kind: 'note', cell, digit } : { kind: 'place', cell, digit },
    );
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const step = arrowStep(event.key);
    if (step) {
      event.preventDefault();
      const next = moveCursor(cursor, step[0], step[1], SIZE);
      setCursor(next);
      setSelected(next);
      return;
    }
    if (/^[1-9]$/.test(event.key)) return placeDigit(Number(event.key));
    if (ERASE_KEYS.includes(event.key)) return playOnSelected((cell) => ({ kind: 'erase', cell }));
    if (event.key === 'n' || event.key === 'N') return setNoteMode((on) => !on);
    if (event.key === 'Escape') setSelected(null);
  }

  const mistakeLimit = config.mistakeLimit;
  const stats = (
    <span>
      {text.mistakes}{' '}
      <span data-stat="mistakes" className="font-serif text-sm text-text sm:text-base">
        {state.mistakes}
      </span>
      {mistakeLimit !== null ? ` / ${mistakeLimit}` : ''}
    </span>
  );

  return (
    <GameFrame
      session={session}
      labels={{ ...labels, noMoves: text.lost }}
      stats={stats}
      onHint={playHint}
    >
      <div className="flex w-full flex-col items-center gap-3">
        <div className="w-full max-w-[min(34rem,calc(100svh_-_26rem))]">
          <SudokuBoard
            state={state}
            selected={selected}
            cursor={cursor}
            labels={text}
            onPick={(index) => {
              setCursor(index);
              setSelected(index);
              setMessage('');
            }}
            onKeyDown={onKeyDown}
          />
        </div>
        <SudokuPad
          labels={text}
          noteMode={noteMode}
          onDigit={placeDigit}
          onErase={() => playOnSelected((cell) => ({ kind: 'erase', cell }))}
          onToggleNotes={() => setNoteMode((on) => !on)}
        />
        <p role="status" aria-live="polite" className="min-h-5 text-center text-sm text-card">
          {message}
        </p>
        <p className="max-w-md text-center text-xs text-card/80">{text.howTo}</p>
      </div>
    </GameFrame>
  );
}
