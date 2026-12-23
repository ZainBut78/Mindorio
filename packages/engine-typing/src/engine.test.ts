import { describe, expect, it } from 'vitest';
import { checkEngineContract } from '@mindorio/core/testing';
import { typeText, testState } from './fixtures';
import { ENGINE_STATUS, typingEngine, type TypingConfig } from './index';
import { typingTexts } from './texts';

const TEST: TypingConfig = { language: 'tr', texts: typingTexts('tr').words, seconds: 60 };
const LESSON: TypingConfig = { language: 'tr', texts: ['aşk ilk iş'], seconds: null };

describe('the engine', () => {
  it.each([
    ['test', TEST],
    ['lesson', LESSON],
  ])('honours the GameEngine contract: %s', (_name, config) => {
    const { violations, report } = checkEngineContract({
      engine: typingEngine,
      config,
      games: 200,
      invalidMove: { kind: 'backspace', at: 0 },
    });
    expect(violations).toEqual([]);
    // A result is not a win and not a loss.
    expect([report.won, report.lost, report.stuck]).toEqual([0, 0, 200]);
  });

  it('is ready, and its score is the WPM', () => {
    expect([typingEngine.id, ENGINE_STATUS]).toEqual(['typing', 'ready']);
    // 11 characters in one second: the first key starts the clock.
    expect(typingEngine.score(typeText(testState('hello there'), 'hello there'))).toBe(132);
  });
});

describe('a stored test', () => {
  const state = typeText(testState('hello'), 'hex');

  it('comes back the same', () => {
    expect(typingEngine.deserialize(typingEngine.serialize(state))).toEqual(state);
  });

  it.each([
    ['no object', 'null'],
    ['unknown language', JSON.stringify({ ...state, language: 'xx' })],
    ['more typed than text', JSON.stringify({ ...state, typed: state.text + 'x' })],
    ['no text', JSON.stringify({ ...state, text: '', typed: '' })],
    ['broken counts', JSON.stringify({ ...state, wrongKeys: { a: 'many' } })],
    ['no seed', JSON.stringify({ ...state, seed: null })],
  ])('is refused when broken: %s', (_name, json) => {
    expect(() => typingEngine.deserialize(json)).toThrow();
  });
});
