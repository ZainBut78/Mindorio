import { IllegalMoveError } from '@mindorio/core';
import {
  ENGINE_ID,
  type WordSearchConfig,
  type WordSearchEngine,
  type WordSearchState,
} from './types';

/** 'skeleton' = contract plumbing only, no rules yet. Set to 'ready' when the engine plays a full game. */
export const ENGINE_STATUS: 'skeleton' | 'ready' = 'skeleton';

export const DEFAULT_CONFIG: WordSearchConfig = { theme: 'general' };

/**
 * SKELETON implementation of the GameEngine contract: it satisfies the interface and the contract
 * tests but has NO rules. Build the real engine by replacing each method (see ENGINE_GUIDE.md).
 */
export const wordsearchEngine: WordSearchEngine = {
  id: ENGINE_ID,

  create: (_config, seed) => ({ seed }),

  isValidMove: () => false,

  apply() {
    throw new IllegalMoveError('wordsearch: engine not implemented yet');
  },

  isWon: () => false,

  legalMoves: () => [],

  score: () => 0,

  serialize: (state) => JSON.stringify(state),

  deserialize(json): WordSearchState {
    const raw: unknown = JSON.parse(json);
    const seed =
      typeof raw === 'object' && raw !== null
        ? (raw as Record<string, unknown>)['seed']
        : undefined;
    if (typeof seed !== 'number' && typeof seed !== 'string')
      throw new TypeError('wordsearch: bad save');
    return { seed };
  },
};
