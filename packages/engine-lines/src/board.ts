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

/** The cells of one same-colour run that starts at `start` and goes in one direction. */
function runFrom(board: readonly Cell[], start: number, dRow: number, dColumn: number): number[] {
  const colour = board[start];
  if (colour === null || colour === undefined) return [];
  const run: number[] = [];
  let row = Math.floor(start / BOARD_SIZE);
  let column = start % BOARD_SIZE;
  let index: number | null = start;
  while (index !== null && board[index] === colour) {
    run.push(index);
    row += dRow;
    column += dColumn;
    index = indexAt(row, column);
  }
  return run;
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
