import { createRng, type Seed } from '@mindorio/core';
import type { SolitaireConfig, SolitaireState } from './types';
import { rulesOf } from './variants';

/** A new game: shuffles the deck with the seed and deals it. The same seed gives the same deal. */
export function startingState(config: SolitaireConfig, seed: Seed): SolitaireState {
  const rules = rulesOf(config);
  const deck = createRng(seed).shuffle(rules.createDeck(config));
  return { seed, config, piles: rules.deal(deck), score: rules.score.start };
}
