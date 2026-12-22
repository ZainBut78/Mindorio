# @mindorio/engine-sudoku

Sudoku engine: classic and killer sudoku. Puzzles are made and checked by scripts and stored in `puzzles/`;
the browser never generates or solves one. For a walk through the code (Roman Urdu) read [LEARN.md](LEARN.md).

**Status:** ready (`ENGINE_STATUS = 'ready'`).

## Rules for this package

Read [ENGINE_GUIDE.md](../../ENGINE_GUIDE.md) first. In short: pure TypeScript, no DOM/React, deterministic from the seed, no `Math.random`, every rule covered by tests, plus the "simulate N random games" test (`checkEngineContract`).

## Layout

| File            | Purpose                                                      |
| --------------- | ------------------------------------------------------------ |
| `src/types.ts`  | Config / state / move types and the engine id                |
| `src/engine.ts` | The engine object (`sudokuEngine`) implementing `GameEngine` |
| `src/index.ts`  | Public API                                                   |
| `src/*.test.ts` | Vitest tests (`pnpm --filter @mindorio/engine-sudoku test`)  |
