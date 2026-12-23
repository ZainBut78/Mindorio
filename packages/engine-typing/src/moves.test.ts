import { describe, expect, it } from 'vitest';
import { IllegalMoveError } from '@mindorio/core';
import { lessonState, testState, typeText } from './fixtures';
import { applyMove, elapsedMs, isValidMove } from './moves';
import { startingState } from './start';

describe('a new test', () => {
  const texts = ['one', 'two', 'three', 'four', 'five', 'six'];

  it('has all texts in an order that comes from the seed', () => {
    const config = { language: 'en', texts, seconds: 60 } as const;
    const first = startingState(config, 1).text;
    expect(first.trim().split(' ').sort()).toEqual([...texts].sort());
    expect(startingState(config, 1).text).toBe(first);
    const orders = [1, 2, 3, 4, 5].map((seed) => startingState(config, seed).text);
    expect(new Set(orders).size).toBeGreaterThan(1);
  });

  it('refuses an empty list', () => {
    expect(() => startingState({ language: 'en', texts: [], seconds: 60 }, 1)).toThrow(RangeError);
  });
});

describe('the clock', () => {
  it('starts with the first key, not before', () => {
    const state = testState('hello');
    expect(state.startedAt).toBeNull();
    expect(elapsedMs(state)).toBe(0);
    expect(isValidMove(state, { kind: 'time', at: 100 })).toBe(false);
    const started = applyMove(state, { kind: 'letter', letter: 'h', at: 7000 });
    expect(started.startedAt).toBe(7000);
    expect(elapsedMs(applyMove(started, { kind: 'time', at: 7500 }))).toBe(500);
  });

  it('starts with a wrong key too', () => {
    const state = applyMove(testState('hello'), { kind: 'letter', letter: 'x', at: 50 });
    expect(state.startedAt).toBe(50);
  });

  it('ends the test exactly after its time', () => {
    const started = applyMove(testState('hello'), { kind: 'letter', letter: 'h', at: 1000 });
    expect(applyMove(started, { kind: 'time', at: 60_999 }).finished).toBe(false);
    expect(applyMove(started, { kind: 'time', at: 61_000 }).finished).toBe(true);
  });

  it('a key after the end does not count, and then no move is possible', () => {
    const started = applyMove(testState('hello'), { kind: 'letter', letter: 'h', at: 0 });
    const ended = applyMove(started, { kind: 'letter', letter: 'e', at: 90_000 });
    expect([ended.finished, ended.typed, elapsedMs(ended)]).toEqual([true, 'h', 60_000]);
    const late = { kind: 'letter', letter: 'e', at: 90_001 } as const;
    expect(isValidMove(ended, late)).toBe(false);
    expect(() => applyMove(ended, late)).toThrow(IllegalMoveError);
  });

  it('never runs backwards', () => {
    const started = applyMove(testState('hello'), { kind: 'letter', letter: 'h', at: 500 });
    expect(isValidMove(started, { kind: 'letter', letter: 'e', at: 499 })).toBe(false);
    expect(isValidMove(started, { kind: 'time', at: Number.NaN })).toBe(false);
  });
});

describe('typing', () => {
  it('counts right and wrong keys, and goes on after a mistake', () => {
    const state = typeText(testState('hello'), 'hxllo');
    expect(state.typed).toBe('hxllo');
    expect(state.rightKeys).toBe(4);
    expect(state.wrongKeys).toEqual({ e: 1 });
  });

  it('Backspace corrects, but the mistake stays in the count', () => {
    const state = typeText(testState('hello'), 'hx<e');
    expect(state.typed).toBe('he');
    expect(state.rightKeys).toBe(2);
    expect(state.wrongKeys).toEqual({ e: 1 });
  });

  it('Backspace does nothing on an empty line', () => {
    expect(isValidMove(testState('hello'), { kind: 'backspace', at: 1 })).toBe(false);
  });

  it('takes one letter at a time', () => {
    const state = testState('hello');
    expect(isValidMove(state, { kind: 'letter', letter: '', at: 1 })).toBe(false);
    expect(isValidMove(state, { kind: 'letter', letter: 'he', at: 1 })).toBe(false);
  });

  it('the next text follows, so a test never runs out of text', () => {
    let state = testState('one two');
    for (let i = 0; i < 20_000; i += 1) {
      const letter = state.text.charAt(state.typed.length);
      state = applyMove(state, { kind: 'letter', letter, at: i });
    }
    expect(state.finished).toBe(false);
    expect(state.rightKeys).toBe(20_000);
    expect(state.text.slice(0, 24)).toBe('one two one two one two ');
  });

  it('a lesson has no time limit and ends with its last letter', () => {
    const almost = typeText(lessonState('fj jf'), 'fj j', 100_000);
    expect(almost.finished).toBe(false);
    expect(typeText(almost, 'x').finished).toBe(true);
  });
});

describe('letters', () => {
  it('Turkish i, ı, İ and I are four different letters', () => {
    const letters = ['i', 'ı', 'İ', 'I'];
    for (const expected of letters)
      for (const typed of letters) {
        const { rightKeys } = typeText(lessonState(expected, 'tr'), typed);
        expect(rightKeys, `${typed} for ${expected}`).toBe(typed === expected ? 1 : 0);
      }
  });

  it('counts mistakes per key: İ is on the key i, and I on the key ı', () => {
    expect(typeText(lessonState('iİıI', 'tr'), 'xxxx').wrongKeys).toEqual({ i: 2, ı: 2 });
    expect(typeText(lessonState('iI'), 'xx').wrongKeys).toEqual({ i: 2 });
  });

  it('a letter with a loose accent is the same letter', () => {
    const decomposed = 'é'.normalize('NFD');
    expect(decomposed).toHaveLength(2);
    const typed = applyMove(lessonState('é'), { kind: 'letter', letter: decomposed, at: 0 });
    expect([typed.rightKeys, typed.typed]).toEqual([1, 'é']);
    expect(lessonState(decomposed).text).toBe('é');
  });

  it('accepts the curly quotes of phones', () => {
    expect(typeText(lessonState(`'"'"`), '’“‘”').rightKeys).toBe(4);
  });
});
