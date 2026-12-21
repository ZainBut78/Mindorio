# Contributing to Mindorio

## Branches

- **`main` is always deployable.** Nobody pushes to it directly. Cloudflare Pages builds `main` to production.
- Each developer works on **one long-lived feature branch** for their area, cut from `main`:

  | Branch                   | Area                               | Packages / folders                                                                         |
  | ------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------ |
  | `feat/solitaire`         | Klondike, Spider, FreeCell …       | `packages/engine-solitaire`, `apps/web/src/games/klondike` (+ new `games/<name>`)          |
  | `feat/sudoku-lines`      | Sudoku (classic, killer) and Lines | `packages/engine-sudoku`, `packages/engine-lines`, `apps/web/src/games/{sudoku,lines}`     |
  | `feat/wordsearch-typing` | Word search and typing games       | `packages/engine-wordsearch`, `packages/engine-typing`, `apps/web/src/games/…`             |
  | `feat/quiz-brain`        | Quiz & riddles, Brain Test         | `packages/engine-quiz`, `packages/engine-braintest`, `apps/web/src/games/…`, `workers/api` |

- Shorter-lived sub-branches (`feat/solitaire-spider`) are fine; merge them into your area branch or straight to `main`.
- Rebase or merge `main` into your branch often (at least daily) to avoid big conflicts.

## Merging

1. Open a **pull request** into `main`. No direct pushes, no force-push to `main`.
2. Merge only when **`pnpm test` passes** locally **and** the **CI check is green** (see below).
3. Squash-merge with a clear title. Delete the branch afterwards (or keep the area branch and rebase).

## Staying out of each other's way

- Touch only your area's packages and `apps/web/src/games/<your-game>/`.
- **Shared files** (`packages/core`, `packages/ui`, `content/routes.json`, `apps/web/messages/*.json`, `apps/web/src/games/index.tsx`)
  are edited in **small, separate PRs** that merge fast. Add your own keys/branches, never reformat or reorder others'.
- A new keyword page = a new entry in `content/routes.json` (with `engine`) + its English text in `content/texts/en.json`.
- New dependency? Only the approved list (pure-rand, zustand, interactjs, motion, sudoku-core, satori) without asking first.

## Before you push

```powershell
pnpm install
pnpm test        # typecheck + lint + unit tests + build + Playwright (Chromium)
```

Faster loops: `pnpm --filter @mindorio/engine-sudoku test` (one engine), `pnpm dev` (site on :3000),
`pnpm format` (Prettier). First time only: `pnpm --filter @mindorio/web exec playwright install chromium`.
Using Edge or Chrome instead: `$env:PW_CHANNEL = 'msedge'`.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on every push to `main`: frozen-lockfile install,
typecheck, lint, Prettier check, unit tests, build, Playwright with Chromium. Make it a **required status check**
and enable "Require a pull request before merging" in the repo's branch protection for `main`.

## Engine work

Read [ENGINE_GUIDE.md](ENGINE_GUIDE.md) first. No game logic outside an engine package.
