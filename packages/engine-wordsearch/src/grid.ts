/** One step in the grid, as [rows down, columns right]. */
export type Step = readonly [number, number];

export const RIGHT: Step = [0, 1];
export const DOWN: Step = [1, 0];
export const DOWN_RIGHT: Step = [1, 1];
export const UP_RIGHT: Step = [-1, 1];

const opposite = ([down, right]: Step): Step => [-down, -right];

const READING_STEPS = [RIGHT, DOWN, DOWN_RIGHT, UP_RIGHT];
export const ALL_STEPS: readonly Step[] = [...READING_STEPS, ...READING_STEPS.map(opposite)];

/** The cells of a straight line, or null when the line leaves the grid. */
export function lineFrom(
  start: number,
  [down, right]: Step,
  length: number,
  size: number,
): number[] | null {
  const startRow = Math.floor(start / size);
  const startColumn = start % size;
  const endRow = startRow + down * (length - 1);
  const endColumn = startColumn + right * (length - 1);
  if (endRow < 0 || endRow >= size || endColumn < 0 || endColumn >= size) return null;
  return Array.from({ length }, (_, i) => start + i * (down * size + right));
}

/** The cells between two cells, or null when they are not on one straight or diagonal line. */
export function lineBetween(from: number, to: number, size: number): number[] | null {
  const down = Math.floor(to / size) - Math.floor(from / size);
  const right = (to % size) - (from % size);
  const isStraight = down === 0 || right === 0 || Math.abs(down) === Math.abs(right);
  if (!isStraight) return null;
  const length = Math.max(Math.abs(down), Math.abs(right)) + 1;
  return lineFrom(from, [Math.sign(down), Math.sign(right)], length, size);
}

/** All lines on which the word can be read in the grid, in all 8 directions. */
export function linesOf(word: string, letters: readonly string[], size: number): number[][] {
  const lines: number[][] = [];
  const first = word.charAt(0);
  // Jumps from one copy of the first letter to the next: most cells never have to be looked at.
  for (let start = letters.indexOf(first); start >= 0; start = letters.indexOf(first, start + 1)) {
    for (const step of ALL_STEPS) {
      const [down, right] = step;
      // Nearly always wrong already, and much faster than making the whole line.
      if (letters[start + down * size + right] !== word[1]) continue;
      const line = lineFrom(start, step, word.length, size);
      if (line?.every((cell, i) => letters[cell] === word[i])) lines.push(line);
    }
  }
  return lines;
}

/** How often the word can be read in the grid. */
export const countInGrid = (word: string, letters: readonly string[], size: number): number =>
  linesOf(word, letters, size).length;
