# @mindorio/engine-typing

Typing engine: our own texts and common words in five languages, the rules of a typing test, its results, the keyboard
layouts and the ten finger lessons. For a walk through the code (Roman Urdu) read [LEARN.md](LEARN.md).

**Status:** ready (`ENGINE_STATUS = 'ready'`).

## Rules for this package

Read [ENGINE_GUIDE.md](../../ENGINE_GUIDE.md) first. In short: pure TypeScript, no DOM/React, deterministic from the seed, no `Math.random`, every rule covered by tests, plus the "simulate N random games" test (`checkEngineContract`).

The engine has no clock. The screen sends the time with each move (`at`, in milliseconds).

## Texts

`src/texts/<locale>.json` has 30 texts of 60 to 100 words and 200 common words. We wrote them ourselves.
`"translation": "todo"` marks a file that a native speaker still has to read. They are exported as
`@mindorio/engine-typing/texts`; use that only on the server, so that a page gets the texts of one language and not of five.

## Layout

| File               | Purpose                                                       |
| ------------------ | ------------------------------------------------------------- |
| `src/types.ts`     | Config / state / move types, test durations and the engine id |
| `src/texts/`       | Texts and common words, read by `src/texts.ts`                |
| `src/start.ts`     | A new test (random order) or a lesson (its own text)          |
| `src/moves.ts`     | Rules: letters, Backspace and the end of the time             |
| `src/results.ts`   | WPM, accuracy, mistakes and weak keys                         |
| `src/keyboards.ts` | Keyboard layouts, and which key and finger write a letter     |
| `src/lessons.ts`   | Ten finger lessons for Turkish Q and Turkish F                |
| `src/save.ts`      | Reading and checking a stored test                            |
| `src/engine.ts`    | The engine object (`typingEngine`) implementing `GameEngine`  |
| `src/index.ts`     | Public API                                                    |
| `src/fixtures.ts`  | Small helpers for the tests                                   |
| `src/*.test.ts`    | Vitest tests (`pnpm --filter @mindorio/engine-typing test`)   |
