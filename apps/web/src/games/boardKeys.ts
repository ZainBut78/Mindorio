/** Arrow keys as row and column steps, shared by the grid games. */
const ARROW_STEPS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/** The row and column step for an arrow key, or null for any other key. */
export function arrowStep(key: string): [number, number] | null {
  return ARROW_STEPS[key] ?? null;
}

/** The cell after one step from `cell`, staying on a square board of `size` cells per side. */
export function moveCursor(cell: number, dRow: number, dColumn: number, size: number): number {
  const last = size - 1;
  const row = Math.min(last, Math.max(0, Math.floor(cell / size) + dRow));
  const column = Math.min(last, Math.max(0, (cell % size) + dColumn));
  return row * size + column;
}
