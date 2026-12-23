import { isLocale } from '@mindorio/core';
import { LEVEL_RULES } from './start';
import {
  LEVELS,
  THEMES,
  type HiddenWord,
  type WordSearchSettings,
  type WordSearchState,
} from './types';

export const serializeState = (state: WordSearchState): string => JSON.stringify(state);

/** Reads a saved game. Throws when the text is not a real word search, so a broken save is never used. */
export function deserializeState(json: string): WordSearchState {
  const raw: unknown = JSON.parse(json);
  if (!isWordSearchState(raw)) throw new TypeError('wordsearch: bad save');
  return raw;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isOneOf = (list: readonly string[], value: unknown): boolean =>
  typeof value === 'string' && list.includes(value);

const isSettings = (value: unknown): value is WordSearchSettings =>
  isObject(value) &&
  isLocale(value['language']) &&
  isOneOf(THEMES, value['theme']) &&
  isOneOf(LEVELS, value['level']);

/** A word is right when its cells spell it in this grid. */
function isHiddenWord(value: unknown, letters: readonly unknown[]): value is HiddenWord {
  if (!isObject(value) || typeof value['found'] !== 'boolean') return false;
  const { text, cells } = value;
  if (typeof text !== 'string' || text === '' || !Array.isArray(cells)) return false;
  return cells.length === text.length && cells.every((cell, i) => letters[cell] === text[i]);
}

function isWordSearchState(value: unknown): value is WordSearchState {
  if (!isObject(value) || !isSettings(value['settings'])) return false;
  if (typeof value['seed'] !== 'number' && typeof value['seed'] !== 'string') return false;
  const { size, wordCount } = LEVEL_RULES[value['settings'].level];
  const { letters, words } = value;
  if (value['size'] !== size || !Array.isArray(letters) || !Array.isArray(words)) return false;
  if (letters.length !== size * size || words.length !== wordCount) return false;
  return (
    letters.every((letter) => typeof letter === 'string' && letter.length === 1) &&
    words.every((word) => isHiddenWord(word, letters))
  );
}
