import { describe, expect, it } from 'vitest';
import { linesEngine } from './engine';
import { startingState } from './start';

describe('serialize / deserialize', () => {
  it('round-trips a new game', () => {
    const state = startingState(3);
    expect(linesEngine.deserialize(linesEngine.serialize(state))).toEqual(state);
  });

  it('round-trips a game after several moves', () => {
    let state = startingState(9);
    for (let step = 0; step < 5; step += 1) {
      state = linesEngine.apply(state, linesEngine.legalMoves?.(state)[0] ?? never());
    }
    expect(linesEngine.deserialize(linesEngine.serialize(state))).toEqual(state);
  });

  it('throws on corrupt or wrong saves', () => {
    const good = JSON.parse(linesEngine.serialize(startingState(1))) as Record<string, unknown>;
    const broken = [
      '{not json',
      '{}',
      JSON.stringify({ ...good, board: [null] }),
      JSON.stringify({ ...good, board: Array.from({ length: 81 }, () => 7) }),
      JSON.stringify({ ...good, next: [1, 2] }),
      JSON.stringify({ ...good, score: -4 }),
      JSON.stringify({ ...good, seed: undefined }),
    ];
    for (const json of broken) expect(() => linesEngine.deserialize(json)).toThrow();
  });
});

function never(): never {
  throw new Error('no legal move in a fresh game');
}
