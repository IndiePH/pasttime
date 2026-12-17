import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import type { CrosswordPuzzle } from "@pasttime/domain/games/crossword"

import { CrosswordShareVisual } from "./crossword-share-visual"

const miniPuzzle: CrosswordPuzzle = {
  id: "mini",
  across: [],
  down: [],
  grid: [
    [
      { type: "block", row: 0, col: 0 },
      { type: "letter", row: 0, col: 1, answerLetter: "A" },
      { type: "letter", row: 0, col: 2, answerLetter: "B" },
    ],
    [
      { type: "letter", row: 1, col: 0, answerLetter: "C" },
      { type: "letter", row: 1, col: 1, answerLetter: "D" },
      { type: "block", row: 1, col: 2 },
    ],
  ],
}

afterEach(cleanup)

describe("CrosswordShareVisual", () => {
  it("renders a mini block, filled, and empty grid without answer letters", () => {
    const { container } = render(
      <CrosswordShareVisual
        puzzle={miniPuzzle}
        inputs={{ "0,1": "X", "1,0": "Z" }}
      />
    )

    const grid = screen.getByRole("img", {
      name: "Crossword 2×3 grid: 2 filled, 2 empty, 2 blocks",
    })
    expect(grid.textContent).toBe("")
    const states = Array.from(
      container.querySelectorAll("[data-cell-state]"),
      (cell) => cell.getAttribute("data-cell-state")
    )
    expect(states).toEqual([
      "block",
      "filled",
      "empty",
      "filled",
      "empty",
      "block",
    ])
    expect(screen.getByText("Pasttime Crossword")).toBeInTheDocument()
    expect(screen.getByText("2×3")).toBeInTheDocument()
  })
})
