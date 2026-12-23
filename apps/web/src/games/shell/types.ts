/** A link to another game, shown on the end screen. */
export interface GameLink {
  name: string;
  href: string;
}

/** Localised strings every game island needs. Built on the server (games/labels.ts), passed as props. */
export interface GameLabels {
  board: string;
  controls: string;
  newGame: string;
  undo: string;
  hint: string;
  pause: string;
  resume: string;
  paused: string;
  time: string;
  moves: string;
  score: string;
  /** Shown next to the numbers when the game is today's daily challenge. */
  daily: string;
  tableColor: string;
  felt: { red: string; green: string; navy: string };
  won: string;
  playAgain: string;
  /** Heading above the two links on the end screen. */
  tryNext: string;
  /** Other games on the same engine. Empty when this game is the only one of its kind. */
  sameFamily: GameLink[];
  otherFamilies: GameLink[];
  noMoves: string;
}

/** What the engine-specific board view receives from the shell. */
export interface BoardProps<State, Move> {
  state: State;
  /** Try a move: returns false (and changes nothing) when the engine rejects it. */
  play(move: Move): boolean;
  /** The move suggested by the last Hint press (cleared on the next move), if any. */
  hint: Move | null;
  disabled: boolean;
}
