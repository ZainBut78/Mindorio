import { createRng } from '@mindorio/core';
import { expect, it } from 'vitest';
import { ALL_CONFIGS, allCardNames } from './fixtures';
import { legalMoves } from './hint';
import { applyMove } from './moves';
import { startingState } from './start';

it.each(ALL_CONFIGS)(
  '%s: in every state of 60 random games each card exists exactly once',
  (_, config) => {
    const deck = allCardNames(startingState(config, 0).piles).join();
    for (let seed = 0; seed < 60; seed += 1) {
      const rng = createRng(`random-${seed}`);
      let state = startingState(config, seed);
      for (let count = 0; count < 200; count += 1) {
        // A plain check is much faster here than one expect() for each of 60,000 states.
        if (allCardNames(state.piles).join() !== deck)
          expect.fail(`cards are lost or doubled in game ${seed} after ${count} moves`);
        const moves = legalMoves(state);
        if (moves.length === 0) break;
        state = applyMove(state, rng.pick(moves));
      }
    }
  },
  30_000,
);
