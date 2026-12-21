# @mindorio/engine-wordsearch

Word Search engine — Word-search grid generation and word detection.

**Status:** skeleton — implements the `GameEngine` contract with no rules yet (`ENGINE_STATUS = 'skeleton'`).

## Rules for this package

Read [ENGINE_GUIDE.md](../../ENGINE_GUIDE.md) first. In short: pure TypeScript, no DOM/React, deterministic from the seed, no `Math.random`, every rule covered by tests, plus the "simulate N random games" test (`checkEngineContract`).

## Layout

| File            | Purpose                                                          |
| --------------- | ---------------------------------------------------------------- |
| `src/types.ts`  | Config / state / move types and the engine id                    |
| `src/engine.ts` | The engine object (`wordsearchEngine`) implementing `GameEngine` |
| `src/index.ts`  | Public API                                                       |
| `src/*.test.ts` | Vitest tests (`pnpm --filter @mindorio/engine-wordsearch test`)  |
