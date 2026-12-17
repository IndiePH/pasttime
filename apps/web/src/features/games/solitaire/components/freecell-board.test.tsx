import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import type {
  FreeCellCard,
  FreeCellState,
} from "@pasttime/domain/games/solitaire"

import { FreeCellBoard } from "./freecell-board"

vi.mock(
  "@/features/games/solitaire/context/solitaire-play-preferences-context",
  () => ({
    useSolitairePlayPreferencesContext: () => ({
      cardVariant: "minimal",
      setCardVariant: () => {},
      autoStackEnabled: false,
      setAutoStackEnabled: () => {},
    }),
  })
)

vi.mock("@/features/games/solitaire/components/solitaire-drag-overlay", () => ({
  SolitaireDragOverlay: () => null,
}))

function card(
  id: string,
  suit: FreeCellCard["suit"],
  rank: number
): FreeCellCard {
  return { id, suit, rank, faceUp: true }
}

function stateWith(tableau: FreeCellCard[][]): FreeCellState {
  return {
    freeCells: [null, null, null, null],
    foundations: [[card("ace-heart", "heart", 1)], [], [], []],
    tableau: [
      tableau[0] ?? [],
      tableau[1] ?? [],
      tableau[2] ?? [],
      tableau[3] ?? [],
      tableau[4] ?? [],
      tableau[5] ?? [],
      tableau[6] ?? [],
      tableau[7] ?? [],
    ],
    status: "playing",
    moves: 0,
    seed: null,
    elapsedMs: 0,
    startedAt: 0,
    autoStackExcludedCardIds: [],
  }
}

describe("FreeCellBoard", () => {
  it("double-clicking a lower tableau card does not auto-move the top card", () => {
    const autoFoundation = vi.fn()
    const state = stateWith([
      [card("black-three", "spade", 3), card("two-heart", "heart", 2)],
    ])

    render(
      <FreeCellBoard
        state={state}
        selection={null}
        autoFoundation={autoFoundation}
        handleTableauCardClick={vi.fn()}
        handleFreeCellClick={vi.fn()}
        handleFoundationClick={vi.fn()}
        handleEmptyTableauClick={vi.fn()}
        moveCards={vi.fn(() => false)}
        selectFrom={vi.fn()}
        clearSelection={vi.fn()}
      />
    )

    fireEvent.doubleClick(
      screen.getByRole("button", { name: "Tableau card spade 3" })
    )
    expect(autoFoundation).not.toHaveBeenCalled()

    fireEvent.doubleClick(
      screen.getByRole("button", { name: "Tableau card heart 2" })
    )
    expect(autoFoundation).toHaveBeenCalledWith({
      pile: "tableau",
      index: 0,
    })
  })
})
