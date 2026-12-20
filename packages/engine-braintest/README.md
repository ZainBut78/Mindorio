# @mindorio/engine-braintest

Brain Test engine — IQ-style brain test: item selection, scoring, result bands.

**Status:** empty skeleton (Phase 1). No game logic yet.

## Rules for this package

- Plain TypeScript only: **no React, no Next.js, no DOM**. The UI lives in `apps/web` and talks to the engine through the `GameEngine` contract from `@mindorio/core`.
- Pure and deterministic: use `createRng(seed)` from `@mindorio/core` for all randomness so the same seed gives the same game (and daily challenges work).
- State is serialisable (JSON) so it can be saved to localStorage and unit-tested.

## Layout

| File            | Purpose                                                        |
| --------------- | -------------------------------------------------------------- |
| `src/types.ts`  | Config / state / move types and the engine id                  |
| `src/index.ts`  | Public API                                                     |
| `src/*.test.ts` | Vitest tests (`pnpm --filter @mindorio/engine-braintest test`) |
