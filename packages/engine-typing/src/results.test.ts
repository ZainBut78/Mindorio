import { describe, expect, it } from 'vitest';
import { lessonState, testState, typeText } from './fixtures';
import { applyMove } from './moves';
import { resultsOf, wordsPerMinute } from './results';

describe('words per minute', () => {
  it.each([
    // correct characters, minutes, WPM
    [200, 1, 40],
    [600, 3, 40],
    [1500, 5, 60],
    [100, 0.5, 40],
    [203, 1, 41],
    [0, 1, 0],
    [50, 0, 0],
  ])('%i correct characters in %d minutes are %i WPM', (characters, minutes, wpm) => {
    expect(wordsPerMinute(characters, minutes * 60_000)).toBe(wpm);
  });

  it('a finished test uses its full time, also when the player stopped early', () => {
    const typed = typeText(testState('abcde '.repeat(10)), 'abcde '.repeat(10));
    const ended = applyMove(typed, { kind: 'time', at: typed.now + 60_000 });
    // 60 characters are 12 words, in one minute.
    expect(resultsOf(ended).wpm).toBe(12);
  });

  it('wrong characters do not count, corrected ones do', () => {
    const time = (keys: string) => {
      const typed = typeText(testState('abcdefghijklmno'), keys);
      return resultsOf(applyMove(typed, { kind: 'time', at: typed.now + 60_000 })).wpm;
    };
    expect(time('abcdefghij')).toBe(2);
    expect(time('abcdexxxxx')).toBe(1);
    expect(time('abcdex<fghij')).toBe(2);
  });
});

describe('accuracy and weak keys', () => {
  it('a corrected mistake still counts', () => {
    // 5 keys: a, x (wrong), b, c, d.
    const { accuracy, mistakes } = resultsOf(typeText(lessonState('abcd'), 'ax<bcd'));
    expect([accuracy, mistakes]).toEqual([80, 1]);
  });

  it('is 100 percent before the first key', () => {
    expect(resultsOf(lessonState('abc'))).toEqual({
      wpm: 0,
      accuracy: 100,
      mistakes: 0,
      weakKeys: [],
    });
  });

  it('lists the keys with the most mistakes first, 5 at most', () => {
    const state = typeText(lessonState('abbccc defghi'), 'zzzzzz defghz');
    expect(resultsOf(state).weakKeys).toEqual(['c', 'b', 'a', 'i']);
    const many = typeText(lessonState('abcdefgh'), 'zzzzzzzz');
    expect(resultsOf(many).weakKeys).toHaveLength(5);
  });
});
