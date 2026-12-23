import { createRng, type Seed } from '@mindorio/core';
import type { TypingConfig, TypingState } from './types';

/** A new test with its texts in a random order, or a lesson with exactly its own text. */
export function startingState(config: TypingConfig, seed: Seed): TypingState {
  const { language, texts, seconds } = config;
  if (texts.length === 0) throw new RangeError('typing: there is no text to type');
  const isTest = seconds !== null;
  const text = isTest ? `${createRng(seed).shuffle(texts).join(' ')} ` : texts.join(' ');
  return {
    seed,
    language,
    seconds,
    text: text.normalize('NFC'),
    typed: '',
    startedAt: null,
    now: 0,
    rightKeys: 0,
    wrongKeys: {},
    finished: false,
  };
}
