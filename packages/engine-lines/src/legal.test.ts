import { describe, expect, it } from 'vitest';
import { createRng } from '@mindorio/core';
import { linesEngine } from './engine';
import { emptyBoard, movingMakesLine } from './board';
import { applyMove, legalMoves } from './moves';
import { type LinesMove } from './types';
import { startingState } from './start';
import { type Cell, type LinesState } from './types';

const move = (from: number, to: number) => ({ kind: 'move' as const, from, to });

/** A state where every cell holds a colour-1 ball. */
function fullState(): LinesState {
  return {
    seed: 'full',
    turn: 0,
    board: Array.from({ length: 81 }, () => 1),
    next: [0, 1, 2],
    score: 0,
  };
}

/** A state with the given colours; every other cell is empty. */
function stateWith(cells: Record<number, number>): LinesState {
  const board: Cell[] = emptyBoard();
  for (const [cell, colour] of Object.entries(cells)) board[Number(cell)] = colour;
  return { seed: 'test', turn: 0, board, next: [0, 1, 2], score: 0 };
}

describe('legalMoves', () => {
  it('lists only valid moves, and there are some at the start', () => {
    const state = startingState(5);
    const moves = linesEngine.legalMoves?.(state) ?? [];
    expect(moves.length).toBeGreaterThan(0);
    for (const m of moves) expect(linesEngine.isValidMove(state, m)).toBe(true);
  });

  it('lists every reachable empty cell for a ball', () => {
    // A single ball in the corner can reach all 80 other cells (no walls).
    const moves = linesEngine.legalMoves?.(stateWith({ 0: 3 })) ?? [];
    expect(moves).toHaveLength(80);
  });

  it('is empty on a full board', () => {
    const full = fullState();
    expect(linesEngine.legalMoves?.(full)).toEqual([]);
  });
});

describe('hint', () => {
  it('suggests the move that makes a line', () => {
    // Four balls of colour 2 in row 0, one more at cell 13. Moving 13 → 4 makes a line of 5.
    const state = stateWith({ 0: 2, 1: 2, 2: 2, 3: 2, 13: 2 });
    expect(linesEngine.hint?.(state)).toEqual(move(13, 4));
  });

  it('suggests some legal move when no line is possible', () => {
    const state = stateWith({ 0: 1 });
    const suggested = linesEngine.hint?.(state);
    expect(suggested).not.toBeNull();
    expect(linesEngine.isValidMove(state, suggested as never)).toBe(true);
  });

  it('gives null when no move exists', () => {
    const full = fullState();
    expect(linesEngine.hint?.(full)).toBeNull();
  });
});

/** Score after up to `maxMoves` moves, where `pick` chooses each move. */
function scoreWith(seed: string, pick: (state: LinesState) => LinesMove | null, maxMoves: number) {
  let state = startingState(seed);
  for (let turn = 0; turn < maxMoves; turn += 1) {
    const next = pick(state);
    if (next === null) break;
    state = applyMove(state, next);
  }
  return state.score;
}

describe('hint plays better than the first legal move', () => {
  it('over 20 seeds, hint-only play scores clearly more', () => {
    const seeds = Array.from({ length: 20 }, (_, i) => `hint-${i}`);
    const firstMove = (state: LinesState) => legalMoves(state)[0] ?? null;
    let hintTotal = 0;
    let firstTotal = 0;
    for (const seed of seeds) {
      hintTotal += scoreWith(seed, (state) => linesEngine.hint?.(state) ?? null, 150);
      firstTotal += scoreWith(seed, firstMove, 150);
    }
    // Measured: about 565 vs 16 over these 20 seeds. 2× keeps the test loose.
    expect(hintTotal).toBeGreaterThan(firstTotal * 2);
  });
});

describe('movingMakesLine agrees with applying the move', () => {
  it('for every legal move in a few real positions', () => {
    for (const seed of [1, 2, 3]) {
      const state = startingState(seed);
      for (const m of legalMoves(state)) {
        const scored = applyMove(state, m).score > state.score;
        // A move that makes a line always scores. A move that does not may score only
        // when the 3 new balls complete a line, so only the first direction is strict.
        if (movingMakesLine(state.board, m.from, m.to)) expect(scored).toBe(true);
      }
    }
  });

  it('is true for the move that completes a row of 5', () => {
    const state = stateWith({ 0: 2, 1: 2, 2: 2, 3: 2, 13: 2 });
    expect(movingMakesLine(state.board, 13, 4)).toBe(true);
    expect(movingMakesLine(state.board, 13, 22)).toBe(false);
  });
});

describe('random games', () => {
  it('every simulated game ends with a full board, never stuck with moves left', () => {
    let stuck = 0;
    let longest = 0;
    for (let seed = 0; seed < 50; seed += 1) {
      let state = startingState(seed);
      const rng = createRng(`pick|${seed}`);
      let turns = 0;
      while (!linesEngine.isLost?.(state) && turns < 2000) {
        const moves = linesEngine.legalMoves?.(state) ?? [];
        if (moves.length === 0) break;
        state = linesEngine.apply(state, rng.pick(moves));
        turns += 1;
      }
      longest = Math.max(longest, turns);
      if (!linesEngine.isLost?.(state)) stuck += 1;
    }
    expect(stuck).toBe(0);
    expect(longest).toBeLessThan(2000);
  });
});
