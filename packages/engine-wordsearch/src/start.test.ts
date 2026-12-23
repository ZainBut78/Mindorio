import { describe, expect, it } from 'vitest';
import { LOCALES } from '@mindorio/core';
import { ALPHABETS } from './alphabet';
import { configFor } from './fixtures';
import { countInGrid, lineBetween } from './grid';
import { LEVEL_RULES, rudeLine, startingState } from './start';
import { LEVELS, THEMES, type HiddenWord } from './types';

/** The direction of a word as "down,right", for example "1,0". */
function directionOf({ cells }: HiddenWord, size: number): string {
  const [first = 0, second = 0] = cells;
  const down = Math.floor(second / size) - Math.floor(first / size);
  return `${down},${(second % size) - (first % size)}`;
}

describe('200 grids for each language and level', () => {
  const games = LOCALES.flatMap((language) => LEVELS.map((level) => ({ language, level })));

  it.each(games)('$language $level', ({ language, level }) => {
    const { size, wordCount } = LEVEL_RULES[level];
    for (let seed = 0; seed < 200; seed += 1) {
      const theme = THEMES[seed % THEMES.length]!;
      const state = startingState(configFor({ language, theme, level }), seed);
      const { letters, words } = state;
      expect(rudeLine(state), `seed ${seed}`).toBeUndefined();
      expect(letters).toHaveLength(size * size);
      expect(letters.every((letter) => ALPHABETS[language].includes(letter))).toBe(true);
      expect(new Set(words.map((word) => word.text)).size).toBe(wordCount);
      for (const { text, cells } of words) {
        expect(cells.map((cell) => letters[cell]).join('')).toBe(text);
        expect(cells).toEqual(lineBetween(cells[0]!, cells.at(-1)!, size));
        expect(countInGrid(text, letters, size), `${text}, seed ${seed}`).toBe(1);
      }
    }
  });
});

describe('levels', () => {
  it.each([
    ['easy', 10, 8, ['0,1', '1,0']],
    ['medium', 12, 10, ['-1,1', '0,1', '1,0', '1,1']],
    ['hard', 14, 14, ['-1,-1', '-1,0', '-1,1', '0,-1', '0,1', '1,-1', '1,0', '1,1']],
  ] as const)('%s: %i cells per side, %i words, its own directions', (level, size, count, all) => {
    const directions = new Set<string>();
    for (let seed = 0; seed < 50; seed += 1) {
      const state = startingState(configFor({ level }), seed);
      expect(state.size).toBe(size);
      expect(state.words).toHaveLength(count);
      for (const word of state.words) directions.add(directionOf(word, size));
    }
    expect([...directions].sort()).toEqual([...all].sort());
  });
});

describe('words in the grid', () => {
  const states = Array.from({ length: 100 }, (_, seed) =>
    startingState(configFor({ level: 'hard' }), seed),
  );

  it('may cross, but share one letter at most', () => {
    let crossings = 0;
    for (const { words } of states) {
      for (const [i, word] of words.entries()) {
        for (const other of words.slice(i + 1)) {
          const shared = word.cells.filter((cell) => other.cells.includes(cell)).length;
          expect(shared).toBeLessThanOrEqual(1);
          crossings += shared;
        }
      }
    }
    expect(crossings).toBeGreaterThan(0);
  });

  it('are all from the theme', () => {
    const { words } = startingState(configFor({ language: 'tr', theme: 'nature' }), 3);
    const list = configFor({ language: 'tr', theme: 'nature' }).words;
    for (const { text } of words) expect(list).toContain(text.toLocaleLowerCase('tr'));
  });

  it('a word that is part of another word is never in the grid twice', () => {
    // "tar" is in "rat" backwards.
    const words = 'rain rainbow sun sunset rat tar moon cloud river tree lake hill'.split(' ');
    for (let seed = 0; seed < 50; seed += 1) {
      const state = startingState({ ...configFor({ level: 'easy' }), words }, seed);
      for (const { text } of state.words)
        expect(countInGrid(text, state.letters, state.size)).toBe(1);
    }
  });

  it('refuses a list that is too short', () => {
    const words = ['rain', 'rainbow', 'sun'];
    expect(() => startingState({ ...configFor({}), words }, 1)).toThrow(RangeError);
  });
});

describe('rude words', () => {
  /** A 5x5 grid with `row` as its first row. The only hidden word is ASSET. */
  const stateWith = (row: string, cells: number[]) => {
    const letters = [...(row + '.'.repeat(20))];
    const settings = { language: 'en', theme: 'nature', level: 'easy' } as const;
    const words = [{ text: 'ASSET', cells, found: false }];
    return { seed: 1, settings, size: 5, letters, words };
  };

  it('are found in both reading directions', () => {
    expect(rudeLine(stateWith('ASS..', [20, 21, 22, 23, 24]))).toEqual([0, 1, 2]);
    expect(rudeLine(stateWith('..SSA', [20, 21, 22, 23, 24]))).toEqual([4, 3, 2]);
  });

  it('are allowed inside a hidden word', () => {
    expect(rudeLine(stateWith('ASSET', [0, 1, 2, 3, 4]))).toBeUndefined();
  });
});

it('the same seed gives the same grid, another seed another one', () => {
  const config = configFor({});
  expect(startingState(config, 'day-1')).toEqual(startingState(config, 'day-1'));
  expect(startingState(config, 'day-1')).not.toEqual(startingState(config, 'day-2'));
});
