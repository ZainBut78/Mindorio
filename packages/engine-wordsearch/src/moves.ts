import { IllegalMoveError } from '@mindorio/core';
import type { HiddenWord, WordSearchMove, WordSearchState } from './types';

const POINTS_PER_WORD = 10;

/** Does the line go over the whole word, from either end? */
function covers({ from, to }: WordSearchMove, { cells }: HiddenWord): boolean {
  const first = cells[0];
  const last = cells.at(-1);
  return (from === first && to === last) || (from === last && to === first);
}

/**
 * The word that this move finds. Every word is in the grid only once, so a line is right when it
 * has the ends of a word that is not found yet.
 */
export const wordFoundBy = (state: WordSearchState, move: WordSearchMove): HiddenWord | undefined =>
  state.words.find((word) => !word.found && covers(move, word));

export const isValidMove = (state: WordSearchState, move: WordSearchMove): boolean =>
  wordFoundBy(state, move) !== undefined;

export function applyMove(state: WordSearchState, move: WordSearchMove): WordSearchState {
  const foundWord = wordFoundBy(state, move);
  if (!foundWord) throw new IllegalMoveError('wordsearch: there is no new word on this line');
  return {
    ...state,
    words: state.words.map((word) => (word === foundWord ? { ...word, found: true } : word)),
  };
}

/** One move for every word that is not found yet. */
export const legalMoves = (state: WordSearchState): WordSearchMove[] =>
  state.words
    .filter((word) => !word.found)
    .map(({ cells }) => ({ kind: 'select', from: cells[0] ?? 0, to: cells.at(-1) ?? 0 }));

/** The next word of the list. The screen shows only its first letter: the cell `from`. */
export const hintMove = (state: WordSearchState): WordSearchMove | null =>
  legalMoves(state)[0] ?? null;

export const isWon = (state: WordSearchState): boolean => state.words.every((word) => word.found);

export const scoreOf = (state: WordSearchState): number =>
  state.words.filter((word) => word.found).length * POINTS_PER_WORD;
