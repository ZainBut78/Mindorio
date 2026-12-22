import { startingState } from './start';
import { CELL_COUNT } from './grid';
import { type Cell, type Puzzle, type SudokuConfig, type SudokuState } from './types';

/** A classic puzzle with exactly one solution. Used by the tests; the real banks are in puzzles/. */
export const PUZZLE: Puzzle = {
  givens: '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79',
  solution: '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
};

export function configWith(overrides: Partial<SudokuConfig> = {}): SudokuConfig {
  return { difficulty: 'easy', mistakeLimit: null, puzzles: [PUZZLE], ...overrides };
}

/** A fresh game of the test puzzle. */
export function freshState(overrides: Partial<SudokuConfig> = {}, seed = 'test'): SudokuState {
  return startingState(configWith(overrides), seed);
}

/** The first cell that is empty at the start (not a clue). */
export function firstEmptyCell(state: SudokuState): number {
  const cell = state.givens.findIndex((clue) => clue === null);
  if (cell < 0 || cell >= CELL_COUNT) throw new Error('no empty cell');
  return cell;
}

/** A digit that is wrong for this cell. */
export function wrongDigitFor(state: SudokuState, cell: number): number {
  return state.solution[cell] === 1 ? 2 : 1;
}

export type { Cell };
