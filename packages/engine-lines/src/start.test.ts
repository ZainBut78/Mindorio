import { describe, expect, it } from 'vitest';
import { findLineCells } from './board';
import { startingState } from './start';

describe('startingState', () => {
  it('gives the same board for the same seed', () => {
    expect(startingState('lines-1')).toEqual(startingState('lines-1'));
  });

  it('gives different boards for different seeds', () => {
    expect(startingState(1).board).not.toEqual(startingState(2).board);
  });

  it('starts with 5 balls and shows 3 next colours', () => {
    const state = startingState(7);
    const balls = state.board.filter((cell) => cell !== null);
    expect(balls).toHaveLength(5);
    expect(state.next).toHaveLength(3);
    expect(state.turn).toBe(0);
    expect(state.score).toBe(0);
  });

  it('never starts with a line already on the board', () => {
    for (let seed = 0; seed < 300; seed += 1) {
      expect(findLineCells(startingState(seed).board)).toEqual([]);
    }
  });
});
