import { lineBetween } from '@mindorio/engine-wordsearch';

/**
 * A finger is rarely on an exact line. This gives the last cell of the straight or diagonal line
 * from `from` that comes closest to `to`.
 */
export function snapToLine(from: number, to: number, size: number): number {
  if (lineBetween(from, to, size)) return to;
  const row = Math.floor(from / size);
  const column = from % size;
  const down = Math.floor(to / size) - row;
  const right = (to % size) - column;
  // The nearest of the 8 directions: a multiple of 45 degrees.
  const angle = Math.round(Math.atan2(down, right) / (Math.PI / 4)) * (Math.PI / 4);
  const stepDown = Math.round(Math.sin(angle));
  const stepRight = Math.round(Math.cos(angle));
  const roomDown = stepDown > 0 ? size - 1 - row : row;
  const roomRight = stepRight > 0 ? size - 1 - column : column;
  const steps = Math.min(
    Math.max(Math.abs(down), Math.abs(right)),
    stepDown === 0 ? size : roomDown,
    stepRight === 0 ? size : roomRight,
  );
  return from + steps * (stepDown * size + stepRight);
}
