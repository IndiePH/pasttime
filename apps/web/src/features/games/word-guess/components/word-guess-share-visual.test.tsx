import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import type { WordGuessGuessEvaluation } from "@pasttime/domain/games/word-guess"

import { WordGuessShareVisual } from "./word-guess-share-visual"

const guesses: WordGuessGuessEvaluation[] = [
  {
    guess: "CRANE",
    isCorrect: false,
    letters: [
      { letter: "C", state: "absent" },
      { letter: "R", state: "present" },
      { letter: "A", state: "absent" },
      { letter: "N", state: "present" },
      { letter: "E", state: "correct" },
    ],
  },
  {
    guess: "STORE",
    isCorrect: true,
    letters: [
      { letter: "S", state: "correct" },
      { letter: "T", state: "correct" },
      { letter: "O", state: "correct" },
      { letter: "R", state: "correct" },
      { letter: "E", state: "correct" },
    ],
  },
]

afterEach(cleanup)

describe("WordGuessShareVisual", () => {
  it("shows the emoji pattern and score without leaking guess words", () => {
    render(<WordGuessShareVisual guesses={guesses} maxTries={6} />)

    expect(screen.getByText("Pasttime Word Guess")).toBeInTheDocument()
    expect(screen.getByText("2/6")).toBeInTheDocument()
    const pattern = screen.getByRole("img", {
      name: "Word guess pattern with 2 guesses",
    })
    expect(pattern.textContent).toBe("⬜🟨⬜🟨🟩🟩🟩🟩🟩🟩")
    expect(screen.queryByText(/CRANE|STORE/)).not.toBeInTheDocument()
  })

  it("renders nothing without guesses", () => {
    const { container } = render(
      <WordGuessShareVisual guesses={[]} maxTries={6} />
    )

    expect(container).toBeEmptyDOMElement()
  })
})
