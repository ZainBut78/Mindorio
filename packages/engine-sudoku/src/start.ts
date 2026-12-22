import { createRng, type Seed } from '@mindorio/core';
import { CELL_COUNT, DIGITS } from './grid';
import { type Cell, type Puzzle, type SudokuConfig, type SudokuState } from './types';

/** Gives the puzzle's digits new labels, so a 1 may become a 7. Same puzzle, new look. */
function relabelPuzzle(puzzle: Puzzle, relabel: readonly number[]) {
  const newDigit = (old: number): number => relabel[old - 1] ?? old;
  return {
    solution: [...puzzle.solution].map((ch) => newDigit(Number(ch))),
    givens: [...puzzle.givens].map((ch): Cell => (ch === '.' ? null : newDigit(Number(ch)))),
  };
}

/**
 * A new game: one puzzle from the bank, with its digits shuffled.
 * The same seed always gives the same game.
 */
export function startingState(config: SudokuConfig, seed: Seed): SudokuState {
  if (config.puzzles.length === 0) throw new Error('sudoku: the puzzle bank is empty');
  // The seed is the only source of randomness, so the same seed gives the same game.
  const rng = createRng(seed);
  const puzzle = rng.pick(config.puzzles);
  const { solution, givens } = relabelPuzzle(puzzle, rng.shuffle(DIGITS));
  return {
    seed,
    solution,
    givens,
    digits: givens.slice(),
    notes: Array.from({ length: CELL_COUNT }, () => 0),
    mistakes: 0,
    mistakeLimit: config.mistakeLimit,
  };
}
