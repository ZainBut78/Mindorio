import { describe, expect, it } from 'vitest';
import { RANKS } from './cards';
import {
  ALL_CONFIGS,
  allCardNames,
  KLONDIKE,
  pilesOf,
  SPIDER_1,
  SPIDER_2,
  SPIDER_4,
} from './fixtures';
import { startingState } from './start';
import type { SolitaireConfig, SolitaireState, Suit } from './types';

const columnSizes = (state: SolitaireState): number[] =>
  pilesOf(state, 'column').map((index) => state.piles[index]?.cards.length ?? 0);

/** The names a full set should have: `copies` times every rank of every suit. */
const expectedNames = (suits: Suit[], copies: number): string[] =>
  suits
    .flatMap((suit) => RANKS.flatMap((rank) => Array<string>(copies).fill(`${suit}${rank}`)))
    .sort();

describe('the deal', () => {
  it.each(ALL_CONFIGS)(
    '%s: the same seed gives the same game, another seed does not',
    (_, config) => {
      expect(startingState(config, 'a')).toEqual(startingState(config, 'a'));
      expect(startingState(config, 'a').piles).not.toEqual(startingState(config, 'b').piles);
    },
  );

  const klondikeAndSpider = ALL_CONFIGS.filter(([, c]) => /klondike|spider/.test(c.variant));
  it.each(klondikeAndSpider)('%s: only the top card of each column is face up', (_, config) => {
    for (const pile of startingState(config, 7).piles) {
      const faceUp = pile.cards.map((card) => card.faceUp);
      const topIsUp = pile.kind === 'column';
      expect(faceUp).toEqual(pile.cards.map((_card, i) => topIsUp && i === pile.cards.length - 1));
    }
  });

  it('Klondike: columns of 1 to 7 cards, 24 in the stock, one foundation per suit', () => {
    const state = startingState(KLONDIKE, 1);
    expect(columnSizes(state)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(state.piles[0]?.cards).toHaveLength(24);
    expect(pilesOf(state, 'foundation').map((i) => state.piles[i]?.suit)).toEqual([
      'S',
      'H',
      'D',
      'C',
    ]);
    expect(allCardNames(state.piles)).toEqual(expectedNames(['S', 'H', 'D', 'C'], 1));
    expect(state.score).toBe(0);
  });

  it('Spider: 10 columns of 6 or 5 cards, 50 in the stock, 8 places for finished runs', () => {
    const state = startingState(SPIDER_1, 1);
    expect(columnSizes(state)).toEqual([6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
    expect(state.piles[0]?.cards).toHaveLength(50);
    expect(pilesOf(state, 'foundation')).toHaveLength(8);
    expect(state.score).toBe(500);
  });

  it.each<[SolitaireConfig, Suit[], number]>([
    [SPIDER_1, ['S'], 8],
    [SPIDER_2, ['S', 'H'], 4],
    [SPIDER_4, ['S', 'H', 'D', 'C'], 2],
  ])('Spider with $suits suits has 104 cards', (config, suits, copies) => {
    const names = allCardNames(startingState(config, 3).piles);
    expect(names).toHaveLength(104);
    expect(names).toEqual(expectedNames(suits, copies));
  });
});
