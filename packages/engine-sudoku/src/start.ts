import { createRng, type Rng, type Seed } from '@mindorio/core';
import { readCages } from './cages';
import { ALL_CELLS, CELL_COUNT, columnOf, DIGITS, rowOf, SIZE } from './grid';
import { type Puzzle, type SudokuConfig, type SudokuState } from './types';

/** Gives the puzzle's digits new labels, so a 1 may become a 7. Same puzzle, new look. */
function relabelPuzzle(puzzle: Puzzle, relabel: readonly number[]): Puzzle {
  const changeDigits = (grid: string): string =>
    grid.replace(/[1-9]/g, (old) => String(relabel[Number(old) - 1]));
  return { givens: changeDigits(puzzle.givens), solution: changeDigits(puzzle.solution) };
}

/** An 81-character grid turned a quarter to the right. */
export function rotateGrid(grid: string): string {
  return ALL_CELLS.map((cell) => grid[(SIZE - 1 - columnOf(cell)) * SIZE + rowOf(cell)]).join('');
}

/** An 81-character grid with left and right swapped. */
export function mirrorGrid(grid: string): string {
  return ALL_CELLS.map((cell) => grid[rowOf(cell) * SIZE + SIZE - 1 - columnOf(cell)]).join('');
}

/** Turns and mirrors a whole killer puzzle. Its digits must stay as they are, or the sums break. */
function turnPuzzle(puzzle: Puzzle, rng: Rng): Puzzle {
  const quarterTurns = rng.int(0, 3);
  const mirrored = rng.int(0, 1) === 1;
  const turn = (grid: string): string => {
    let turned = mirrored ? mirrorGrid(grid) : grid;
    for (let i = 0; i < quarterTurns; i += 1) turned = rotateGrid(turned);
    return turned;
  };
  return {
    givens: turn(puzzle.givens),
    solution: turn(puzzle.solution),
    cages: turn(puzzle.cages ?? ''),
  };
}

/**
 * A new game: one puzzle from the bank, changed a little so it looks new.
 * The same seed always gives the same game.
 */
export function startingState(config: SudokuConfig, seed: Seed): SudokuState {
  if (config.puzzles.length === 0) throw new Error('sudoku: the puzzle bank is empty');
  // The seed is the only source of randomness, so the same seed gives the same game.
  const rng = createRng(seed);
  const fromBank = rng.pick(config.puzzles);
  const isKiller = config.variant === 'killer';
  const puzzle = isKiller
    ? turnPuzzle(fromBank, rng)
    : relabelPuzzle(fromBank, rng.shuffle(DIGITS));
  const solution = [...puzzle.solution].map(Number);
  const givens = [...puzzle.givens].map((clue) => (clue === '.' ? null : Number(clue)));
  return {
    seed,
    solution,
    givens,
    cages: isKiller ? readCages(puzzle.cages ?? '', solution) : [],
    digits: givens.slice(),
    notes: Array.from({ length: CELL_COUNT }, () => 0),
    mistakes: 0,
    mistakeLimit: config.mistakeLimit,
  };
}
