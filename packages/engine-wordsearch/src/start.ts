import { createRng, type Rng, type Seed } from '@mindorio/core';
import { ALPHABETS, toCapitals } from './alphabet';
import { blockedWords } from './blockedWords';
import {
  ALL_STEPS,
  countInGrid,
  DOWN,
  DOWN_RIGHT,
  lineFrom,
  linesOf,
  RIGHT,
  UP_RIGHT,
  type Step,
} from './grid';
import type { HiddenWord, Level, WordSearchConfig, WordSearchState } from './types';

interface LevelRules {
  readonly size: number;
  readonly wordCount: number;
  readonly steps: readonly Step[];
}

export const LEVEL_RULES: Record<Level, LevelRules> = {
  easy: { size: 10, wordCount: 8, steps: [RIGHT, DOWN] },
  medium: { size: 12, wordCount: 10, steps: [RIGHT, DOWN, DOWN_RIGHT, UP_RIGHT] },
  hard: { size: 14, wordCount: 14, steps: ALL_STEPS },
};

const reversed = (text: string): string => [...text].reverse().join('');

/** Can one word be read inside the other? "RAIN" is in "RAINBOW", so both together never work. */
function overlap(first: string, second: string): boolean {
  const [short, long] = first.length < second.length ? [first, second] : [second, first];
  return long.includes(short) || long.includes(reversed(short));
}

/** Random words of the theme in capital letters, long words first: they have the fewest places. */
function pickWords({ words, language, level }: WordSearchConfig, random: Rng): string[] {
  const { wordCount } = LEVEL_RULES[level];
  const picked: string[] = [];
  for (const word of random.shuffle(words)) {
    const text = toCapitals(word, language);
    if (picked.some((other) => overlap(text, other))) continue;
    picked.push(text);
    if (picked.length === wordCount) return picked.sort((a, b) => b.length - a.length);
  }
  throw new RangeError(`wordsearch: the list has fewer than ${wordCount} usable words`);
}

/** May the word lie on this line? Words may cross on one letter, but never lie on each other. */
function fits(text: string, line: readonly number[], hidden: readonly HiddenWord[]): boolean {
  return hidden.every((other) => {
    const shared = line.filter((cell) => other.cells.includes(cell));
    if (shared.length > 1) return false;
    return shared.every(
      (cell) => text[line.indexOf(cell)] === other.text[other.cells.indexOf(cell)],
    );
  });
}

/** Puts all words in an empty grid, or gives null when one of them finds no place. */
function hideWords(
  texts: readonly string[],
  { size, steps }: LevelRules,
  random: Rng,
): HiddenWord[] | null {
  const hidden: HiddenWord[] = [];
  const places = Array.from({ length: size * size }, (_, start) => start).flatMap((start) =>
    steps.map((step) => ({ start, step })),
  );
  for (const text of texts) {
    // The places are in random order, so the first one that fits is a random one.
    let cells: number[] | null = null;
    for (const { start, step } of random.shuffle(places)) {
      const line = lineFrom(start, step, text.length, size);
      if (!line || !fits(text, line, hidden)) continue;
      cells = line;
      break;
    }
    if (!cells) return null;
    hidden.push({ text, cells, found: false });
  }
  return hidden;
}

/** The letters of the words, and random letters in all other cells. */
function fillGrid(
  hidden: readonly HiddenWord[],
  size: number,
  alphabet: string,
  random: Rng,
): string[] {
  const letters = Array.from({ length: size * size }, () => random.pick([...alphabet]));
  for (const { text, cells } of hidden) {
    cells.forEach((cell, i) => {
      letters[cell] = text.charAt(i);
    });
  }
  return letters;
}

/** The cells of a rude word in the grid. Inside a hidden word it is fine: "ass" is in "grass". */
export function rudeLine({
  settings,
  letters,
  size,
  words,
}: WordSearchState): number[] | undefined {
  const isInHiddenWord = (line: number[]): boolean =>
    words.some((word) => line.every((cell) => word.cells.includes(cell)));
  for (const blocked of blockedWords(settings.language)) {
    const rude = linesOf(blocked, letters, size).find((line) => !isInHiddenWord(line));
    if (rude) return rude;
  }
  return undefined;
}

/** Changes random letters until no rude word is left. Null when only hidden words spell one. */
function withoutRudeWords(state: WordSearchState, random: Rng): WordSearchState | null {
  const letters = [...state.letters];
  const alphabet = [...ALPHABETS[state.settings.language]];
  const isRandomLetter = (cell: number): boolean =>
    !state.words.some((word) => word.cells.includes(cell));
  let line = rudeLine(state);
  while (line) {
    const cell = line.find(isRandomLetter);
    if (cell === undefined) return null;
    letters[cell] = random.pick(alphabet);
    line = rudeLine({ ...state, letters });
  }
  return { ...state, letters };
}

/** One try. Null when a word finds no place, or can be read in the grid more than once. */
function tryGrid(config: WordSearchConfig, seed: Seed, random: Rng): WordSearchState | null {
  const { language, theme, level } = config;
  const rules = LEVEL_RULES[level];
  const size = rules.size;
  const words = hideWords(pickWords(config, random), rules, random);
  if (!words) return null;
  const letters = fillGrid(words, size, ALPHABETS[language], random);
  const settings = { language, theme, level };
  const state = withoutRudeWords({ seed, settings, size, letters, words }, random);
  if (!state || words.some(({ text }) => countInGrid(text, state.letters, size) !== 1)) return null;
  return state;
}

/** A new puzzle. The same config and seed always give the same grid. */
export function startingState(config: WordSearchConfig, seed: Seed): WordSearchState {
  const random = createRng(seed);
  let state = tryGrid(config, seed, random);
  while (!state) state = tryGrid(config, seed, random);
  return state;
}
