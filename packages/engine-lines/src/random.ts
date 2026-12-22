import { type Rng } from '@mindorio/core';
import { type Cell } from './types';
import { COLOUR_COUNT, emptyCellIndexes } from './board';

/** Random colours for balls that are about to appear. */
export function drawColours(rng: Rng, count: number): number[] {
  return Array.from({ length: count }, () => rng.int(0, COLOUR_COUNT - 1));
}

/** A copy of `board` with one ball of each colour put on a random empty cell. */
export function placeBalls(board: readonly Cell[], colours: readonly number[], rng: Rng): Cell[] {
  const cells = rng.shuffle(emptyCellIndexes(board)).slice(0, colours.length);
  const placed = board.slice();
  cells.forEach((cell, i) => {
    placed[cell] = colours[i] ?? null;
  });
  return placed;
}
