import { describe, expect, it } from "vitest"

import {
  applyFreeCellAutoStack,
  applyFreeCellMove,
  createFreeCellGame,
  getFreeCellAutoFoundationMove,
  isFreeCellAutoCompleteReady,
} from "./game"
import { getFreeCellMoveCapacity } from "./rules"
import type { FreeCellCard, FreeCellState } from "./types"

function card(
  id: string,
  suit: FreeCellCard["suit"],
  rank: number,
  faceUp = true
): FreeCellCard {
  return { id, suit, rank, faceUp }
}

type TestOverrides = Omit<
  Partial<FreeCellState>,
  "freeCells" | "foundations" | "tableau"
> & {
  freeCells?: (FreeCellCard | null)[]
  foundations?: FreeCellCard[][]
  tableau?: FreeCellCard[][]
}

function baseState(overrides: TestOverrides = {}): FreeCellState {
  const { freeCells: cells, foundations: fo, tableau: ta, ...rest } = overrides
  const freeCells: FreeCellState["freeCells"] = [
    cells?.[0] ?? null,
    cells?.[1] ?? null,
    cells?.[2] ?? null,
    cells?.[3] ?? null,
  ]
  const foundations: FreeCellState["foundations"] = [
    fo?.[0] ?? [],
    fo?.[1] ?? [],
    fo?.[2] ?? [],
    fo?.[3] ?? [],
  ]
  const tableau: FreeCellState["tableau"] = [
    ta?.[0] ?? [],
    ta?.[1] ?? [],
    ta?.[2] ?? [],
    ta?.[3] ?? [],
    ta?.[4] ?? [],
    ta?.[5] ?? [],
    ta?.[6] ?? [],
    ta?.[7] ?? [],
  ]

  return {
    freeCells,
    foundations,
    tableau,
    status: "playing",
    moves: 0,
    seed: 42,
    elapsedMs: 0,
    startedAt: 0,
    ...rest,
  }
}

function fullSuit(suit: FreeCellCard["suit"]): FreeCellCard[] {
  return Array.from({ length: 13 }, (_, index) =>
    card(`${suit}-${index}`, suit, index + 1)
  )
}

function fillColumns(): FreeCellCard[][] {
  return Array.from({ length: 6 }, (_, index) => [
    card(`filler-${index}`, "club", index + 2),
  ])
}

describe("createFreeCellGame", () => {
  it("deals 52 face-up cards across eight columns", () => {
    const state = createFreeCellGame({ seed: 99 })
    const tableauCards = state.tableau.flat()
    const uniqueIds = new Set(tableauCards.map((item) => item.id))

    expect(tableauCards).toHaveLength(52)
    expect(uniqueIds.size).toBe(52)
    expect(tableauCards.every((item) => item.faceUp)).toBe(true)
    expect(state.tableau.slice(0, 4).map((column) => column.length)).toEqual([
      7, 7, 7, 7,
    ])
    expect(state.tableau.slice(4).map((column) => column.length)).toEqual([
      6, 6, 6, 6,
    ])
    expect(state.freeCells).toEqual([null, null, null, null])
    expect(state.foundations).toEqual([[], [], [], []])
    expect(state.status).toBe("playing")
    expect(state.moves).toBe(0)
  })

  it("is deterministic for the same seed", () => {
    const first = createFreeCellGame({ seed: 7 })
    const second = createFreeCellGame({ seed: 7 })

    expect(first.tableau.flat().map((item) => item.id)).toEqual(
      second.tableau.flat().map((item) => item.id)
    )
  })
})

describe("applyFreeCellMove", () => {
  it("moves a tableau card into an empty free cell", () => {
    const state = baseState({
      tableau: [[card("t1", "club", 5)], [], [], [], [], [], [], []],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "tableau", index: 0 },
      cardCount: 1,
      to: { pile: "freecell", index: 0 },
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.state.tableau[0]).toHaveLength(0)
      expect(result.state.freeCells[0]?.id).toBe("t1")
      expect(result.state.moves).toBe(1)
    }
  })

  it("rejects a move into an occupied free cell", () => {
    const state = baseState({
      freeCells: [card("held", "heart", 2), null, null, null],
      tableau: [[card("t1", "club", 5)], [], [], [], [], [], [], []],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "tableau", index: 0 },
      cardCount: 1,
      to: { pile: "freecell", index: 0 },
    })

    expect(result).toEqual({ ok: false, reason: "invalid-move" })
  })

  it("moves a free cell card onto a valid tableau column", () => {
    const state = baseState({
      freeCells: [card("held", "heart", 10), null, null, null],
      tableau: [[card("t1", "spade", 11)], [], [], [], [], [], [], []],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "freecell", index: 0 },
      cardCount: 1,
      to: { pile: "tableau", index: 0 },
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.state.freeCells[0]).toBeNull()
      expect(result.state.tableau[0]?.map((item) => item.id)).toEqual([
        "t1",
        "held",
      ])
    }
  })

  it("rejects a tableau card that does not descend by alternating color", () => {
    const state = baseState({
      tableau: [
        [card("t1", "club", 8)],
        [card("t2", "spade", 9)],
        [],
        [],
        [],
        [],
        [],
        [],
      ],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "tableau", index: 1 },
      cardCount: 1,
      to: { pile: "tableau", index: 0 },
    })

    expect(result).toEqual({ ok: false, reason: "invalid-move" })
  })

  it("allows any card to start an empty tableau column", () => {
    const state = baseState({
      tableau: [[card("t1", "club", 5)], [], [], [], [], [], [], []],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "tableau", index: 0 },
      cardCount: 1,
      to: { pile: "tableau", index: 7 },
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.state.tableau[7]?.map((item) => item.id)).toEqual(["t1"])
    }
  })

  it("moves a valid sequence of cards between tableau columns", () => {
    const state = baseState({
      tableau: [
        [card("red-9", "heart", 9), card("black-8", "spade", 8)],
        [card("black-10", "club", 10)],
        [],
        [],
        [],
        [],
        [],
        [],
      ],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "tableau", index: 0 },
      cardCount: 2,
      to: { pile: "tableau", index: 1 },
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.state.tableau[0]).toHaveLength(0)
      expect(result.state.tableau[1]?.map((item) => item.id)).toEqual([
        "black-10",
        "red-9",
        "black-8",
      ])
    }
  })

  it("rejects a sequence that is not in descending alternating order", () => {
    const state = baseState({
      tableau: [
        [card("black-9", "spade", 9), card("black-8", "club", 8)],
        [card("red-10", "heart", 10)],
        [],
        [],
        [],
        [],
        [],
        [],
      ],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "tableau", index: 0 },
      cardCount: 2,
      to: { pile: "tableau", index: 1 },
    })

    expect(result).toEqual({ ok: false, reason: "invalid-move" })
  })

  it("rejects a sequence that exceeds free-cell capacity", () => {
    const state = baseState({
      freeCells: [
        card("held-1", "heart", 1),
        card("held-2", "diamond", 1),
        card("held-3", "club", 1),
        card("held-4", "spade", 1),
      ],
      tableau: [
        [
          card("spade-9", "spade", 9),
          card("heart-8", "heart", 8),
          card("club-7", "club", 7),
        ],
        [card("club-9", "club", 9)],
        ...fillColumns(),
      ],
    })

    expect(getFreeCellMoveCapacity(state, { pile: "tableau", index: 1 })).toBe(
      1
    )

    const rejected = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "tableau", index: 0 },
      cardCount: 2,
      to: { pile: "tableau", index: 1 },
    })
    expect(rejected).toEqual({ ok: false, reason: "invalid-move" })
  })

  it("moves a sequence when empty free cells and columns give capacity", () => {
    const state = baseState({
      freeCells: [
        null,
        card("held-1", "diamond", 1),
        card("held-2", "club", 1),
        null,
      ],
      tableau: [
        [
          card("spade-9", "spade", 9),
          card("heart-8", "heart", 8),
          card("club-7", "club", 7),
        ],
        [card("club-9", "club", 9)],
        ...fillColumns(),
      ],
    })

    expect(getFreeCellMoveCapacity(state, { pile: "tableau", index: 1 })).toBe(
      3
    )

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "tableau", index: 0 },
      cardCount: 2,
      to: { pile: "tableau", index: 1 },
    })
    expect(result.ok).toBe(true)
  })

  it("moves an ace to a foundation and builds up by suit", () => {
    const state = baseState({
      foundations: [[card("ace-heart", "heart", 1)], [], [], []],
      tableau: [[card("two-heart", "heart", 2)], [], [], [], [], [], [], []],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "tableau", index: 0 },
      cardCount: 1,
      to: { pile: "foundation", index: 0 },
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.state.foundations[0]).toHaveLength(2)
      expect(result.state.tableau[0]).toHaveLength(0)
    }
  })

  it("rejects a foundation card that does not follow the suit sequence", () => {
    const state = baseState({
      tableau: [[card("king-heart", "heart", 13)], [], [], [], [], [], [], []],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "tableau", index: 0 },
      cardCount: 1,
      to: { pile: "foundation", index: 0 },
    })

    expect(result).toEqual({ ok: false, reason: "invalid-move" })
  })

  it("moves the top foundation card back to a valid tableau column", () => {
    const state = baseState({
      foundations: [
        [card("ace-heart", "heart", 1), card("two-heart", "heart", 2)],
        [],
        [],
        [],
      ],
      tableau: [[card("black-three", "spade", 3)], [], [], [], [], [], [], []],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "foundation", index: 0 },
      cardCount: 1,
      to: { pile: "tableau", index: 0 },
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.state.foundations[0]?.map((item) => item.id)).toEqual([
        "ace-heart",
      ])
      expect(result.state.tableau[0]?.map((item) => item.id)).toEqual([
        "black-three",
        "two-heart",
      ])
      expect(result.state.moves).toBe(1)
    }
  })

  it("moves the top foundation card back to an empty free cell", () => {
    const state = baseState({
      foundations: [
        [card("ace-heart", "heart", 1), card("two-heart", "heart", 2)],
        [],
        [],
        [],
      ],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "foundation", index: 0 },
      cardCount: 1,
      to: { pile: "freecell", index: 0 },
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.state.foundations[0]?.map((item) => item.id)).toEqual([
        "ace-heart",
      ])
      expect(result.state.freeCells[0]?.id).toBe("two-heart")
    }
  })

  it("rejects a foundation card that cannot be placed on the tableau", () => {
    const state = baseState({
      foundations: [
        [card("ace-heart", "heart", 1), card("two-heart", "heart", 2)],
        [],
        [],
        [],
      ],
      tableau: [[card("red-three", "diamond", 3)], [], [], [], [], [], [], []],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "foundation", index: 0 },
      cardCount: 1,
      to: { pile: "tableau", index: 0 },
    })

    expect(result).toEqual({ ok: false, reason: "invalid-move" })
  })

  it("rejects moving a foundation card to another foundation", () => {
    const state = baseState({
      foundations: [
        [card("ace-heart", "heart", 1)],
        [card("ace-club", "club", 1)],
        [],
        [],
      ],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "foundation", index: 0 },
      cardCount: 1,
      to: { pile: "foundation", index: 1 },
    })

    expect(result).toEqual({ ok: false, reason: "invalid-move" })
  })

  it("rejects moving more than one card from a foundation", () => {
    const state = baseState({
      foundations: [
        [card("ace-heart", "heart", 1), card("two-heart", "heart", 2)],
        [],
        [],
        [],
      ],
    })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "foundation", index: 0 },
      cardCount: 2,
      to: { pile: "tableau", index: 0 },
    })

    expect(result).toEqual({ ok: false, reason: "invalid-move" })
  })

  it("does not auto-move a card from a foundation", () => {
    const state = baseState({
      foundations: [[card("ace-heart", "heart", 1)], [], [], []],
    })

    expect(
      getFreeCellAutoFoundationMove(state, {
        pile: "foundation",
        index: 0,
      })
    ).toBeNull()
  })

  it("auto-moves a playable card to its foundation", () => {
    const state = baseState({
      freeCells: [card("ace-heart", "heart", 1), null, null, null],
    })

    const move = getFreeCellAutoFoundationMove(state, {
      pile: "freecell",
      index: 0,
    })
    expect(move).toEqual({
      type: "auto-foundation",
      from: { pile: "freecell", index: 0 },
    })

    const result = applyFreeCellMove(state, move as NonNullable<typeof move>)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.state.freeCells[0]).toBeNull()
      expect(result.state.foundations[0]?.[0]?.id).toBe("ace-heart")
    }
  })

  it("marks the game won when the final foundation card is played", () => {
    const state = baseState({
      foundations: [
        fullSuit("club"),
        fullSuit("diamond"),
        fullSuit("heart"),
        fullSuit("spade").slice(0, 12),
      ],
      freeCells: [card("last-spade", "spade", 13), null, null, null],
    })

    const result = applyFreeCellMove(state, {
      type: "auto-foundation",
      from: { pile: "freecell", index: 0 },
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.state.status).toBe("won")
    }
  })

  it("rejects moves after the game is won", () => {
    const state = baseState({ status: "won" })

    const result = applyFreeCellMove(state, {
      type: "move",
      from: { pile: "tableau", index: 0 },
      cardCount: 1,
      to: { pile: "freecell", index: 0 },
    })

    expect(result).toEqual({ ok: false, reason: "game-complete" })
  })
})

describe("applyFreeCellAutoStack", () => {
  it("moves playable free-cell and tableau cards to foundations", () => {
    const state = baseState({
      freeCells: [card("ace-heart", "heart", 1), null, null, null],
      foundations: [[card("ace-club", "club", 1)], [], [], []],
      tableau: [[card("two-club", "club", 2)], [], [], [], [], [], [], []],
    })

    const next = applyFreeCellAutoStack(state)

    expect(next.foundations[0]).toHaveLength(2)
    expect(next.foundations[1]?.[0]?.id).toBe("ace-heart")
    expect(next.tableau[0]).toHaveLength(0)
    expect(next.freeCells[0]).toBeNull()
    expect(next.moves).toBe(2)
  })

  it("returns the same state when no auto move exists", () => {
    const state = baseState({
      tableau: [[card("five-club", "club", 5)], [], [], [], [], [], [], []],
    })

    const next = applyFreeCellAutoStack(state)

    expect(next).toBe(state)
  })
})

describe("isFreeCellAutoCompleteReady", () => {
  it("is true when foundation moves alone finish the game", () => {
    const state = baseState({
      foundations: [
        fullSuit("club"),
        fullSuit("diamond"),
        fullSuit("heart"),
        fullSuit("spade").slice(0, 12),
      ],
      freeCells: [card("last-spade", "spade", 13), null, null, null],
    })

    expect(isFreeCellAutoCompleteReady(state)).toBe(true)
  })

  it("is false when a needed card is buried in a tableau column", () => {
    const state = baseState({
      foundations: [
        fullSuit("club"),
        fullSuit("diamond"),
        fullSuit("heart"),
        fullSuit("spade").slice(0, 12),
      ],
      tableau: [
        [card("last-spade", "spade", 13), card("blocker", "diamond", 4)],
        [],
        [],
        [],
        [],
        [],
        [],
        [],
      ],
    })

    expect(isFreeCellAutoCompleteReady(state)).toBe(false)
  })

  it("is false when the game is already won", () => {
    const state = baseState({
      status: "won",
      foundations: [
        fullSuit("club"),
        fullSuit("diamond"),
        fullSuit("heart"),
        fullSuit("spade"),
      ],
    })

    expect(isFreeCellAutoCompleteReady(state)).toBe(false)
  })
})
