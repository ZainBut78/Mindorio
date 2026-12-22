'use client';

import type { KeyboardEvent } from 'react';
import { cageOf, peersOf, type Cage, type SudokuState } from '@mindorio/engine-sudoku';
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
  const place = labels.cell
    .replace('{row}', String(row))
    .replace('{column}', String(column))
    .replace('{state}', text);
  const cage = cageOf(state, cell);
  return cage ? `${place}, ${labels.cage.replace('{sum}', String(cage.sum))}` : place;
}

const BOX_LINE_RIGHT = 'border-r-2 border-r-[#2a160c] sm:border-r-[3px]';
const BOX_LINE_BOTTOM = 'border-b-2 border-b-[#2a160c] sm:border-b-[3px]';

/** Thick dark lines between the 3×3 boxes, thin light lines between cells, none at the outer edge. */
function edgeClass(cell: number): string {
  const row = Math.floor(cell / SIZE);
  const column = cell % SIZE;
  const right = column % 3 === 2 ? BOX_LINE_RIGHT : 'border-r border-r-[#d8c9a3]';
  const bottom = row % 3 === 2 ? BOX_LINE_BOTTOM : 'border-b border-b-[#d8c9a3]';
  return cn(column < SIZE - 1 && right, row < SIZE - 1 && bottom);
}

/** Cell background. The strongest reason wins: selected, same digit, cage, then row/column/box. */
function toneClass(state: SudokuState, cell: number, selected: number | null): string {
  if (selected === null) return 'bg-card';
  if (cell === selected) return 'bg-[#d9b65e]';
  const selectedDigit = state.digits[selected];
  if (typeof selectedDigit === 'number' && state.digits[cell] === selectedDigit)
    return 'bg-[#ead7a4]';
  if (cageOf(state, selected)?.cells.includes(cell)) return 'bg-[#f3cfa6]';
  if (peersOf(selected).includes(cell)) return 'bg-[#f2e6c9]';
  return 'bg-card';
}

/** Clues are dark, the player's digits brown serif. Wrong ones are red and underlined (not colour alone). */
function digitClass(state: SudokuState, cell: number, selected: number | null): string {
  if (state.givens[cell] !== null) return 'text-[#1b1712]';
  if (state.digits[cell] !== state.solution[cell])
    return 'font-serif text-[#a11212] underline decoration-2 underline-offset-2';
  return cn('font-serif', cell === selected ? 'text-[#15110d]' : 'text-[#8a5d0b]');
}

/** The dashed line just inside the cells of a cage, and the sum in the cage's first cell. */
function CageMarks({ cage, cell }: { cage: Cage; cell: number }) {
  const column = cell % SIZE;
  const inCage = (other: number): boolean => cage.cells.includes(other);
  // A side gets a line only where the cage ends. Elsewhere the line runs on into the next cell.
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute border-dashed border-[#7a5a1e]',
          inCage(cell - SIZE) ? 'top-0' : 'top-[2px] border-t',
          inCage(cell + SIZE) ? 'bottom-0' : 'bottom-[2px] border-b',
          column > 0 && inCage(cell - 1) ? 'left-0' : 'left-[2px] border-l',
          column < SIZE - 1 && inCage(cell + 1) ? 'right-0' : 'right-[2px] border-r',
        )}
      />
      {cage.cells[0] === cell ? (
        <span
          aria-hidden="true"
          data-cage-sum
          className="absolute left-px top-px bg-inherit px-px font-sans text-[0.6rem] font-bold leading-none text-[#1b1712] sm:text-[0.75rem]"
        >
          {cage.sum}
        </span>
      ) : null}
    </>
  );
}

/** Small pencil marks for the digits noted in an empty cell (3×3 mini grid), kept below a cage sum. */
function Notes({ mask, belowSum }: { mask: number; belowSum: boolean }) {
  return (
    <span
      aria-hidden="true"
      data-notes
      className={cn(
        'absolute inset-x-[3px] bottom-[3px] grid grid-cols-3 grid-rows-3 text-[0.45rem] leading-none text-[#4a4036] sm:text-[0.7rem]',
        belowSum ? 'top-[0.7rem] sm:top-[0.85rem]' : 'top-[3px]',
      )}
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
      className="group grid aspect-square w-full grid-cols-9 grid-rows-9 border-[3px] border-[#2a160c] bg-[#2a160c] outline-none focus-visible:ring-2 focus-visible:ring-gold-light"
    >
      {rows.map((row) => (
        <div key={row} role="row" className="contents">
          {Array.from({ length: SIZE }, (_, column) => row * SIZE + column).map((cell) => {
            const digit = state.digits[cell];
            const cage = cageOf(state, cell);
            return (
              <div
                key={cell}
                id={cellId(cell)}
                role="gridcell"
                aria-selected={cell === selected}
                aria-label={describeCell(state, cell, labels)}
                onClick={() => onPick(cell)}
                className={cn(
                  'relative flex cursor-pointer items-center justify-center text-[1.2rem] font-bold lining-nums sm:text-[1.6rem]',
                  // Moves the digit down a little, so it does not touch the sum.
                  cage && 'pt-1.5',
                  toneClass(state, cell, selected),
                  edgeClass(cell),
                  digitClass(state, cell, selected),
                  cell === cursor &&
                    'group-focus-visible:ring-2 group-focus-visible:ring-inset group-focus-visible:ring-[#1b1b1b]',
                )}
              >
                {cage ? <CageMarks cage={cage} cell={cell} /> : null}
                {typeof digit === 'number' ? (
                  <span aria-hidden="true">{digit}</span>
                ) : (
                  <Notes mask={state.notes[cell] ?? 0} belowSum={cage?.cells[0] === cell} />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
