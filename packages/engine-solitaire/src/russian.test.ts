import { describe, expect, it } from 'vitest';
import { columnShape, move, RUSSIAN, STOCK, table, textOf, upTo } from './fixtures';
import { hintMove, isStuck } from './hint';
import { applyMove, isValidMove, isWon } from './moves';
import { startingState } from './start';

describe('Russian', () => {
  it('deals 1 card, then columns with 1 to 6 face-down cards and 5 open ones', () => {
    const state = startingState(RUSSIAN, 1);
    expect(columnShape(state)).toEqual([
      [1, 0],
      [6, 1],
      [7, 2],
      [8, 3],
      [9, 4],
      [10, 5],
      [11, 6],
    ]);
    expect(state.piles.map((pile) => pile.kind)).not.toContain('stock');
    expect(isValidMove(state, STOCK)).toBe(false);
  });

  it.each([
    ['same suit, one lower', 'S6', 'S7', true],
    ['the other black suit', 'C6', 'S7', false],
    ['a red card, as in Yukon', 'H6', 'S7', false],
    ['one higher', 'S8', 'S7', false],
  ])('%s: %s on %s is %s', (_, card, below, allowed) => {
    const state = table(RUSSIAN, { column1: card, column2: below });
    expect(isValidMove(state, move(state, 'column1', 'column2'))).toBe(allowed);
  });

  it('a card takes along all cards on it, but not from under a face-down card', () => {
    const state = table(RUSSIAN, { column1: '-D2 S6 H12 C3', column2: 'S7', column3: 'D3' });
    const next = applyMove(state, move(state, 'column1', 'column2', 3));
    expect(textOf(next, 'column2')).toBe('S7 S6 H12 C3');
    expect(textOf(next, 'column1')).toBe('D2'); // turned over, for 5 points
    expect(next.score).toBe(5);
    expect(isValidMove(state, move(state, 'column1', 'column3', 4))).toBe(false);
  });

  it('only a King goes on an empty column', () => {
    const state = table(RUSSIAN, { column1: 'D2 S13 H4', column2: 'D3 S12' });
    expect(isValidMove(state, move(state, 'column1', 'column3', 2))).toBe(true);
    expect(isValidMove(state, move(state, 'column2', 'column3'))).toBe(false);
  });

  it('foundations build up by suit, one card at a time', () => {
    const state = table(RUSSIAN, { column1: 'H3 S2', column2: 'H2', foundation1: 'S1' });
    const next = applyMove(state, move(state, 'column1', 'foundation1'));
    expect(textOf(next, 'foundation1')).toBe('S1 S2');
    expect(next.score).toBe(10);
    expect(isValidMove(state, move(state, 'column2', 'foundation1'))).toBe(false);
    expect(isValidMove(state, move(state, 'column1', 'foundation1', 2))).toBe(false);
  });

  it('is won when every card is on a foundation', () => {
    const state = table(RUSSIAN, {
      foundation1: upTo('S', 13),
      foundation2: upTo('H', 12),
      foundation3: upTo('D', 13),
      foundation4: upTo('C', 13),
      column1: 'H13',
    });
    expect(isWon(state)).toBe(false);
    expect(isWon(applyMove(state, move(state, 'column1', 'foundation2')))).toBe(true);
  });

  it('is stuck when no card fits', () => {
    expect(isStuck(table(RUSSIAN, { column1: 'S7', column2: 'H9' }))).toBe(true);
    expect(isStuck(table(RUSSIAN, { column1: 'S7', column2: 'H9 S6' }))).toBe(false);
  });

  it('taking a King back from a foundation is not a way out', () => {
    const state = table(RUSSIAN, { column1: 'S7', column2: 'H9', foundation3: upTo('D', 13) });
    expect(isValidMove(state, move(state, 'foundation3', 'column3'))).toBe(true);
    expect(isStuck(state)).toBe(true);
  });

  it('the hint turns over a card first', () => {
    const state = table(RUSSIAN, {
      column1: 'D4 S6',
      column2: '-H2 S9',
      column3: 'S7',
      column4: 'S10',
    });
    expect(hintMove(state)).toEqual(move(state, 'column2', 'column4'));
  });
});
