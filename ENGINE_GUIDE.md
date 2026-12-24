# Engine guide (1 page)

Every game is an **engine** (pure logic, `packages/engine-<id>`) plus an **island** (UI, `apps/web/src/games/<game>/`).
This page is the contract for the engine half. The interface is in
[`packages/core/src/types.ts`](packages/core/src/types.ts) (`GameEngine<Config, State, Move>`).

## The rules

1. **Pure TypeScript.** No DOM, no React/Next, no `window`/`document`/`localStorage`, no network, no clock
   (`Date`, `performance.now`). ESLint fails the build if you try (`pnpm lint`).
2. **Deterministic from the seed.** `create(config, seed)` must give the identical game every time. Randomness only
   through `createRng(seed)` from `@mindorio/core` (`int / float / pick / shuffle / fork`). **Never `Math.random`**
   (lint error). Daily challenges rely on this: same puzzle for everyone per date per game (`dailyChallenge(gameId)`).
3. **Immutable and pure.** `apply(state, move)` returns a **new** state and never touches the old one; it throws
   `IllegalMoveError` when `isValidMove` is false. States, moves and configs are JSON-safe (no `Map`, `Set`, `Date`,
   functions, class instances) because they go to `localStorage` and the route registry.
4. **Whole interface.** Required: `create`, `apply`, `isValidMove`, `isWon`, `score`, `serialize`, `deserialize`.
   Optional: `isLost` (games that can dead-end), `hint` (must return a _valid_ move or `null`), and
   `legalMoves` (**implement it**: it drives the random-game simulation and makes `hint` easy).
   `deserialize` must throw on corrupt input, never return garbage.
5. **100% of the rules are covered by tests.** One test per rule (legal and illegal case), plus edge cases
   (empty stock, last card, ties, undo of every move kind). List the rules in the package README and
   keep that list and the tests in sync: a reviewer must be able to tick every rule off against a test name.
6. **Simulate N random games.** Every engine's test file calls the shared harness:

   ```ts
   import { checkEngineContract } from '@mindorio/core/testing';

   it('honours the GameEngine contract', () => {
     const { violations, report } = checkEngineContract({
       engine: sudokuEngine,
       config: { variant: 'classic', difficulty: 'hard' },
       games: 200, // N random games from seeds 0..N-1, random legal moves
       invalidMove: { kind: 'place', cell: -1, value: 0 },
     });
     expect(violations).toEqual([]); // determinism, immutability (deep-frozen), round-trip, hints, no infinite games
     expect(report.won + report.lost + report.stuck).toBe(200);
   });
   ```

   Add game-specific invariants on top (every dealt deck has 52 unique cards, every generated sudoku has exactly one
   solution, a solver beats `N` generated puzzles, …).

## Files in a package

`src/types.ts` (Config / State / Move) · `src/engine.ts` (the engine object, e.g. `sudokuEngine`) ·
`src/index.ts` (public API, also exports `DEFAULT_CONFIG`) · `src/*.test.ts` · `README.md` (rules, config options, what is done).
Set `ENGINE_STATUS = 'ready'` in `engine.ts` when the engine plays a full game.

## From engine to page

1. `content/routes.json`: give the page an `engine: { id, config }` (the same engine serves many keyword pages with different config).
2. `apps/web/src/games/<game>/<Game>Island.tsx` (`'use client'`): `useGameSession({ engine, config, gameId })` +
   `<GameFrame>` (toolbar, timer, undo, moves, score, table colour) around your board view. Copy
   `games/lines/LinesIsland.tsx`, the shortest island, as a start.
3. Register it in `apps/web/src/games/islands.tsx` (its own download) and `apps/web/src/games/index.tsx`. SEO text, FAQ and JSON-LD stay server-rendered around the island.
4. Strings: add keys to `apps/web/messages/*.json` and pass them in as props (islands never load message files).

## Definition of done for an engine PR

`pnpm test` green · all rules tested · contract harness green · README updated · no new dependency unless approved
(allowed: pure-rand, zustand, interactjs, motion, sudoku-core, satori).
