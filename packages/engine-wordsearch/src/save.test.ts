import { describe, expect, it } from 'vitest';
import { configFor } from './fixtures';
import { applyMove, legalMoves } from './moves';
import { deserializeState, serializeState } from './save';
import { startingState } from './start';

const state = startingState(configFor({ language: 'pl', level: 'easy' }), 7);
const [firstWord, ...otherWords] = state.words;

describe('saved games', () => {
  it('a game in progress comes back exactly', () => {
    const played = applyMove(state, legalMoves(state)[2]!);
    expect(deserializeState(serializeState(played))).toEqual(played);
  });

  it.each([
    ['not an object', 5],
    ['no seed', { ...state, seed: undefined }],
    ['no settings', { ...state, settings: null }],
    ['an unknown theme', { ...state, settings: { ...state.settings, theme: 'cars' } }],
    ['an unknown level', { ...state, settings: { ...state.settings, level: 'evil' } }],
    ['an unknown language', { ...state, settings: { ...state.settings, language: 'xx' } }],
    ['the wrong size', { ...state, size: 12 }],
    ['a missing letter', { ...state, letters: state.letters.slice(1) }],
    ['a letter that is a number', { ...state, letters: [1, ...state.letters.slice(1)] }],
    ['a missing word', { ...state, words: otherWords }],
    ['a word that is not there', { ...state, words: [{ ...firstWord, text: 'X' }, ...otherWords] }],
    ['a word without cells', { ...state, words: [{ ...firstWord, cells: [] }, ...otherWords] }],
    ['no "found"', { ...state, words: [{ ...firstWord, found: 1 }, ...otherWords] }],
  ])('refuses a save with %s', (_, broken) => {
    expect(() => deserializeState(JSON.stringify(broken))).toThrow(TypeError);
  });

  it('refuses text that is not JSON', () => {
    expect(() => deserializeState('{')).toThrow();
  });
});
