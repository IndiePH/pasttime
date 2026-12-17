# Solitaire

## Launch settings

Modes in `SOLITAIRE_MODES` (`packages/domain/games/solitaire/modes.ts`), synced via `?mode=` on launch and play:

| Mode | Status | Why included |
|------|--------|--------------|
| **Klondike Draw 1** | Playable | Default; one-card stock draws. |
| **Klondike Draw 3** | Playable | Standard harder Klondike variant with a fanned waste pile. |
| **Pyramid** | Preview only | Distinct rules, single deck, no foundations — moderate UI cost. |
| **TriPeaks** | Preview only | Casual, popular, simple ±1 rank rule. |
| **FreeCell** | Playable | All face-up; four free cells and eight tableau columns. |

Draw count is a launch mode, not an in-play toggle. Card skin and auto-stack
preferences persist separately from the active game.

## Klondike runtime

- The hook begins with no dealt state, so SSR and the first client render show
  the same loading board. Storage is read after mount; a valid save is resumed,
  otherwise a random deal is created.
- The stored state must include the selected `drawCount`; missing or mismatched
  saves are discarded.
- Storage/new-deal state is committed from `queueMicrotask` inside the effect,
  avoiding synchronous `setState` in the effect body.
- Draw 1 and Draw 3 share the same engine. Draw 3 supports partial final draws
  and shows up to three fanned waste cards.
- Drag, tap-to-select, double-tap auto-foundation, auto-stack, auto-complete,
  win detection, persistence, a play clock, and a New Game action are implemented.
  Pyramid and TriPeaks have no clock.

## FreeCell runtime

### Template fit note

FreeCell uses the shared launch and play template: `GamePageShell`,
`GameSessionHeader`, `SolitaireSettingsWidget`, `GameLaunchActions`,
`GamePlayShell`, `GamePlaySection`, and `GamePlayFooterActions`. It follows the
daily launch contract with `useDailyCompleted("solitaire", "freecell")` and the
`solitaire:daily:freecell:<dailySeed>` key. It uses the shared card skin and
auto-stack preferences. It has no multiplayer rooms, so Create Room and Join
Room are omitted. It has no stock or waste pile, so the board shows four free
cells and eight tableau columns instead of the Klondike stock/waste row.

- Deal: 52 cards face up. Columns 1–4 hold 7 cards; columns 5–8 hold 6 cards.
- Tableau builds down by alternating color. Any card can start an empty column.
- Foundations build up by suit from ace to king. The top card of a foundation
  can move back to a tableau column or an empty free cell. Free cells hold one
  card each.
- Sequence capacity is `(empty free cells + 1) × 2^(empty columns)`. An empty
  destination column is not counted as extra workspace.
- Daily seed: `hashSeed(getDailySeed(date) + 401)`, separate from Klondike
  Draw 1 (`+97`) and Draw 3 (`+291`).
- Storage: `solitaire:daily:freecell:<YYYYMMDD>` for daily and
  `solitaire:random:freecell` for random. Daily wins record variant `freecell`
  with moves and seconds; random wins record nothing.
- Drag, tap-to-select, double-tap auto-foundation, auto-stack, auto-complete,
  win detection, persistence, a play clock, and a New Game action are implemented.
- Shared card and deck helpers live in `solitaire/card.ts` and
  `solitaire/deck.ts`. Shared drag logic lives in the web feature folder.

## Deferred (not in settings yet)

| Variant | Reason to defer |
|---------|------------------|
| **Spider** | Often two decks / ten columns — heavier deal and UI. |
| **Yukon** | Very close to Klondike; low differentiation. |
| **Forty Thieves** | Hard, slower, niche audience. |
| **Golf / Clock / Canfield** | Lower demand or odd layouts for v1. |

Add a mode by extending `SOLITAIRE_MODES`, `SOLITAIRE_MODE_INFO`, implementing
its domain engine and play surface, and replacing the current coming-soon card.
