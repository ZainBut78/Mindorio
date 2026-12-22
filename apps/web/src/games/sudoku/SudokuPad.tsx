'use client';

import { Button } from '@mindorio/ui';
import type { SudokuLabels } from './labels';

/** Number pad: digits 1–9, erase, and the notes switch. Each button is at least 44px high. */
export function SudokuPad({
  labels,
  noteMode,
  onDigit,
  onErase,
  onToggleNotes,
}: {
  labels: SudokuLabels;
  noteMode: boolean;
  onDigit: (digit: number) => void;
  onErase: () => void;
  onToggleNotes: () => void;
}) {
  const digits = Array.from({ length: 9 }, (_, i) => i + 1);
  return (
    <div role="group" aria-label={labels.pad} className="grid w-full grid-cols-6 gap-1.5 sm:gap-2">
      {digits.map((digit) => (
        <Button
          key={digit}
          aria-label={String(digit)}
          onClick={() => onDigit(digit)}
          className="px-0"
        >
          {digit}
        </Button>
      ))}
      <Button aria-label={labels.erase} onClick={onErase} className="px-0 text-xs">
        {labels.erase}
      </Button>
      <Button
        aria-pressed={noteMode}
        onClick={onToggleNotes}
        variant={noteMode ? 'gold' : 'default'}
        className="px-0 text-xs"
      >
        {noteMode ? labels.notesOn : labels.notesOff}
      </Button>
    </div>
  );
}
