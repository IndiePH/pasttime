---
gsd_state_version: 1.0
milestone: v1.1
milestone_name: Three Games + Engagement
current_phase: 8
current_phase_name: Rankings & Share Cards
status: complete
stopped_at: Phase 8 visual share cards and rankings gaps finished 2026-12-17; distribution arrays are bundled static JSON starter values
last_updated: "2026-12-17T00:00:00.000Z"
last_activity: 2026-12-17
progress:
  total_phases: 5
  completed_phases: 4
  total_plans: 13
  completed_plans: 13
  percent: 100
---

# STATE: Pasttime — Three Games + Engagement

**Milestone:** Three Games + Engagement — 🚧 v1.1 EXECUTING
**Started:** 2026-07-01

---

## Project Reference

See: .planning/PROJECT.md (updated 2026-07-20)

**Core Value:** A player can open an available game, play a satisfying round, see per-game streaks and stats, and know how they compare to the playerbase — all without logging in. The available web catalog now includes Crossword, Solitaire, Word Guess, and the post-roadmap Sudoku extension.

**Current Focus:** Phase 8 — Rankings & Share Cards

---

## Current Position

| Item | Value |
|------|-------|
| Phase | 8 — Rankings & Share Cards |
| Plans | 08-01 complete, 08-02 complete |
| Status | Complete |
| Branch | `phase/8-rankings-share-cards` |
| Last activity | 2026-07-20 |

## Milestone Overview

| Metric | Value |
|--------|-------|
| Phases total | 5 (Phases 4–8) |
| Phases complete | 4 (Phases 4, 5, 6, 7) |
| Requirements total | 44 |
| Requirements mapped | 44 |
| Requirements complete | 35 (ENG-01—ENG-05, SOL-01—SOL-09, WRD-01—WRD-08, STK-01—STK-05, STA-01—STA-05, ENH-01—ENH-03) |

---

## Phase Structure

| Phase | Goal | Requirements | Status |
|-------|------|--------------|--------|
| 4 — Engagement Foundation | Shared domain package for per-game streaks and stats | 5 (ENG-01—ENG-05) | ✅ Complete |
| 5 — Solitaire Klondike | Complete playable Klondike with draw-1/draw-3 modes | 9 (SOL-01—SOL-09) | ✅ Complete |
| 6 — Word Guess | Word-guessing game with all modes | 8 (WRD-01—WRD-08) | ✅ Complete |
| 7 — Streaks, Stats & Crossword Engagement | Per-game streaks, stats pages, crossword wiring | 13 (STK-01—STK-05, STA-01—STA-05, ENH-01—ENH-03) | ✅ Complete |
| 8 — Rankings & Share Cards | Comparative rankings and share cards | 9 (CMP-01—CMP-04, SHR-01—SHR-05) | ✅ Complete |

**Post-roadmap extension:** Sudoku v1 shipped 2026-07-19 with Daily/Random
Easy/Medium/Hard play, candidates, undo, timer, persistence, stats, and a
technique-rated seeded generator. It is documented separately from the 44
v1.1 requirement IDs in `docs/superpowers/specs/2026-07-18-sudoku-design.md`.

---

## Key Decisions (v1.1)

| Decision | Rationale | Status |
|----------|-----------|--------|
| Engagement foundation first (Phase 4) | All streaks/stats/rankings depend on shared types and computation | ✓ Adopted |
| Solitaire + Word Guess in parallel (Phases 5, 6) | Games are independent; domain code already exists for both | ✓ Adopted |
| Streaks/stats/crossword engagement grouped (Phase 7) | All wire engagement data into UI across games; natural delivery | ✓ Adopted |
| Rankings + share cards combined (Phase 8) | Both post-solve features; share cards depend on games being playable | ✓ Adopted |
| No timer in v1.1 | Deferred — reduces scope; timer not needed for core engagement loop | ✓ Confirmed |
| No daily solitaire mode | Deferred for v1.1; superseded 2026-11-04 by seeded Draw 1 and Draw 3 dailies | Superseded |
| Client-side only for comparative rankings | Pre-computed distribution JSON bundled; no server needed, no login | ✓ Adopted |
| No cross-game aggregate streaks | Each game tracks independently; combined summary deferred | ✓ Confirmed |
| **New — Phase 5:** Klondike split into two launch modes (Draw 1 / Draw 3) | Draw mode is a launch-time choice, not a play-time setting | ✓ Adopted |
| **New — Phase 5:** Standard partial draw-3 | Draw remaining cards when stock < 3 | ✓ Adopted |
| **New — Phase 5:** Fanned waste pile for draw-3 | Visually show up to 3 offset cards | ✓ Adopted |
| **New — Phase 5:** Clear outdated saved states | Missing `drawCount` = start fresh | ✓ Adopted |

---

## Deferred Items

| Category | Item | Status |
|----------|------|--------|
| scope | Timer during play | Deferred from v1.1; shipped 2026-10-03 on Crossword, Klondike, and Sudoku. Word Guess has none. |
| scope | Daily solitaire mode | Shipped 2026-11-04. Seeded Draw 1 and Draw 3. One solitaire completion per UTC date. Random wins are not recorded. |
| scope | Push notifications | Deferred (needs PWA infra) |
| scope | Cross-game aggregate stats | Deferred |
| scope | Friends / leaderboards | Deferred to future milestone |
| scope | Additional games | Deferred |

---

## Session Continuity

**Resume file:** Phase 8 has no plan directory yet.

**Last session:** 2026-11-04
**Current session:** 2026-11-04
**Stopped at:** Phase 8 finished. Word Guess shows an emoji-square share
card, Crossword shows a mini filled/empty grid card, post-solve rankings
refresh after daily completions, and Solitaire ranks streak, moves, and time.
Distribution arrays are bundled static JSON starter values.
**Next action:** Collect real player aggregates to replace the starter
distributions when available.

---

## Performance Metrics (v1.0 Baseline)

| Metric | v1.0 Value |
|--------|------------|
| Phases total | 3 |
| Requirements mapped | 20/20 |
| Timeline | 2026-06-19 → 2026-06-29 (10 days) |
| Crossword commits | ~48 |

---

## Decisions

### Phase 4 — Engagement Foundation

- **Plan 03:** `computeStats` returns empty StatsSnapshot ({}) for empty completions — safe default, consumers check existence
- **Plan 03:** `winRate` rounded to 3 decimal places (0.750 style) — consistent across games
- **Plan 03:** `averageTime: null` when no time data — distinguishes "not applicable" from "not yet collected"
- **Plan 03:** Solitaire moves fields undefined when no moves data — consumer uses `??` fallback
- **Plan 03:** `computePercentile` returns 50 for empty distribution — neutral position, no data shouldn't imply top/bottom
- **Plan 03:** DISTRIBUTION_DATA uses stub values — replaced with real data in future update
- **Plan 02:** `computeStreak` implemented as pure function — no side effects, no I/O — caller passes pre-loaded completions
- **Plan 02:** `areConsecutiveDays` uses `getDailySeed` after adding 1 UTC day — handles year/month boundaries correctly
- **Plan 02:** Current streak requires most recent completion to be today or yesterday (UTC) — broken if older
- **Phase 4:** Engagement package exported from `@pasttime/domain/engagement` — pure domain, no React/IO — follows existing domain package convention
- **Phase 4:** Package scaffolding at packages/domain/engagement/ with types, persistence helpers, and subpath export — follows existing domain package convention

### Phase 6 — Word Guess

- Hard mode (`WRD-06`): `hardMode: boolean` on round state, default `false`. Landing view toggle (off by default). Badge-only signaling in play view. Shake + helper text for violation: "Must reuse correctly-placed letters in the same positions".
- Word length range (`WRD-03`): Narrow to 5-10 (dictionary JSONs untouched — 3-4 entries dormant).
- Endless mode persistence (`WRD-07`): Single shared slot `word-guess:solo:random:session`. Same length → resume; different length → replace.
- Current guess editing: tap a tile in the active row, or move with Left/Right. Typing replaces that letter. Backspace and Delete remove one letter. With no selection, input still appends and deletes from the end.
- Daily win rankings include this solve’s try count (“Your guess count beats”) against a bundled 1–6 stub. Losses omit it. The stats page keeps the player’s guess-distribution bars.
- Flip-to-reveal animation: Toggle in play view settings, default OFF. CSS rotateX flip, staggered per tile, respects `prefers-reduced-motion`.
- Hard mode visual feedback: Same row shake as invalid word. Helper text explains violation. No special tile colors.
- Hard mode toggle uses Button component (On/Off) instead of Switch — Switch/Label components not available in UI library.
- Flip animation toggle also uses Button component with `aria-pressed` for accessibility.
- `parseAsBoolean` from nuqs is used without `()` call (it's a pre-built parser, not a factory).
- `hardMode` search param has no `.withDefault()` — absent param resolves to `null`, treated as `false` via `??`.
- WordGuessPlaySettingsWidget has optional `flipEnabled`/`onFlipToggle` props with defaults — compatible with `RegisteredGamePlaySettings` generic usage.

### Phase 5 — Solitaire Klondike

- `SOLITAIRE_MODES` replaces `"klondike"` with `"klondike-draw1"` and `"klondike-draw3"`
- Default mode is `"klondike-draw1"`
- `KlondikeState` gains `drawCount: 1 | 3`, set at deal time
- Draw action reads `drawCount` from state; standard partial draw for draw-3
- Draw-3 waste pile displayed as fanned/offset stack (up to 3 cards visible)
- Outdated saved states (missing `drawCount`) are cleared — fresh game starts
- Win celebration remains text-only for v1.1; Phase 7 adds proper celebration
- Daily Draw 1 and Draw 3 are seeded from the UTC date (`klondikeDailySeed`). Random deals still use `Math.random` and a separate storage slot.
- A daily win records one completion for that UTC date (`klondike-draw1` or `klondike-draw3`), with moves and seconds. Both draw modes on the same day are one streak day.
- The daily win dialog copies text only: site label, UTC date, draw mode, moves, elapsed time, and the game URL. No card identities.
- `useKlondikeGame(drawCount)` accepts draw count parameter and validates persisted state (Plan 02)
- `isKlondikeState` enhanced to check `drawCount` field and optionally match expected (Plan 02)
- Draw action produces screen-reader-friendly feedback: 'Drew 1 card' / 'Drew N cards' (Plan 02)
- Waste fan step uses `calc(var(--game-card-w) * 0.15)` for proportional scaling (Plan 02)
