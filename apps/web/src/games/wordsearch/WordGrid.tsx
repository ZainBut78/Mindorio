import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { lineBetween, type WordSearchState } from '@mindorio/engine-wordsearch';
import { cn } from '@mindorio/ui';
import type { WordSearchLabels } from './labels';
import { snapToLine } from './snapToLine';
import styles from './wordsearch.module.css';

/** The line that the player is marking, from its first cell to the cell under the finger. */
export interface MarkedLine {
  readonly from: number;
  readonly to: number;
}

const cellId = (cell: number): string => `wordsearch-cell-${cell}`;

/** The cell under the mouse or finger. Outside the grid it is the nearest cell on the edge. */
function cellAt(event: PointerEvent<HTMLElement>, size: number): number {
  const box = event.currentTarget.getBoundingClientRect();
  const insideGrid = (share: number): number =>
    Math.min(size - 1, Math.max(0, Math.floor(share * size)));
  const row = insideGrid((event.clientY - box.top) / box.height);
  const column = insideGrid((event.clientX - box.left) / box.width);
  return row * size + column;
}

function toneClass(isMarked: boolean, isFound: boolean): string {
  if (isMarked) return 'bg-gold text-surface';
  if (isFound) return 'bg-[#ead7a4] text-[#5c3f06]';
  return 'text-[#1b1712]';
}

/**
 * The letters. A drag gives `onDrag` while it goes on and `onDragEnd` when the finger is lifted;
 * a tap on one cell gives `onTap`.
 */
export function WordGrid({
  state,
  line,
  cursor,
  hintCell,
  largeLetters,
  labels,
  onTap,
  onDrag,
  onDragEnd,
  onKeyDown,
}: {
  state: WordSearchState;
  line: MarkedLine | null;
  cursor: number;
  hintCell: number | null;
  largeLetters: boolean;
  labels: WordSearchLabels;
  onTap: (cell: number) => void;
  onDrag: (line: MarkedLine | null) => void;
  onDragEnd: (line: MarkedLine) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}) {
  const { size, letters, words } = state;
  const drag = useRef<{ from: number; hasMoved: boolean } | null>(null);
  const marked = line ? (lineBetween(line.from, line.to, size) ?? []) : [];
  const found = new Set(words.filter((word) => word.found).flatMap((word) => word.cells));

  function startDrag(event: PointerEvent<HTMLDivElement>): void {
    if (event.button !== 0) return;
    // The grid keeps getting the moves when the finger leaves it.
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { from: cellAt(event, size), hasMoved: false };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>): void {
    if (!drag.current) return;
    const { from, hasMoved } = drag.current;
    const cell = cellAt(event, size);
    if (cell === from && !hasMoved) return;
    drag.current.hasMoved = true;
    onDrag({ from, to: snapToLine(from, cell, size) });
  }

  function endDrag(event: PointerEvent<HTMLDivElement>): void {
    if (!drag.current) return;
    const { from, hasMoved } = drag.current;
    drag.current = null;
    if (hasMoved) onDragEnd({ from, to: snapToLine(from, cellAt(event, size), size) });
    else onTap(from);
  }

  function cancelDrag(): void {
    if (drag.current?.hasMoved) onDrag(null);
    drag.current = null;
  }

  const rows = Array.from({ length: size }, (_, row) => row);
  return (
    <div className={cn(styles.frame, largeLetters && styles.largeLetters)}>
      <div
        role="grid"
        aria-label={labels.howTo}
        aria-activedescendant={cellId(cursor)}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={cancelDrag}
        className={cn('group', styles.grid)}
        style={{ '--size': size } as CSSProperties}
      >
        {rows.map((row) => (
          <div key={row} role="row" className="contents">
            {rows.map((column) => {
              const cell = row * size + column;
              const letter = letters[cell] ?? '';
              const place = labels.cell
                .replace('{letter}', letter)
                .replace('{row}', String(row + 1))
                .replace('{column}', String(column + 1));
              const isMarked = marked.includes(cell);
              return (
                <div
                  key={cell}
                  id={cellId(cell)}
                  role="gridcell"
                  data-cell={cell}
                  data-found={found.has(cell) ? '' : undefined}
                  data-hint={cell === hintCell ? '' : undefined}
                  aria-selected={isMarked}
                  aria-label={found.has(cell) ? `${place}, ${labels.found}` : place}
                  className={cn(
                    styles.cell,
                    toneClass(isMarked, found.has(cell)),
                    cell === hintCell && 'ring-3 ring-inset ring-[#a11212]',
                    cell === cursor &&
                      'group-focus-visible:ring-2 group-focus-visible:ring-inset group-focus-visible:ring-[#1b1b1b]',
                  )}
                >
                  {letter}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
