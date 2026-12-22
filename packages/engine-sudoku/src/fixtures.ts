import { startingState } from './start';
import { CELL_COUNT, columnOf, rowOf } from './grid';
import { type Cage, type Cell, type Puzzle, type SudokuConfig, type SudokuState } from './types';

/** A classic puzzle with exactly one solution. Used by the tests; the real banks are in puzzles/. */
export const PUZZLE: Puzzle = {
  givens: '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79',
  solution: '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
};

/**
 * The same grid cut into cages, with no clues. Used to test the rules, so it may have more than one
 * solution. Cage A is cells 0 and 1, so its sum is 5 + 3 = 8.
 */
export const KILLER_PUZZLE: Puzzle = {
  givens: '.'.repeat(81),
  solution: PUZZLE.solution,
  cages: [
    'AABBCCEFF',
    'DDBHIIEJJ',
    'DDBHKLLMM',
    'NNOOKPPQQ',
    'RSSTTUUVV',
    'RWWXXYYZZ',
    'aabbccdde',
    'ffghhiije',
    'kkgllmmjj',
  ].join(''),
};

export function configWith(overrides: Partial<SudokuConfig> = {}): SudokuConfig {
  return {
    variant: 'classic',
    difficulty: 'easy',
    mistakeLimit: null,
    puzzles: [PUZZLE],
    ...overrides,
  };
}

/** A fresh game of the test puzzle. */
export function freshState(overrides: Partial<SudokuConfig> = {}, seed = 'test'): SudokuState {
  return startingState(configWith(overrides), seed);
}

/** A fresh killer game. The seed decides how the grid is turned. */
export function freshKiller(seed = 'test'): SudokuState {
  return freshState({ variant: 'killer', puzzles: [KILLER_PUZZLE] }, seed);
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

/** True when every row, column and box holds 1–9 once each. */
export function isValidGrid(digits: readonly number[]): boolean {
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

/** Everything that is wrong with a set of cages. An empty list means they follow the killer rules. */
export function cageProblems(cages: readonly Cage[], solution: readonly number[]): string[] {
  const problems: string[] = [];
  const covered = cages.flatMap((cage) => cage.cells).sort((a, b) => a - b);
  if (covered.join() !== [...Array(CELL_COUNT).keys()].join())
    problems.push('cages do not cover every cell exactly once');
  for (const cage of cages) {
    const name = `cage at ${cage.cells[0]}`;
    const digits = cage.cells.map((cell) => solution[cell] ?? 0);
    if (cage.cells.length < 2 || cage.cells.length > 5) problems.push(`${name}: wrong size`);
    if (new Set(digits).size !== digits.length) problems.push(`${name}: repeats a digit`);
    if (digits.reduce((a, b) => a + b, 0) !== cage.sum) problems.push(`${name}: wrong sum`);
    if (!isConnected(cage.cells)) problems.push(`${name}: cells do not touch`);
  }
  return problems;
}

function isConnected(cells: readonly number[]): boolean {
  const reached = cells.slice(0, 1);
  for (const cell of reached) {
    const next = cells.filter(
      (other) =>
        !reached.includes(other) &&
        Math.abs(rowOf(other) - rowOf(cell)) + Math.abs(columnOf(other) - columnOf(cell)) === 1,
    );
    reached.push(...next);
  }
  return reached.length === cells.length;
}
