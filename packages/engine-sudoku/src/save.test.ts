import { describe, expect, it } from 'vitest';
import { deserializeState, serializeState } from './save';
import { freshKiller, freshState } from './fixtures';

describe('save', () => {
  it('round-trips a game with notes and mistakes', () => {
    const state = {
      ...freshState({ mistakeLimit: 3 }),
      mistakes: 1,
      notes: [0, 2, 0, ...Array(78).fill(0)],
    };
    expect(deserializeState(serializeState(state))).toEqual(state);
  });

  it('round-trips a killer game with its cages', () => {
    const state = freshKiller();
    expect(deserializeState(serializeState(state))).toEqual(state);
  });

  it('rejects cages that do not cover every cell once', () => {
    const state = freshKiller();
    const missing = { ...state, cages: state.cages.slice(1) };
    expect(() => deserializeState(serializeState(missing))).toThrow(/bad save/);
    const twice = { ...state, cages: [...state.cages.slice(1), state.cages[1]] };
    expect(() => deserializeState(JSON.stringify(twice))).toThrow(/bad save/);
    expect(() => deserializeState(JSON.stringify({ ...state, cages: [null] }))).toThrow(/bad save/);
  });

  it('rejects text that is not JSON', () => {
    expect(() => deserializeState('not json')).toThrow();
  });

  it('rejects a save with the wrong shape', () => {
    expect(() => deserializeState('{}')).toThrow(/bad save/);
    const broken = JSON.parse(serializeState(freshState()));
    broken.digits = broken.digits.slice(0, 80);
    expect(() => deserializeState(JSON.stringify(broken))).toThrow(/bad save/);
  });

  it('rejects a save that hides a clue', () => {
    const broken = JSON.parse(serializeState(freshState()));
    const clue = broken.givens.findIndex((c: number | null) => c !== null);
    broken.digits[clue] = null;
    expect(() => deserializeState(JSON.stringify(broken))).toThrow(/bad save/);
  });
});
