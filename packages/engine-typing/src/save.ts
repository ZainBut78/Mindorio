import { isLocale } from '@mindorio/core';
import type { TypingState } from './types';

export const serializeState = (state: TypingState): string => JSON.stringify(state);

/** Reads a stored test. Throws when the text is not a real one, so a broken save is never used. */
export function deserializeState(json: string): TypingState {
  const raw: unknown = JSON.parse(json);
  if (!isTypingState(raw)) throw new TypeError('typing: bad save');
  return raw;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isNumberOrNull = (value: unknown): boolean => value === null || typeof value === 'number';

function isTypingState(value: unknown): value is TypingState {
  if (!isObject(value) || !isLocale(value['language'])) return false;
  if (typeof value['seed'] !== 'number' && typeof value['seed'] !== 'string') return false;
  const { text, typed, wrongKeys } = value;
  if (typeof text !== 'string' || typeof typed !== 'string' || !isObject(wrongKeys)) return false;
  return (
    text !== '' &&
    typed.length <= text.length &&
    isNumberOrNull(value['seconds']) &&
    isNumberOrNull(value['startedAt']) &&
    typeof value['now'] === 'number' &&
    typeof value['rightKeys'] === 'number' &&
    typeof value['finished'] === 'boolean' &&
    Object.values(wrongKeys).every((count) => typeof count === 'number')
  );
}
