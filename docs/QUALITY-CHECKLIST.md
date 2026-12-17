# Quality checklist

Concrete gates for **maintainability**, **stability**, **integrity**, and **safety**, mapped to [implementation slices](./IMPLEMENTATION.md).

Use this before merging features, promoting a game to `available`, or cutting a release.

---

## Quick verify (every PR)

Run locally (same checks as [CI](../.github/workflows/ci.yml), after dependencies are installed):

```bash
npm run ci
```

`npm run ci` runs lint, typecheck, test, and build in that order and stops at the first failure. CI also runs `npm ci` first.

| Check | Command / location | Pass criteria |
|-------|-------------------|---------------|
| Lint | `npm run lint` | Zero errors |
| Types | `npm run typecheck` | Zero errors |
| Unit tests | `npm run test` | All green |
| Production build | `npm run build` | Succeeds |
| No styled-jsx | ESLint `no-restricted-syntax` | No violations in `src/**` |

---

## Slice Q1 — CI pipeline ✅

**Goal:** Main branch cannot merge with broken lint, types, tests, or build.

- [x] Add `.github/workflows/ci.yml` (or equivalent) on `push` + `pull_request`
- [x] Job steps: `npm ci` → `lint` → `typecheck` → `test` → `build`
- [x] Pin Node to `.nvmrc` / `package.json` `engines`
- [x] Document CI and merge-enforcement limits in [README](../README.md#ci)
- [ ] (Optional) `npm audit --audit-level=high` as non-blocking or weekly job
- [ ] (Optional, when plan allows) Ruleset on `main`: require PR + **Quality gates** check

**DoD (workflow):** CI runs on every push/PR; contributors see **Quality gates** on PRs.

**DoD (enforced merge):** Failing checks block merge — requires GitHub rulesets/branch protection. **Not available** on a **private org repo with GitHub Free** (rulesets are not enforced; upgrade org to **Team**, or use a **public** repo on Free, or **Pro** for a private personal repo). Until then, rely on local [Quick verify](#quick-verify-every-pr) before merge.

---

## Slice Q2 — Registry and catalog integrity

**Goal:** Hub cards, routes, and modules tell the same story.

### Per game (before `status: "available"`)

- [ ] Entry in `src/domain/games/registry.ts` with correct `status`
- [ ] Icon ID wired in `src/components/ui/icons/game-icon.tsx`
- [ ] `GAME_MODULES` entry in `src/features/games/module-registry.ts` with `LaunchView` + `PlayView` (and settings/how-to as needed)
- [ ] `docs/GAMES.md` row updated (`legalStatus`, viability note)
- [ ] Launch route `/games/[slug]` renders game module (not generic shell only)
- [ ] Play route `/games/[slug]/play` renders real gameplay or intentional placeholder copy
- [ ] Invalid slug → `notFound()` (already on routes)

### Known fixes (track until done)

- [x] **Crossword:** `available` in registry + module + play UI now implemented
- [x] **Solitaire:** Klondike Draw 1/3 and FreeCell are fully playable; Pyramid and TriPeaks are explicitly labeled coming soon
- [x] **Sudoku:** domain, launch/play UI, settings, How to Play, stats, and registry wiring implemented
- [x] Hub filter `?status=available` only lists games that pass checks above

**DoD:** No `available` game without a registered module and honest play experience.

---

## Slice Q3 — Game module pattern (maintainability)

**Goal:** New games do not grow central `if (slug)` switches.

### Adding a game (extends [IMPLEMENTATION.md](./IMPLEMENTATION.md#adding-a-game-after-slice-2))

1. [ ] `docs/GAMES.md` checklist complete
2. [ ] `src/domain/games/<id>/` — rules, types, settings (no React)
3. [ ] `src/features/games/<id>/` — UI + hooks
4. [ ] Register in `module-registry.ts`
5. [ ] Search params: `features/games/<id>/search-params.ts` + register parser (see Q4)
6. [ ] Domain tests for pure logic (`src/**/*.test.ts`)
7. [ ] (Optional) Hook/component test for primary user flow
8. [ ] Template fit note in the game spec, written before the screens: shared launch and play pieces used, plus any exception the game itself requires

### Daily-mode launch contract

For every game with both daily and repeatable (random/endless) modes:

1. [ ] Use `useDailyCompleted(gameId, variant)` (or a documented game-specific equivalent) and `GameLaunchActions`.
2. [ ] Before completion, show one primary action: **Play Daily Puzzle**, linked to the daily mode. Do not show the random/endless action yet.
3. [ ] After the daily reaches a terminal state (`won` or `lost`), hide the daily action and replace it with one primary **Play Puzzle** or **Play Endless** action linked to random/endless mode.
4. [ ] Do not add an always-visible random/endless `secondaryAction`; it duplicates the post-completion primary action. Secondary actions are reserved for a distinct destination such as **View Today's Results**.
5. [ ] Persist the daily state where the completion hook can read its top-level `status`, using the key `{gameId}:daily:{variant}:{dailySeed}` unless the game documents and tests an equivalent key.
6. [ ] Test both launch states: incomplete/in-progress shows only daily; completed shows only random/endless. Assert labels and destinations so two buttons cannot target the same mode.

Reference implementations:

- `apps/web/src/features/games/crossword/components/crossword-launch-view.tsx`
- `apps/web/src/features/games/sudoku/components/sudoku-launch-view.tsx`
- `apps/web/src/features/games/hooks/use-daily-completed.test.ts`
- `apps/web/src/features/games/components/__tests__/game-launch-actions.test.tsx`

**DoD:** A daily game never offers daily and random/endless play at the same time; completion swaps the single primary action.

### UI label convention

Use **Title Case** for front-facing buttons, links that act as buttons, and
compact control options across games:

- `Play Daily Puzzle`
- `View Today's Results`
- `New Game`
- `Back To Setup`
- `How To Play`

Keep explanatory sentences, helper text, and longer descriptions in sentence
case. Apply this convention to new game templates and shared action components.

### Registry loading (when ≥3 live games)

- [ ] Replace static imports in `module-registry.ts` with `dynamic()` / lazy map per `gameId`
- [ ] Confirm play page bundle does not pull unrelated games

**DoD:** No new slug branches in `parse-game-search-params.ts` without a migration plan to registry-owned parsers.

---

## Slice Q4 — URL state and hydration (stability)

**Goal:** SSR and client agree on query params (`nuqs`).

Per game with query settings:

- [ ] `createSearchParamsCache` on server (`nuqs/server`)
- [ ] Same parsers used on client hooks
- [ ] Game play/launch pages call `parseGameSearchParams(slug, searchParams)` before render
- [ ] Defaults live in domain settings, not duplicated in components
- [ ] Browser-only state or random deals render a stable loading branch until mounted
- [ ] Effects do not synchronously call state setters to commit storage reads; use an async callback/microtask

**Refactor target:**

- [ ] `parseGameSearchParams` delegates to `getGameModule(slug)?.parseSearchParams` (or per-game registry map) instead of `if (slug === "word-guess")`

**DoD:** Hard refresh on play URL with query params shows correct mode/length without hydration warnings.

---

## Slice Q5 — Domain tests (integrity of rules)

**Goal:** Game rules are pure, tested, and independent of React.

### Word Guess (reference)

- [x] `evaluate-guess.test.ts` — letter states, duplicate letters
- [x] `game.test.ts` — submit, win/lose, invalid word/length
- [ ] Hook test kept in sync when persistence shape changes (`use-word-guess-game.test.tsx`)

### Solitaire and Sudoku

- [x] Pure functions in `packages/domain/games/<id>/` have `*.test.ts`
- [x] Solitaire covers valid/invalid moves and win state
- [x] Sudoku covers generation, difficulty rating, play mutations, persistence, and conflicts
- [x] No game rule logic only in `"use client"` files

**DoD:** Changing evaluation/move logic fails tests before UI manual check.

---

## Slice Q6 — Client persistence (stability + integrity)

**Goal:** `localStorage` never silently corrupts gameplay.

### Storage adapter (`src/infrastructure/storage/`)

- [x] SSR-safe (local adapter `get` returns `null` without browser storage)
- [x] Parse errors return `null`
- [x] Document keys convention: `<game-id>:<scope>:<mode>:...` (see Word Guess `word-guess:solo:...`)

### Per game that persists state

- [ ] Typed stored shape (interface in domain or feature)
- [ ] `asStored*` guard or Zod parse on read (Word Guess `asStoredWordGuessGame` is the pattern)
- [ ] Invalid stored data → discard and start fresh round (no throw)
- [ ] If the key changes while mounted, persist only after the loaded key matches the current key
- [ ] Do not persist secrets needed for competitive integrity (see Q7)

**DoD:** Manually corrupting localStorage key resets game without white screen.

---

## Slice Q7 — Competitive integrity (when applicable)

**Applies when:** daily leaderboard, multiplayer sync, or anti-cheat matters.

**Current solo client-only (OK for now):**

- Answer in client round state + `localStorage` — acceptable for practice
- Daily word derivable from `getDailySeed` + dictionary — acceptable for casual daily

**Before ranked / multiplayer / shared daily:**

- [ ] Server (or edge) picks and stores answer; client never receives answer until round end
- [ ] Guesses validated server-side; client UI is projection only
- [ ] Daily seed authority on server; same UTC date → same word globally
- [ ] Room codes backed by real session store, not UI-only lobby
- [ ] Rate limits on guess/submit endpoints

**DoD:** Cheating via DevTools/localStorage does not affect shared outcomes.

---

## Slice Q8 — Safety and hardening (production)

**Goal:** Baseline security for a public Next.js app.

### Now (low surface)

- [x] `.env*` gitignored
- [x] No `dangerouslySetInnerHTML` in app code
- [x] Game `error.tsx` hides stack in production
- [ ] Review third-party scripts in `layout.tsx` (keep minimal, no user input in script bodies)

### Before auth, APIs, or user-generated content

- [ ] Zod (or guards) for API bodies and persisted client payloads
- [ ] CSP / security headers via `next.config.ts` or middleware
- [ ] Dependency audit in CI (`npm audit` or Dependabot)
- [ ] Sanitize any future rich text / chat
- [ ] Secrets only in env; never in client bundles

**DoD:** Threat model documented per feature (solo hub vs rooms vs accounts).

---

## Slice Q9 — Release and docs hygiene

- [ ] README scripts table includes `npm run test`
- [ ] `IMPLEMENTATION.md` slice checkboxes match repo reality
- [ ] New game: `docs/GAMES.md` + optional `docs/<GAME>.md` (Solitaire pattern)
- [ ] `npm run build` clean after dependency or Next major bump
- [ ] Manual smoke: hub → game launch → play → back → 404 bad slug

---

## Priority order (recommended)

| Order | Slice | Effort | Impact |
|-------|-------|--------|--------|
| 1 | Q1 CI | Small | Stability — blocks regressions |
| 2 | Q2 Registry integrity | Small | Trust — fixes crossword/solitaire mismatch |
| 3 | Q5 Domain tests | Ongoing | Integrity — per new game |
| 4 | Q4 URL parsers refactor | Medium | Maintainability — removes slug switches |
| 5 | Q6 Persistence guards | Medium | Stability — all persisted games |
| 6 | Q3 Dynamic modules | Medium | Performance — when catalog grows |
| 7 | Q7 Server authority | Large | Integrity — only when competitive |
| 8 | Q8 Security headers | Small–medium | Safety — before public launch |

---

## Mapping to implementation slices

| Build slice ([IMPLEMENTATION.md](./IMPLEMENTATION.md)) | Quality slices to satisfy |
|------------------------------------------------------|---------------------------|
| Slice 0 — Foundation | Q6 (storage), Q8 (env/gitignore) |
| Slice 1 — Hub | Q2 (catalog matches registry), Q9 |
| Slice 2 — Game shell | Q2, Q3, Q4 |
| Adding a game | Q2, Q3, Q5, Q6; Q7 if multiplayer/ranked |
| Pre-release / launch | Q1, Q8, Q9 + full Q2 audit |

---

## References

- [GAMES.md](./GAMES.md) — legal and catalog checklist
- [IMPLEMENTATION.md](./IMPLEMENTATION.md) — route/layer build order
- [SOLITAIRE.md](./SOLITAIRE.md) — game-specific design
- Workspace rule: no `<style jsx>` — use Tailwind / `globals.css`
