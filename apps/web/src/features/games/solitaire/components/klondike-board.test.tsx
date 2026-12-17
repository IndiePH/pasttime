import { fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type {
  KlondikeCard,
  KlondikeState,
} from "@pasttime/domain/games/solitaire"

import { KlondikeBoard } from "./klondike-board"

const drag = vi.hoisted(() => ({
  consumeSuppressedClick: vi.fn(() => false),
}))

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

vi.mock("@/features/games/solitaire/components/klondike-fly-overlay", () => ({
  KlondikeFlyOverlay: () => null,
}))

vi.mock("@/features/games/solitaire/hooks/use-klondike-drag", () => ({
  useKlondikeDrag: () => ({
    dragSession: null,
    getDragSourceProps: () => ({}),
    getDropTargetProps: () => ({}),
    consumeSuppressedClick: drag.consumeSuppressedClick,
    isDragSourceHidden: () => false,
  }),
}))

function card(
  id: string,
  suit: KlondikeCard["suit"],
  rank: number,
  faceUp = true
): KlondikeCard {
  return { id, suit, rank, faceUp }
}

function stateWith(
  tableau: KlondikeCard[][],
  status: KlondikeState["status"] = "playing"
): KlondikeState {
  return {
    stock: [],
    waste: [],
    foundations: [[card("heart-1", "heart", 1)], [], [], []],
    tableau: [
      tableau[0] ?? [],
      tableau[1] ?? [],
      tableau[2] ?? [],
      tableau[3] ?? [],
      tableau[4] ?? [],
      tableau[5] ?? [],
      tableau[6] ?? [],
    ],
    status,
    moves: 0,
    seed: null,
    drawCount: 1,
    elapsedMs: 0,
    startedAt: 0,
  }
}

const foundationFly = {
  isAutoCompleting: false,
  flySessions: [],
  hiddenCardIds: new Set<string>(),
  flyDurationMs: 300,
  handleFlyComplete: vi.fn(),
  handleFlyMeasureFailed: vi.fn(),
}

function renderBoard(
  state: KlondikeState,
  overrides: Partial<{
    autoFoundation: (from: { pile: "tableau"; index: number }) => void
    handleFoundationClick: (from: { pile: "foundation"; index: number }) => void
  }> = {}
) {
  const autoFoundation = overrides.autoFoundation ?? vi.fn()
  const handleFoundationClick = overrides.handleFoundationClick ?? vi.fn()
  const result = render(
    <KlondikeBoard
      state={state}
      selection={null}
      drawOrRecycle={vi.fn()}
      autoFoundation={
        autoFoundation as unknown as React.ComponentProps<
          typeof KlondikeBoard
        >["autoFoundation"]
      }
      handleTableauCardClick={vi.fn()}
      handleWasteClick={vi.fn()}
      handleFoundationClick={
        handleFoundationClick as unknown as React.ComponentProps<
          typeof KlondikeBoard
        >["handleFoundationClick"]
      }
      handleEmptyTableauClick={vi.fn()}
      moveCards={vi.fn(() => false)}
      selectFrom={vi.fn()}
      clearSelection={vi.fn()}
      foundationFly={
        foundationFly as unknown as React.ComponentProps<
          typeof KlondikeBoard
        >["foundationFly"]
      }
    />
  )
  return { ...result, autoFoundation, handleFoundationClick }
}

beforeEach(() => {
  drag.consumeSuppressedClick.mockReset()
  drag.consumeSuppressedClick.mockReturnValue(false)
})

afterEach(() => {
  vi.clearAllMocks()
})

describe("KlondikeBoard", () => {
  it("double-clicking a lower tableau card does not auto-move the top card", () => {
    const state = stateWith([
      [card("spade-3", "spade", 3), card("heart-2", "heart", 2)],
    ])
    const { autoFoundation } = renderBoard(state)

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

  it("ignores the foundation card click that follows a drag", () => {
    drag.consumeSuppressedClick.mockReturnValueOnce(true)
    const state = stateWith([])
    const { handleFoundationClick } = renderBoard(state)

    fireEvent.click(screen.getByRole("button", { name: "Foundation pile 1" }))
    expect(handleFoundationClick).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Foundation pile 1" }))
    expect(handleFoundationClick).toHaveBeenCalledWith({
      pile: "foundation",
      index: 0,
    })
  })

  it("makes the board non-interactive after a win", () => {
    const { container } = renderBoard(stateWith([], "won"))

    expect(container.querySelector(".klondike-board")?.className).toContain(
      "pointer-events-none"
    )
  })
})
