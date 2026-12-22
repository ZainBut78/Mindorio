import { createRng, type Seed } from '@mindorio/core';
import { emptyBoard, findLineCells, NEXT_COUNT, START_BALLS } from './board';
import { drawColours, placeRandomBalls } from './random';
import { type LinesState } from './types';

/** A new game from a seed. The same seed always gives the same starting board. */
export function startingState(seed: Seed): LinesState {
  const rng = createRng(`${seed}|start`);
  let board = placeRandomBalls(emptyBoard(), START_BALLS, rng);
  // A game must not start with a line already on the board, so deal again if there is one.
  while (findLineCells(board).length > 0) {
    board = placeRandomBalls(emptyBoard(), START_BALLS, rng);
  }
  return { seed, turn: 0, board, next: drawColours(rng, NEXT_COUNT), score: 0 };
}
