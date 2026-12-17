"use client"

import * as React from "react"

import {
  backspaceTypeRushCharacter,
  createTypeRushRound,
  getTypeRushElapsedMs,
  getTypeRushMetrics,
  getTypeRushStorageKey,
  parseStoredTypeRushRound,
  sealTypeRushRound,
  submitTypeRushCharacter,
  TYPE_RUSH_CONTENT_TYPE_DEFAULT,
  type TypeRushRoundMode,
  type TypeRushContentType,
  type TypeRushRoundState,
} from "@pasttime/domain/games/type-rush"
import { useEngagementRecorder } from "@/features/games/hooks/use-engagement-recorder"
import { useDailyRollover } from "@/features/games/hooks/use-daily-rollover"
import { useStorage } from "@/infrastructure/storage"

function useLiveElapsed(round: TypeRushRoundState | null): number {
  const [elapsedMs, setElapsedMs] = React.useState(0)

  React.useEffect(() => {
    function syncElapsed() {
      setElapsedMs(round ? getTypeRushElapsedMs(round) : 0)
    }

    syncElapsed()
    if (!round || round.status !== "playing") return

    const interval = window.setInterval(syncElapsed, 250)
    return () => window.clearInterval(interval)
  }, [round])

  return elapsedMs
}

function useSealTypeRushOnLeave(
  round: TypeRushRoundState | null,
  persist: (next: TypeRushRoundState) => void
) {
  const roundRef = React.useRef(round)
  const persistRef = React.useRef(persist)

  React.useLayoutEffect(() => {
    roundRef.current = round
    persistRef.current = persist
  }, [persist, round])

  React.useEffect(() => {
    function seal() {
      const current = roundRef.current
      if (!current || current.status !== "playing") return

      const sealed = sealTypeRushRound(current)
      if (sealed !== current) {
        persistRef.current(sealed)
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "hidden") {
        seal()
      }
    }

    document.addEventListener("visibilitychange", onVisibilityChange)
    window.addEventListener("pagehide", seal)
    return () => {
      seal()
      document.removeEventListener("visibilitychange", onVisibilityChange)
      window.removeEventListener("pagehide", seal)
    }
  }, [])
}

export function useTypeRushGame(
  mode: TypeRushRoundMode,
  contentType: TypeRushContentType = TYPE_RUSH_CONTENT_TYPE_DEFAULT,
  fresh = false
) {
  const storage = useStorage()
  const dailyRollover = useDailyRollover(mode === "daily")
  const { roundDate } = dailyRollover
  const storageKey = React.useMemo(
    () => getTypeRushStorageKey(mode, roundDate, contentType),
    [contentType, mode, roundDate]
  )
  const [round, setRound] = React.useState<TypeRushRoundState | null>(null)
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    const stored =
      fresh && mode === "practice"
        ? null
        : parseStoredTypeRushRound(
            storage.get(storageKey),
            mode,
            Date.now(),
            contentType
          )
    const nextRound =
      stored ??
      createTypeRushRound({
        mode,
        contentType,
        date: roundDate,
        now: Date.now(),
      })

    queueMicrotask(() => {
      if (cancelled) return
      setRound(nextRound)
      setLoadedKey(storageKey)
    })

    return () => {
      cancelled = true
    }
  }, [contentType, fresh, mode, roundDate, storage, storageKey])

  const persist = React.useCallback(
    (next: TypeRushRoundState) => {
      storage.set(storageKey, next)
    },
    [storage, storageKey]
  )

  const visibleRound = loadedKey === storageKey ? round : null

  React.useEffect(() => {
    if (visibleRound) {
      persist(visibleRound)
    }
  }, [persist, visibleRound])

  useSealTypeRushOnLeave(visibleRound, persist)

  const submitCharacter = React.useCallback((actual: string) => {
    setRound((previous) => {
      if (!previous) return previous
      const next = submitTypeRushCharacter(previous, actual)
      return next === previous ? previous : next
    })
  }, [])

  const backspaceCharacter = React.useCallback(() => {
    setRound((previous) => {
      if (!previous) return previous
      const next = backspaceTypeRushCharacter(previous)
      return next === previous ? previous : next
    })
  }, [])

  const restart = React.useCallback(() => {
    storage.remove(storageKey)
    setLoadedKey(null)
    setRound(null)
    queueMicrotask(() => {
      setRound(
        createTypeRushRound({
          mode,
          contentType,
          date: roundDate,
          now: Date.now(),
        })
      )
      setLoadedKey(storageKey)
    })
  }, [contentType, mode, roundDate, storage, storageKey])

  const elapsedMs = useLiveElapsed(round)
  const metrics = visibleRound ? getTypeRushMetrics(visibleRound) : null

  useEngagementRecorder({
    gameId: "type-rush",
    variant:
      contentType === TYPE_RUSH_CONTENT_TYPE_DEFAULT ? "default" : contentType,
    status: visibleRound?.status ?? "playing",
    isDaily: mode === "daily",
    time:
      visibleRound?.status === "won"
        ? Math.floor(visibleRound.elapsedMs / 1000)
        : undefined,
    completionDate: mode === "daily" ? roundDate : undefined,
  })

  return {
    round: visibleRound,
    metrics,
    loadStatus: visibleRound ? ("ready" as const) : ("loading" as const),
    elapsedMs,
    submitCharacter,
    backspaceCharacter,
    restart,
    rollover: {
      showBanner: dailyRollover.showBanner,
      dismiss: dailyRollover.dismiss,
      startNewPuzzle: dailyRollover.startNewPuzzle,
    },
  }
}
