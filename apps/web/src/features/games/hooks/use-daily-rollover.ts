"use client"

import { useCallback, useEffect, useState } from "react"
import { isNewDay } from "@pasttime/domain/daily"

export const DAILY_ROLLOVER_CHECK_INTERVAL_MS = 60_000

export interface DailyRolloverControls {
  /** True while the stale daily round is open and the banner is not dismissed. */
  showBanner: boolean
  /** Hide the banner without changing the current round. */
  dismiss: () => void
  /** Move to the new UTC day's puzzle and hide the banner. */
  startNewPuzzle: () => void
}

export interface DailyRolloverState extends DailyRolloverControls {
  /** UTC date of the active round (seed, storage key, completion date). */
  roundDate: Date
}

/**
 * Keeps a daily round on the UTC date it started and detects when midnight
 * passes. A win after midnight is still recorded for the round's own date.
 */
export function useDailyRollover(isDaily: boolean): DailyRolloverState {
  const [roundDate, setRoundDate] = useState(() => new Date())
  const [rolledOver, setRolledOver] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [wasDaily, setWasDaily] = useState(isDaily)

  if (wasDaily !== isDaily) {
    setWasDaily(isDaily)
    if (isDaily) {
      setRoundDate(new Date())
      setRolledOver(false)
      setDismissed(false)
    }
  }

  useEffect(() => {
    if (!isDaily) return

    const check = () => {
      if (isNewDay(roundDate, Date.now())) {
        setRolledOver(true)
      }
    }

    check()
    const interval = setInterval(check, DAILY_ROLLOVER_CHECK_INTERVAL_MS)
    window.addEventListener("focus", check)
    return () => {
      clearInterval(interval)
      window.removeEventListener("focus", check)
    }
  }, [isDaily, roundDate])

  const dismiss = useCallback(() => {
    setDismissed(true)
  }, [])

  const startNewPuzzle = useCallback(() => {
    setRoundDate(new Date())
    setRolledOver(false)
    setDismissed(false)
  }, [])

  return {
    roundDate,
    showBanner: isDaily && rolledOver && !dismissed,
    dismiss,
    startNewPuzzle,
  }
}
