import { describe, expect, it } from 'vitest';
import { startingState } from './start';
import { configWith, freshState, PUZZLE } from './fixtures';
import { CELL_COUNT } from './grid';

/** True when every row, column and box holds 1–9 once each. */
function isValidGrid(digits: readonly number[]): boolean {
  const groups: number[][] = [];
  for (let i = 0; i < 9; i += 1) {
    groups.push(Array.from({ length: 9 }, (_, k) => digits[i * 9 + k] ?? 0));
    groups.push(Array.from({ length: 9 }, (_, k) => digits[k * 9 + i] ?? 0));
  }
  for (let box = 0; box < 9; box += 1) {
    const top = Math.floor(box / 3) * 3;
    const left = (box % 3) * 3;
    groups.push(
      Array.from(
        { length: 9 },
        (_, k) => digits[(top + Math.floor(k / 3)) * 9 + left + (k % 3)] ?? 0,
      ),
    );
  }
  return groups.every((group) => [...group].sort().join('') === '123456789');
}

describe('startingState', () => {
  it('gives the same game for the same seed', () => {
    expect(freshState({}, 'same')).toEqual(freshState({}, 'same'));
  });

  it('shows the clues and a complete, valid answer', () => {
    const state = freshState({}, 'check');
    expect(state.givens.filter((c) => c !== null)).toHaveLength(
      PUZZLE.givens.replace(/\./g, '').length,
    );
    expect(state.digits).toEqual(state.givens);
    expect(state.solution).toHaveLength(CELL_COUNT);
    expect(isValidGrid(state.solution)).toBe(true);
  });

  it('shuffles the digits: different seeds can give different answers', () => {
    const answers = [1, 2, 3, 4, 5].map((seed) => freshState({}, `seed-${seed}`).solution.join(''));
    expect(new Set(answers).size).toBeGreaterThan(1);
  });

  it('starts with no mistakes and no notes', () => {
    const state = freshState();
    expect(state.mistakes).toBe(0);
    expect(state.notes.every((mask) => mask === 0)).toBe(true);
  });

  it('refuses an empty puzzle bank', () => {
    expect(() => startingState(configWith({ puzzles: [] }), 'x')).toThrow(/bank is empty/);
  });
});
