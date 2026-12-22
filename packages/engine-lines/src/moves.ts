import { IllegalMoveError, createRng } from '@mindorio/core';
import { clearLines, longestRunAfterMove, moveBall, NEXT_COUNT, reachableCells } from './board';
import { drawColours, placeBalls } from './random';
import { type LinesMove, type LinesState } from './types';

/** Points for each ball removed from the board. */
export const POINTS_PER_BALL = 1;

/** A move is valid when the ball exists and the target is reachable through empty cells. */
export function isValidMove(state: LinesState, move: LinesMove): boolean {
  if (move.kind !== 'move') return false;
  if (typeof state.board[move.from] !== 'number') return false;
  return reachableCells(state.board, move.from).includes(move.to);
}

/** The next state after a valid move. Throws IllegalMoveError for an invalid move. */
export function applyMove(state: LinesState, move: LinesMove): LinesState {
  if (!isValidMove(state, move)) throw new IllegalMoveError('lines: that ball cannot move there');
  const moved = moveBall(state.board, move.from, move.to);
  const cleared = clearLines(moved);
  const score = state.score + cleared.removed * POINTS_PER_BALL;
  // A move that makes a line gives points and no new balls, unless it empties the board.
  const boardIsEmpty = cleared.board.every((cell) => cell === null);
  if (cleared.removed > 0 && !boardIsEmpty) {
    return { ...state, turn: state.turn + 1, board: cleared.board, score };
  }
  return spawnAfterMove({ ...state, score }, cleared.board);
}

/** Puts the 3 "next" balls on the board, clears any line they make, and picks the next 3 colours. */
function spawnAfterMove(
  state: LinesState,
  board: readonly LinesState['board'][number][],
): LinesState {
  // Seed + turn: every turn gets its own random choices, and the same game always repeats.
  const rng = createRng(`${state.seed}|${state.turn}`);
  const withBalls = placeBalls(board, state.next, rng);
  const cleared = clearLines(withBalls);
  return {
    ...state,
    turn: state.turn + 1,
    board: cleared.board,
    next: drawColours(rng, NEXT_COUNT),
    score: state.score + cleared.removed * POINTS_PER_BALL,
  };
}

/** Every valid move in this state. Empty when no ball can move (for example, a full board). */
export function legalMoves(state: LinesState): LinesMove[] {
  const moves: LinesMove[] = [];
  state.board.forEach((cell, from) => {
    if (typeof cell !== 'number') return;
    for (const to of reachableCells(state.board, from)) moves.push({ kind: 'move', from, to });
  });
  return moves;
}

/** The legal move that makes the longest same-colour run. The first one wins a tie. Null when none. */
export function hintMove(state: LinesState): LinesMove | null {
  let best: LinesMove | null = null;
  let bestRun = 0;
  for (const move of legalMoves(state)) {
    const run = longestRunAfterMove(state.board, move.from, move.to);
    if (best === null || run > bestRun) {
      best = move;
      bestRun = run;
    }
  }
  return best;
}
