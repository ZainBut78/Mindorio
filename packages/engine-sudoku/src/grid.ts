export const SIZE = 9;
export const CELL_COUNT = 81;
export const DIGITS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const ALL_CELLS: readonly number[] = Array.from({ length: CELL_COUNT }, (_, cell) => cell);

export const rowOf = (cell: number): number => Math.floor(cell / SIZE);
export const columnOf = (cell: number): number => cell % SIZE;

/** Which 3×3 box (0–8, left to right, top to bottom) a cell is in. */
export const boxOf = (cell: number): number =>
  Math.floor(rowOf(cell) / 3) * 3 + Math.floor(columnOf(cell) / 3);

export const isCellIndex = (value: number): boolean =>
  Number.isInteger(value) && value >= 0 && value < CELL_COUNT;

export const isDigit = (value: number): boolean =>
  Number.isInteger(value) && value >= 1 && value <= 9;

/** The bit that stands for a digit in a notes mask. */
export const noteBit = (digit: number): number => 1 << (digit - 1);

/** The 20 other cells that share a row, column or box with `cell`. */
export function peersOf(cell: number): number[] {
  const peers: number[] = [];
  for (let other = 0; other < CELL_COUNT; other += 1) {
    if (other === cell) continue;
    const sharesLine =
      rowOf(other) === rowOf(cell) ||
      columnOf(other) === columnOf(cell) ||
      boxOf(other) === boxOf(cell);
    if (sharesLine) peers.push(other);
  }
  return peers;
}

/** A copy of `list` with `value` at `index`. The list itself is not changed. */
export function withValue<T>(list: readonly T[], index: number, value: T): T[] {
  const copy = list.slice();
  copy[index] = value;
  return copy;
}
