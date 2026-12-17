import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useDailyRollover } from "./use-daily-rollover"

describe("useDailyRollover", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-12-16T23:59:00.000Z"))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("keeps the round date and shows the banner after UTC midnight", () => {
    const { result } = renderHook(() => useDailyRollover(true))

    expect(result.current.showBanner).toBe(false)
    expect(result.current.roundDate.toISOString()).toBe(
      "2026-12-16T23:59:00.000Z"
    )

    vi.setSystemTime(new Date("2026-12-17T00:01:00.000Z"))
    act(() => {
      window.dispatchEvent(new Event("focus"))
    })

    expect(result.current.showBanner).toBe(true)
    expect(result.current.roundDate.toISOString()).toBe(
      "2026-12-16T23:59:00.000Z"
    )
  })

  it("hides the banner on dismiss without changing the round date", () => {
    const { result } = renderHook(() => useDailyRollover(true))

    vi.setSystemTime(new Date("2026-12-17T00:01:00.000Z"))
    act(() => {
      window.dispatchEvent(new Event("focus"))
    })
    expect(result.current.showBanner).toBe(true)

    act(() => {
      result.current.dismiss()
    })

    expect(result.current.showBanner).toBe(false)
    expect(result.current.roundDate.toISOString()).toBe(
      "2026-12-16T23:59:00.000Z"
    )
  })

  it("moves to the new UTC date on startNewPuzzle", () => {
    const { result } = renderHook(() => useDailyRollover(true))

    vi.setSystemTime(new Date("2026-12-17T00:01:00.000Z"))
    act(() => {
      window.dispatchEvent(new Event("focus"))
    })
    expect(result.current.showBanner).toBe(true)

    act(() => {
      result.current.startNewPuzzle()
    })

    expect(result.current.showBanner).toBe(false)
    expect(result.current.roundDate.toISOString()).toBe(
      "2026-12-17T00:01:00.000Z"
    )
  })

  it("does not show the banner outside daily mode", () => {
    const { result } = renderHook(() => useDailyRollover(false))

    vi.setSystemTime(new Date("2026-12-17T00:01:00.000Z"))
    act(() => {
      window.dispatchEvent(new Event("focus"))
    })

    expect(result.current.showBanner).toBe(false)
  })

  it("starts on the current date when switching into daily mode", () => {
    const { result, rerender } = renderHook(
      ({ isDaily }: { isDaily: boolean }) => useDailyRollover(isDaily),
      { initialProps: { isDaily: false } }
    )

    vi.setSystemTime(new Date("2026-12-17T00:01:00.000Z"))
    rerender({ isDaily: true })

    expect(result.current.showBanner).toBe(false)
    expect(result.current.roundDate.toISOString()).toBe(
      "2026-12-17T00:01:00.000Z"
    )
  })
})
