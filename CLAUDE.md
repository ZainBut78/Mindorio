# Mindorio: rules for Claude Code

Free multilingual classic mind games site. Read this file first, then [ENGINE_GUIDE.md](ENGINE_GUIDE.md) and
[CONTRIBUTING.md](CONTRIBUTING.md). The owner (Zain) is learning TypeScript from this project: write code a beginner can read.

## 1. Simple code

- Write only the code the task needs. No "maybe useful later" options, helpers, layers or config.
- If 3 clear lines do the job, do not write 10. Do not squeeze 3 lines into 1 clever line either: clear beats short.
- Before writing a function, search the repo. If `@mindorio/core` or `@mindorio/ui` already has it, use it.
- One function does one job. Aim for under 30 lines; split when it is hard to follow, not to hit a number.
- Plain functions and plain objects. No classes, no advanced generic types, no design-pattern names.
- Full words for names: `emptyCells`, `canMoveCard`. Not `ec`, `chk`, `tmp2`.
- Return early instead of nesting `if` inside `if`.
- Comments say **why**, in one short line of simple English. Do not comment what the code already says.
- Same logic in two places: move it to one function. Similar-looking but different rules: leave them separate.
- Never cut these to save lines: game rules, tests, accessibility, SEO text, error handling for saved games.

## 2. One session, no overlap

One Claude Code session does all the work, one engine at a time, on `main`. This replaces the branch and pull request rules
in CONTRIBUTING.md until the site is live.

- Finish one engine (rules, tests, screen, pages) before starting the next.
  Order: lines, sudoku, solitaire, wordsearch, typing, quiz, braintest.
- Game rules live only in `packages/engine-<id>`. The screen lives only in `apps/web/src/games/<game>/`.
- Shared files (`content/routes.json`, `content/texts/*`, `apps/web/messages/*`, `apps/web/src/games/index.tsx`):
  add new entries only. Never reorder or reformat the rest.
- Change `packages/core` or `packages/ui` only when a game truly needs it, and tell Zain why.
- While working run only the engine's own tests: `pnpm --filter @mindorio/engine-<id> test`.
  Run the full `pnpm test` once, when the engine is finished.

## 3. How to build an engine

Go in this order, with one commit per step:

1. `types.ts`: what the game looks like as data (Config, State, Move)
2. `create`: set up a new game from a seed
3. `isValidMove` and `apply`: the rules
4. `isWon`, `isLost`, `score`
5. `legalMoves`, `hint`
6. `serialize`, `deserialize`
7. The screen (island) in `apps/web/src/games/<game>/`
8. Pages in `content/routes.json` and their text

Write the tests for each step inside that step, not at the end.

## 4. Teach while building

- After each step, tell Zain in 3 to 6 lines of **simple Roman Urdu** what was built, why, and which file to open.
- Keep `packages/engine-<id>/LEARN.md` in Roman Urdu, for a beginner: what the game's data looks like, how one move travels
  through the code, what each file does, and 3 small exercises. Use short real snippets from the code. Update it with the code.
- Code, names and code comments stay in English.

## 5. Finish

Report: what works, what does not, which tests ran and their result, and which files changed. Never say something is tested
if it was not run. Do not push or merge unless Zain asks.
