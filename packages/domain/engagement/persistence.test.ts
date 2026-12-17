import { describe, expect, it } from "vitest"

import { addCompletion } from "./persistence"
import type { DailyCompletion } from "./types"

function completion(overrides: Partial<DailyCompletion> = {}): DailyCompletion {
  return {
    date: "2026-12-17",
    game: "solitaire",
    variant: "freecell",
    status: "won",
    timestamp: 1,
    ...overrides,
  }
}

describe("addCompletion", () => {
  it("keeps different variants on the same date", () => {
    const freecell = completion({ variant: "freecell", timestamp: 1 })
    const klondike = completion({ variant: "klondike-draw1", timestamp: 2 })

    expect(addCompletion([freecell], klondike)).toEqual([freecell, klondike])
  })

  it("replaces the same date, game, and variant", () => {
    const first = completion({ timestamp: 1, moves: 50 })
    const second = completion({ timestamp: 2, moves: 40 })

    expect(addCompletion([first], second)).toEqual([second])
  })
})
