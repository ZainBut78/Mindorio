import { applyMove, isValidMove, legalMoves } from './moves';
import { resultsOf } from './results';
import { deserializeState, serializeState } from './save';
import { startingState } from './start';
import { ENGINE_ID, type TypingEngine } from './types';

export const ENGINE_STATUS: 'skeleton' | 'ready' = 'ready';

export const typingEngine: TypingEngine = {
  id: ENGINE_ID,
  create: startingState,
  isValidMove,
  apply: applyMove,
  // A typing test has a result, but nobody wins or loses it. `state.finished` says that it is over.
  isWon: () => false,
  legalMoves,
  score: (state) => resultsOf(state).wpm,
  serialize: serializeState,
  deserialize: deserializeState,
};
