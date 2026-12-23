import { describe, expect, it } from 'vitest';
import { columnShape, move, run, SCORPION, STOCK, table, textOf } from './fixtures';
import { hintMove, isStuck } from './hint';
import { applyMove, isValidMove, isWon } from './moves';
import { startingState } from './start';

describe('Scorpion', () => {
  it('deals 7 columns of 7: in the first 4 the lowest 3 cards are face down', () => {
    const state = startingState(SCORPION, 1);
    expect(columnShape(state)).toEqual([
      [7, 3],
      [7, 3],
      [7, 3],
      [7, 3],
      [7, 0],
      [7, 0],
      [7, 0],
    ]);
    expect(textOf(state, 'column1')).toMatch(/^-\S+ -\S+ -\S+ [SHDC]/);
    expect(state.piles[0]?.cards).toHaveLength(3);
  });

  it.each([
    ['same suit, one lower', 'S6', 'S7', true],
    ['another suit', 'C6', 'S7', false],
    ['two lower', 'S5', 'S7', false],
  ])('%s: %s on %s is %s', (_, card, below, allowed) => {
    const state = table(SCORPION, { column1: card, column2: below });
    expect(isValidMove(state, move(state, 'column1', 'column2'))).toBe(allowed);
  });

  it('a card takes along all cards on it, in any order', () => {
    const state = table(SCORPION, { column1: 'D2 S6 H12 C3', column2: 'S7' });
    const next = applyMove(state, move(state, 'column1', 'column2', 3));
    expect(textOf(next, 'column2')).toBe('S7 S6 H12 C3');
    expect(textOf(next, 'column1')).toBe('D2');
  });

  it('a face-down card does not move, and turns over when it is uncovered', () => {
    const state = table(SCORPION, { column1: '-S6 H5', column2: 'S7', column3: 'H6' });
    expect(isValidMove(state, move(state, 'column1', 'column2', 2))).toBe(false);
    const next = applyMove(state, move(state, 'column1', 'column3'));
    expect(textOf(next, 'column1')).toBe('S6');
    expect(next.score).toBe(5);
  });

  it('only a King, with the cards on it, goes on an empty column', () => {
    const state = table(SCORPION, { column1: 'D2 S13 H4', column2: 'D3 S12' });
    expect(isValidMove(state, move(state, 'column1', 'column3', 2))).toBe(true);
    expect(isValidMove(state, move(state, 'column2', 'column3'))).toBe(false);
  });

  it('the stock deals three open cards on the first three columns, once', () => {
    const state = table(SCORPION, { column1: 'S9', column3: 'S5', stock1: '-H1 -H2 -H3' });
    const next = applyMove(state, STOCK);
    expect(textOf(next, 'column1')).toBe('S9 H3');
    expect(textOf(next, 'column2')).toBe('H2'); // an empty column gets its card too
    expect(textOf(next, 'column3')).toBe('S5 H1');
    expect(textOf(next, 'column4')).toBe('');
    expect(isValidMove(next, STOCK)).toBe(false);
  });

  it('is won with 4 runs from King to Ace, which stay on the table, 100 points each', () => {
    const state = table(SCORPION, {
      column1: run('S', 1),
      column2: run('H', 1),
      column4: run('D', 1),
      column5: run('C', 2),
      column7: 'C1',
    });
    expect(isWon(state)).toBe(false);
    const next = applyMove(state, move(state, 'column7', 'column5'));
    expect(isWon(next)).toBe(true);
    expect(textOf(next, 'column5')).toBe(run('C', 1));
    expect(next.score).toBe(100);
  });

  it('is stuck without a move and without a stock', () => {
    expect(isStuck(table(SCORPION, { column1: 'S7', column2: 'H9' }))).toBe(true);
    expect(isStuck(table(SCORPION, { column1: 'S7', column2: 'H9', stock1: '-C2' }))).toBe(false);
    expect(isStuck(table(SCORPION, { column1: 'S13' }))).toBe(true); // a King that changes column
  });

  it('the hint never breaks a run, and deals only when no move helps', () => {
    const state = table(SCORPION, { column1: 'S7 S6', column2: 'H9', stock1: '-C2' });
    expect(hintMove(state)).toEqual(STOCK);
    const joined = table(SCORPION, { column1: 'S7', column2: 'H9 S6', stock1: '-C2' });
    expect(hintMove(joined)).toEqual(move(joined, 'column2', 'column1'));
  });
});
