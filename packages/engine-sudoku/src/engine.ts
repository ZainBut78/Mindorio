import { startingState } from './start';
import { applyMove, hintMove, isValidMove, legalMoves } from './moves';
import { isLost, isWon, scoreOf } from './status';
import { deserializeState, serializeState } from './save';
import { ENGINE_ID, type SudokuEngine } from './types';

/** Every rule is written, so the engine plays a whole game. */
export const ENGINE_STATUS: 'skeleton' | 'ready' = 'ready';

export const sudokuEngine: SudokuEngine = {
  id: ENGINE_ID,
  create: startingState,
  isValidMove,
  apply: applyMove,
  isWon,
  isLost,
  hint: hintMove,
  legalMoves,
  score: scoreOf,
  serialize: serializeState,
  deserialize: deserializeState,
};
