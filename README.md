# Mindorio

Free, multilingual **classic mind games** site (mindorio.com): card/solitaire, puzzles, word games, quiz & riddles and a free IQ-style brain test. Launch target: **1 January 2027**. SEO is the #1 priority.

This repository is **Phase 1 — the foundation**: monorepo, design system, SEO machinery, route registry, i18n, test harness and empty engine skeletons. There is **no game logic yet**.

## Stack

pnpm workspaces · TypeScript (strict, no `any`) · ESLint + Prettier · Next.js App Router with `output: 'export'` (fully static) · Tailwind CSS v4 · next-intl · next/font (self-hosted) · Vitest · Playwright · Cloudflare Pages (static) + Cloudflare Worker/D1 for later backend needs.

## Layout

```
apps/web                 Next.js site (static export → apps/web/out)
packages/core            GameEngine contract, seeded RNG (pure-rand), safe localStorage, game shell (zustand), daily seed, streak,
                         events, `@mindorio/core/testing` (contract harness + dummy counter engine)
packages/ui              Header, Footer, RightRail, AdSlot, Button, Panel, Badge, LargeTextToggle,
                         LanguageSwitcher, GameLayout, GameBoard (casino table), GameToolbar, BoardThemePicker, Breadcrumbs (+ PageLayout, Label)
packages/seo             metadata builder, hreflang/canonical, JSON-LD helpers, sitemap/robots/_headers builders
packages/engine-*        solitaire · sudoku · wordsearch · typing · lines · quiz · braintest
                         (each exports an engine implementing GameEngine; skeletons with no rules yet)
workers/api              Cloudflare Worker: GET /health + D1 migration for anonymous `brain_answers`
content/                 routes.json (route registry), texts/<locale>.json, registry helpers + validator
```

Engines are plain TypeScript with **no React/Next** and follow [ENGINE_GUIDE.md](ENGINE_GUIDE.md). `apps/web` is the only place that renders UI; each game is a client "island" in `apps/web/src/games/<game>/` (it gets its engine + the registry `engine.config`, uses `useGameSession` + `GameFrame`, and renders inside `GameLayout`); the SEO text around it stays server-rendered. Team workflow: [CONTRIBUTING.md](CONTRIBUTING.md); CI: `.github/workflows/ci.yml`.

## Commands

```powershell
pnpm install                    # once (pnpm >= 12; Node >= 22.18)
pnpm dev                        # next dev on http://localhost:3000/en/
pnpm build                      # validate registry → next build → sitemaps/robots/_headers into apps/web/out
pnpm --filter @mindorio/web serve   # serve apps/web/out on :4173 like Cloudflare Pages (_redirects/_headers honoured)
pnpm typecheck                  # tsc in every package
pnpm lint                       # ESLint (no-explicit-any is an error)
pnpm format                     # Prettier
pnpm test:unit                  # Vitest in every package
pnpm test:e2e                   # Playwright against the built static site (run `pnpm build` first)
pnpm test                       # typecheck + lint + unit + build + e2e  (everything)
pnpm content:todo               # list texts that still need a native reader
```

Playwright needs a browser once: `pnpm --filter @mindorio/web exec playwright install chromium`, or use an installed one with `PW_CHANNEL=msedge` / `PW_CHANNEL=chrome` (e.g. `$env:PW_CHANNEL='msedge'; pnpm test`).
Screenshots (desktop + mobile, every route) are written to `test-results/screenshots/<locale>/`.

## How pages are made (route registry)

Every page is an entry in [`content/routes.json`](content/routes.json): `id`, `type` (`home | hub | game | quiz | brain | legal`), `parent`, `engine` (**required** on game/quiz/brain pages: `{ id, config }`, so one engine serves many keyword pages, e.g. `{ "id": "sudoku", "config": { "variant": "killer", "difficulty": "hard" } }`), per-locale `{ slug, title, description, h1 }` and `alternates` (the same page in every locale). `app/[locale]/[[...slug]]/page.tsx` derives `generateStaticParams`, metadata, breadcrumbs, hreflang and sitemaps from it, so **a new keyword page = a new JSON entry** plus its body text in `content/texts/<locale>.json` (keyed by `id`) for every language that has the page. There is no English fallback: a missing text stops the build. `"translation": "todo"` in `routes.json` only means that a native speaker should still read the text; visitors never see it.

**A page that is not ready:** add `"ready": false` to its entry. The page is then not built, not in the sitemap or hreflang, and nothing links to it. Delete the line to bring it back.

The owner, the contact email and the date of the last legal change live only in [`content/owner.ts`](content/owner.ts); texts use `{owner}`, `{email}` and `{date}`. When the code saves something new in localStorage, `content/legal.test.ts` fails until the cookie policy lists it.

Site counters ("N games", riddle levels) come from the registry via `getSiteStats()`; the streak comes from the player's own device (`@mindorio/core` `currentStreak()`); neither is typed into copy.

## SEO rules enforced in code

`pnpm build` runs `scripts/validate.ts` first and **fails** on: duplicate title / description / H1 / path per locale, title over 60 characters, description outside 120–155, a missing locale, a missing or wrong `alternates` entry (hreflang), a wrong category slug, a missing text. Then `next build`, then `scripts/postbuild.ts` (fails if any registry page is missing from `out/`, enforces the font-preload rule below, writes `sitemap.xml` index + `sitemap-<locale>.xml`, `robots.txt`, `_headers`).

Each page gets one H1, a self-referencing canonical, reciprocal hreflang for all 5 locales + `x-default` → `/en/`, Open Graph/Twitter tags with `/og-default.png`, and JSON-LD (Organization + WebSite on home, BreadcrumbList on inner pages, VideoGame on game pages, WebApplication on the brain test). FAQ blocks are plain HTML.

### Fonts

Playfair Display + Inter, self-hosted by `next/font`, both with `latin` + `latin-ext`. English pages preload only `latin` (2 files); `tr`, `it`, `pl`, `pt-br` also preload `latin-ext` (4 files) so Turkish/Polish/Portuguese letters never swap after first paint. Turbopack preloads every subset on every page, so `postbuild.ts` strips the latin-ext preloads (HTML + client-navigation payloads) from English and fails the build if the per-locale counts are wrong.

### Ads switch

`NEXT_PUBLIC_ADS` (default off): only the exact value `"true"` shows the ad boxes (300×250 in the side column, 320×50 on phones). Change the privacy and cookie pages first.

### Indexing switch

`NEXT_PUBLIC_INDEXING` (default `false`): when not exactly `"true"` every page has `<meta name="robots" content="noindex, nofollow">` **and** `_headers` sends `X-Robots-Tag: noindex, nofollow`. Turning it on removes both. Set it to `true` **only in the Production environment** in Cloudflare Pages so every preview deployment stays noindex.

`NEXT_PUBLIC_SITE_URL` (default `https://mindorio.com`) is the canonical origin.

## Deploy — Cloudflare Pages

| Setting                | Value                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| Framework preset       | None                                                                                                         |
| Build command          | `pnpm install --frozen-lockfile && pnpm build`                                                               |
| Build output directory | `apps/web/out`                                                                                               |
| Root directory         | `/` (repo root)                                                                                              |
| Environment variables  | `NODE_VERSION=24`; Production only: `NEXT_PUBLIC_INDEXING=true`, `NEXT_PUBLIC_SITE_URL=https://mindorio.com` |

`apps/web/public/_redirects` (`/ → /en/ 301`, no automatic language redirect anywhere) and `apps/web/public/_headers` are copied into the output; `pnpm build` rewrites `out/_headers` to match the indexing switch. Next's Google-font loader downloads Playfair Display and Inter at build time and self-hosts them (no request to Google at runtime).

### Worker (later)

```powershell
cd workers/api
pnpm exec wrangler d1 create mindorio        # paste the id into wrangler.toml
pnpm db:migrate:local                        # or: pnpm exec wrangler d1 migrations apply mindorio --remote
pnpm dev                                     # http://localhost:8787/health
```

## Design tokens

Defined once in `apps/web/src/app/globals.css` (`@theme`): bg `#0d0b0a`, surface `#15110d`, text `#f3ead6`, muted `#bfb39a`, faint `#a3967b`, gold `#c9a24a`, gold-light `#e6c77a`, border `#4d3d1a`, border-strong `#6b5523`, felt-red/green/navy, wood, card, suit-red/black, card-back. Sizes are `rem`-based so **Large text** (`html[data-large-text="true"]` → 125%) scales the whole UI; the choice lives in `localStorage` and is applied by a tiny inline head script before first paint.
