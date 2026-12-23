import { describe, expect, it } from 'vitest';
import { ALL_CONFIGS, KLONDIKE } from './fixtures';
import { hintMove } from './hint';
import { applyMove } from './moves';
import { deserializeState, serializeState } from './save';
import { startingState } from './start';

describe('saved games', () => {
  it.each(ALL_CONFIGS)('%s: a game in progress comes back the same', (_, config) => {
    let state = startingState(config, 11);
    for (let i = 0; i < 10; i += 1) {
      const move = hintMove(state);
      if (move) state = applyMove(state, move);
    }
    expect(deserializeState(serializeState(state))).toEqual(state);
  });

  const good = startingState(KLONDIKE, 1);
  const [stock, ...others] = good.piles;
  const stockCards = stock?.cards ?? [];

  it.each([
    ['no object', null],
    ['no seed', { ...good, seed: null }],
    ['an unknown variant', { ...good, config: { ...KLONDIKE, variant: 'poker' } }],
    ['a wrong draw count', { ...good, config: { ...KLONDIKE, drawCount: 2 } }],
    ['no score', { ...good, score: 'x' }],
    ['no piles', { ...good, piles: null }],
    ['a pile that is not a pile', { ...good, piles: [null, ...others] }],
    ['a missing pile', { ...good, piles: others }],
    ['a missing card', { ...good, piles: [{ ...stock, cards: stockCards.slice(1) }, ...others] }],
    [
      'the same card twice',
      { ...good, piles: [{ ...stock, cards: [stockCards[1], ...stockCards.slice(1)] }, ...others] },
    ],
    [
      'a broken card',
      { ...good, piles: [{ ...stock, cards: [null, ...stockCards.slice(1)] }, ...others] },
    ],
  ])('refuses %s', (_, bad) => {
    expect(() => deserializeState(JSON.stringify(bad))).toThrow(/bad save/);
  });
});
