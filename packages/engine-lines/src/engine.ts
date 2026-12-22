import { ENGINE_ID, type LinesConfig, type LinesEngine, type LinesState } from './types';
import { startingState } from './start';
import { applyMove, hintMove, isValidMove, legalMoves } from './moves';
import { isBoardFull } from './board';
import { deserializeState, serializeState } from './save';

/** Every rule is written and tested, so the engine is ready to be used on a page. */
export const ENGINE_STATUS: 'skeleton' | 'ready' = 'ready';

export const DEFAULT_CONFIG: LinesConfig = { mode: 'classic' };

export const linesEngine: LinesEngine = {
  id: ENGINE_ID,
  create: (_config, seed): LinesState => startingState(seed),
  isValidMove,
  apply: applyMove,
  hint: hintMove,
  legalMoves,
  // Endless score game: there is no win, the game only ends when the board is full.
  isWon: () => false,
  isLost: (state) => isBoardFull(state.board),
  score: (state) => state.score,
  serialize: serializeState,
  deserialize: deserializeState,
};
