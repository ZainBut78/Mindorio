import { describe, expect, it } from 'vitest';
import { mirrorGrid, rotateGrid, startingState } from './start';
import {
  cageProblems,
  configWith,
  freshKiller,
  freshState,
  isValidGrid,
  KILLER_PUZZLE,
  PUZZLE,
} from './fixtures';
import { CELL_COUNT } from './grid';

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

describe('killer start', () => {
  it('gives the same game for the same seed', () => {
    expect(freshKiller('same')).toEqual(freshKiller('same'));
  });

  it('keeps a valid answer and valid cages, however the grid is turned', () => {
    const looks = new Set<string>();
    for (let seed = 0; seed < 40; seed += 1) {
      const state = freshKiller(`turn-${seed}`);
      expect(isValidGrid(state.solution)).toBe(true);
      expect(cageProblems(state.cages, state.solution)).toEqual([]);
      looks.add(state.solution.join(''));
    }
    // 4 quarter turns, each plain or mirrored.
    expect(looks.size).toBe(8);
  });

  it('never changes the digits, only their places: the cage sums stay the same', () => {
    const sums = (seed: string) =>
      freshKiller(seed)
        .cages.map((cage) => cage.sum)
        .sort();
    expect(sums('one')).toEqual(sums('two'));
  });

  it('a classic game has no cages', () => {
    expect(freshState().cages).toEqual([]);
  });

  it('turning four times, or mirroring twice, gives the same grid again', () => {
    const grid = KILLER_PUZZLE.solution;
    expect(rotateGrid(grid)).not.toBe(grid);
    expect(rotateGrid(rotateGrid(rotateGrid(rotateGrid(grid))))).toBe(grid);
    expect(mirrorGrid(mirrorGrid(grid))).toBe(grid);
  });
});
