import { applyMove } from './moves';
import { startingState } from './start';
import type { TypingConfig, TypingMove, TypingState } from './types';

/** A lesson with exactly this text: no random order, no time limit. */
export const lessonState = (text: string, language: TypingConfig['language'] = 'en'): TypingState =>
  startingState({ language, texts: [text], seconds: null }, 1);

/** A test of one minute that starts with this text. */
export const testState = (text: string): TypingState =>
  startingState({ language: 'en', texts: [text], seconds: 60 }, 1);

/** Types a text, one key every `msPerKey`. "<" is Backspace. */
export function typeText(state: TypingState, keys: string, msPerKey = 100): TypingState {
  let next = state;
  for (const letter of keys) {
    const at = next.startedAt === null ? 5000 : next.now + msPerKey;
    const move: TypingMove =
      letter === '<' ? { kind: 'backspace', at } : { kind: 'letter', letter, at };
    next = applyMove(next, move);
  }
  return next;
}
