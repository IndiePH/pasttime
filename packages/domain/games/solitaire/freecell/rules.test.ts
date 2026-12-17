import { describe, expect, it } from "vitest"

import { getFreeCellMoveCapacity } from "./rules"
import type { FreeCellCard, FreeCellState } from "./types"

function card(
  id: string,
  suit: FreeCellCard["suit"],
  rank: number
): FreeCellCard {
  return { id, suit, rank, faceUp: true }
}

function stateWith(
  overrides: Partial<
    Pick<FreeCellState, "freeCells" | "tableau" | "foundations">
  >
): FreeCellState {
  return {
    freeCells: [null, null, null, null],
    foundations: [[], [], [], []],
    tableau: [[], [], [], [], [], [], [], []],
    status: "playing",
    moves: 0,
    seed: 1,
    startedAt: 0,
    elapsedMs: 0,
    ...overrides,
  }
}

describe("getFreeCellMoveCapacity", () => {
  it("uses free cells plus one when there are no empty columns", () => {
    const state = stateWith({
      freeCells: [card("a", "club", 1), null, null, null],
      tableau: [
        [card("b", "heart", 2)],
        [card("c", "spade", 3)],
        [card("d", "club", 4)],
        [card("e", "diamond", 5)],
        [card("f", "heart", 6)],
        [card("g", "spade", 7)],
        [card("h", "club", 8)],
        [card("i", "diamond", 9)],
      ],
    })

    expect(getFreeCellMoveCapacity(state, { pile: "tableau", index: 0 })).toBe(
      4
    )
  })

  it("does not count an empty destination column as workspace", () => {
    const state = stateWith({
      freeCells: [
        card("a", "club", 1),
        card("b", "diamond", 1),
        card("c", "heart", 1),
        card("d", "spade", 1),
      ],
      tableau: [
        [card("e", "heart", 5)],
        [card("f", "spade", 6)],
        [card("g", "club", 7)],
        [card("h", "diamond", 8)],
        [card("i", "heart", 9)],
        [card("j", "spade", 10)],
        [card("k", "club", 11)],
        [card("l", "diamond", 12)],
      ],
    })

    expect(getFreeCellMoveCapacity(state, { pile: "tableau", index: 0 })).toBe(
      1
    )
    expect(getFreeCellMoveCapacity(state, { pile: "tableau", index: 1 })).toBe(
      1
    )
  })

  it("doubles capacity for each extra empty column", () => {
    const state = stateWith({
      freeCells: [
        null,
        card("held-1", "diamond", 1),
        card("held-2", "heart", 1),
        null,
      ],
      tableau: [
        [card("b", "heart", 2)],
        [card("c", "spade", 3)],
        [],
        [card("d", "club", 4)],
        [card("e", "diamond", 5)],
        [card("f", "heart", 6)],
        [card("g", "spade", 7)],
        [card("h", "club", 8)],
      ],
    })

    expect(getFreeCellMoveCapacity(state, { pile: "tableau", index: 0 })).toBe(
      6
    )
    expect(getFreeCellMoveCapacity(state, { pile: "tableau", index: 2 })).toBe(
      3
    )
  })
})
