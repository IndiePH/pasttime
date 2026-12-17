import { renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  getEngagementStorageKey,
  type DailyCompletion,
} from "@pasttime/domain/engagement"

import { useEngagementRecorder } from "./use-engagement-recorder"

const storageMap = new Map<string, unknown>()

vi.mock("@/infrastructure/storage", () => ({
  useStorage: () => ({
    get: <T,>(key: string) => (storageMap.get(key) as T) ?? null,
    set: <T,>(key: string, value: T) => {
      storageMap.set(key, value)
    },
    remove: (key: string) => {
      storageMap.delete(key)
    },
    clear: () => {
      storageMap.clear()
    },
  }),
}))

type RecorderProps = Parameters<typeof useEngagementRecorder>[0]

function storedCompletions(gameId = "solitaire"): DailyCompletion[] {
  return (
    (storageMap.get(getEngagementStorageKey(gameId)) as
      | DailyCompletion[]
      | undefined) ?? []
  )
}

function renderRecorder(initialProps: RecorderProps) {
  return renderHook((props: RecorderProps) => useEngagementRecorder(props), {
    initialProps,
  })
}

describe("useEngagementRecorder", () => {
  beforeEach(() => {
    storageMap.clear()
  })

  it("keeps FreeCell and Klondike daily completions on the same date", () => {
    const freecell = renderRecorder({
      gameId: "solitaire",
      variant: "freecell",
      status: "playing",
      isDaily: true,
      moves: 50,
      time: 60,
    })
    freecell.rerender({
      gameId: "solitaire",
      variant: "freecell",
      status: "won",
      isDaily: true,
      moves: 50,
      time: 60,
    })
    freecell.unmount()

    const klondike = renderRecorder({
      gameId: "solitaire",
      variant: "klondike-draw1",
      status: "playing",
      isDaily: true,
      moves: 70,
      time: 80,
    })
    klondike.rerender({
      gameId: "solitaire",
      variant: "klondike-draw1",
      status: "won",
      isDaily: true,
      moves: 70,
      time: 80,
    })

    expect(storedCompletions().map((item) => item.variant)).toEqual([
      "freecell",
      "klondike-draw1",
    ])
  })

  it("does not write when mounted with an already-won status", () => {
    renderRecorder({
      gameId: "solitaire",
      variant: "freecell",
      status: "won",
      isDaily: true,
      moves: 50,
      time: 60,
    })

    expect(storedCompletions()).toHaveLength(0)
  })

  it("does not write when status moves from loading to won", () => {
    const { rerender } = renderRecorder({
      gameId: "solitaire",
      variant: "freecell",
      status: null,
      isDaily: true,
      moves: 50,
      time: 60,
    })
    rerender({
      gameId: "solitaire",
      variant: "freecell",
      status: "won",
      isDaily: true,
      moves: 50,
      time: 60,
    })

    expect(storedCompletions()).toHaveLength(0)
  })

  it("records a win under the round's date when the clock is past midnight", () => {
    const roundDate = new Date("2026-12-16T23:30:00.000Z")
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-12-17T00:05:00.000Z"))
    try {
      const { rerender } = renderRecorder({
        gameId: "sudoku",
        variant: "easy",
        status: "playing",
        isDaily: true,
        completionDate: roundDate,
      })
      rerender({
        gameId: "sudoku",
        variant: "easy",
        status: "won",
        isDaily: true,
        completionDate: roundDate,
      })

      expect(storedCompletions("sudoku")[0]?.date).toBe("2026-12-16")
    } finally {
      vi.useRealTimers()
    }
  })

  it("does not rewrite an existing identical completion", () => {
    const existing: DailyCompletion = {
      date: new Date().toISOString().slice(0, 10),
      game: "solitaire",
      variant: "freecell",
      status: "won",
      timestamp: 1,
      moves: 50,
      time: 60,
    }
    storageMap.set(getEngagementStorageKey("solitaire"), [existing])
    const before = storedCompletions()

    const { rerender } = renderRecorder({
      gameId: "solitaire",
      variant: "freecell",
      status: "playing",
      isDaily: true,
      moves: 50,
      time: 60,
    })
    rerender({
      gameId: "solitaire",
      variant: "freecell",
      status: "won",
      isDaily: true,
      moves: 50,
      time: 60,
    })

    expect(storedCompletions()).toBe(before)
  })
})
