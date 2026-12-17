# Pasttime — File Index

A flat, navigable index of the **pasttime** monorepo: a cross-platform games hub
(web, desktop, mobile, multiplayer server). Updated 2026-11-05.

Legend: ✅ implemented/available · 🚧 coming soon / scaffold · ⚙️ engine/package

---

## Table of contents

1. [Root](#1-root)
2. [Apps](#2-apps)
   - [apps/web](#appsweb)
   - [apps/desktop](#appsdesktop)
   - [apps/mobile](#appsmobile)
   - [apps/server](#appsserver)
3. [Packages](#3-packages)
   - [packages/domain](#packagesdomain)
   - [packages/storage](#packagesstorage)
   - [packages/api-client](#packagesapi-client)
4. [Docs](#4-docs)
5. [Game modules](#5-game-modules)
6. [Platform coverage matrix](#6-platform-coverage-matrix)

---

## 1. Root

| File | Purpose |
|------|---------|
| `package.json` | Workspace root, shared scripts (`dev`, `build`, `lint`, `typecheck`, `test`, `server:*`, `desktop:*`, `mobile:*`), dependency overrides |
| `package-lock.json` | Lockfile |
| `.nvmrc` | Node version pin (≥24) |
| `.gitignore` / `.prettierignore` / `.prettierrc` | Git + formatting config |
| `.env.example` | Root env template |
| `README.md` | Project overview, layout, scripts |
| `__pr_body.md` | PR description template |
| `.github/workflows/ci.yml` | CI: npm ci → lint → typecheck → test → build. Local equivalent: `npm run ci` |

---

## 2. Apps

### apps/web

Next.js primary app. The authoritative game UI surface. Layers (L0→L5):
`lib` → `infrastructure` → `components` → `features` → `app`.

**Config & build**
| Path | Purpose |
|------|---------|
| `apps/web/package.json` | Workspace manifest |
| `apps/web/tsconfig.json` | TS config |
| `apps/web/next.config.ts` | Next.js config |
| `apps/web/postcss.config.mjs` | PostCSS (Tailwind) |
| `apps/web/eslint.config.mjs` | ESLint flat config |
| `apps/web/components.json` | shadcn/ui config |
| `apps/web/wrangler.jsonc` | Cloudflare Workers deployment |
| `apps/web/open-next.config.ts` | OpenNext (SSR on Cloudflare) |
| `apps/web/vitest.config.ts` / `vitest.setup.ts` | Test setup |
| `apps/web/.env.example` | Env template |

**L5 — Routes** (`src/app/`)
| Path | Purpose |
|------|---------|
| `layout.tsx` / `page.tsx` | Root layout + home |
| `globals.css` / `loading.tsx` / `global-error.tsx` | Global styles + error/loading shells |
| `games/page.tsx` | Games hub |
| `games/[slug]/page.tsx` | Game landing |
| `games/[slug]/play/page.tsx` | Game play |
| `games/[slug]/room/[code]/page.tsx` | Multiplayer room |
| `games/[slug]/{loading,error,not-found}.tsx` | Route segments |
| `about/`, `privacy/`, `terms/` | Site legal pages. Website banners are Adsterra. Privacy covers that disclosure, the Do Not Sell control, and unique-browser traffic counts. |
| `traffic/page.tsx` | Private traffic summary. `noindex`. Unlocked with `TRAFFIC_VIEW_KEY`. |
| `api/traffic/route.ts` | Records a same-site page view and one anonymous browser per UTC day. |
| `robots.ts` | Allows `/`. Disallows `/traffic` and `/api/traffic`. |
| `ads.txt/route.ts` | Adsterra website seller file |
| `app-ads.txt/route.ts` | Unity LevelPlay seller file for the Word Guess Android app |
| `word-guess/policy/page.tsx` | Word Guess Android privacy policy (LevelPlay, Play Games, Firebase) |
| `favicon.ico` | Favicon |

**L3 — Shared UI** (`src/components/`)
| Path | Purpose |
|------|---------|
| `shared/` | `site-shell`, `header`, `banner-placeholder`, `page-side-banner`, `adsterra-banner`, `footer`, `game-card`, `game-launch-actions`, `feedback-widget`, `traffic-beacon`, `mode-toggle`, `static-page`, `trust-badges`, `index` |
| `ui/` | shadcn primitives: `badge`, `button`, `card`, `dialog`, `dropdown-menu` |
| `ui/icons/` | `game-icon` (Lucide glyphs; custom marks for Word Guess, Tongits, and Pusoy Dos), `word-guess-icon`, `pusoy-dos-icon`, `tongits-icon`, `sample-{crew,grid,quiz,tiles}-icon`, `index` |
| `theme-provider.tsx` | Theme context |

**L4 — Features** (`src/features/`)
| Path | Purpose |
|------|---------|
| `hub/` | Hub page: `hub-hero`, `hub-catalog`, `hub-filter`, `hub-games-section`, `hub-game-search`, `search-params`, `index` |
| `games/` | Game plugin system (see [§5](#5-game-modules)) |
| → `games/components/` | Shared game shells: `game-page-shell`, `game-play-shell`, `game-play-section`, `game-play-view`, `game-play-settings`, `game-play-footer-actions`, `game-content-panel`, `game-session-header`, `game-launch-settings`, `game-how-to-play(-placeholder)`, `game-settings-widget`, `game-settings-placeholder`, `play-clock-readout`, `join-room-panel`, `room-lobby-view`, `settings-toggle-field`, `index` |
| → `games/cards/` | Card-skin prefs: `card-game-preferences`, `card-skin-picker`, `use-card-game-preferences` |
| → `games/hooks/` | `use-move-queue`, `use-room-lobby`, `use-live-play-elapsed`, `use-seal-play-clock-on-leave` |
| → `games/` (registry glue) | `module-registry`, `game-settings-registry`, `game-play-settings-registry`, `game-how-to-play-registry`, `registered-game-settings`, `registered-game-play-settings`, `registered-how-to-play-content`, `parse-game-search-params`, `index` |
| → `games/solitaire/` | ✅ Klondike (see [§5](#5-game-modules)) |
| → `games/word-guess/` | ✅ Word Guess (see [§5](#5-game-modules)) |
| → `games/crossword/` | ✅ Crossword (see [§5](#5-game-modules)) |
| → `games/sudoku/` | ✅ Sudoku (see [§5](#5-game-modules)) |

**L0–L2 — Platform & infra** (`src/`)
| Path | Purpose |
|------|---------|
| `lib/pasttime-client.ts` | API client wrapper |
| `lib/app-ads.ts` | LevelPlay `/app-ads.txt` builder (`ownerdomain`, ironSource DIRECT, Unity Ads mirror) |
| `lib/app-ads-unity-list.ts` | Unity dashboard reseller lines included in `/app-ads.txt` |
| `lib/utils.ts` | `cn` + helpers |
| `lib/traffic/` | Unique-browser traffic rules, D1 totals, view-key check, and hub Top picks ranking (`top-picks.ts`). Tests in `traffic.test.ts` and `top-picks.test.ts`. |
| `infrastructure/storage/` | `storage-provider`, `index` |
| `platform/navigation/` | `platform-link`, `use-platform-router`, `index` |
| `hooks/` | `.gitkeep` (reserved) |

**Scripts & assets** (`apps/web/`)
| Path | Purpose |
|------|---------|
| `scripts/word-guess/build-dictionary.mjs` | Corpus → `games/shared/dictionary.target.json` |
| `migrations/0002_site_traffic.sql` | D1 table `site_traffic_daily` on `pasttime-lexicon` |
| `migrations/0003_unique_traffic_visitors.sql` | D1 table `site_traffic_visitor_days` for unique browsers |
| `public/_headers` | Cloudflare headers |
| `public/games/cards/minimal/` | 54 card SVGs (back light/dark + 13 ranks × 4 suits) |
| `public/.gitkeep` | Keeps dir |

---

### apps/desktop

Electron shell that loads the web app.

| Path | Purpose |
|------|---------|
| `src/main.ts` | Electron main process |
| `src/preload.ts` | Preload bridge |
| `tsconfig.main.json` | Main-process TS config |
| `package.json` | Workspace manifest |

---

### apps/mobile

Expo / React Native client.

| Path | Purpose |
|------|---------|
| `app/_layout.tsx` / `app/index.tsx` | Root layout + home |
| `app/games/[slug]/index.tsx` | Game landing |
| `app/games/[slug]/play.tsx` | Game play |
| `app/games/[slug]/room/[code].tsx` | Multiplayer room |
| `lib/api.ts` | API calls |
| `lib/storage.ts` | Local persistence |
| `app.json` | Expo config (incl. `expo.extra.apiUrl`) |
| `babel.config.js` / `metro.config.js` / `tsconfig.json` | Build config |
| `package.json` / `.gitignore` | Manifest |

---

### apps/server

REST + WebSocket multiplayer API.

| Path | Purpose |
|------|---------|
| `src/index.ts` | HTTP + WS server entry |
| `src/rooms.ts` | Room lifecycle / state |
| `tsconfig.json` / `package.json` | Build config |

---

## 3. Packages

### packages/domain

Framework-agnostic game catalog & rules (no React). The single source of truth
for what a game *is*.

**Root**
| Path | Purpose |
|------|---------|
| `index.ts` | Barrel: re-exports `daily`, `games`, `games/crossword` |
| `package.json` / `tsconfig.json` / `vitest.config.ts` | Build/test config |

**Catalog & shared** (`games/`)
| Path | Purpose |
|------|---------|
| `registry.ts` | ⚙️ `GAME_REGISTRY`, `getGameById`, filter/sort helpers, manual featured fallback for Top picks |
| `types.ts` | `GameDefinition`, `GameStatus`, etc. |
| `paths.ts` | Route-path helpers |
| `status-filter.ts` | Hub status filter logic |
| `room-code.ts` | Room code generation/validation |
| `card-interaction.ts` / `card-theme.ts` / `playing-cards.ts` | Shared card primitives |
| `shared/play-clock.ts` | Elapsed-time clock for Crossword, Klondike, and Sudoku. Idle time on the page is kept; time away is not. Word Guess has no clock. |
| `index.ts` | Barrel |

**Daily**
| Path | Purpose |
|------|---------|
| `daily/index.ts` / `daily/seed.ts` | Daily challenge + seeding |

**Game: solitaire (Klondike + FreeCell)** ✅
| Path | Purpose |
|------|---------|
| `games/solitaire/index.ts` | Barrel |
| `games/solitaire/modes.ts` | Klondike/Pyramid/TriPeaks/FreeCell… mode defs |
| `games/solitaire/paths.ts` | Route paths. Play path takes layout mode and `daily` or `random`. |
| `games/solitaire/round.ts` | Daily and random round values |
| `games/solitaire/card.ts` | Shared solitaire card type and color helpers |
| `games/solitaire/deck.ts` | Shared deck creation and seeded shuffle |
| `games/solitaire/share.ts` | Daily share text for Klondike and FreeCell. No card identities. |
| `games/solitaire/klondike/types.ts` | Game types |
| `games/solitaire/klondike/deal.ts` | Deal layout |
| `games/solitaire/klondike/daily.ts` | UTC daily seed and storage keys for Draw 1 and Draw 3 |
| `games/solitaire/klondike/card-utils.ts` | Card helpers |
| `games/solitaire/klondike/rules.ts` | Move legality |
| `games/solitaire/klondike/game.ts` | Game engine |
| `games/solitaire/klondike/game.test.ts` | Engine tests |
| `games/solitaire/klondike/index.ts` | Barrel |
| `games/solitaire/freecell/types.ts` | FreeCell state, pile, and move types |
| `games/solitaire/freecell/deal.ts` | Face-up eight-column deal |
| `games/solitaire/freecell/rules.ts` | Move legality and sequence capacity |
| `games/solitaire/freecell/game.ts` | Game engine, auto-stack, and auto-complete |
| `games/solitaire/freecell/daily.ts` | UTC daily seed and storage keys for FreeCell |
| `games/solitaire/freecell/*.test.ts` | Engine, rules, and daily tests |
| `games/solitaire/freecell/index.ts` | Barrel |

**Game: word-guess** ✅
| Path | Purpose |
|------|---------|
| `games/word-guess/index.ts` | Barrel |
| `games/word-guess/types.ts` | Game types |
| `games/word-guess/settings.ts` | Settings schema |
| `games/word-guess/paths.ts` | Route paths |
| `games/word-guess/pick-target-word.ts` | Target selection |
| `games/word-guess/dictionary.ts` | Dictionary loader |
| `games/shared/dictionary.target.json` | Built word list (shared across games) |
| `games/word-guess/evaluate-guess.ts` | Letter-grade logic |
| `games/word-guess/evaluate-guess.test.ts` | Tests |
| `games/word-guess/game.ts` / `game.test.ts` | Game engine + tests |
| `games/word-guess/persistence.ts` / `persistence.test.ts` | Save/restore |

**Game: crossword** ✅
| Path | Purpose |
|------|---------|
| `games/crossword/index.ts` | Barrel |
| `games/crossword/types.ts` | Grid/cell/clue types |
| `games/crossword/settings.ts` | Settings schema |
| `games/crossword/paths.ts` | Route paths |
| `games/crossword/clues.json` | Puzzle clue bank |

**Game: sudoku** ✅
| Path | Purpose |
|------|---------|
| `games/sudoku/{types,settings,paths}.ts` | Domain types, settings, and routes |
| `games/sudoku/{rng,board,conflicts}.ts` | Deterministic RNG and board helpers |
| `games/sudoku/{rate,generate}.ts` | Human-technique rating and seeded generation |
| `games/sudoku/game.ts` | Pure play mutations, candidates, undo, and win detection |
| `games/sudoku/share.ts` | Daily share text: difficulty and elapsed time. No grid. |
| `games/sudoku/{persistence,play-preferences}.ts` | Storage validation, keys, and preferences |
| `games/sudoku/*.test.ts` | Domain coverage for settings, generation, rating, play, and persistence |

**Game: reversi** ✅
| Path | Purpose |
|------|---------|
| `games/reversi/types.ts` | Board, seat, session, difficulty, match-history, and stats types |
| `games/reversi/position.ts` | Legal moves, flips, pass, score, and result |
| `games/reversi/session.ts` | Human and computer seats. The play session is person versus computer |
| `games/reversi/computer.ts` | Local search for Easy, Medium, and Hard |
| `games/reversi/settings.ts` | Difficulty labels. Default Medium |
| `games/reversi/stats.ts` | Boxing-style record, win streak, and score-margin calculations |
| `games/reversi/*.test.ts` | Position, session, computer, and stats coverage |

---

### packages/storage

Pluggable persistence adapters.

| Path | Purpose |
|------|---------|
| `index.ts` | Barrel |
| `types.ts` | Adapter interfaces |
| `local-storage-adapter.ts` | Browser localStorage |
| `async-storage-adapter.ts` | React Native AsyncStorage |
| `package.json` / `tsconfig.json` | Config |

---

### packages/api-client

Typed REST + WebSocket multiplayer client (shared web/mobile).

| Path | Purpose |
|------|---------|
| `index.ts` | Barrel |
| `client.ts` | REST + WS client impl |
| `types.ts` | Request/response types |
| `package.json` / `tsconfig.json` | Config |

---

## 4. Docs

| File | Purpose |
|------|---------|
| `docs/DESIGN.md` | Design direction |
| `docs/IMPLEMENTATION.md` | Implementation slices |
| `docs/QUALITY-CHECKLIST.md` | Quality checklist |
| `docs/GAMES.md` | Game catalog overview |
| `docs/SOLITAIRE.md` | Solitaire spec |
| `docs/superpowers/specs/2026-07-18-sudoku-design.md` | Implemented Sudoku v1 design |
| `docs/superpowers/specs/2026-11-05-reversi-design.md` | Implemented Reversi: local White computer, flip animation, shared template, stats, and result dialog |
| `docs/superpowers/plans/2026-07-18-sudoku.md` | Completed Sudoku implementation plan |
| `docs/superpowers/plans/2026-11-05-reversi.md` | Reversi implementation plan; computer play, stats, and result dialog shipped |
| `docs/CARD-ASSETS.md` | Card SVG asset spec |
| `docs/DEPLOY.md` | Cloudflare deploy, secrets, and country traffic totals |
| `docs/third-party.md` | Third-party inventory (LevelPlay active; AdSense retired) |
| `docs/CONTENT-STORAGE-HANDOFF.md` | R2 + D1 lexicon migration plan (Worker size) |
| `docs/INDEX.md` | This file |

---

## 5. Game modules

Each game is a **plugin**: domain logic in `packages/domain/games/<game>/` and a
UI module registered in `apps/web/src/features/games/module-registry.ts`
(`GAME_MODULES`). A module may supply `LaunchView`, `PlayView`,
`StatsView`, `SettingsWidget`, `HowToPlayContent`, `playLayout`, and
`parseSearchParams`.

| Game | Status | Domain | Web UI | Web registry keys |
|------|--------|--------|--------|-------------------|
| **Solitaire (Klondike + FreeCell)** | ✅ | `games/solitaire/{klondike,freecell}/*` | `features/games/solitaire/` | `LaunchView`, `PlayView`, `SettingsWidget`, `playLayout: board` |
| **Word Guess** | ✅ | `games/word-guess/*` | `features/games/word-guess/` | `LaunchView`, `PlayView`, `SettingsWidget`, `HowToPlayContent` |
| **Crossword** | ✅ | `games/crossword/*` | `features/games/crossword/` | `LaunchView`, `PlayView`, `SettingsWidget`, `HowToPlayContent`, `playLayout: board` |
| **Sudoku** | ✅ | `games/sudoku/*` | `features/games/sudoku/` | `LaunchView`, `PlayView`, `StatsView`, `SettingsWidget`, `HowToPlayContent`, `playLayout: board` |
| Tongits | 🚧 | — | — | catalog only |
| Pusoy Dos | 🚧 | — | — | catalog only |
| **Reversi** | ✅ | `games/reversi/*` | `features/games/reversi/` | `LaunchView`, `PlayView`, `StatsView`, `SettingsWidget`, `HowToPlayContent`, `playLayout: board` |
| Fleet Grid | 🚧 | — | — | catalog only |
| Spades | 🚧 | — | — | catalog only |
| Word Factory | 🚧 | — | — | catalog only |
| Type Rush | ✅ | `games/type-rush/*` + shared typing core | `features/games/type-rush/` | `LaunchView`, `PlayView`, `SettingsWidget`, `HowToPlayContent` |
| Type Shield | ✅ | `games/type-shield/*` | `features/games/type-shield/` | `LaunchView`, `PlayView`, `StatsView`, `HowToPlayContent` |
| Tile Words | 🚧 | — | — | catalog only |

**Solitaire web UI** (`features/games/solitaire/`)
- `components/`: `freecell-board`, `freecell-play-card`, `klondike-board`, `klondike-fly-overlay`, `klondike-play-card`, `playing-card`, `solitaire-drag-overlay`, `solitaire-launch-actions`, `solitaire-launch-view`, `solitaire-mode-picker`, `solitaire-play-settings-widget`, `solitaire-play-view`, `solitaire-settings-widget`, `index`
- `hooks/`: `use-freecell-drag`, `use-freecell-game`, `use-klondike-drag`, `use-klondike-foundation-fly`, `use-klondike-game`, `use-solitaire-card-drag`, `use-solitaire-play-preferences`
- `context/solitaire-play-preferences-context.tsx`
- `lib/`: `klondike-foundation-fly`, `klondike-pile-geometry`
- `search-params.ts`, `solitaire-play-preferences.ts`

**Word Guess web UI** (`features/games/word-guess/`)
- `components/`: `word-board-preview`, `word-guess-board` (+ `.test.tsx`), `word-guess-how-to-play`, `word-guess-keyboard`, `word-guess-launch-actions`, `word-guess-launch-view`, `word-guess-mode-picker`, `word-guess-play-settings-widget`, `word-guess-play-view`, `word-guess-settings-widget`, `word-guess-tile`, `word-length-picker`, `index`
- `hooks/`: `use-word-guess-game` (+ `.test.tsx`): select a tile in the current row and replace that letter, `use-word-guess-daily-completed`
- Daily win dialog ranks this solve’s try count against a bundled stub. The stats page keeps the guess-distribution bars.
- `search-params.ts`, `index.ts`

**Crossword web UI** (`features/games/crossword/`)
- `components/`: `crossword-grid`, `crossword-how-to-play`, `crossword-launch-view`, `crossword-mode-picker`, `crossword-play-settings-widget`, `crossword-play-view`, `crossword-settings-widget`, `index`
- `hooks/use-crossword-game.ts` (+ test): play clock and daily solve-time recording
- `search-params.ts`, `index.ts`

**Sudoku web UI** (`features/games/sudoku/`)
- `components/`: launch, settings, How to Play, grid, number pad, play settings, and play view (with component tests)
- `context/`: persisted auto-candidate preference provider + test
- `hooks/use-sudoku-game.ts` (+ test): load/generate/persist flow, timer reconciliation, engagement recording
- `lib/generate-sudoku.client.ts` (+ test) and `workers/sudoku-generate.worker.ts`: generation bridge
- `search-params.ts`, `index.ts`

**Reversi web UI** (`features/games/reversi/`)
- `components/`: launch, play, result dialog, stats, board, settings, and How To Play. Play uses `GamePlaySection`
- `hooks/`: computer session, difficulty, flip animation, flip frames, and completed-match history
- `index.ts`

**Type Rush web UI** (`features/games/type-rush/`)
- `components/`: launch, play, settings, and How to Play content
- `type-rush-backspace-preference.ts`: Allow Backspace, on by default, stored at `pasttime.type-rush.backspace`
- `hooks/use-type-rush-game.ts` (+ test): persisted daily/practice rounds,
  live timing, backspace, and completion recording
- Handheld notice: `features/games/components/typing-handheld-notice.tsx`, mounted by `GamePageShell` and `GamePlayShell` for any game tagged typing. Don't Show Again is stored per game id
- `search-params.ts`, `index.ts`

---

## 6. Platform coverage matrix

| Surface | Games hub | Play | Multiplayer room | Domain rules |
|---------|:---------:|:----:|:----------------:|:------------:|
| Web (`apps/web`) | ✅ | ✅ | ✅ | via `@pasttime/domain` |
| Desktop (`apps/desktop`) | ✅ loads web | ✅ | ✅ | via web |
| Mobile (`apps/mobile`) | ✅ | ✅ | ✅ | via `@pasttime/domain` |
| Server (`apps/server`) | — | — | ✅ host | — |

**Cross-cutting packages:** `@pasttime/domain` (rules, no React) → consumed by
web + mobile + (indirectly) desktop. `@pasttime/api-client` → web + mobile.
`@pasttime/storage` → web (`local`) + mobile (`async`).
