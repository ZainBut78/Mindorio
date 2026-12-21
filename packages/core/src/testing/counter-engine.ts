import { createRng } from '../rng';
import { IllegalMoveError, type GameEngine, type Seed } from '../types';

/**
 * DUMMY engine used as the reference wiring for game pages (and to test the harness).
 * It is NOT a real game: press "add" until the counter reaches a seeded target.
 * Copy its shape — not its rules — when you write a real engine.
 */
export interface CounterConfig {
  /** Highest possible target (default 6). */
  maxTarget?: number;
}

export interface CounterState {
  readonly seed: Seed;
  readonly target: number;
  readonly count: number;
}

export interface CounterMove {
  readonly kind: 'add';
}

export const counterEngine: GameEngine<CounterConfig, CounterState, CounterMove> = {
  // The dummy borrows the solitaire id so the Klondike page can use it today.
  id: 'solitaire',

  create(config, seed) {
    const max = Math.max(3, config.maxTarget ?? 6);
    return { seed, target: createRng(seed).int(3, max), count: 0 };
  },

  isValidMove(state, move) {
    return move.kind === 'add' && state.count < state.target;
  },

  apply(state, move) {
    if (!this.isValidMove(state, move)) throw new IllegalMoveError('counter: nothing to add');
    return { ...state, count: state.count + 1 };
  },

  isWon: (state) => state.count >= state.target,

  hint: (state) => (state.count < state.target ? { kind: 'add' } : null),

  legalMoves: (state) => (state.count < state.target ? [{ kind: 'add' }] : []),

  score: (state) => state.count * 10,

  serialize: (state) => JSON.stringify(state),

  deserialize(json) {
    const raw: unknown = JSON.parse(json);
    if (typeof raw !== 'object' || raw === null) throw new TypeError('counter: bad save');
    const o = raw as Record<string, unknown>;
    const seed = o['seed'];
    const target = o['target'];
    const count = o['count'];
    if (
      (typeof seed !== 'number' && typeof seed !== 'string') ||
      typeof target !== 'number' ||
      typeof count !== 'number' ||
      !Number.isInteger(target) ||
      !Number.isInteger(count) ||
      count < 0 ||
      count > target
    ) {
      throw new TypeError('counter: bad save');
    }
    return { seed, target, count };
  },
};
