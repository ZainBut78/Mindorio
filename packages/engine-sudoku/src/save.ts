import { CELL_COUNT, isDigit } from './grid';
import { type Cell, type SudokuState } from './types';

export function serializeState(state: SudokuState): string {
  return JSON.stringify(state);
}

/** Reads a saved game. Throws when the text is not a valid Sudoku game, so a broken save is never used. */
export function deserializeState(json: string): SudokuState {
  const raw: unknown = JSON.parse(json);
  if (!isSudokuState(raw)) throw new TypeError('sudoku: bad save');
  return raw;
}

const isWholeNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

const isCell = (value: unknown): value is Cell =>
  value === null || (isWholeNumber(value) && isDigit(value));

const isNoteMask = (value: unknown): boolean => isWholeNumber(value) && value < 512;

const isFullList = (value: unknown, check: (item: unknown) => boolean): boolean =>
  Array.isArray(value) && value.length === CELL_COUNT && value.every(check);

/** The grid parts of a save: lists of 81 items, and every clue is still shown on the board. */
function hasValidGrid(saved: Record<string, unknown>): boolean {
  const givens = saved['givens'];
  const digits = saved['digits'];
  if (!isFullList(saved['solution'], (x) => isWholeNumber(x) && isDigit(x))) return false;
  if (!isFullList(givens, isCell) || !isFullList(digits, isCell)) return false;
  if (!isFullList(saved['notes'], isNoteMask)) return false;
  const clues = givens as Cell[];
  const shown = digits as Cell[];
  return clues.every((clue, cell) => clue === null || shown[cell] === clue);
}

function isSudokuState(value: unknown): value is SudokuState {
  if (typeof value !== 'object' || value === null) return false;
  const saved = value as Record<string, unknown>;
  const limit = saved['mistakeLimit'];
  if (typeof saved['seed'] !== 'number' && typeof saved['seed'] !== 'string') return false;
  if (!isWholeNumber(saved['mistakes'])) return false;
  if (limit !== null && !(isWholeNumber(limit) && limit >= 1)) return false;
  return hasValidGrid(saved);
}
