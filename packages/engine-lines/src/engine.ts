import { ENGINE_ID, type LinesConfig, type LinesEngine, type LinesState } from './types';
import { startingState } from './start';
import { applyMove, hintMove, isValidMove, legalMoves } from './moves';
import { isBoardFull } from './board';

/** 'skeleton' until every rule works; the engine is 'ready' after the last step. */
export const ENGINE_STATUS: 'skeleton' | 'ready' = 'skeleton';

export const DEFAULT_CONFIG: LinesConfig = { mode: 'classic' };

// Step 1 only defines the data shapes. Each method below is written in its own step.
const notWritten = (name: string): never => {
  throw new Error(`lines: ${name}() is not written yet`);
};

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
  serialize: () => notWritten('serialize'),
  deserialize: (): LinesState => notWritten('deserialize'),
};
