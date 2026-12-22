// Writes 100 checked puzzles per difficulty to puzzles/<name>.json.
// Run by hand when the bank must change: pnpm --filter @mindorio/engine-sudoku make-puzzles
// sudoku-core is used only here, never in the browser: hard puzzles can take seconds each.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  analyze,
  generate,
  getUniqueSolution,
  isUniqueSolution,
  type Board,
  type Difficulty,
} from 'sudoku-core';

const PUZZLES_PER_LEVEL = 100;

/** Our level name, and the sudoku-core rating it is built from. */
const LEVELS: readonly { name: string; core: Difficulty }[] = [
  { name: 'easy', core: 'L2' },
  { name: 'medium', core: 'L3' },
  { name: 'hard', core: 'L4' },
  { name: 'expert', core: 'L6' },
  { name: 'evil', core: 'L8' },
];

/** 81 characters, row by row: a digit for each given or solution cell, '.' for an empty cell. */
function toLine(board: Board): string {
  return board.map((cell) => (cell === null ? '.' : String(cell))).join('');
}

function makePuzzle(core: Difficulty, seed: number): { givens: string; solution: string } {
  const board = generate(core, { seed });
  if (!isUniqueSolution(board)) throw new Error(`${core} seed ${seed}: more than one solution`);
  const solution = getUniqueSolution(board);
  if (solution === null) throw new Error(`${core} seed ${seed}: no solution`);
  const rating = analyze(board).difficulty;
  if (rating !== core) throw new Error(`${core} seed ${seed}: rated ${rating}`);
  return { givens: toLine(board), solution: solution.join('') };
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const outDir = join(here, '..', 'puzzles');
  mkdirSync(outDir, { recursive: true });
  LEVELS.forEach((level, levelIndex) => {
    const puzzles = Array.from({ length: PUZZLES_PER_LEVEL }, (_, n) =>
      makePuzzle(level.core, levelIndex * 1000 + n + 1),
    );
    const unique = new Set(puzzles.map((p) => p.givens));
    if (unique.size !== PUZZLES_PER_LEVEL) throw new Error(`${level.name}: duplicate puzzles`);
    const file = { level: level.name, coreLevel: level.core, puzzles };
    writeFileSync(join(outDir, `${level.name}.json`), `${JSON.stringify(file, null, 1)}\n`);
    console.log(`${level.name} (${level.core}): ${puzzles.length} puzzles written`);
  });
}

main();
