import { describe, expect, it } from 'vitest';
import {
  columnShape,
  EIGHT_OFF,
  move,
  pileNumber,
  pilesOf,
  STOCK,
  table,
  textOf,
  upTo,
} from './fixtures';
import { bestMoveFor, hintMove, isStuck } from './hint';
import { applyMove, isValidMove, isWon } from './moves';
import { startingState } from './start';

/** Cards that fill the first `count` cells. They fit nowhere in these tests. */
const fillCells = (count: number): Record<string, string> =>
  Object.fromEntries(
    ['D13', 'D11', 'D9', 'D7', 'D5', 'D3', 'C13', 'C11']
      .slice(0, count)
      .map((name, i) => [`cell${i + 1}`, name]),
  );

describe('Eight Off', () => {
  it('deals 8 open columns of 6 and fills 4 of the 8 cells', () => {
    const state = startingState(EIGHT_OFF, 1);
    expect(columnShape(state)).toEqual(Array(8).fill([6, 0]));
    const cells = pilesOf(state, 'cell').map((index) => state.piles[index]?.cards.length);
    expect(cells).toEqual([1, 1, 1, 1, 0, 0, 0, 0]);
    expect(textOf(state, 'cell1')).toMatch(/^[SHDC]/); // face up
    expect(pilesOf(state, 'foundation')).toHaveLength(4);
  });

  it.each([
    ['same suit, one lower', 'S6', 'S7', true],
    ['another suit', 'H6', 'S7', false],
    ['one higher', 'S8', 'S7', false],
  ])('%s: %s on %s is %s', (_, card, below, allowed) => {
    const state = table(EIGHT_OFF, { column1: card, column2: below });
    expect(isValidMove(state, move(state, 'column1', 'column2'))).toBe(allowed);
  });

  it('only a King goes on an empty column', () => {
    const state = table(EIGHT_OFF, { column1: 'H4 S13', column2: 'S12', cell1: 'H13' });
    expect(isValidMove(state, move(state, 'column1', 'column3'))).toBe(true);
    expect(isValidMove(state, move(state, 'cell1', 'column3'))).toBe(true);
    expect(isValidMove(state, move(state, 'column2', 'column3'))).toBe(false);
  });

  it('a cell holds one card, which may come back to a column or a foundation', () => {
    const state = table(EIGHT_OFF, { column1: 'H9 S4', column2: 'S5', cell1: 'D9' });
    expect(isValidMove(state, move(state, 'column1', 'cell1'))).toBe(false);
    const parked = applyMove(state, move(state, 'column1', 'cell2'));
    expect(textOf(parked, 'cell2')).toBe('S4');
    expect(textOf(applyMove(parked, move(parked, 'cell2', 'column2')), 'column2')).toBe('S5 S4');
    const ace = table(EIGHT_OFF, { cell3: 'H1' });
    expect(isValidMove(ace, move(ace, 'cell3', 'foundation2'))).toBe(true);
  });

  it('two cards do not go to a cell, and a card does not change cells', () => {
    const state = table(EIGHT_OFF, { column1: 'S5 S4', cell1: 'D9' });
    expect(isValidMove(state, move(state, 'column1', 'cell2', 2))).toBe(false);
    expect(isValidMove(state, move(state, 'cell1', 'cell2'))).toBe(false);
  });

  it.each([
    [8, 1, true],
    [8, 2, false],
    [7, 2, true],
    [7, 3, false],
    [5, 4, true],
    [5, 5, false],
  ])('with %i full cells a run of %i may move: %s', (full, count, allowed) => {
    const cards = ['S8', 'S7', 'S6', 'S5', 'S4'].slice(0, count);
    const state = table(EIGHT_OFF, {
      ...fillCells(full),
      column1: `H2 ${cards.join(' ')}`,
      column2: 'S9',
    });
    expect(isValidMove(state, move(state, 'column1', 'column2', count))).toBe(allowed);
  });

  it('cards of different suits do not move together', () => {
    const state = table(EIGHT_OFF, { column1: 'S8 H7', column2: 'S9' });
    expect(isValidMove(state, move(state, 'column1', 'column2', 2))).toBe(false);
  });

  it('has no stock', () => {
    expect(isValidMove(startingState(EIGHT_OFF, 1), STOCK)).toBe(false);
  });

  it('is won when every card is on a foundation', () => {
    const state = table(EIGHT_OFF, {
      foundation1: upTo('S', 13),
      foundation2: upTo('H', 13),
      foundation3: upTo('D', 13),
      foundation4: upTo('C', 12),
      cell1: 'C13',
    });
    expect(isWon(state)).toBe(false);
    expect(isWon(applyMove(state, move(state, 'cell1', 'foundation4')))).toBe(true);
  });

  it('is stuck with full cells and no card that fits', () => {
    const columns = Object.fromEntries(
      ['H13', 'H11', 'H9', 'H7', 'S13', 'S11', 'S9', 'S7'].map((name, i) => [
        `column${i + 1}`,
        name,
      ]),
    );
    expect(isStuck(table(EIGHT_OFF, { ...fillCells(8), ...columns }))).toBe(true);
    expect(isStuck(table(EIGHT_OFF, { ...fillCells(7), ...columns }))).toBe(false);
  });

  it('the hint uses a cell only to free a card', () => {
    const state = table(EIGHT_OFF, { column1: 'S1 H9', column2: 'H7 H6' });
    expect(hintMove(state)).toEqual(move(state, 'column1', 'cell1'));
    expect(hintMove(table(EIGHT_OFF, { column2: 'H7 H6' }))).toBeNull();
  });

  it('a tap chooses a cell last', () => {
    const state = table(EIGHT_OFF, { column1: 'H2 S4', column2: 'S5', column3: 'D8' });
    const tap = (name: string) => bestMoveFor(state, pileNumber(state, name), 1);
    expect(tap('column1')).toEqual(move(state, 'column1', 'column2'));
    expect(tap('column3')).toEqual(move(state, 'column3', 'cell1'));
  });
});
