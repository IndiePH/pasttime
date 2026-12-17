import { createSolitaireDeck, shuffleSolitaireDeck } from "../deck"

import type { FreeCellState } from "./types"

export function dealFreeCellState(seed: number | null): FreeCellState {
  const shuffled = shuffleSolitaireDeck(createSolitaireDeck(), seed)
  const tableau: FreeCellState["tableau"] = [[], [], [], [], [], [], [], []]
  let cursor = 0

  for (let row = 0; row < 7; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      if (row === 6 && column >= 4) {
        continue
      }

      const card = shuffled[cursor]
      cursor += 1
      if (!card) {
        throw new Error("Deck exhausted during FreeCell deal")
      }

      tableau[column].push({
        ...card,
        faceUp: true,
      })
    }
  }

  return {
    freeCells: [null, null, null, null],
    foundations: [[], [], [], []],
    tableau,
    status: "playing",
    moves: 0,
    seed,
    elapsedMs: 0,
    startedAt: Date.now(),
    autoStackExcludedCardIds: [],
  }
}
