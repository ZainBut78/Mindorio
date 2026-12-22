import type { Difficulty } from '@mindorio/core';
import { analyze, isUniqueSolution, type Board } from 'sudoku-core';
import { describe, expect, it } from 'vitest';
import evil from '../puzzles/evil.json';
import expert from '../puzzles/expert.json';
import easy from '../puzzles/easy.json';
import hard from '../puzzles/hard.json';
import medium from '../puzzles/medium.json';
import { puzzleBank } from './bank';
import { DIGITS } from './grid';

const FILES = [easy, medium, hard, expert, evil];

const toBoard = (line: string): Board => [...line].map((ch) => (ch === '.' ? null : Number(ch)));

describe('puzzle bank files', () => {
  it('have 100 puzzles per level, each level named as in the bank', () => {
    for (const file of FILES) {
      expect(file.puzzles).toHaveLength(100);
      expect(puzzleBank('classic', file.level as Difficulty)).toEqual(file.puzzles);
    }
  });

  it('every answer is a complete valid grid that fits its clues', () => {
    for (const file of FILES) {
      for (const puzzle of file.puzzles) {
        const solution = [...puzzle.solution].map(Number);
        expect(solution).toHaveLength(81);
        expect(solution.every((d) => DIGITS.includes(d))).toBe(true);
        expect(
          toBoard(puzzle.givens).every((clue, cell) => clue === null || clue === solution[cell]),
        ).toBe(true);
      }
    }
  });

  it('every puzzle has exactly one solution and is rated at its level', () => {
    for (const file of FILES) {
      for (const puzzle of file.puzzles) {
        const board = toBoard(puzzle.givens);
        expect(isUniqueSolution(board), `${file.level}: ${puzzle.givens}`).toBe(true);
        expect(analyze(board).difficulty, `${file.level}: ${puzzle.givens}`).toBe(file.coreLevel);
      }
    }
  }, 600_000);
});
