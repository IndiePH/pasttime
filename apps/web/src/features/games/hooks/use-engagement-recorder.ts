"use client"

import { useEffect, useRef } from "react"
import { useStorage } from "@/infrastructure/storage"
import {
  loadCompletions,
  addCompletion,
  saveCompletions,
  getDateString,
  type DailyCompletion,
} from "@pasttime/domain/engagement"

interface UseEngagementRecorderParams {
  /** Game ID — used as the storage key prefix (e.g. "crossword", "word-guess") */
  gameId: string
  /** Game variant — e.g. crossword size "7", word length "5", solitaire mode "klondike" */
  variant: string
  /** Current game status — the hook watches for transitions to "won" or "lost" */
  status: string | null
  /** Only record completions when the game is in daily mode */
  isDaily: boolean
  /**
   * Record a finished round even when it is not a daily puzzle.
   * Defaults to `isDaily`.
   */
  enabled?: boolean
  /** Optional solve time in seconds */
  time?: number
  /** Optional move count (solitaire) */
  moves?: number
  /** Optional guess distribution array (word guess) */
  guessDistribution?: number[]
  /**
   * UTC date of the completed daily round. Defaults to the current date.
   * Pass the round's date so a win after midnight is not recorded under the
   * new day.
   */
  completionDate?: Date
}

/**
 * Records a DailyCompletion to the engagement persistence layer when a
 * daily game transitions from "playing" to "won" or "lost".
 *
 * Must be used within a StorageProvider context. Uses a ref to track the
 * previous status value so the recording fires only on transition, not on
 * every render.
 *
 * @example
 * ```tsx
 * useEngagementRecorder({
 *   gameId: "crossword",
 *   variant: String(gridSize),
 *   status: gameState.status,
 *   isDaily: mode === "daily",
 * })
 * ```
 */
export function useEngagementRecorder({
  gameId,
  variant,
  status,
  isDaily,
  enabled,
  time,
  moves,
  guessDistribution,
  completionDate,
}: UseEngagementRecorderParams): void {
  const storage = useStorage()
  const prevStatusRef = useRef<string | null>(null)
  const shouldRecord = enabled ?? isDaily

  useEffect(() => {
    if (!shouldRecord) return

    const prevStatus = prevStatusRef.current
    prevStatusRef.current = status

    // Ignore initial render, loading, and non-transitions
    if (!status || status === prevStatus || prevStatus === null) return

    // Only record terminal statuses
    if (status !== "won" && status !== "lost") return

    const recordedAt = new Date()
    const completion: DailyCompletion = {
      date: getDateString(completionDate ?? recordedAt),
      game: gameId,
      variant,
      status,
      timestamp: recordedAt.getTime(),
      ...(time !== undefined && { time }),
      ...(moves !== undefined && { moves }),
      ...(guessDistribution !== undefined && { guessDistribution }),
    }

    const completions = loadCompletions(storage, gameId)
    const existing = completions.find(
      (item) =>
        item.date === completion.date &&
        item.game === completion.game &&
        item.variant === completion.variant &&
        item.status === completion.status
    )
    if (existing) return

    const updated = addCompletion(completions, completion)
    saveCompletions(storage, gameId, updated)
  }, [
    status,
    shouldRecord,
    gameId,
    variant,
    time,
    moves,
    guessDistribution,
    completionDate,
    storage,
  ])
}
