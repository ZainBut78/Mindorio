import { IllegalMoveError } from '@mindorio/core';
import { describe, expect, it } from 'vitest';
import { emptyBoard, findLineCells } from './board';
import { applyMove, isValidMove } from './moves';
import { startingState } from './start';
import { type Cell, type LinesState } from './types';

/** A state with only the given colour per cell; other cells are empty. */
function stateWith(cells: Record<number, number>, next: number[] = [0, 1, 2]): LinesState {
  const board: Cell[] = emptyBoard();
  for (const [cell, colour] of Object.entries(cells)) board[Number(cell)] = colour;
  return { seed: 'test', turn: 0, board, next, score: 0 };
}

const move = (from: number, to: number) => ({ kind: 'move' as const, from, to });

describe('isValidMove', () => {
  it('allows a ball to move to an empty cell it can reach', () => {
    expect(isValidMove(stateWith({ 0: 1 }), move(0, 40))).toBe(true);
  });

  it('rejects an empty source, an occupied target, and moving onto itself', () => {
    const state = stateWith({ 0: 1, 1: 2 });
    expect(isValidMove(state, move(5, 40))).toBe(false);
    expect(isValidMove(state, move(0, 1))).toBe(false);
    expect(isValidMove(state, move(0, 0))).toBe(false);
  });

  it('rejects a target with no empty path (walled in by balls)', () => {
    // Ball at cell 40 (row 4, column 4) is boxed in by balls on all 4 sides.
    const state = stateWith({ 40: 1, 31: 2, 49: 2, 39: 2, 41: 2 });
    expect(isValidMove(state, move(40, 0))).toBe(false);
  });

  it('cannot pass a full wall of balls', () => {
    // Column 1 is full of balls, so the ball on cell 0 cannot reach cell 8 on the other side.
    const wall: Record<number, number> = { 0: 3 };
    for (let row = 0; row < 9; row += 1) wall[row * 9 + 1] = 2;
    expect(isValidMove(stateWith(wall), move(0, 8))).toBe(false);
  });

  it('goes around a wall that has a gap at the bottom', () => {
    // Column 1 has balls on rows 0 to 7; row 8 (cell 73) is empty, so the path goes down and around.
    const wall: Record<number, number> = { 0: 3 };
    for (let row = 0; row < 8; row += 1) wall[row * 9 + 1] = 2;
    expect(isValidMove(stateWith(wall), move(0, 8))).toBe(true);
  });
});

describe('applyMove', () => {
  it('moves the ball and counts the turn', () => {
    const next = applyMove(stateWith({ 0: 5 }, [6, 6, 6]), move(0, 1));
    expect(next.board[0]).toBeNull();
    expect(next.board[1]).toBe(5);
    expect(next.turn).toBe(1);
  });

  it('throws IllegalMoveError for an invalid move', () => {
    expect(() => applyMove(stateWith({ 0: 5 }), move(0, 0))).toThrow(IllegalMoveError);
  });

  it('removes a line of 5 and scores it, with no new balls', () => {
    // Four balls of colour 2 in row 0 and one more at cell 13 (row 1, column 4). Moving it to cell 4 makes 5.
    // A ball at cell 40 stays, so the board is not empty and no new balls come.
    const state = stateWith({ 0: 2, 1: 2, 2: 2, 3: 2, 13: 2, 40: 6 });
    const next = applyMove(state, move(13, 4));
    expect(next.board.flatMap((cell, index) => (cell === null ? [] : [index]))).toEqual([40]);
    expect(next.score).toBe(5);
    expect(next.next).toEqual([0, 1, 2]);
  });

  it('a line that empties the board still gets the 3 next balls', () => {
    // Four colour-0 balls in row 0 and a fifth that slides into the gap at cell 4.
    const state = stateWith({ 0: 0, 1: 0, 2: 0, 3: 0, 5: 0 }, [4, 5, 6]);
    const after = applyMove(state, move(5, 4));
    expect(after.score).toBe(5);
    expect(after.board.filter((cell) => cell !== null)).toHaveLength(3);
    expect(after.next).toHaveLength(3);
  });

  it('after a normal move, 3 new balls appear using the "next" colours', () => {
    const state = stateWith({ 0: 5 }, [0, 1, 2]);
    const next = applyMove(state, move(0, 1));
    const colours = next.board
      .filter((cell): cell is number => cell !== null)
      .sort((a, b) => a - b);
    expect(colours).toEqual([0, 1, 2, 5]);
    expect(next.next).toHaveLength(3);
    expect(next.turn).toBe(1);
  });

  it('is deterministic: the same state and move give the same result', () => {
    const state = startingState(11);
    const target = 40;
    const first = applyMove(state, move(findFirstBall(state), target));
    const again = applyMove(state, move(findFirstBall(state), target));
    expect(again).toEqual(first);
  });

  it('never leaves a line on the board after a move', () => {
    let state = startingState('no-lines');
    for (let step = 0; step < 150; step += 1) {
      const pick = findAnyValidMove(state);
      if (pick === null) break;
      state = applyMove(state, pick);
      expect(findLineCells(state.board)).toEqual([]);
    }
  });
});

/** The first cell that holds a ball, for tests. */
function findFirstBall(state: LinesState): number {
  return state.board.findIndex((cell) => cell !== null);
}

/** Any valid move, found by trying each ball and each empty cell. */
function findAnyValidMove(state: LinesState) {
  for (let from = 0; from < 81; from += 1) {
    for (let to = 0; to < 81; to += 1) {
      if (isValidMove(state, move(from, to))) return move(from, to);
    }
  }
  return null;
}
