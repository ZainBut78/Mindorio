import { ALL_CELLS } from './grid';
import type { Cage, SudokuState } from './types';

/**
 * Reads the cage letters of a puzzle: cells with the same letter are one cage. The sum is added up
 * from the answer, so it can never disagree with it.
 */
export function readCages(letters: string, solution: readonly number[]): Cage[] {
  const cageLetters = [...new Set(letters)];
  return cageLetters.map((letter) => {
    const cells = ALL_CELLS.filter((cell) => letters[cell] === letter);
    const sum = cells.reduce((total, cell) => total + (solution[cell] ?? 0), 0);
    return { sum, cells };
  });
}

/** The cage a cell is in. Classic sudoku has no cages, so there it is undefined. */
export function cageOf(state: SudokuState, cell: number): Cage | undefined {
  return state.cages.find((cage) => cage.cells.includes(cell));
}
