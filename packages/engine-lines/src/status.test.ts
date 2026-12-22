import { describe, expect, it } from 'vitest';
import { linesEngine } from './engine';
import { emptyBoard } from './board';
import { startingState } from './start';
import { type Cell, type LinesState } from './types';

/**
 * A board where no 5 balls can line up: colour = (2 × row + column) mod 7.
 * Neighbours never share a colour, so a test can fill the board without making a line by accident.
 */
function patternBoard(): Cell[] {
  const board: Cell[] = emptyBoard();
  for (let row = 0; row < 9; row += 1) {
    for (let column = 0; column < 9; column += 1) board[row * 9 + column] = (2 * row + column) % 7;
  }
  return board;
}

describe('isWon', () => {
  it('is always false, because the game is endless', () => {
    expect(linesEngine.isWon(startingState(3))).toBe(false);
    const full: LinesState = { ...startingState(3), board: patternBoard() };
    expect(linesEngine.isWon(full)).toBe(false);
  });
});

describe('isLost', () => {
  it('is false while there is an empty cell', () => {
    expect(linesEngine.isLost?.(startingState(3))).toBe(false);
  });

  it('is true when every cell is full', () => {
    const full: LinesState = { ...startingState(3), board: patternBoard() };
    expect(linesEngine.isLost?.(full)).toBe(true);
  });

  it('becomes true when a move fills the last empty cell', () => {
    // Cell 80 is empty and cell 79 holds a ball. Moving 79 → 80 leaves 79 empty,
    // and the 3 "next" balls then fill that last cell.
    const board = patternBoard();
    board[80] = null;
    const state: LinesState = { seed: 'end', turn: 0, board, next: [0, 0, 0], score: 0 };
    const move = { kind: 'move' as const, from: 79, to: 80 };
    const after = linesEngine.apply(state, move);
    expect(after.board.filter((cell) => cell !== null)).toHaveLength(81);
    expect(linesEngine.isLost?.(after)).toBe(true);
  });
});

describe('score', () => {
  it('returns the points stored in the state', () => {
    expect(linesEngine.score({ ...startingState(3), score: 42 })).toBe(42);
    expect(linesEngine.score(startingState(3))).toBe(0);
  });
});
