import { describe, expect, it } from "vitest"

import { getDailySeed } from "../../../daily"
import { klondikeDailySeed } from "../klondike/daily"
import { createFreeCellGame } from "./game"
import { freecellDailySeed, getFreeCellStorageKey } from "./daily"

function cardIds(state: ReturnType<typeof createFreeCellGame>): string[] {
  return state.tableau.flatMap((column) => column.map((card) => card.id))
}

describe("freecell daily deal", () => {
  const date = new Date("2026-11-04T15:00:00Z")

  it("deals the same board for the same seed", () => {
    const seed = freecellDailySeed(date)
    const first = createFreeCellGame({ seed })
    const second = createFreeCellGame({ seed })

    expect(cardIds(first)).toEqual(cardIds(second))
    expect(first.seed).toBe(seed)
  })

  it("uses a different seed and board from both Klondike dailies", () => {
    const freecellSeed = freecellDailySeed(date)
    const draw1Seed = klondikeDailySeed(date, 1)
    const draw3Seed = klondikeDailySeed(date, 3)

    expect(freecellSeed).not.toBe(draw1Seed)
    expect(freecellSeed).not.toBe(draw3Seed)
    expect(cardIds(createFreeCellGame({ seed: freecellSeed }))).not.toEqual(
      cardIds(
        createFreeCellGame({
          seed: draw1Seed,
        })
      )
    )
  })

  it("deals a different board on the next UTC date", () => {
    const today = freecellDailySeed(new Date("2026-11-04T23:30:00Z"))
    const tomorrow = freecellDailySeed(new Date("2026-11-05T00:30:00Z"))

    expect(today).not.toBe(tomorrow)
  })

  it("keeps the same seed across hours of one UTC date", () => {
    expect(freecellDailySeed(new Date("2026-11-04T00:30:00Z"))).toBe(
      freecellDailySeed(new Date("2026-11-04T23:30:00Z"))
    )
  })
})

describe("getFreeCellStorageKey", () => {
  const date = new Date("2026-11-04T15:00:00Z")

  it("builds the daily key useDailyCompleted reads", () => {
    expect(getFreeCellStorageKey("daily", date)).toBe(
      `solitaire:daily:freecell:${getDailySeed(date)}`
    )
  })

  it("builds a date-independent random key", () => {
    expect(getFreeCellStorageKey("random", date)).toBe(
      "solitaire:random:freecell"
    )
  })
})
