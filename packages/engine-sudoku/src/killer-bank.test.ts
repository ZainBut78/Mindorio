import { describe, expect, it } from 'vitest';
import type { Difficulty } from '@mindorio/core';
import { hasOneSolution, solveKiller } from '../scripts/killer-solver';
import { puzzleBank } from './bank';
import { readCages } from './cages';
import { cageProblems, isValidGrid } from './fixtures';
import type { Puzzle } from './types';

const LEVELS: readonly Difficulty[] = ['easy', 'medium', 'hard'];

const clueCount = (puzzle: Puzzle): number => puzzle.givens.replaceAll('.', '').length;
const cageCount = (puzzle: Puzzle): number => new Set(puzzle.cages).size;
const total = (level: Difficulty, count: (puzzle: Puzzle) => number): number =>
  puzzleBank('killer', level).reduce((sum, puzzle) => sum + count(puzzle), 0);

describe.each(LEVELS)('killer bank: %s', (level) => {
  const puzzles = puzzleBank('killer', level);

  it('has 100 different puzzles', () => {
    expect(new Set(puzzles.map((puzzle) => puzzle.solution + puzzle.cages)).size).toBe(100);
  });

  it('has valid answers, clues that match them, and valid cages', () => {
    for (const puzzle of puzzles) {
      const solution = [...puzzle.solution].map(Number);
      expect(isValidGrid(solution)).toBe(true);
      expect([...puzzle.givens].every((c, i) => c === '.' || c === puzzle.solution[i])).toBe(true);
      expect(cageProblems(readCages(puzzle.cages ?? '', solution), solution)).toEqual([]);
    }
  });

  it('has exactly one solution per puzzle, and it is the stored one', () => {
    for (const puzzle of puzzles) {
      const solution = [...puzzle.solution].map(Number);
      const givens = [...puzzle.givens].map((clue) => (clue === '.' ? null : Number(clue)));
      const result = solveKiller(givens, readCages(puzzle.cages ?? '', solution));
      expect(hasOneSolution(result), puzzle.solution).toBe(true);
      expect(result.solutions[0]).toEqual(solution);
    }
  }, 120_000);
});

describe('killer levels', () => {
  it('get fewer clues and bigger cages as they get harder', () => {
    expect(total('easy', clueCount)).toBeGreaterThan(total('medium', clueCount));
    expect(total('medium', clueCount)).toBeGreaterThan(total('hard', clueCount));
    expect(total('easy', cageCount)).toBeGreaterThan(total('medium', cageCount));
    expect(total('medium', cageCount)).toBeGreaterThan(total('hard', cageCount));
  });

  it('there is no killer bank for expert or evil', () => {
    expect(() => puzzleBank('killer', 'evil')).toThrow(/no killer puzzles/);
  });
});

describe('the solver', () => {
  it('finds a second solution when the cages leave a choice', () => {
    const solution = [...(puzzleBank('killer', 'easy')[0]?.solution ?? '')].map(Number);
    // Each row is one "cage" of 45, so the cages say nothing new and many grids fit.
    const rows = Array.from({ length: 9 }, (_, row) => ({
      sum: 45,
      cells: Array.from({ length: 9 }, (_, column) => row * 9 + column),
    }));
    const givens = solution.map((digit, cell) => (cell < 30 ? digit : null));
    expect(hasOneSolution(solveKiller(givens, rows))).toBe(false);
  });
});
