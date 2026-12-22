import { describe, expect, it } from 'vitest';
import { isLost, isWon, scoreOf } from './status';
import { applyMove } from './moves';
import { firstEmptyCell, freshState, wrongDigitFor } from './fixtures';

describe('isWon', () => {
  it('is true only when every cell shows its answer', () => {
    const state = freshState();
    expect(isWon(state)).toBe(false);
    const solved = { ...state, digits: state.solution.slice() };
    expect(isWon(solved)).toBe(true);
    const almost = { ...state, digits: state.solution.map((d, i) => (i === 0 ? 0 : d)) };
    expect(isWon(almost)).toBe(false);
  });
});

describe('isLost', () => {
  it('never happens without a mistake limit', () => {
    const state = { ...freshState(), mistakes: 99 };
    expect(isLost(state)).toBe(false);
  });

  it('happens when the mistakes reach the limit', () => {
    const state = { ...freshState({ mistakeLimit: 2 }), mistakes: 1 };
    expect(isLost(state)).toBe(false);
    expect(isLost({ ...state, mistakes: 2 })).toBe(true);
  });
});

describe('scoreOf', () => {
  it('counts right digits in empty cells only', () => {
    const state = freshState();
    const cell = firstEmptyCell(state);
    expect(scoreOf(state)).toBe(0);
    const right = applyMove(state, { kind: 'place', cell, digit: state.solution[cell] ?? 0 });
    expect(scoreOf(right)).toBe(1);
    const wrong = applyMove(state, { kind: 'place', cell, digit: wrongDigitFor(state, cell) });
    expect(scoreOf(wrong)).toBe(0);
  });
});
