'use client';

import { useState, type KeyboardEvent } from 'react';
import {
  hintMove,
  sudokuEngine,
  type SudokuConfig,
  type SudokuMove,
} from '@mindorio/engine-sudoku';
import { arrowStep, moveCursor } from '../boardKeys';
import { BOARD_SIZE_CLASS } from '../shell/boardSize';
import { GameFrame, Stat } from '../shell/GameFrame';
import type { GameLabels } from '../shell/types';
import { useGameSession } from '../shell/useGameSession';
import { SudokuBoard } from './SudokuBoard';
import { SudokuPad } from './SudokuPad';
import type { SudokuLabels } from './labels';

const SIZE = 9;
const ERASE_KEYS = ['Backspace', 'Delete', '0'];

/**
 * The Sudoku screen, for classic and killer. The engine decides the rules; this component turns clicks and keys into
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
    // The puzzle bank is left out: it is big, and the saved state already holds the puzzle.
    saveSettings: {
      variant: config.variant,
      difficulty: config.difficulty,
      mistakeLimit: config.mistakeLimit,
    },
    gameId,
    difficulty: config.difficulty,
  });
  const [selected, setSelected] = useState<number | null>(null);
  const [cursor, setCursor] = useState(0);
  const [noteMode, setNoteMode] = useState(false);
  const [message, setMessage] = useState('');
  const { state } = session;

  /** Hint fills the selected cell, or the first open cell when the selected one is right. */
  function playHint(): void {
    const move = hintMove(state, selected);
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
    <Stat name="mistakes" label={text.mistakes}>
      {mistakeLimit === null ? state.mistakes : `${state.mistakes}/${mistakeLimit}`}
    </Stat>
  );

  return (
    <GameFrame
      session={session}
      labels={{ ...labels, noMoves: text.lost }}
      stats={stats}
      onHint={playHint}
    >
      <div className="flex w-full flex-col items-center gap-3">
        <div className="flex w-full flex-col items-center gap-3 lg:flex-row lg:items-start lg:justify-center lg:gap-7">
          <div className={BOARD_SIZE_CLASS}>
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
            state={state}
            labels={text}
            noteMode={noteMode}
            onDigit={placeDigit}
            onErase={() => playOnSelected((cell) => ({ kind: 'erase', cell }))}
            onToggleNotes={() => setNoteMode((on) => !on)}
          />
        </div>
        <p role="status" aria-live="polite" className="min-h-5 text-center text-sm text-card">
          {message}
        </p>
        <p className="hidden max-w-md text-center text-xs text-card/80 sm:block">{text.howTo}</p>
      </div>
    </GameFrame>
  );
}
