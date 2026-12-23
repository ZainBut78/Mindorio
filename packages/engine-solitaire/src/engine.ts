import { hintMove, legalMoves } from './hint';
import { applyMove, isValidMove, isWon } from './moves';
import { deserializeState, serializeState } from './save';
import { startingState } from './start';
import { ENGINE_ID, type SolitaireConfig, type SolitaireEngine } from './types';

/** Every rule is written, so the engine plays a whole game. */
export const ENGINE_STATUS: 'skeleton' | 'ready' = 'ready';

export const DEFAULT_CONFIG: SolitaireConfig = { variant: 'klondike', drawCount: 1, suits: 4 };

/**
 * There is no `isLost`: a player who is stuck can still undo, so the game never ends by itself.
 */
export const solitaireEngine: SolitaireEngine = {
  id: ENGINE_ID,
  create: startingState,
  isValidMove,
  apply: applyMove,
  isWon,
  hint: hintMove,
  legalMoves,
  score: (state) => state.score,
  serialize: serializeState,
  deserialize: deserializeState,
};
