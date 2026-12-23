import { describe, expect, it } from 'vitest';
import { IllegalMoveError } from '@mindorio/core';
import { smallState } from './fixtures';
import { lineBetween } from './grid';
import { applyMove, hintMove, isValidMove, isWon, legalMoves, scoreOf } from './moves';
import type { WordSearchMove } from './types';

/** In `smallState` SUN is on the cells 0 1 2, and CAT on 4 9 14 (diagonal). */
const select = (from: number, to: number): WordSearchMove => ({ kind: 'select', from, to });

describe('marking a word', () => {
  it.each([
    ['from the first letter to the last', 0, 2, true],
    ['from the last letter to the first', 2, 0, true],
    ['a diagonal word', 4, 14, true],
    ['a diagonal word backwards', 14, 4, true],
    ['only a part of the word', 0, 1, false],
    ['more than the word', 0, 3, false],
    ['a line without a word', 12, 15, false],
    ['cells that are not on a line', 0, 6, false],
    ['a single cell', 0, 0, false],
    ['a cell outside the grid', 0, 99, false],
  ])('%s', (_, from, to, allowed) => {
    expect(isValidMove(smallState(), select(from, to))).toBe(allowed);
  });

  it('marks only that word and keeps the old state', () => {
    const state = smallState();
    const next = applyMove(state, select(2, 0));
    expect(next.words.map((word) => word.found)).toEqual([true, false]);
    expect(state.words.map((word) => word.found)).toEqual([false, false]);
  });

  it('a found word cannot be found again', () => {
    const next = applyMove(smallState(), select(0, 2));
    expect(isValidMove(next, select(0, 2))).toBe(false);
    expect(() => applyMove(next, select(0, 2))).toThrow(IllegalMoveError);
  });
});

describe('the game', () => {
  it('is won when all words are found, with 10 points for each', () => {
    const one = applyMove(smallState(), select(0, 2));
    expect([isWon(one), scoreOf(one)]).toEqual([false, 10]);
    const both = applyMove(one, select(4, 14));
    expect([isWon(both), scoreOf(both)]).toEqual([true, 20]);
  });

  it('legal moves are the words that are still hidden', () => {
    expect(legalMoves(smallState())).toEqual([select(0, 2), select(4, 14)]);
    expect(legalMoves(applyMove(smallState(), select(0, 2)))).toEqual([select(4, 14)]);
  });

  it('the hint starts at the first letter of a word that is not found yet', () => {
    const state = smallState();
    expect(hintMove(state)?.from).toBe(0);
    const one = applyMove(state, select(0, 2));
    expect(hintMove(one)?.from).toBe(4);
    expect(hintMove(applyMove(one, select(4, 14)))).toBeNull();
  });
});

describe('lines', () => {
  it.each([
    ['right', 0, 3, [0, 1, 2, 3]],
    ['left', 3, 0, [3, 2, 1, 0]],
    ['down', 1, 13, [1, 5, 9, 13]],
    ['up', 13, 1, [13, 9, 5, 1]],
    ['down right', 0, 10, [0, 5, 10]],
    ['up right', 12, 3, [12, 9, 6, 3]],
    ['one cell', 5, 5, [5]],
    ['not straight', 0, 6, null],
  ])('%s', (_, from, to, cells) => {
    expect(lineBetween(from, to, 4)).toEqual(cells);
  });
});
