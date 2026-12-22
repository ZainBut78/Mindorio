import { IllegalMoveError } from '@mindorio/core';
import { describe, expect, it } from 'vitest';
import { cageOf } from './cages';
import { noteBit, peersOf } from './grid';
import { applyMove, isValidMove, legalMoves } from './moves';
import { firstEmptyCell, freshKiller, freshState, wrongDigitFor } from './fixtures';

describe('place', () => {
  it('a right digit is shown and costs no mistake', () => {
    const state = freshState();
    const cell = firstEmptyCell(state);
    const next = applyMove(state, { kind: 'place', cell, digit: state.solution[cell] ?? 0 });
    expect(next.digits[cell]).toBe(state.solution[cell]);
    expect(next.mistakes).toBe(0);
  });

  it('a wrong digit is shown and counts as a mistake', () => {
    const state = freshState();
    const cell = firstEmptyCell(state);
    const digit = wrongDigitFor(state, cell);
    const next = applyMove(state, { kind: 'place', cell, digit });
    expect(next.digits[cell]).toBe(digit);
    expect(next.mistakes).toBe(1);
  });

  it('a clue cannot be changed', () => {
    const state = freshState();
    const clue = state.givens.findIndex((c) => c !== null);
    const move = { kind: 'place' as const, cell: clue, digit: 5 };
    expect(isValidMove(state, move)).toBe(false);
    expect(() => applyMove(state, move)).toThrow(IllegalMoveError);
  });

  it('placing the digit a cell already shows is not allowed', () => {
    const state = applyMove(freshState(), {
      kind: 'place',
      cell: firstEmptyCell(freshState()),
      digit: 1,
    });
    expect(
      isValidMove(state, { kind: 'place', cell: firstEmptyCell(freshState()), digit: 1 }),
    ).toBe(false);
  });

  it('removes that digit from the notes of its row, column and box', () => {
    const start = freshState();
    const cell = firstEmptyCell(start);
    const digit = start.solution[cell] ?? 0;
    const peer = peersOf(cell).find((p) => start.givens[p] === null) ?? 0;
    const noted = applyMove(start, { kind: 'note', cell: peer, digit });
    expect(noted.notes[peer]).toBe(noteBit(digit));
    const placed = applyMove(noted, { kind: 'place', cell, digit });
    expect(placed.notes[peer]).toBe(0);
  });
});

describe('place in killer', () => {
  it('also removes that digit from the notes of the cage, and from no other cell', () => {
    const start = freshKiller();
    // A cage with a cell the placed digit does not see through its row, column or box.
    const pairs = start.cages.flatMap((cage) =>
      cage.cells.flatMap((cell) => cage.cells.map((other) => [cell, other] as const)),
    );
    const [cell, cageCell] = pairs.find(([a, b]) => a !== b && !peersOf(a).includes(b))!;
    const farCell = start.solution.findIndex(
      (_, other) => !peersOf(cell).includes(other) && !cageOf(start, cell)?.cells.includes(other),
    );
    const digit = start.solution[cell] ?? 0;
    let state = applyMove(start, { kind: 'note', cell: cageCell, digit });
    state = applyMove(state, { kind: 'note', cell: farCell, digit });
    state = applyMove(state, { kind: 'place', cell, digit });
    expect(state.notes[cageCell]).toBe(0);
    expect(state.notes[farCell]).toBe(noteBit(digit));
  });

  it('a digit that breaks the cage counts as a mistake, like any wrong digit', () => {
    const state = freshKiller();
    const next = applyMove(state, { kind: 'place', cell: 0, digit: wrongDigitFor(state, 0) });
    expect(next.mistakes).toBe(1);
  });
});

describe('note', () => {
  it('toggles a pencil mark on and off', () => {
    const state = freshState();
    const cell = firstEmptyCell(state);
    const once = applyMove(state, { kind: 'note', cell, digit: 4 });
    expect(once.notes[cell]).toBe(noteBit(4));
    const twice = applyMove(once, { kind: 'note', cell, digit: 4 });
    expect(twice.notes[cell]).toBe(0);
  });

  it('a cell that shows a digit cannot take notes', () => {
    const state = applyMove(freshState(), {
      kind: 'place',
      cell: firstEmptyCell(freshState()),
      digit: 1,
    });
    expect(isValidMove(state, { kind: 'note', cell: firstEmptyCell(freshState()), digit: 2 })).toBe(
      false,
    );
  });
});

describe('erase', () => {
  it('removes a digit', () => {
    const state = freshState();
    const cell = firstEmptyCell(state);
    const placed = applyMove(state, { kind: 'place', cell, digit: state.solution[cell] ?? 0 });
    expect(applyMove(placed, { kind: 'erase', cell }).digits[cell]).toBeNull();
  });

  it('an empty cell with no notes cannot be erased', () => {
    const state = freshState();
    expect(isValidMove(state, { kind: 'erase', cell: firstEmptyCell(state) })).toBe(false);
  });
});

describe('the game ends', () => {
  it('with a mistake limit, no move is allowed once it is reached', () => {
    const state = freshState({ mistakeLimit: 1 });
    const cell = firstEmptyCell(state);
    const lost = applyMove(state, { kind: 'place', cell, digit: wrongDigitFor(state, cell) });
    expect(legalMoves(lost)).toEqual([]);
    expect(isValidMove(lost, { kind: 'erase', cell })).toBe(false);
  });
});
