import type { SolitaireCard } from "../card"

export type FreeCellCard = SolitaireCard

export type FreeCellStatus = "playing" | "won"

export type FreeCellFreeCellIndex = 0 | 1 | 2 | 3

export type FreeCellFoundationIndex = 0 | 1 | 2 | 3

export type FreeCellTableauIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7

export type FreeCellPileRef =
  | { pile: "freecell"; index: FreeCellFreeCellIndex }
  | { pile: "foundation"; index: FreeCellFoundationIndex }
  | { pile: "tableau"; index: FreeCellTableauIndex }

export type FreeCellFreeCells = [
  FreeCellCard | null,
  FreeCellCard | null,
  FreeCellCard | null,
  FreeCellCard | null,
]

export type FreeCellTableau = [
  FreeCellCard[],
  FreeCellCard[],
  FreeCellCard[],
  FreeCellCard[],
  FreeCellCard[],
  FreeCellCard[],
  FreeCellCard[],
  FreeCellCard[],
]

export interface FreeCellState {
  freeCells: FreeCellFreeCells
  foundations: [FreeCellCard[], FreeCellCard[], FreeCellCard[], FreeCellCard[]]
  tableau: FreeCellTableau
  status: FreeCellStatus
  moves: number
  seed: number | null
  /** Epoch ms when the current play segment started. */
  startedAt: number
  /** Accumulated elapsed ms from closed segments. */
  elapsedMs: number
  /** Cards moved out of a foundation that auto-stack must not move back. */
  autoStackExcludedCardIds?: string[]
}

export type FreeCellMove =
  | {
      type: "move"
      from: FreeCellPileRef
      cardCount: number
      to: FreeCellPileRef
    }
  | { type: "auto-foundation"; from: FreeCellPileRef }

export type FreeCellMoveResult =
  | { ok: true; state: FreeCellState }
  | { ok: false; reason: FreeCellMoveRejectReason }

export type FreeCellMoveRejectReason = "game-complete" | "invalid-move"
