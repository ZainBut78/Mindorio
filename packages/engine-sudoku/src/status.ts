import { type SudokuState } from './types';

/** Won when every cell shows its answer. */
export function isWon(state: SudokuState): boolean {
  return state.solution.every((digit, cell) => state.digits[cell] === digit);
}

/** Lost only when a mistake limit is set and has been reached. */
export function isLost(state: SudokuState): boolean {
  return state.mistakeLimit !== null && state.mistakes >= state.mistakeLimit;
}

/** True once all nine cells of this digit are filled in correctly. */
export function isDigitDone(state: SudokuState, digit: number): boolean {
  return state.solution.every((answer, cell) => answer !== digit || state.digits[cell] === digit);
}

/** Cells the player filled in correctly. Clues do not count. */
export function scoreOf(state: SudokuState): number {
  return state.solution.filter(
    (digit, cell) => state.givens[cell] === null && state.digits[cell] === digit,
  ).length;
}
