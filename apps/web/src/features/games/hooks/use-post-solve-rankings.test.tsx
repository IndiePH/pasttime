import { renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  getEngagementStorageKey,
  type DailyCompletion,
} from "@pasttime/domain/engagement"

import { usePostSolveRankings } from "./use-post-solve-rankings"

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

function todayCompletion(): DailyCompletion {
  return {
    date: new Date().toISOString().slice(0, 10),
    game: "word-guess",
    variant: "5",
    status: "won",
    timestamp: Date.now(),
    guessDistribution: [0, 1, 0, 0, 0, 0],
  }
}

describe("usePostSolveRankings", () => {
  beforeEach(() => {
    storageMap.clear()
  })

  it("re-reads completions when the refresh key changes", () => {
    const { result, rerender } = renderHook(
      ({ refreshKey, tries }: { refreshKey: boolean; tries?: number }) =>
        usePostSolveRankings("word-guess", refreshKey, tries),
      {
        initialProps: {
          refreshKey: false,
          tries: undefined as number | undefined,
        },
      }
    )

    expect(result.current).toEqual([])

    storageMap.set(getEngagementStorageKey("word-guess"), [todayCompletion()])
    rerender({ refreshKey: true, tries: 2 })

    expect(result.current.map((ranking) => ranking.metric)).toEqual([
      "streak",
      "winRate",
      "tries",
    ])

    const triesAtTwo = result.current.find(
      (ranking) => ranking.metric === "tries"
    )?.percentile
    rerender({ refreshKey: true, tries: 6 })
    const triesAtSix = result.current.find(
      (ranking) => ranking.metric === "tries"
    )?.percentile

    expect(triesAtTwo).toBeGreaterThan(triesAtSix ?? 0)
  })
})
