import { type Rng } from '@mindorio/core';
import { type Cell } from './types';
import { COLOUR_COUNT, emptyCellIndexes } from './board';

/** Random colours for balls that are about to appear. */
export function drawColours(rng: Rng, count: number): number[] {
  return Array.from({ length: count }, () => rng.int(0, COLOUR_COUNT - 1));
}

/** A copy of `board` with `count` balls put on random empty cells. */
export function placeRandomBalls(board: readonly Cell[], count: number, rng: Rng): Cell[] {
  const cells = rng.shuffle(emptyCellIndexes(board)).slice(0, count);
  const placed = board.slice();
  for (const cell of cells) placed[cell] = rng.int(0, COLOUR_COUNT - 1);
  return placed;
}
