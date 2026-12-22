// Writes 100 checked killer puzzles per difficulty to puzzles/killer-<name>.json.
// Run by hand when the bank must change: pnpm --filter @mindorio/engine-sudoku make-killer-puzzles
// Each puzzle starts from the answer of a classic puzzle, so make-puzzles must have run before.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRng, type Rng } from '@mindorio/core';
import { readCages } from '../src/cages';
import { ALL_CELLS, columnOf, DIGITS, rowOf } from '../src/grid';
import type { Cell, Puzzle } from '../src/types';
import { hasOneSolution, solveKiller } from './killer-solver';

interface Level {
  name: string;
  /** Cages aim for a size between these two. A few stay smaller when there is no room to grow. */
  smallestCage: number;
  biggestCage: number;
  /** Clues shown at the start, and the most the puzzle may end up with. */
  clues: number;
  mostClues: number;
}

const LEVELS: readonly Level[] = [
  { name: 'easy', smallestCage: 2, biggestCage: 3, clues: 14, mostClues: 18 },
  { name: 'medium', smallestCage: 2, biggestCage: 4, clues: 5, mostClues: 9 },
  { name: 'hard', smallestCage: 2, biggestCage: 5, clues: 0, mostClues: 4 },
];

const CAGE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function touchingCells(cell: number): number[] {
  return ALL_CELLS.filter((other) => {
    const rows = Math.abs(rowOf(other) - rowOf(cell));
    const columns = Math.abs(columnOf(other) - columnOf(cell));
    return rows + columns === 1;
  });
}

/** Cuts the answer into cages. Returns null when a cell ends up alone; then the caller tries again. */
function cutIntoCages(solution: readonly number[], level: Level, rng: Rng): number[][] | null {
  const cages: number[][] = [];
  const cageAt = new Map<number, number[]>();
  const canJoin = (cell: number, cage: readonly number[]): boolean =>
    cage.length < level.biggestCage && !cage.some((other) => solution[other] === solution[cell]);

  for (const start of ALL_CELLS) {
    if (cageAt.has(start)) continue;
    const cage = [start];
    cageAt.set(start, cage);
    const size = rng.int(level.smallestCage, level.biggestCage);
    while (cage.length < size) {
      const free = cage.flatMap(touchingCells).filter((c) => !cageAt.has(c) && canJoin(c, cage));
      if (free.length === 0) break;
      const next = rng.pick(free);
      cage.push(next);
      cageAt.set(next, cage);
    }
    if (cage.length > 1) {
      cages.push(cage);
      continue;
    }
    // A cell left alone joins a cage next to it.
    const neighbour = touchingCells(start).find((c) => canJoin(start, cageAt.get(c) ?? cage));
    const home = neighbour === undefined ? undefined : cageAt.get(neighbour);
    if (!home) return null;
    home.push(start);
    cageAt.set(start, home);
  }
  return cages;
}

/** The cages as 81 letters, like the bank stores them. */
function toLetters(cages: readonly number[][]): string {
  const cageNumber = (cell: number): number => cages.findIndex((cage) => cage.includes(cell));
  return ALL_CELLS.map((cell) => CAGE_LETTERS[cageNumber(cell)]).join('');
}

/** Shows clues until exactly one solution is left. Returns null when that takes too many clues. */
function addClues(solution: number[], letters: string, level: Level, rng: Rng): Cell[] | null {
  const cages = readCages(letters, solution);
  const givens: Cell[] = ALL_CELLS.map(() => null);
  const show = (cell: number): void => {
    givens[cell] = solution[cell] ?? null;
  };
  rng.shuffle(ALL_CELLS).slice(0, level.clues).forEach(show);
  for (let clues = level.clues; clues <= level.mostClues; clues += 1) {
    const result = solveKiller(givens, cages);
    if (hasOneSolution(result)) return givens;
    // A clue where the two solutions differ always rules one of them out.
    const [first, second] = result.solutions;
    const open = ALL_CELLS.filter((cell) => givens[cell] === null);
    const different = open.filter((cell) => second && first?.[cell] !== second[cell]);
    show(rng.pick(different.length > 0 ? different : open));
  }
  return null;
}

function makePuzzle(answer: string, level: Level, seed: string): Puzzle {
  const rng = createRng(seed);
  const newDigits = rng.shuffle(DIGITS);
  const solution = [...answer].map((digit) => newDigits[Number(digit) - 1] ?? 0);
  for (;;) {
    const cages = cutIntoCages(solution, level, rng);
    if (!cages) continue;
    const letters = toLetters(cages);
    const givens = addClues(solution, letters, level, rng);
    if (!givens) continue;
    return {
      givens: givens.map((clue) => clue ?? '.').join(''),
      solution: solution.join(''),
      cages: letters,
    };
  }
}

for (const level of LEVELS) {
  const fileFor = (name: string) => new URL(`../puzzles/${name}.json`, import.meta.url);
  const classic = JSON.parse(readFileSync(fileFor(level.name), 'utf8')) as { puzzles: Puzzle[] };
  const puzzles = classic.puzzles.map((puzzle, n) =>
    makePuzzle(puzzle.solution, level, `killer-${level.name}-${n}`),
  );
  const file = { level: level.name, puzzles };
  writeFileSync(fileFor(`killer-${level.name}`), `${JSON.stringify(file, null, 1)}\n`);
  const clues = puzzles.map((puzzle) => puzzle.givens.replaceAll('.', '').length);
  const cages = puzzles.map((puzzle) => new Set(puzzle.cages).size);
  const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
  console.warn(
    `${level.name}: ${puzzles.length} puzzles, ${average(clues)} clues, ${average(cages)} cages`,
  );
}
