/** Accents that some keyboards show for a moment, until the letter below them is typed. */
const WAITING_ACCENT = /[´`^~¨]$/;

export interface InputChange {
  /** How many letters disappeared at the end. */
  readonly removed: number;
  readonly added: string;
}

/**
 * What the player did, from the value of the field before and after. Phone keyboards do not send
 * usable key events, and accent keys send two for one letter, but the value is always right.
 */
export function readInput(before: string, after: string): InputChange {
  let same = 0;
  while (same < before.length && before[same] === after[same]) same += 1;
  return { removed: before.length - same, added: after.slice(same) };
}

/** The value without an accent that still waits for its letter. */
export const withoutWaitingAccent = (value: string): string => value.replace(WAITING_ACCENT, '');
