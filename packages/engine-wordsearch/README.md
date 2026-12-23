# @mindorio/engine-wordsearch

Word Search engine: our own word lists in five languages, the grid that hides them, and the rules.
For a walk through the code (Roman Urdu) read [LEARN.md](LEARN.md).

**Status:** ready (`ENGINE_STATUS = 'ready'`).

## Rules for this package

Read [ENGINE_GUIDE.md](../../ENGINE_GUIDE.md) first. In short: pure TypeScript, no DOM/React, deterministic from the seed, no `Math.random`, every rule covered by tests, plus the "simulate N random games" test (`checkEngineContract`).

## Word lists

`src/words/<locale>.json` has 10 themes with 40 words each, in small letters. `"translation": "todo"` marks a list that a
native speaker still has to read. The lists are exported as `@mindorio/engine-wordsearch/words`; use that only on the
server, so that a page gets the words of one language and not of five.

## Layout

| File                  | Purpose                                                          |
| --------------------- | ---------------------------------------------------------------- |
| `src/types.ts`        | Config / state / move types, themes, levels and the engine id    |
| `src/words/`          | The word lists, read by `src/words.ts`                           |
| `src/alphabet.ts`     | The letters of each language, and its capital letters            |
| `src/blockedWords.ts` | Rude words that random letters must not spell                    |
| `src/grid.ts`         | Straight lines in a grid                                         |
| `src/start.ts`        | A new puzzle: pick words, hide them, fill the grid               |
| `src/moves.ts`        | Rules, hint, win and score                                       |
| `src/save.ts`         | Reading and checking a saved game                                |
| `src/engine.ts`       | The engine object (`wordsearchEngine`) implementing `GameEngine` |
| `src/index.ts`        | Public API                                                       |
| `src/*.test.ts`       | Vitest tests (`pnpm --filter @mindorio/engine-wordsearch test`)  |
