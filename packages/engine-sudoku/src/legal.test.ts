import { describe, expect, it } from 'vitest';
import { applyMove, hintMove, legalMoves } from './moves';
import { isWon } from './status';
import { freshKiller, freshState, wrongDigitFor } from './fixtures';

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

  it.each([
    ['classic', freshState()],
    ['killer', freshKiller()],
  ])('following hints alone solves a %s puzzle with no mistakes', (_, start) => {
    let state = start;
    for (let step = 0; step < 81 && !isWon(state); step += 1) {
      const move = hintMove(state);
      if (move === null) break;
      state = applyMove(state, move);
    }
    expect(isWon(state)).toBe(true);
    expect(state.mistakes).toBe(0);
  });

  it('fills the selected cell when it is empty or wrong', () => {
    const state = freshState();
    const cell = state.givens.lastIndexOf(null);
    const answer = { kind: 'place', cell, digit: state.solution[cell] };
    expect(hintMove(state, cell)).toEqual(answer);
    const wrong = applyMove(state, { kind: 'place', cell, digit: wrongDigitFor(state, cell) });
    expect(hintMove(wrong, cell)).toEqual(answer);
  });

  it('fills the first open cell when the selected cell is already right', () => {
    const state = freshState();
    const clue = state.givens.findIndex((digit) => digit !== null);
    expect(hintMove(state, clue)).toEqual(hintMove(state));
  });

  it('gives nothing once the puzzle is complete', () => {
    const state = freshState();
    expect(hintMove({ ...state, digits: state.solution.slice() })).toBeNull();
  });
});
