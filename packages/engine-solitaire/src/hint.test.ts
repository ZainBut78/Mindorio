import { describe, expect, it } from 'vitest';
import {
  ALL_CONFIGS,
  KLONDIKE,
  KLONDIKE_3,
  pileNumber,
  SPIDER_1,
  SPIDER_4,
  table,
} from './fixtures';
import { bestMoveFor, finishMoves, hintMove, legalMoves } from './hint';
import { applyMove, isValidMove, isWon } from './moves';
import { startingState } from './start';
import type { SolitaireMove, SolitaireState } from './types';

/** A move as text, for example "column1 > foundation1 x1". */
function nameOf(state: SolitaireState, move: SolitaireMove | null): string {
  if (move === null) return 'none';
  if (move.kind === 'stock') return 'stock';
  const pileName = (index: number): string => {
    const kind = state.piles[index]?.kind ?? '';
    const before = state.piles.slice(0, index + 1).filter((pile) => pile.kind === kind);
    return `${kind}${before.length}`;
  };
  return `${pileName(move.from)} > ${pileName(move.to)} x${move.count}`;
}

const hintFor = (config: Parameters<typeof table>[0], piles: Record<string, string>): string => {
  const state = table(config, piles);
  return nameOf(state, hintMove(state));
};

describe('legalMoves', () => {
  it('lists every way to move cards, and the stock', () => {
    const state = table(KLONDIKE, {
      stock1: '-C9',
      column1: 'S7 H6',
      column2: 'C7',
      column3: 'D8',
    });
    expect(legalMoves(state).map((move) => nameOf(state, move))).toEqual([
      'column1 > column2 x1',
      'column1 > column3 x2',
      'column2 > column3 x1',
      'stock',
    ]);
  });
});

describe('hint', () => {
  it('prefers turning over a card to a foundation move', () => {
    const piles = { column1: '-D9 H6', column2: 'S7', column3: 'D3 C1' };
    expect(hintFor(KLONDIKE, piles)).toBe('column1 > column2 x1');
  });

  it('prefers a foundation to the waste and the stock', () => {
    const piles = { column1: 'D13 S1', waste1: 'H6', column2: 'S7', stock1: '-D2' };
    expect(hintFor(KLONDIKE, piles)).toBe('column1 > foundation1 x1');
  });

  it('in Spider prefers joining a run of the same suit', () => {
    const piles = { column1: 'D9 H6', column2: 'S7', column3: 'H7' };
    expect(hintFor(SPIDER_4, piles)).toBe('column1 > column3 x1');
  });

  it('moves a card away when the card below can go to a foundation', () => {
    const piles = { foundation1: 'S1', column1: 'S2 H1', column2: 'C2', foundation2: '' };
    // The Ace of hearts goes to its foundation first; then the two of spades is free.
    expect(hintFor(KLONDIKE, piles)).toBe('column1 > foundation2 x1');
    const blocked = { foundation1: 'S1 S2 S3 S4 S5 S6', column1: 'S7 H6', column2: 'C7' };
    expect(hintFor(KLONDIKE, blocked)).toBe('column1 > column2 x1');
  });

  it('never suggests a move that only goes back and forth', () => {
    // The six can lie on either seven, and nothing is won by moving it.
    expect(hintFor(KLONDIKE, { column1: 'S7 H6', column2: 'C7' })).toBe('none');
    // A King that already starts a column gains nothing from another empty column.
    expect(hintFor(KLONDIKE, { column1: 'S13' })).toBe('none');
    // Taking a card back from a foundation is allowed, but never a hint.
    expect(hintFor(KLONDIKE, { foundation1: 'S1', column1: 'H2' })).toBe('none');
    // Breaking a run of one suit to put it on the same rank of that suit.
    expect(hintFor(SPIDER_1, { column1: 'S7 S6', column2: 'S7' })).toBe('none');
  });

  it('suggests the stock only when a card in it will help', () => {
    expect(hintFor(KLONDIKE, { stock1: '-S1 -H9', column1: 'H13' })).toBe('stock');
    expect(hintFor(KLONDIKE, { stock1: '-S5 -H9', column1: 'H13' })).toBe('none');
    // Draw 3 only reaches every third card: the Ace stays covered here.
    expect(hintFor(KLONDIKE_3, { stock1: '-S5 -S1 -H9', column1: 'H13' })).toBe('none');
  });

  // 60 whole games: on a busy computer that takes longer than the usual 5 seconds.
  it.each(ALL_CONFIGS)(
    '%s: following hints never reaches the same table twice',
    (_, config) => {
      for (let seed = 0; seed < 60; seed += 1) {
        let state = startingState(config, seed);
        const seen = new Set<string>();
        for (let move = hintMove(state); move; move = hintMove(state)) {
          const now = JSON.stringify(state.piles);
          expect(seen.has(now), `seed ${seed}`).toBe(false);
          seen.add(now);
          state = applyMove(state, move);
        }
      }
    },
    30_000,
  );
});

describe('bestMoveFor (a tap on a card)', () => {
  const tap = (state: SolitaireState, from: string, count: number): string =>
    nameOf(state, bestMoveFor(state, pileNumber(state, from), count));

  it('goes to a foundation before a column', () => {
    const state = table(KLONDIKE, { foundation2: 'H1', column1: 'H2', column2: 'S3' });
    expect(tap(state, 'column1', 1)).toBe('column1 > foundation2 x1');
  });

  it('goes to its own suit first, and to an empty column last', () => {
    const state = table(SPIDER_4, { column1: 'D9 H6', column2: 'S7', column3: 'H7' });
    expect(tap(state, 'column1', 1)).toBe('column1 > column3 x1');
    const other = table(SPIDER_4, { column1: 'D9 H6', column3: 'S7' });
    expect(tap(other, 'column1', 1)).toBe('column1 > column3 x1');
    const empty = table(SPIDER_4, { column1: 'D9 H6' });
    expect(tap(empty, 'column1', 1)).toBe('column1 > column2 x1');
  });

  it('does nothing when the card cannot move', () => {
    const state = table(SPIDER_4, { column1: 'S6 H5', column2: 'D7' });
    expect(tap(state, 'column1', 2)).toBe('none');
    expect(tap(state, 'column1', 9)).toBe('none');
  });
});

describe('finishMoves', () => {
  it('wins the game once every card is face up', () => {
    let state = table(KLONDIKE, {
      waste1: 'D2 D1 S3',
      column1: 'H3 S2 H1',
      column2: 'D3 C2',
      column3: 'S1',
      column4: 'C3 H2 C1',
    });
    const moves = finishMoves(state);
    expect(moves.length).toBeGreaterThanOrEqual(12);
    for (const move of moves) state = applyMove(state, move);
    expect(isWon(state)).toBe(true);
  });

  it('is empty while a card is face down, when the game is won, and in Spider', () => {
    expect(finishMoves(table(KLONDIKE, { column1: '-S2 S1' }))).toEqual([]);
    expect(finishMoves(table(KLONDIKE, { stock1: '-S1' }))).toEqual([]);
    expect(finishMoves(table(KLONDIKE, { foundation1: 'S1' }))).toEqual([]);
    expect(finishMoves(table(SPIDER_1, { column1: 'S2 S1' }))).toEqual([]);
  });
});

it('every hint is a valid move', () => {
  const state = startingState(KLONDIKE, 5);
  const move = hintMove(state);
  expect(move !== null && isValidMove(state, move)).toBe(true);
});
