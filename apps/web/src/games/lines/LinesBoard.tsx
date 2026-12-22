'use client';

import type { KeyboardEvent } from 'react';
import { BOARD_SIZE, type Cell } from '@mindorio/engine-lines';
import { cn } from '@mindorio/ui';
import { BALL_STYLES } from './palette';
import type { LinesLabels } from './labels';

/** DOM id of a cell, used by aria-activedescendant so the grid announces the focused cell. */
export const cellId = (index: number): string => `lines-cell-${index}`;

/** A ball with its symbol. The symbol is hidden from screen readers; the cell label names the colour. */
export function Ball({ colour, className }: { colour: number; className?: string }) {
  const style = BALL_STYLES[colour];
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex items-center justify-center rounded-full text-[0.95rem] leading-none text-[#1b1b1b] shadow-[inset_0_-2px_3px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.5)]',
        className,
      )}
      style={{ background: style?.fill }}
    >
      {`${style?.symbol ?? ''}\uFE0E`}
    </span>
  );
}

function describeCell(index: number, cell: Cell, labels: LinesLabels): string {
  const row = Math.floor(index / BOARD_SIZE) + 1;
  const column = (index % BOARD_SIZE) + 1;
  const state = typeof cell === 'number' ? (labels.colours[cell] ?? labels.empty) : labels.empty;
  return labels.cell
    .replace('{row}', String(row))
    .replace('{column}', String(column))
    .replace('{state}', state);
}

export function LinesBoard({
  board,
  selected,
  cursor,
  hintCells,
  labels,
  onPick,
  onKeyDown,
}: {
  board: readonly Cell[];
  selected: number | null;
  cursor: number;
  hintCells: readonly number[];
  labels: LinesLabels;
  onPick: (index: number) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}) {
  const rows = Array.from({ length: BOARD_SIZE }, (_, row) => row);
  return (
    <div
      role="grid"
      aria-label={labels.howTo}
      aria-activedescendant={cellId(cursor)}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="group grid w-full gap-[2px] rounded-lg sm:gap-[3px] outline-none focus-visible:ring-2 focus-visible:ring-gold-light"
      style={{ gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))` }}
    >
      {rows.map((row) => (
        <div key={row} role="row" className="contents">
          {board.slice(row * BOARD_SIZE, row * BOARD_SIZE + BOARD_SIZE).map((cell, column) => {
            const index = row * BOARD_SIZE + column;
            return (
              <div
                key={index}
                id={cellId(index)}
                role="gridcell"
                aria-selected={index === selected}
                aria-label={describeCell(index, cell, labels)}
                onClick={() => onPick(index)}
                className={cn(
                  'flex aspect-square cursor-pointer items-center justify-center rounded-[4px] bg-black/25',
                  index === cursor &&
                    'group-focus-visible:ring-2 group-focus-visible:ring-gold-light',
                  hintCells.includes(index) && 'ring-2 ring-white/80',
                  index === selected && 'bg-black/50 ring-2 ring-white',
                )}
              >
                {typeof cell === 'number' ? <Ball colour={cell} className="size-[78%]" /> : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
