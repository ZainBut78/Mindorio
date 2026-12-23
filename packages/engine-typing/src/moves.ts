import { IllegalMoveError } from '@mindorio/core';
import type { TypingMove, TypingState } from './types';

/** When fewer letters than this are left in a test, more text is added. */
const LETTERS_AHEAD = 1000;

/** Phones write curly quotes by themselves. In our texts they are always straight. */
const STRAIGHT_QUOTES: Record<string, string> = { '’': "'", '‘': "'", '“': '"', '”': '"' };

/** One letter in the form of our texts: "e" and a loose accent become the one letter "é". */
function cleanLetter(letter: string): string {
  const normal = letter.normalize('NFC');
  return STRAIGHT_QUOTES[normal] ?? normal;
}

const isOneLetter = (letter: string): boolean => [...letter.normalize('NFC')].length === 1;

export function isValidMove(state: TypingState, move: TypingMove): boolean {
  if (state.finished || !Number.isFinite(move.at)) return false;
  if (state.startedAt !== null && move.at < state.now) return false;
  if (move.kind === 'letter') return isOneLetter(move.letter);
  if (move.kind === 'backspace') return state.typed.length > 0;
  return state.startedAt !== null;
}

/** Milliseconds since the first key, but never more than the length of the test. */
export function elapsedMs({ startedAt, now, seconds }: TypingState): number {
  if (startedAt === null) return 0;
  const elapsed = now - startedAt;
  return seconds === null ? elapsed : Math.min(elapsed, seconds * 1000);
}

const isTimeUp = (state: TypingState): boolean =>
  state.seconds !== null && elapsedMs(state) >= state.seconds * 1000;

/** The name of a key: "I" and "ı" are one key in Turkish, "I" and "i" in the other languages. */
const keyOf = (letter: string, language: string): string => letter.toLocaleLowerCase(language);

function typeLetter(state: TypingState, letter: string): TypingState {
  const expected = state.text.charAt(state.typed.length);
  const typed = state.typed + letter;
  const isRight = letter === expected;
  const key = keyOf(expected, state.language);
  const isTest = state.seconds !== null;
  // The same texts once more. Nobody reaches this in 5 minutes, but the test never runs dry.
  const needsMoreText = isTest && state.text.length - typed.length < LETTERS_AHEAD;
  return {
    ...state,
    typed,
    text: needsMoreText ? state.text + state.text : state.text,
    rightKeys: state.rightKeys + (isRight ? 1 : 0),
    wrongKeys: isRight
      ? state.wrongKeys
      : { ...state.wrongKeys, [key]: (state.wrongKeys[key] ?? 0) + 1 },
    finished: !isTest && typed.length === state.text.length,
  };
}

export function applyMove(state: TypingState, move: TypingMove): TypingState {
  if (!isValidMove(state, move)) throw new IllegalMoveError(`typing: cannot do ${move.kind} now`);
  const next = { ...state, startedAt: state.startedAt ?? move.at, now: move.at };
  // A key that comes after the end does not count any more.
  if (isTimeUp(next)) return { ...next, finished: true };
  if (move.kind === 'letter') return typeLetter(next, cleanLetter(move.letter));
  if (move.kind === 'backspace') return { ...next, typed: next.typed.slice(0, -1) };
  return next;
}

/** Some possible moves, each one second later: the right key, a wrong key and Backspace. */
export function legalMoves(state: TypingState): TypingMove[] {
  const at = state.now + 1000;
  const expected = state.text.charAt(state.typed.length);
  const moves: TypingMove[] = [
    { kind: 'letter', letter: expected, at },
    { kind: 'letter', letter: expected === 'x' ? 'y' : 'x', at },
    { kind: 'backspace', at },
  ];
  return moves.filter((move) => isValidMove(state, move));
}
