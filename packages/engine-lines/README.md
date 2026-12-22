# @mindorio/engine-lines

Lines (Color Lines): 9×9 board, 7 colours, move a ball along empty cells, make lines of 5, score. Endless: the game ends when the board is full.

**Status:** ready — every rule is written and tested (see [LEARN.md](LEARN.md) for a Roman Urdu walk-through).

## Rules

- A ball moves up, down, left or right through empty cells only (BFS).
- 5 or more of one colour in a row, column or diagonal are removed; each ball scores 1 point.
- A move that removes a line adds no balls. Any other move adds the 3 "next" balls, and a line they complete is removed too.
- `isWon` is always false. `isLost` is true when the board is full.

## Layout

| File                            | Purpose                                                    |
| ------------------------------- | ---------------------------------------------------------- |
| `src/types.ts`                  | Config, state, move types and the engine id                |
| `src/board.ts`                  | Board helpers: cells, neighbours, BFS, line check          |
| `src/moves.ts`                  | Move rules: valid moves, apply, legal moves, hint          |
| `src/start.ts`, `src/random.ts` | Starting board and random balls                            |
| `src/save.ts`                   | Serialize and deserialize with checks                      |
| `src/engine.ts`                 | The `linesEngine` object (GameEngine)                      |
| `src/*.test.ts`                 | Vitest tests (`pnpm --filter @mindorio/engine-lines test`) |
