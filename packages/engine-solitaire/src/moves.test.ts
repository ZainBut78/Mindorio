import { IllegalMoveError } from '@mindorio/core';
import { describe, expect, it } from 'vitest';
import {
  cards,
  KLONDIKE,
  KLONDIKE_3,
  pileNumber,
  pileText,
  pilesOf,
  SPIDER_1,
  SPIDER_4,
  table,
} from './fixtures';
import { applyMove, isValidMove, isWon } from './moves';
import type { SolitaireMove, SolitaireState } from './types';

const STOCK: SolitaireMove = { kind: 'stock' };

/** A move between piles by name, for example move(state, 'column1', 'foundation1'). */
const move = (state: SolitaireState, from: string, to: string, count = 1): SolitaireMove => ({
  kind: 'cards',
  from: pileNumber(state, from),
  to: pileNumber(state, to),
  count,
});
const textOf = (state: SolitaireState, name: string): string =>
  pileText(state.piles[pileNumber(state, name)]);

/** King to `last` of one suit, as text. */
const run = (suit: string, last: number): string =>
  Array.from({ length: 14 - last }, (_, i) => `${suit}${13 - i}`).join(' ');

describe('Klondike columns', () => {
  it.each([
    ['red on black, one lower', 'H6', 'S7', true],
    ['black on red, one lower', 'C6', 'D7', true],
    ['same colour', 'C6', 'S7', false],
    ['same suit', 'S6', 'S7', false],
    ['two lower', 'H5', 'S7', false],
    ['one higher', 'H8', 'S7', false],
  ])('%s: %s on %s is %s', (_, card, below, allowed) => {
    const state = table(KLONDIKE, { column1: card, column2: below });
    expect(isValidMove(state, move(state, 'column1', 'column2'))).toBe(allowed);
  });

  it('only a King goes on an empty column', () => {
    const state = table(KLONDIKE, { column1: 'H13', column2: 'H12' });
    expect(isValidMove(state, move(state, 'column1', 'column3'))).toBe(true);
    expect(isValidMove(state, move(state, 'column2', 'column3'))).toBe(false);
  });

  it('a run moves together and keeps its order', () => {
    const state = table(KLONDIKE, { column1: 'S9 H8 S7', column2: 'D10' });
    const next = applyMove(state, move(state, 'column1', 'column2', 3));
    expect(textOf(next, 'column2')).toBe('D10 S9 H8 S7');
    expect(textOf(next, 'column1')).toBe('');
  });

  it('a face-down card cannot be moved', () => {
    const state = table(KLONDIKE, { column1: '-H6 S5', column2: 'S7' });
    expect(isValidMove(state, move(state, 'column1', 'column2', 2))).toBe(false);
  });

  it('an uncovered face-down card turns over by itself, for 5 points', () => {
    const state = table(KLONDIKE, { column1: '-D2 H6', column2: 'S7' });
    const next = applyMove(state, move(state, 'column1', 'column2'));
    expect(textOf(next, 'column1')).toBe('D2');
    expect(next.score).toBe(5);
  });
});

describe('Klondike foundations', () => {
  it('build up by suit from the Ace, 10 points a card', () => {
    let state = table(KLONDIKE, { column1: 'S2 S1' });
    state = applyMove(state, move(state, 'column1', 'foundation1'));
    state = applyMove(state, move(state, 'column1', 'foundation1'));
    expect(textOf(state, 'foundation1')).toBe('S1 S2');
    expect(state.score).toBe(20);
  });

  it.each([
    ['a card that is not next', 'S3', 'foundation1'],
    ['another suit', 'H2', 'foundation1'],
    ['an Ace on the place of another suit', 'H1', 'foundation3'],
  ])('refuse %s', (_, card, target) => {
    const state = table(KLONDIKE, { foundation1: 'S1', column1: card });
    expect(isValidMove(state, move(state, 'column1', target))).toBe(false);
  });

  it('refuse two cards at once', () => {
    const state = table(KLONDIKE, { column1: 'H2 S1' });
    expect(isValidMove(state, move(state, 'column1', 'foundation1', 2))).toBe(false);
  });

  it('a card may go back to a column, for -15 points', () => {
    const state = table(KLONDIKE, { foundation1: 'S1 S2', column1: 'H3' });
    const next = applyMove(state, move(state, 'foundation1', 'column1'));
    expect(textOf(next, 'column1')).toBe('H3 S2');
    expect(next.score).toBe(-15);
  });

  it('the game is won when every card is there', () => {
    const upTo = (suit: string, last: number) =>
      Array.from({ length: last }, (_, i) => suit + String(i + 1)).join(' ');
    const state = table(KLONDIKE, {
      foundation1: upTo('S', 13),
      foundation2: upTo('H', 13),
      foundation3: upTo('D', 13),
      foundation4: upTo('C', 12),
      column1: 'C13',
    });
    expect(isWon(state)).toBe(false);
    expect(isWon(applyMove(state, move(state, 'column1', 'foundation4')))).toBe(true);
  });
});

describe('Klondike stock', () => {
  it('draw 1 turns one card onto the waste', () => {
    const next = applyMove(table(KLONDIKE, { stock1: '-S3 -S2 -S1', column1: 'H9' }), STOCK);
    expect(textOf(next, 'stock1')).toBe('-S3 -S2');
    expect(textOf(next, 'waste1')).toBe('S1');
  });

  it('draw 3 turns three cards, and only the last one can be played', () => {
    const state = applyMove(table(KLONDIKE_3, { stock1: '-S4 -S3 -S2 -S1', column1: 'H4' }), STOCK);
    expect(textOf(state, 'waste1')).toBe('S1 S2 S3');
    expect(isValidMove(state, move(state, 'waste1', 'column1'))).toBe(true);
    expect(isValidMove(state, move(state, 'waste1', 'column1', 2))).toBe(false);
  });

  it('draw 3 turns what is left when there are fewer than three', () => {
    const next = applyMove(table(KLONDIKE_3, { stock1: '-S2 -S1', column1: 'H4' }), STOCK);
    expect(textOf(next, 'waste1')).toBe('S1 S2');
  });

  it.each([
    ['draw 1', KLONDIKE],
    ['draw 3', KLONDIKE_3],
  ])(
    '%s: an empty stock takes the waste back in the same order, as often as you like',
    (_, config) => {
      const start = table(config, { stock1: '-S4 -S3 -S2 -S1', column1: 'H9' });
      let state = start;
      for (let pass = 0; pass < 10; pass += 1) {
        while (textOf(state, 'stock1') !== '') state = applyMove(state, STOCK);
        state = applyMove(state, STOCK);
        expect(state).toEqual(start);
      }
    },
  );

  it('cannot be used when stock and waste are both empty', () => {
    expect(isValidMove(table(KLONDIKE, { column1: 'H9' }), STOCK)).toBe(false);
  });

  it('nothing can be put on the stock or the waste', () => {
    const state = table(KLONDIKE, { stock1: '-S7', waste1: 'S7', column1: 'H6' });
    expect(isValidMove(state, move(state, 'column1', 'waste1'))).toBe(false);
    expect(isValidMove(state, move(state, 'column1', 'stock1'))).toBe(false);
    expect(isValidMove(state, move(state, 'stock1', 'column1'))).toBe(false);
  });
});

describe('Spider columns', () => {
  it('build down in any suit', () => {
    const state = table(SPIDER_4, { column1: 'H6', column2: 'D7', column3: 'S9' });
    expect(isValidMove(state, move(state, 'column1', 'column2'))).toBe(true);
    expect(isValidMove(state, move(state, 'column1', 'column3'))).toBe(false);
  });

  it('only a run of one suit moves together', () => {
    const state = table(SPIDER_4, { column1: 'H6 H5', column2: 'S6 H5', column3: 'D7' });
    expect(isValidMove(state, move(state, 'column1', 'column3', 2))).toBe(true);
    expect(isValidMove(state, move(state, 'column2', 'column3', 2))).toBe(false);
  });

  it('any card goes on an empty column', () => {
    const state = table(SPIDER_4, { column1: 'H9 H4' });
    expect(isValidMove(state, move(state, 'column1', 'column2'))).toBe(true);
  });

  it('every move costs 1 point, from 500', () => {
    const state = table(SPIDER_4, { column1: '-H9 H4', column2: 'S5' });
    const next = applyMove(state, move(state, 'column1', 'column2'));
    expect(next.score).toBe(499);
    expect(textOf(next, 'column1')).toBe('H9');
  });

  it('the player cannot build the foundations by hand', () => {
    const state = table(SPIDER_1, { column1: 'S1' });
    expect(isValidMove(state, move(state, 'column1', 'foundation1'))).toBe(false);
  });
});

describe('Spider stock', () => {
  const fullColumns = Object.fromEntries(
    Array.from({ length: 10 }, (_, i) => [`column${i + 1}`, 'S9']),
  );
  const row = '-H1 -H2 -H3 -H4 -H5 -H6 -H7 -H8 -H9 -H10';

  it('deals one face-up card to every column', () => {
    const next = applyMove(table(SPIDER_4, { ...fullColumns, stock1: `-D5 ${row}` }), STOCK);
    expect(textOf(next, 'stock1')).toBe('-D5');
    expect(textOf(next, 'column1')).toBe('S9 H10');
    expect(textOf(next, 'column10')).toBe('S9 H1');
    expect(next.score).toBe(499);
  });

  it('is refused while a column is empty, and when no cards are left', () => {
    expect(isValidMove(table(SPIDER_4, { ...fullColumns, column4: '', stock1: row }), STOCK)).toBe(
      false,
    );
    expect(isValidMove(table(SPIDER_4, fullColumns), STOCK)).toBe(false);
  });
});

describe('Spider finished runs', () => {
  it('King to Ace of one suit leaves the board, for 100 points, and uncovers a card', () => {
    const state = table(SPIDER_4, { column1: `-H4 ${run('S', 2)}`, column2: 'D9 S1' });
    const next = applyMove(state, move(state, 'column2', 'column1'));
    expect(textOf(next, 'column1')).toBe('H4');
    expect(textOf(next, 'foundation1')).toBe(run('S', 1));
    expect(next.score).toBe(500 - 1 + 100);
  });

  it('a run with another suit in it stays', () => {
    const mixed = run('S', 2).replace('S7', 'H7');
    const state = table(SPIDER_4, { column1: mixed, column2: 'S1' });
    const next = applyMove(state, move(state, 'column2', 'column1'));
    expect(textOf(next, 'column1')).toBe(`${mixed} S1`);
  });

  it('a run finished by the stock leaves too', () => {
    const columns = Object.fromEntries(
      pilesOf(table(SPIDER_1, {}), 'column').map((_, i) => [`column${i + 1}`, 'S5']),
    );
    const state = table(SPIDER_1, {
      ...columns,
      column1: run('S', 2),
      stock1: '-S9 -S9 -S9 -S9 -S9 -S9 -S9 -S9 -S9 -S1',
    });
    expect(textOf(applyMove(state, STOCK), 'foundation1')).toBe(run('S', 1));
  });

  it('the game is won with the eighth run', () => {
    const done = Object.fromEntries(
      Array.from({ length: 7 }, (_, i) => [`foundation${i + 1}`, run('S', 1)]),
    );
    const state = table(SPIDER_1, { ...done, column1: run('S', 2), column2: 'S1' });
    expect(isWon(state)).toBe(false);
    const next = applyMove(state, move(state, 'column2', 'column1'));
    expect(isWon(next)).toBe(true);
    expect(textOf(next, 'foundation8')).toBe(run('S', 1));
  });
});

describe('illegal moves', () => {
  it.each<SolitaireMove>([
    { kind: 'cards', from: -1, to: 7, count: 1 },
    { kind: 'cards', from: 6, to: 99, count: 1 },
    { kind: 'cards', from: 6, to: 6, count: 1 },
    { kind: 'cards', from: 6, to: 7, count: 0 },
    { kind: 'cards', from: 6, to: 7, count: 1.5 },
    { kind: 'cards', from: 6, to: 7, count: 5 },
  ])('%j is refused and throws', (bad) => {
    const state = table(KLONDIKE, { column1: 'H6', column2: 'S7' });
    expect(isValidMove(state, bad)).toBe(false);
    expect(() => applyMove(state, bad)).toThrow(IllegalMoveError);
  });

  it('a move never changes the state it started from', () => {
    const state = table(KLONDIKE, { column1: '-D2 H6', column2: 'S7' });
    applyMove(state, move(state, 'column1', 'column2'));
    expect(state.piles[pileNumber(state, 'column1')]?.cards).toEqual(cards('-D2 H6'));
  });
});
