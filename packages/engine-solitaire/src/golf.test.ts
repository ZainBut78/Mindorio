import { describe, expect, it } from 'vitest';
import { columnShape, GOLF, move, pileNumber, STOCK, table, textOf } from './fixtures';
import { bestMoveFor, hintMove, isStuck } from './hint';
import { applyMove, isValidMove, isWon } from './moves';
import { startingState } from './start';

describe('Golf', () => {
  it('deals 7 open columns of 5, 1 card on the waste and 16 in the stock', () => {
    const state = startingState(GOLF, 1);
    expect(columnShape(state)).toEqual(Array(7).fill([5, 0]));
    expect(textOf(state, 'waste1')).toMatch(/^[SHDC]\d+$/);
    expect(state.piles[0]?.cards).toHaveLength(16);
    expect(state.piles[0]?.cards.some((card) => card.faceUp)).toBe(false);
  });

  it.each([
    ['one higher', 'H8', 'S7', true],
    ['one lower', 'H6', 'S7', true],
    ['the same suit is fine', 'S8', 'S7', true],
    ['two higher', 'H9', 'S7', false],
    ['the same rank', 'H7', 'S7', false],
    ['a King on an Ace', 'H13', 'S1', false],
    ['an Ace on a King', 'H1', 'S13', false],
    ['a Queen on a King', 'H12', 'S13', true],
  ])('%s: %s on %s is %s', (_, card, waste, allowed) => {
    const state = table(GOLF, { column1: card, waste1: waste });
    expect(isValidMove(state, move(state, 'column1', 'waste1'))).toBe(allowed);
  });

  it('a card on the waste brings 10 points', () => {
    const state = table(GOLF, { column1: 'D2 H8', waste1: 'S7' });
    const next = applyMove(state, move(state, 'column1', 'waste1'));
    expect(textOf(next, 'waste1')).toBe('S7 H8');
    expect(next.score).toBe(10);
  });

  it('nothing is built on columns, not even on an empty one', () => {
    const state = table(GOLF, { column1: 'S8', column2: 'S7 H6', waste1: 'H7' });
    expect(isValidMove(state, move(state, 'column2', 'column1'))).toBe(false);
    expect(isValidMove(state, move(state, 'column2', 'column3'))).toBe(false);
    expect(isValidMove(state, move(state, 'waste1', 'column1'))).toBe(false);
    expect(isValidMove(state, move(state, 'column2', 'waste1', 2))).toBe(false);
  });

  it('the stock gives one card at a time and is never filled again', () => {
    const state = table(GOLF, { column1: 'S8', stock1: '-D2 -D4', waste1: 'H1' });
    const once = applyMove(state, STOCK);
    expect(textOf(once, 'waste1')).toBe('H1 D4');
    const twice = applyMove(once, STOCK);
    expect(textOf(twice, 'waste1')).toBe('H1 D4 D2');
    expect(isValidMove(twice, STOCK)).toBe(false);
  });

  it('is won when the columns are empty, even with cards left in the stock', () => {
    const state = table(GOLF, { column1: 'S8', stock1: '-D2', waste1: 'H7' });
    expect(isWon(state)).toBe(false);
    expect(isWon(applyMove(state, move(state, 'column1', 'waste1')))).toBe(true);
  });

  it('is stuck when the stock is empty and no card fits', () => {
    expect(isStuck(table(GOLF, { column1: 'S8', waste1: 'H2' }))).toBe(true);
    expect(isStuck(table(GOLF, { column1: 'S8', waste1: 'H7' }))).toBe(false);
    expect(isStuck(table(GOLF, { column1: 'S8', waste1: 'H2', stock1: '-D2' }))).toBe(false);
    expect(isStuck(table(GOLF, { waste1: 'H2' }))).toBe(false); // this game is won
  });

  it('the hint starts the longest chain', () => {
    // The 6 ends the chain at once. The 8 is followed by 9 and 10.
    const state = table(GOLF, { column1: 'S6', column2: 'D10 D9 D8', waste1: 'H7' });
    expect(hintMove(state)).toEqual(move(state, 'column2', 'waste1'));
  });

  it('the hint uses the stock only when one of its cards will fit', () => {
    expect(hintMove(table(GOLF, { column1: 'S8', waste1: 'H2', stock1: '-D7 -D3' }))).toEqual(
      STOCK,
    );
    expect(hintMove(table(GOLF, { column1: 'S8', waste1: 'H2', stock1: '-D3' }))).toBeNull();
  });

  it('a tap sends a card to the waste, and a card on the waste stays', () => {
    const state = table(GOLF, { column1: 'S8', waste1: 'H7' });
    const column = pileNumber(state, 'column1');
    expect(bestMoveFor(state, column, 1)).toEqual(move(state, 'column1', 'waste1'));
    expect(bestMoveFor(state, pileNumber(state, 'waste1'), 1)).toBeNull();
  });
});
