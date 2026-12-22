import { type Cell } from './types';

/** Board is 9×9. Cells are numbered 0–80, row by row. */
export const BOARD_SIZE = 9;
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;
/** Colours are numbers 0–6. */
export const COLOUR_COUNT = 7;
export const START_BALLS = 5;
/** Colours shown to the player as "next". */
export const NEXT_COUNT = 3;
/** Balls that appear after each move that clears nothing. */
export const SPAWN_COUNT = 3;
/** This many (or more) in a row of one colour is a line. */
export const LINE_LENGTH = 5;

/** The cell index at (row, column), or null when that spot is off the board. */
export function indexAt(row: number, column: number): number | null {
  if (row < 0 || row >= BOARD_SIZE || column < 0 || column >= BOARD_SIZE) return null;
  return row * BOARD_SIZE + column;
}

export function emptyBoard(): Cell[] {
  return Array.from({ length: CELL_COUNT }, () => null);
}

export function emptyCellIndexes(board: readonly Cell[]): number[] {
  const empty: number[] = [];
  board.forEach((cell, index) => {
    if (cell === null) empty.push(index);
  });
  return empty;
}

// The 4 directions a line can run: right, down, diagonal down-right, diagonal down-left.
const DIRECTIONS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/** No real cell has this number, so it means "do not skip any cell". */
const NO_CELL = -1;

/**
 * The cells after `start` that continue a run of `colour` in one direction.
 * Stops at the board edge, at another colour, or at the cell `vacated` (a ball is leaving it).
 */
function sameColourAhead(
  board: readonly Cell[],
  start: number,
  dRow: number,
  dColumn: number,
  colour: number,
  vacated: number,
): number[] {
  const ahead: number[] = [];
  let row = Math.floor(start / BOARD_SIZE) + dRow;
  let column = (start % BOARD_SIZE) + dColumn;
  let index = indexAt(row, column);
  while (index !== null && index !== vacated && board[index] === colour) {
    ahead.push(index);
    row += dRow;
    column += dColumn;
    index = indexAt(row, column);
  }
  return ahead;
}

/** The cells of one same-colour run that starts at `start` and goes in one direction. */
function runFrom(board: readonly Cell[], start: number, dRow: number, dColumn: number): number[] {
  const colour = board[start];
  if (typeof colour !== 'number') return [];
  return [start, ...sameColourAhead(board, start, dRow, dColumn, colour, NO_CELL)];
}

/** Every cell that is part of a line of LINE_LENGTH or more, sorted. */
export function findLineCells(board: readonly Cell[]): number[] {
  const found = new Set<number>();
  for (let start = 0; start < CELL_COUNT; start += 1) {
    for (const [dRow, dColumn] of DIRECTIONS) {
      const run = runFrom(board, start, dRow, dColumn);
      if (run.length >= LINE_LENGTH) run.forEach((cell) => found.add(cell));
    }
  }
  return [...found].sort((a, b) => a - b);
}

/** The cells directly above, below, left and right of `cell`, if they are on the board. */
export function neighbourIndexes(cell: number): number[] {
  const row = Math.floor(cell / BOARD_SIZE);
  const column = cell % BOARD_SIZE;
  const around = [
    indexAt(row - 1, column),
    indexAt(row + 1, column),
    indexAt(row, column - 1),
    indexAt(row, column + 1),
  ];
  return around.filter((index): index is number => index !== null);
}

/** Every empty cell a ball on `from` can reach, moving up, down, left or right through empty cells. */
export function reachableCells(board: readonly Cell[], from: number): number[] {
  const seen = new Set<number>([from]);
  const reached: number[] = [];
  const queue = [from];
  // Breadth-first search: the queue grows while we loop over it, and for...of sees the new cells.
  for (const cell of queue) {
    for (const next of neighbourIndexes(cell)) {
      if (seen.has(next) || board[next] !== null) continue;
      seen.add(next);
      reached.push(next);
      queue.push(next);
    }
  }
  return reached;
}

/** A copy of `board` where the ball on `from` has moved to `to`. */
export function moveBall(board: readonly Cell[], from: number, to: number): Cell[] {
  const moved = board.slice();
  moved[to] = moved[from] ?? null;
  moved[from] = null;
  return moved;
}

/** A copy of `board` with every line removed, and how many balls were removed. */
export function clearLines(board: readonly Cell[]): { board: Cell[]; removed: number } {
  const lineCells = findLineCells(board);
  const cleared = board.slice();
  for (const cell of lineCells) cleared[cell] = null;
  return { board: cleared, removed: lineCells.length };
}

/** True when no cell is empty. That ends the game. */
export function isBoardFull(board: readonly Cell[]): boolean {
  return emptyCellIndexes(board).length === 0;
}

/**
 * The longest same-colour run through `to` after the ball on `from` moves there.
 * Checks only the cells around `to`, so it is much faster than applying the move.
 */
export function longestRunAfterMove(board: readonly Cell[], from: number, to: number): number {
  const colour = board[from];
  if (typeof colour !== 'number') return 0;
  let longest = 1;
  for (const [dRow, dColumn] of DIRECTIONS) {
    const forward = sameColourAhead(board, to, dRow, dColumn, colour, from);
    const backward = sameColourAhead(board, to, -dRow, -dColumn, colour, from);
    longest = Math.max(longest, 1 + forward.length + backward.length);
  }
  return longest;
}

/** True when moving the ball on `from` to `to` makes a line. */
export function movingMakesLine(board: readonly Cell[], from: number, to: number): boolean {
  return longestRunAfterMove(board, from, to) >= LINE_LENGTH;
}
