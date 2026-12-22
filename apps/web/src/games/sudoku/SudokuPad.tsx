'use client';

import { isDigitDone, type SudokuState } from '@mindorio/engine-sudoku';
import { Button } from '@mindorio/ui';
import { ToolIcon } from '../shell/ToolIcon';
import type { SudokuLabels } from './labels';

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Number pad: digits 1–9, erase, and the notes switch. Two rows below the grid on small screens,
 * three columns next to it on desktop. A digit is dimmed once all nine of it are placed.
 */
export function SudokuPad({
  state,
  labels,
  noteMode,
  onDigit,
  onErase,
  onToggleNotes,
}: {
  state: SudokuState;
  labels: SudokuLabels;
  noteMode: boolean;
  onDigit: (digit: number) => void;
  onErase: () => void;
  onToggleNotes: () => void;
}) {
  return (
    <div
      role="group"
      aria-label={labels.pad}
      className="grid w-full shrink-0 grid-cols-6 gap-1.5 sm:gap-2 lg:w-44 lg:grid-cols-3 xl:w-72"
    >
      {DIGITS.map((digit) => (
        <Button
          key={digit}
          size="icon"
          disabled={isDigitDone(state, digit)}
          onClick={() => onDigit(digit)}
          className="lg:min-h-16"
        >
          <span className="font-serif text-2xl lining-nums">{digit}</span>
        </Button>
      ))}
      <Button size="icon" aria-label={labels.erase} onClick={onErase}>
        <ToolIcon name="erase" />
      </Button>
      <Button
        size="icon"
        aria-pressed={noteMode}
        onClick={onToggleNotes}
        variant={noteMode ? 'gold' : 'default'}
        className="col-span-2"
      >
        {noteMode ? labels.notesOn : labels.notesOff}
      </Button>
    </div>
  );
}
