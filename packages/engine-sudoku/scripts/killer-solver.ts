// A small solver for killer sudoku. Only the puzzle script and the tests use it, never the browser.
// It tries digits one by one, always in the cell with the fewest digits left.
import { ALL_CELLS, boxOf, columnOf, DIGITS, noteBit, rowOf } from '../src/grid';
import type { Cage, Cell } from '../src/types';

/** Bits 0–8 are the digits 1–9, the same as the notes masks. */
const ALL_DIGITS = 0b111111111;

/** Gives up after this many tries, so one very open puzzle cannot block the script. */
const MAX_TRIES = 5_000;

/** The nine rows, nine columns and nine boxes, each as a list of cells. */
const UNITS: readonly (readonly number[])[] = [rowOf, columnOf, boxOf].flatMap((unitOf) =>
  Array.from({ length: 9 }, (_, unit) => ALL_CELLS.filter((cell) => unitOf(cell) === unit)),
);

/** An open cell and the digits to try in it, as a mask. */
interface Choice {
  cell: number;
  allowed: number;
}

export interface SolverResult {
  /** At most two solutions: two already prove that the puzzle is not unique. */
  solutions: number[][];
  /** True when the solver stopped before it had looked at everything. */
  gaveUp: boolean;
}

export const hasOneSolution = (result: SolverResult): boolean =>
  !result.gaveUp && result.solutions.length === 1;

const knownFits = new Map<number, number>();

/** The digits that can be in a cage which still misses `sum` in `count` cells, without `used` digits. */
function digitsThatFit(count: number, sum: number, used: number): number {
  if (sum <= 0 || sum > 45) return 0;
  const key = (used * 46 + sum) * 6 + count;
  const known = knownFits.get(key);
  if (known !== undefined) return known;
  let fits = 0;
  for (const digit of DIGITS) {
    if (used & noteBit(digit)) continue;
    const completes =
      count === 1 ? digit === sum : digitsThatFit(count - 1, sum - digit, used | noteBit(digit));
    if (completes) fits |= noteBit(digit);
  }
  knownFits.set(key, fits);
  return fits;
}

function countBits(mask: number): number {
  let bits = 0;
  for (let rest = mask; rest > 0; rest &= rest - 1) bits += 1;
  return bits;
}

export function solveKiller(givens: readonly Cell[], cages: readonly Cage[]): SolverResult {
  const digits: Cell[] = ALL_CELLS.map(() => null);
  const rowUsed = Array<number>(9).fill(0);
  const columnUsed = Array<number>(9).fill(0);
  const boxUsed = Array<number>(9).fill(0);
  const cageUsed = cages.map(() => 0);
  const cageSumLeft = cages.map((cage) => cage.sum);
  const cageCellsLeft = cages.map((cage) => cage.cells.length);
  const cageIndex = ALL_CELLS.map((cell) => cages.findIndex((cage) => cage.cells.includes(cell)));
  const result: SolverResult = { solutions: [], gaveUp: false };
  let tries = 0;

  /** The digits that rows, columns, boxes and the cage still allow in a cell, as a mask. */
  function allowedIn(cell: number): number {
    const cage = cageIndex[cell]!;
    const seen = rowUsed[rowOf(cell)]! | columnUsed[columnOf(cell)]! | boxUsed[boxOf(cell)]!;
    const fits = digitsThatFit(cageCellsLeft[cage]!, cageSumLeft[cage]!, cageUsed[cage]!);
    return ALL_DIGITS & ~seen & fits;
  }

  /** Puts a digit in a cell, or takes it out again. XOR does both. */
  function toggle(cell: number, digit: number, putIn: boolean): void {
    const bit = noteBit(digit);
    const cage = cageIndex[cell]!;
    const direction = putIn ? 1 : -1;
    digits[cell] = putIn ? digit : null;
    rowUsed[rowOf(cell)]! ^= bit;
    columnUsed[columnOf(cell)]! ^= bit;
    boxUsed[boxOf(cell)]! ^= bit;
    cageUsed[cage]! ^= bit;
    cageSumLeft[cage]! -= digit * direction;
    cageCellsLeft[cage]! -= direction;
  }

  /**
   * A cell of this row, column or box that must take a digit because the digit fits nowhere else.
   * With `allowed: 0` when a missing digit fits nowhere, so this grid cannot be finished.
   */
  function forcedCell(unit: readonly number[], allowed: readonly number[]): Choice | null {
    let placed = 0;
    let seenOnce = 0;
    let seenTwice = 0;
    for (const cell of unit) {
      const digit = digits[cell];
      if (typeof digit === 'number') placed |= noteBit(digit);
      seenTwice |= seenOnce & allowed[cell]!;
      seenOnce |= allowed[cell]!;
    }
    if ((placed | seenOnce) !== ALL_DIGITS) return { cell: unit[0]!, allowed: 0 };
    const onePlace = seenOnce & ~seenTwice;
    const cell = unit.find((c) => allowed[c]! & onePlace);
    return cell === undefined ? null : { cell, allowed: allowed[cell]! & onePlace };
  }

  /** The best open cell to try next, or null when the grid is full. */
  function nextChoice(): Choice | null {
    const allowed = ALL_CELLS.map((cell) => (digits[cell] === null ? allowedIn(cell) : 0));
    let best: Choice | null = null;
    let fewest = 10;
    for (const cell of ALL_CELLS) {
      if (digits[cell] !== null) continue;
      const count = countBits(allowed[cell]!);
      if (count < fewest) {
        best = { cell, allowed: allowed[cell]! };
        fewest = count;
      }
    }
    if (fewest <= 1 || best === null) return best;
    for (const unit of UNITS) {
      const forced = forcedCell(unit, allowed);
      if (forced) return forced;
    }
    return best;
  }

  /** Returns true when the search can stop: two solutions found, or too many tries. */
  function search(): boolean {
    tries += 1;
    if (tries > MAX_TRIES) {
      result.gaveUp = true;
      return true;
    }
    const next = nextChoice();
    if (next === null) {
      result.solutions.push(digits.map(Number));
      return result.solutions.length === 2;
    }
    for (const digit of DIGITS) {
      if (!(next.allowed & noteBit(digit))) continue;
      toggle(next.cell, digit, true);
      const stop = search();
      toggle(next.cell, digit, false);
      if (stop) return true;
    }
    return false;
  }

  for (const cell of ALL_CELLS) {
    const clue = givens[cell];
    if (typeof clue !== 'number') continue;
    // A clue that breaks a rule means there is no solution at all.
    if (!(allowedIn(cell) & noteBit(clue))) return result;
    toggle(cell, clue, true);
  }
  search();
  return result;
}
