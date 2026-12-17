# Requirements: Pasttime — Three Games + Engagement

**Defined:** 2026-07-01
**Core Value:** A player can open any of 3 games (crossword, solitaire, word guess), play a satisfying round, see their per-game streaks and stats, and know how they compare to the playerbase — all without logging in.

## v1.1 Requirements

Requirements for shipping Solitaire and Word Guess alongside crossword, with a shared per-game engagement layer.

**Scope extension:** Sudoku v1 shipped 2026-07-19 as an additive game after
this 44-requirement roadmap was defined. Its requirements and completion record
live in `docs/superpowers/specs/2026-07-18-sudoku-design.md` and
`docs/superpowers/plans/2026-07-18-sudoku.md`; the IDs and coverage totals below
remain the canonical v1.1 Phase 4–8 set.

### Solitaire (Klondike)

- [x] **SOL-01**: Player can deal a standard Klondike solitaire game (random shuffle)
- [x] **SOL-02**: Player can choose Klondike Draw 1 or Draw 3 at launch
- [x] **SOL-03**: Player can drag cards between tableau columns (descending, alternating colors)
- [x] **SOL-04**: Player can move cards to foundation piles (A→K per suit)
- [x] **SOL-05**: Player can double-click/tap to auto-send eligible cards to foundation
- [x] **SOL-06**: Win detection — all 52 cards moved to foundation
- [x] **SOL-07**: Empty columns accept Kings only
- [x] **SOL-08**: Player can start a new game at any time
- [x] **SOL-09**: Solitaire game state persists in localStorage (survives refresh)

### Word Guess

- [x] **WRD-01**: Player can guess a word in 6 tries with 🟩🟨⬜ visual feedback per letter
- [x] **WRD-02**: On-screen keyboard updates with per-letter state colors
- [x] **WRD-03**: Player can choose word size (5–10 letters) on the launch view
- [x] **WRD-04**: Daily mode — one shared word per day (seed from date, deterministic)
- [x] **WRD-05**: Endless/random mode — random word on demand with chosen length
- [x] **WRD-06**: Hard mode — correctly placed letters must be reused in subsequent guesses
- [x] **WRD-07**: Daily mode persists per date/length; endless mode resumes from one shared random-session slot
- [x] **WRD-08**: Invalid word detection (not in dictionary) shows visual feedback (shake)

### Engagement Package (`@pasttime/domain/engagement`)

Shared domain package for per-game streak and stats computation. Game-agnostic — each game uses it independently.

- [x] **ENG-01**: Engagement package exports types for `StreakRecord`, `StatsSnapshot`, and `DailyCompletion`
- [x] **ENG-02**: `computeStreak(dailyCompletions[])` returns current and longest streak from an ordered list of daily completion timestamps
- [x] **ENG-03**: `computeStats(sessionHistory[])` returns win rate, total solves, and solve-time distribution from session data
- [x] **ENG-04**: Streak and stats data persist per game in localStorage (separate keys per game)
- [x] **ENG-05**: Day boundary detection reuses `getDailySeed`/`isNewDay` from `@pasttime/domain/daily`

### Per-Game Streaks

- [x] **STK-01**: Crossword tracks its own daily streak (current + longest)
- [x] **STK-02**: Solitaire tracks its own daily streak. Daily Draw 1 and Draw 3 wins count as one UTC day. Random wins are not recorded.
- [x] **STK-03**: Word Guess tracks its own daily streak (current + longest)
- [x] **STK-04**: Streak lost when a daily puzzle is not completed before the next UTC day
- [x] **STK-05**: Streak data persisted per game in localStorage

### Per-Game Stats

- [x] **STA-01**: Crossword stats page — total solves, win rate, average solve time, streak, comparative ranking
- [x] **STA-02**: Solitaire stats page — total wins/games, win rate, average time, best moves, streak
- [x] **STA-03**: Word Guess stats page — total solves, win rate, guess distribution, streak, comparative ranking
- [x] **STA-04**: Stats page accessible from each game's launch view
- [x] **STA-05**: Stats persist per game in localStorage

### Comparative Rankings ("Better than X%")

- [x] **CMP-01**: After solving a daily puzzle, show "You are better than X% of players" for applicable metrics
- [x] **CMP-02**: Stats page shows per-metric comparative ranking (e.g., "Your streak is longer than 80% of players")
- [x] **CMP-03**: Pre-computed distribution data bundled as static JSON (no server required)
- [x] **CMP-04**: Always shows "You" — no named entries, no ranked list, no 1st/2nd/3rd

### Share Cards

- [x] **SHR-01**: After solving a daily puzzle, player can share a visual result summary
- [x] **SHR-02**: Word Guess share card uses colored emoji squares (Wordle-style pattern)
- [x] **SHR-03**: Crossword share card shows mini filled/empty grid representation
- [x] **SHR-04**: Share card does not reveal puzzle answers
- [x] **SHR-05**: Copy-to-clipboard share option

### Crossword Engagement Hooks

- [x] **ENH-01**: Crossword daily solve is recorded in streak/stats (integrates with engagement package)
- [x] **ENH-02**: Crossword stats page is accessible from launch/play view
- [x] **ENH-03**: Crossword stats show comparative ranking after daily solve

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Daily deal mode for solitaire | Deferred for the original v1.1 cut. Shipped 2026-11-04 as seeded Draw 1 and Draw 3. |
| Timer during play | Deferred for the original v1.1 cut. Shipped 2026-10-03 on Crossword, Klondike, and Sudoku. Word Guess has none. |
| Push notifications | Requires PWA/service worker infra; defer |
| Login / accounts / auth | Anonymous device ID + localStorage throughout |
| Multiplayer for these 3 games | Solo-only for v1.1 |
| Friends leaderboards | Deferred to future milestone |
| Additional games beyond these 3 | Focus on crossword, solitaire, word-guess only |
| Cross-game aggregate streaks/stats | Each game tracks independently; no combined summary |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| SOL-01 | Phase 5 | Complete |
| SOL-02 | Phase 5 | Complete |
| SOL-03 | Phase 5 | Complete |
| SOL-04 | Phase 5 | Complete |
| SOL-05 | Phase 5 | Complete |
| SOL-06 | Phase 5 | Complete |
| SOL-07 | Phase 5 | Complete |
| SOL-08 | Phase 5 | Complete |
| SOL-09 | Phase 5 | Complete |
| WRD-01 | Phase 6 | Complete |
| WRD-02 | Phase 6 | Complete |
| WRD-03 | Phase 6 | Complete |
| WRD-04 | Phase 6 | Complete |
| WRD-05 | Phase 6 | Complete |
| WRD-06 | Phase 6 | Complete |
| WRD-07 | Phase 6 | Complete |
| WRD-08 | Phase 6 | Complete |
| ENG-01 | Phase 4 | Complete |
| ENG-02 | Phase 4 | Complete |
| ENG-03 | Phase 4 | Complete |
| ENG-04 | Phase 4 | Complete |
| ENG-05 | Phase 4 | Complete |
| STK-01 | Phase 7 | Complete |
| STK-02 | Phase 7 | Complete |
| STK-03 | Phase 7 | Complete |
| STK-04 | Phase 7 | Complete |
| STK-05 | Phase 7 | Complete |
| STA-01 | Phase 7 | Complete |
| STA-02 | Phase 7 | Complete |
| STA-03 | Phase 7 | Complete |
| STA-04 | Phase 7 | Complete |
| STA-05 | Phase 7 | Complete |
| CMP-01 | Phase 8 | Complete |
| CMP-02 | Phase 8 | Complete |
| CMP-03 | Phase 8 | Complete |
| CMP-04 | Phase 8 | Complete |
| SHR-01 | Phase 8 | Complete |
| SHR-02 | Phase 8 | Complete |
| SHR-03 | Phase 8 | Complete |
| SHR-04 | Phase 8 | Complete |
| SHR-05 | Phase 8 | Complete |
| ENH-01 | Phase 7 | Complete |
| ENH-02 | Phase 7 | Complete |
| ENH-03 | Phase 7 | Complete |

**Coverage:**

- v1.1 requirements: 44 total
- Mapped to phases: 44
- Unmapped: 0 ✅

---
*Requirements defined: 2026-07-01*
*Last updated: 2026-07-20 to record the separate Sudoku scope extension*
