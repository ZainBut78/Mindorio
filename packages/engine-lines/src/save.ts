import { CELL_COUNT, COLOUR_COUNT, NEXT_COUNT } from './board';
import { type Cell, type LinesState } from './types';

export function serializeState(state: LinesState): string {
  return JSON.stringify(state);
}

/** Reads a saved game. Throws when the text is not a valid Lines game, so a broken save is never used. */
export function deserializeState(json: string): LinesState {
  const raw: unknown = JSON.parse(json);
  if (!isLinesState(raw)) throw new TypeError('lines: bad save');
  return raw;
}

function isWholeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isColour(value: unknown): value is number {
  return isWholeNumber(value) && value < COLOUR_COUNT;
}

function isCell(value: unknown): value is Cell {
  return value === null || isColour(value);
}

function isLinesState(value: unknown): value is LinesState {
  if (typeof value !== 'object' || value === null) return false;
  const saved = value as Record<string, unknown>;
  const board = saved['board'];
  const next = saved['next'];
  if (typeof saved['seed'] !== 'number' && typeof saved['seed'] !== 'string') return false;
  if (!isWholeNumber(saved['turn']) || !isWholeNumber(saved['score'])) return false;
  if (!Array.isArray(board) || board.length !== CELL_COUNT || !board.every(isCell)) return false;
  return Array.isArray(next) && next.length === NEXT_COUNT && next.every(isColour);
}
