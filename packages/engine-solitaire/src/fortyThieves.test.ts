import { describe, expect, it } from 'vitest';
import {
  allCardNames,
  columnShape,
  FORTY_THIEVES,
  move,
  pilesOf,
  STOCK,
  table,
  textOf,
  upTo,
} from './fixtures';
import { hintMove, isStuck } from './hint';
import { applyMove, isValidMove, isWon } from './moves';
import { startingState } from './start';

describe('Forty Thieves', () => {
  it('deals 10 open columns of 4 and 64 cards in the stock, from two decks', () => {
    const state = startingState(FORTY_THIEVES, 1);
    expect(columnShape(state)).toEqual(Array(10).fill([4, 0]));
    expect(state.piles[0]?.cards).toHaveLength(64);
    expect(textOf(state, 'waste1')).toBe('');
    const names = allCardNames(state.piles);
    expect(names).toHaveLength(104);
    expect(new Set(names).size).toBe(52);
  });

  it('has two foundations for each suit', () => {
    const state = startingState(FORTY_THIEVES, 1);
    const suits = pilesOf(state, 'foundation').map((index) => state.piles[index]?.suit);
    expect(suits.join('')).toBe('SHDCSHDC');
  });

  it.each([
    ['same suit, one lower', 'S6', 'S7', true],
    ['another suit', 'H6', 'S7', false],
    ['the other black suit', 'C6', 'S7', false],
    ['one higher', 'S8', 'S7', false],
  ])('%s: %s on %s is %s', (_, card, below, allowed) => {
    const state = table(FORTY_THIEVES, { column1: card, column2: below });
    expect(isValidMove(state, move(state, 'column1', 'column2'))).toBe(allowed);
  });

  it('cards move one at a time', () => {
    const state = table(FORTY_THIEVES, { column1: 'S7 S6', column2: 'S8' });
    expect(isValidMove(state, move(state, 'column1', 'column2', 2))).toBe(false);
  });

  it('any card goes on an empty column', () => {
    const state = table(FORTY_THIEVES, { column1: 'H9 S4' });
    expect(isValidMove(state, move(state, 'column1', 'column2'))).toBe(true);
  });

  it('the second Ace of a suit starts the second foundation', () => {
    const state = table(FORTY_THIEVES, { column1: 'S1', foundation1: 'S1' });
    expect(isValidMove(state, move(state, 'column1', 'foundation1'))).toBe(false);
    const next = applyMove(state, move(state, 'column1', 'foundation5'));
    expect(textOf(next, 'foundation5')).toBe('S1');
    expect(next.score).toBe(10);
  });

  it('the stock gives one card at a time and is never filled again', () => {
    const state = table(FORTY_THIEVES, { column1: 'S9', stock1: '-D4' });
    const next = applyMove(state, STOCK);
    expect(textOf(next, 'waste1')).toBe('D4');
    expect(isValidMove(next, STOCK)).toBe(false);
  });

  it('is won when all 104 cards are on the foundations', () => {
    const full = Object.fromEntries(
      [...'SHDCSHDC'].map((suit, i) => [`foundation${i + 1}`, upTo(suit, 13)]),
    );
    const state = table(FORTY_THIEVES, { ...full, foundation8: upTo('C', 12), column3: 'C13' });
    expect(isWon(state)).toBe(false);
    expect(isWon(applyMove(state, move(state, 'column3', 'foundation8')))).toBe(true);
  });

  // Ten columns that do not fit on each other, and a waste card that fits nowhere.
  const blocked = Object.fromEntries(
    ['S13', 'H13', 'D13', 'C13', 'S11', 'H11', 'D11', 'C11', 'S9', 'H9'].map((name, i) => [
      `column${i + 1}`,
      name,
    ]),
  );
  it('is stuck when nothing fits and the stock is empty', () => {
    expect(isStuck(table(FORTY_THIEVES, { ...blocked, waste1: 'D7' }))).toBe(true);
    expect(isStuck(table(FORTY_THIEVES, { ...blocked, waste1: 'D7', stock1: '-D2' }))).toBe(false);
    expect(isStuck(table(FORTY_THIEVES, { ...blocked, waste1: 'S10' }))).toBe(false);
    expect(isStuck(table(FORTY_THIEVES, { ...blocked, column1: '', waste1: 'D7' }))).toBe(false);
  });

  it('the hint does not swap a card between two equal places', () => {
    // The 6 lies well already. The other 7 is no better.
    const state = table(FORTY_THIEVES, { column1: 'S7 S6', column2: 'S7' });
    expect(hintMove(state)).toBeNull();
  });
});
