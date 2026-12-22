import { IllegalMoveError } from '@mindorio/core';
import { cageOf } from './cages';
import { CELL_COUNT, DIGITS, isCellIndex, isDigit, noteBit, peersOf, withValue } from './grid';
import { isLost, isWon } from './status';
import { type SudokuMove, type SudokuState } from './types';

/** A move is allowed while the game runs, the cell is not a clue, and the move changes something. */
export function isValidMove(state: SudokuState, move: SudokuMove): boolean {
  if (isWon(state) || isLost(state)) return false;
  if (!isCellIndex(move.cell) || state.givens[move.cell] !== null) return false;
  if (move.kind === 'erase')
    return state.digits[move.cell] !== null || state.notes[move.cell] !== 0;
  if (!isDigit(move.digit)) return false;
  if (move.kind === 'note') return state.digits[move.cell] === null;
  return state.digits[move.cell] !== move.digit;
}

/** The next state after a valid move. Throws IllegalMoveError for an invalid move. */
export function applyMove(state: SudokuState, move: SudokuMove): SudokuState {
  if (!isValidMove(state, move)) throw new IllegalMoveError('sudoku: that move is not allowed');
  if (move.kind === 'note') return toggleNote(state, move.cell, move.digit);
  if (move.kind === 'erase') return eraseCell(state, move.cell);
  return placeDigit(state, move.cell, move.digit);
}

function placeDigit(state: SudokuState, cell: number, digit: number): SudokuState {
  // A placed digit takes its pencil mark away from its row, column, box and cage.
  const notes = state.notes.slice();
  notes[cell] = 0;
  const cageCells = cageOf(state, cell)?.cells ?? [];
  for (const other of [...peersOf(cell), ...cageCells])
    notes[other] = (notes[other] ?? 0) & ~noteBit(digit);
  const wrong = state.solution[cell] !== digit;
  return {
    ...state,
    digits: withValue(state.digits, cell, digit),
    notes,
    mistakes: state.mistakes + (wrong ? 1 : 0),
  };
}

function eraseCell(state: SudokuState, cell: number): SudokuState {
  return {
    ...state,
    digits: withValue(state.digits, cell, null),
    notes: withValue(state.notes, cell, 0),
  };
}

function toggleNote(state: SudokuState, cell: number, digit: number): SudokuState {
  const mask = state.notes[cell] ?? 0;
  return { ...state, notes: withValue(state.notes, cell, mask ^ noteBit(digit)) };
}

/** Every placement that changes the board: each empty or wrong cell with each digit. */
export function legalMoves(state: SudokuState): SudokuMove[] {
  const moves: SudokuMove[] = [];
  for (let cell = 0; cell < CELL_COUNT; cell += 1) {
    for (const digit of DIGITS) {
      const move: SudokuMove = { kind: 'place', cell, digit };
      if (isValidMove(state, move)) moves.push(move);
    }
  }
  return moves;
}

/**
 * The correct digit for the selected cell when it is empty or wrong, otherwise for the first such
 * cell. Null when every cell is right.
 */
export function hintMove(state: SudokuState, selected: number | null = null): SudokuMove | null {
  if (isLost(state)) return null;
  const isOpen = (cell: number): boolean => state.digits[cell] !== state.solution[cell];
  const firstOpen = state.solution.findIndex((_, cell) => isOpen(cell));
  const cell = selected !== null && isOpen(selected) ? selected : firstOpen;
  const digit = state.solution[cell];
  if (digit === undefined) return null;
  return { kind: 'place', cell, digit };
}
