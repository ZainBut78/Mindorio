import { applyMove, hintMove, isValidMove, isWon, legalMoves, scoreOf } from './moves';
import { deserializeState, serializeState } from './save';
import { startingState } from './start';
import { ENGINE_ID, type WordSearchEngine } from './types';

export const ENGINE_STATUS: 'skeleton' | 'ready' = 'ready';

/** There is no `isLost`: every word is in the grid, so the player can always go on. */
export const wordsearchEngine: WordSearchEngine = {
  id: ENGINE_ID,
  create: startingState,
  isValidMove,
  apply: applyMove,
  isWon,
  hint: hintMove,
  legalMoves,
  score: scoreOf,
  serialize: serializeState,
  deserialize: deserializeState,
};
