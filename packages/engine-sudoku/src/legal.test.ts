import { describe, expect, it } from 'vitest';
import { hintMove } from './moves';
import { legalMoves } from './moves';
import { applyMove } from './moves';
import { isWon } from './status';
import { freshState } from './fixtures';

describe('legalMoves', () => {
  it('lists a placement for each digit in each empty cell', () => {
    const state = freshState();
    const empty = state.givens.filter((clue) => clue === null).length;
    expect(legalMoves(state)).toHaveLength(empty * 9);
  });
});

describe('hint', () => {
  it('suggests a correct digit that is a legal move', () => {
    const state = freshState();
    const move = hintMove(state);
    expect(move).not.toBeNull();
    expect(legalMoves(state)).toContainEqual(move);
    if (move?.kind === 'place') expect(move.digit).toBe(state.solution[move.cell]);
  });

  it('following hints alone solves the puzzle with no mistakes', () => {
    let state = freshState();
    for (let step = 0; step < 81 && !isWon(state); step += 1) {
      const move = hintMove(state);
      if (move === null) break;
      state = applyMove(state, move);
    }
    expect(isWon(state)).toBe(true);
    expect(state.mistakes).toBe(0);
  });

  it('gives nothing once the puzzle is complete', () => {
    const state = freshState();
    expect(hintMove({ ...state, digits: state.solution.slice() })).toBeNull();
  });
});
