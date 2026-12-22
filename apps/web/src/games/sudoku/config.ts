import { isDifficulty } from '@mindorio/core';
import type { RouteEntry } from '@mindorio/content';
import type { SudokuConfig } from '@mindorio/engine-sudoku';
import { puzzleBank } from '@mindorio/engine-sudoku/bank';

/**
 * The engine config for one sudoku page: its settings from the registry, plus the puzzle bank
 * for its difficulty. Runs on the server, so only this page's level is sent to the browser.
 */
export function sudokuConfigFor(entry: RouteEntry): SudokuConfig {
  const raw = entry.engine?.config ?? {};
  const difficulty = raw['difficulty'];
  if (!isDifficulty(difficulty)) throw new Error(`${entry.id}: unknown sudoku difficulty`);
  const variant = raw['variant'] === 'killer' ? 'killer' : 'classic';
  const limit = raw['mistakeLimit'];
  return {
    variant,
    difficulty,
    mistakeLimit: typeof limit === 'number' ? limit : null,
    puzzles: puzzleBank(variant, difficulty),
  };
}
