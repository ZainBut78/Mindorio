'use client';

import type { KeyboardEvent } from 'react';
import { peersOf, type SudokuState } from '@mindorio/engine-sudoku';
import { cn } from '@mindorio/ui';
import type { SudokuLabels } from './labels';

/** DOM id of a cell, used by aria-activedescendant so the grid announces the focused cell. */
export const cellId = (index: number): string => `sudoku-cell-${index}`;

const SIZE = 9;

/** The text a screen reader hears for one cell. */
function describeCell(state: SudokuState, cell: number, labels: SudokuLabels): string {
  const row = Math.floor(cell / SIZE) + 1;
  const column = (cell % SIZE) + 1;
  const digit = state.digits[cell];
  let text = labels.empty;
  if (typeof digit === 'number') {
    if (state.givens[cell] !== null) text = labels.clue.replace('{digit}', String(digit));
    else if (state.solution[cell] !== digit) text = labels.wrong.replace('{digit}', String(digit));
    else text = String(digit);
  }
  return labels.cell
    .replace('{row}', String(row))
    .replace('{column}', String(column))
    .replace('{state}', text);
}

/** Thick lines between the 3×3 boxes; thin lines between cells. */
function edgeClass(cell: number): string {
  const row = Math.floor(cell / SIZE);
  const column = cell % SIZE;
  return cn(
    column === 2 || column === 5 ? 'border-r-[2px]' : 'border-r',
    row === 2 || row === 5 ? 'border-b-[2px]' : 'border-b',
    column === 8 && 'border-r-0',
    row === 8 && 'border-b-0',
  );
}

/** Background and text for a cell: gold for the selected cell, light tints for its row, column, box. */
function toneClass(state: SudokuState, cell: number, selected: number | null): string {
  if (cell === selected) return 'bg-gold text-[#1b1b1b]';
  const related = selected !== null && peersOf(selected).includes(cell);
  if (related) return 'bg-[#ebe0c2]';
  return 'bg-[#f6efdc]';
}

/** The digit text colour: clues are dark, the player's digits blue, wrong digits red. */
function digitClass(state: SudokuState, cell: number): string {
  const digit = state.digits[cell];
  if (digit === null || digit === undefined) return '';
  if (state.givens[cell] !== null) return 'font-bold text-[#1b1b1b]';
  return state.solution[cell] === digit
    ? 'font-semibold text-[#1d4f91]'
    : 'font-semibold text-[#b3261e]';
}

/** Small pencil marks for the digits noted in an empty cell (3×3 mini grid). */
function Notes({ mask }: { mask: number }) {
  return (
    <span
      aria-hidden="true"
      className="grid h-full w-full grid-cols-3 grid-rows-3 p-[1px] text-[0.5rem] leading-none text-[#4a4a4a]"
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className="flex items-center justify-center">
          {mask & (1 << i) ? i + 1 : ''}
        </span>
      ))}
    </span>
  );
}

export function SudokuBoard({
  state,
  selected,
  cursor,
  labels,
  onPick,
  onKeyDown,
}: {
  state: SudokuState;
  selected: number | null;
  cursor: number;
  labels: SudokuLabels;
  onPick: (index: number) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}) {
  const rows = Array.from({ length: SIZE }, (_, row) => row);
  return (
    <div
      role="grid"
      aria-label={labels.howTo}
      aria-activedescendant={cellId(cursor)}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="group grid aspect-square w-full grid-cols-9 overflow-hidden rounded-md border-[3px] border-[#2a160c] bg-[#2a160c] outline-none focus-visible:ring-2 focus-visible:ring-gold-light"
    >
      {rows.map((row) => (
        <div key={row} role="row" className="contents">
          {Array.from({ length: SIZE }, (_, column) => row * SIZE + column).map((cell) => {
            const digit = state.digits[cell];
            return (
              <div
                key={cell}
                id={cellId(cell)}
                role="gridcell"
                aria-selected={cell === selected}
                aria-label={describeCell(state, cell, labels)}
                onClick={() => onPick(cell)}
                className={cn(
                  'relative flex cursor-pointer items-center justify-center border-[#c9b98f] text-[clamp(0.9rem,4vw,1.35rem)]',
                  toneClass(state, cell, selected),
                  edgeClass(cell),
                  digitClass(state, cell),
                  cell === cursor &&
                    'group-focus-visible:ring-2 group-focus-visible:ring-inset group-focus-visible:ring-[#1b1b1b]',
                )}
              >
                {typeof digit === 'number' ? (
                  <span aria-hidden="true">{digit}</span>
                ) : (
                  <Notes mask={state.notes[cell] ?? 0} />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
