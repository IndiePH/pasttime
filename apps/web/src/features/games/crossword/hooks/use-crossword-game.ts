"use client"

import { useCallback, useEffect, useMemo, useState } from "react"

import { getDailySeed } from "@pasttime/domain/daily"
import { useDailyRollover } from "@/features/games/hooks/use-daily-rollover"
import { useEngagementRecorder } from "@/features/games/hooks/use-engagement-recorder"
import { useSealPlayClockOnLeave } from "@/features/games/hooks/use-seal-play-clock-on-leave"
import { createHydratedCrosswordGameState } from "@/lib/lexicon/crossword-state"
import { useStorage } from "@/infrastructure/storage"
import type {
  CrosswordCell,
  CrosswordClue,
  CrosswordDirection,
  CrosswordGameState,
  CrosswordGridSize,
  CrosswordRoundMode,
  CrosswordPuzzle,
} from "@pasttime/domain/games/crossword"
import {
  freshPlayClock,
  readStoredPlayClock,
  reconcilePlayClock,
} from "@pasttime/domain/games/shared/play-clock"
import {
  findClueAtCell,
  getCellKey,
  isCellFilled,
  isCrosswordSolved,
  resolveCrosswordStatus,
  resolveDirection,
} from "@pasttime/domain/games/crossword"

export function getCrosswordStorageKey(
  size: CrosswordGridSize,
  mode: CrosswordRoundMode,
  date = new Date()
): string {
  if (mode === "daily") {
    return `crossword:daily:${size}:${getDailySeed(date)}`
  }
  return `crossword:${size}:${mode}`
}

const VALID_STATUSES = new Set(["playing", "won", "lost", "abandoned"])
const CROSSWORD_LETTER_PATTERN = /^[A-Z]$/
const CROSSWORD_ANSWER_PATTERN = /^[A-Z]+$/

type LoadStatus = "loading" | "ready" | "error"

function withHydratedClock(
  state: CrosswordGameState,
  now = Date.now()
): CrosswordGameState {
  return { ...state, ...readStoredPlayClock(state, now) }
}

function applyCrosswordMutation(
  state: CrosswordGameState,
  mutate: (state: CrosswordGameState) => CrosswordGameState
): CrosswordGameState {
  return reconcilePlayClock(state, mutate(state))
}

function isCrosswordCell(value: unknown, row: number, col: number): boolean {
  if (!value || typeof value !== "object") return false
  const cell = value as Record<string, unknown>
  if (cell.type !== "block" && cell.type !== "letter") return false
  if (cell.row !== row || cell.col !== col) return false
  if (cell.type === "block") {
    return cell.answerLetter === undefined && cell.clueNumber === undefined
  }
  if (
    typeof cell.answerLetter !== "string" ||
    !CROSSWORD_LETTER_PATTERN.test(cell.answerLetter)
  ) {
    return false
  }
  if (
    cell.clueNumber !== undefined &&
    (typeof cell.clueNumber !== "number" ||
      !Number.isInteger(cell.clueNumber) ||
      cell.clueNumber < 1)
  ) {
    return false
  }
  return true
}

function parseCrosswordGrid(value: unknown): CrosswordCell[][] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const size = value.length
  const grid: CrosswordCell[][] = []
  for (let row = 0; row < size; row += 1) {
    const cells = value[row]
    if (!Array.isArray(cells) || cells.length !== size) return null
    for (let col = 0; col < size; col += 1) {
      if (!isCrosswordCell(cells[col], row, col)) return null
    }
    grid.push(cells as CrosswordCell[])
  }
  return grid
}

function isCrosswordClue(
  value: unknown,
  direction: "across" | "down",
  grid: CrosswordCell[][]
): value is CrosswordClue {
  if (!value || typeof value !== "object") return false
  const clue = value as Record<string, unknown>
  const answer = clue.answer
  const row = clue.row
  const col = clue.col
  if (typeof clue.id !== "string" || clue.id.length === 0) return false
  if (
    typeof clue.number !== "number" ||
    !Number.isInteger(clue.number) ||
    clue.number < 1
  ) {
    return false
  }
  if (clue.direction !== direction) return false
  if (typeof clue.text !== "string") return false
  if (
    typeof answer !== "string" ||
    answer.length === 0 ||
    !CROSSWORD_ANSWER_PATTERN.test(answer)
  ) {
    return false
  }
  if (
    typeof row !== "number" ||
    !Number.isInteger(row) ||
    typeof col !== "number" ||
    !Number.isInteger(col)
  ) {
    return false
  }
  const start = grid[row]?.[col]
  if (!start || start.type !== "letter" || start.clueNumber !== clue.number) {
    return false
  }
  const rowStep = direction === "down" ? 1 : 0
  const colStep = direction === "across" ? 1 : 0
  for (let index = 0; index < answer.length; index += 1) {
    const cell = grid[row + rowStep * index]?.[col + colStep * index]
    if (
      !cell ||
      cell.type !== "letter" ||
      cell.answerLetter !== answer[index]
    ) {
      return false
    }
  }
  return true
}

function isCrosswordInputs(
  value: unknown,
  grid: CrosswordCell[][]
): value is Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false
  for (const [key, letter] of Object.entries(value)) {
    if (typeof letter !== "string" || !CROSSWORD_LETTER_PATTERN.test(letter)) {
      return false
    }
    const parts = key.split(",")
    if (parts.length !== 2) return false
    const row = Number(parts[0])
    const col = Number(parts[1])
    if (!Number.isInteger(row) || !Number.isInteger(col)) return false
    if (key !== getCellKey(row, col)) return false
    if (grid[row]?.[col]?.type !== "letter") return false
  }
  return true
}

function isCrosswordGameState(value: unknown): value is CrosswordGameState {
  if (!value || typeof value !== "object") return false
  const record = value as Record<string, unknown>
  const puzzleRecord = record.puzzle
  if (!puzzleRecord || typeof puzzleRecord !== "object") return false
  const puzzle = puzzleRecord as Record<string, unknown>
  if (typeof puzzle.id !== "string" || puzzle.id.length === 0) return false
  const grid = parseCrosswordGrid(puzzle.grid)
  if (!grid) return false
  if (!Array.isArray(puzzle.across) || !Array.isArray(puzzle.down)) {
    return false
  }
  if (!puzzle.across.every((clue) => isCrosswordClue(clue, "across", grid))) {
    return false
  }
  if (!puzzle.down.every((clue) => isCrosswordClue(clue, "down", grid))) {
    return false
  }
  const clueIds = new Set<string>()
  for (const clue of [...puzzle.across, ...puzzle.down]) {
    const id = (clue as CrosswordClue).id
    if (clueIds.has(id)) return false
    clueIds.add(id)
  }

  const inputs = record.inputs
  if (!isCrosswordInputs(inputs, grid)) return false
  if (typeof record.status !== "string" || !VALID_STATUSES.has(record.status)) {
    return false
  }
  const solvedPuzzle: CrosswordPuzzle = {
    id: puzzle.id,
    grid,
    across: puzzle.across as CrosswordClue[],
    down: puzzle.down as CrosswordClue[],
  }
  if (record.status === "won" && !isCrosswordSolved(solvedPuzzle, inputs)) {
    return false
  }

  const activeCell = record.activeCell
  if (activeCell !== undefined) {
    if (!activeCell || typeof activeCell !== "object") return false
    const cell = activeCell as Record<string, unknown>
    const row = cell.row
    const col = cell.col
    if (
      typeof row !== "number" ||
      !Number.isInteger(row) ||
      typeof col !== "number" ||
      !Number.isInteger(col) ||
      grid[row]?.[col]?.type !== "letter"
    ) {
      return false
    }
  }

  const activeClue = record.activeClue
  if (activeClue !== undefined) {
    if (!activeClue || typeof activeClue !== "object") return false
    const clue = activeClue as Record<string, unknown>
    const direction = clue.direction
    const number = clue.number
    if (direction !== "across" && direction !== "down") return false
    if (typeof number !== "number" || !Number.isInteger(number) || number < 1) {
      return false
    }
    const clues =
      direction === "across"
        ? (puzzle.across as CrosswordClue[])
        : (puzzle.down as CrosswordClue[])
    if (!clues.some((item) => item.number === number)) return false
  }

  for (const field of ["elapsedMs", "startedAt"] as const) {
    const clockValue = record[field]
    if (
      clockValue !== undefined &&
      (typeof clockValue !== "number" ||
        !Number.isFinite(clockValue) ||
        clockValue < 0)
    ) {
      return false
    }
  }

  return true
}

export function useCrosswordGame(
  size: CrosswordGridSize,
  mode: CrosswordRoundMode
) {
  const storage = useStorage()
  const dailyRollover = useDailyRollover(mode === "daily")
  const { roundDate } = dailyRollover
  const storageKey = useMemo(
    () => getCrosswordStorageKey(size, mode, roundDate),
    [size, mode, roundDate]
  )

  const [gameState, setGameState] = useState<CrosswordGameState | null>(null)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [preferredDirection, setDirection] =
    useState<CrosswordDirection>("across")

  useEffect(() => {
    let cancelled = false

    const stored = storage.get<unknown>(storageKey)
    if (isCrosswordGameState(stored)) {
      queueMicrotask(() => {
        if (cancelled) return
        setGameState(withHydratedClock(stored))
        setLoadedKey(storageKey)
        setLoadError(null)
      })
      return () => {
        cancelled = true
      }
    }

    void createHydratedCrosswordGameState(size, mode, roundDate)
      .then((state) => {
        if (cancelled) return
        setGameState(withHydratedClock(state))
        setLoadedKey(storageKey)
        setLoadError(null)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setLoadedKey(null)
        setLoadError(
          cause instanceof Error ? cause.message : "Failed to load crossword"
        )
      })

    return () => {
      cancelled = true
    }
  }, [size, mode, roundDate, storageKey, retryCount]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode !== "daily" || loadedKey !== storageKey || !gameState) return
    storage.set(storageKey, gameState)
  }, [gameState, loadedKey, storage, storageKey, mode])

  const visibleState = loadedKey === storageKey ? gameState : null

  useSealPlayClockOnLeave(mode === "daily" ? visibleState : null, (sealed) => {
    storage.set(storageKey, sealed)
  })

  const puzzle = gameState?.puzzle
  const activeCell = gameState?.activeCell

  const direction = useMemo(() => {
    if (!puzzle || !activeCell) return preferredDirection
    return resolveDirection(puzzle, activeCell, preferredDirection)
  }, [puzzle, activeCell, preferredDirection])

  const activeClue = useMemo(() => {
    if (!puzzle || !activeCell) return null
    return findClueAtCell(puzzle, activeCell, direction)
  }, [puzzle, activeCell, direction])

  const isStale = loadedKey !== storageKey
  const loadStatus: LoadStatus = loadError
    ? "error"
    : isStale || gameState === null
      ? "loading"
      : "ready"

  const retryLoad = useCallback(() => {
    setLoadedKey(null)
    setLoadError(null)
    setRetryCount((count) => count + 1)
  }, [])

  const newPuzzle = useCallback(() => {
    if (!gameState) return

    if (mode === "daily") {
      setGameState((prev) =>
        prev
          ? {
              ...prev,
              inputs: {},
              status: "playing" as const,
              ...freshPlayClock(),
            }
          : prev
      )
      return
    }

    storage.remove(storageKey)
    setLoadedKey(null)
    setLoadError(null)
    void createHydratedCrosswordGameState(size, "random")
      .then((state) => {
        setGameState(withHydratedClock(state))
        setLoadedKey(storageKey)
        setLoadError(null)
      })
      .catch((cause: unknown) => {
        setLoadedKey(null)
        setLoadError(
          cause instanceof Error ? cause.message : "Failed to load crossword"
        )
      })
  }, [gameState, mode, size, storageKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const updateInput = useCallback((row: number, col: number, value: string) => {
    setGameState((prev) => {
      if (!prev || !isCellFilled(prev.puzzle, row, col)) return prev

      const cellKey = getCellKey(row, col)
      const newInputs = { ...prev.inputs }
      if (value) {
        newInputs[cellKey] = value.toUpperCase()
      } else {
        delete newInputs[cellKey]
      }

      return applyCrosswordMutation(prev, (current) => ({
        ...current,
        inputs: newInputs,
        status: resolveCrosswordStatus(
          current.puzzle,
          newInputs,
          current.status
        ),
      }))
    })
  }, [])

  const recheckStatus = useCallback(() => {
    setGameState((prev) => {
      if (!prev) return prev
      const next = resolveCrosswordStatus(prev.puzzle, prev.inputs, prev.status)
      return next === prev.status
        ? prev
        : applyCrosswordMutation(prev, (current) => ({
            ...current,
            status: next,
          }))
    })
  }, [])

  const setActiveCell = useCallback(
    (cell: { row: number; col: number } | null) => {
      setGameState((prev) => {
        if (!prev) return prev
        return applyCrosswordMutation(prev, (current) => ({
          ...current,
          activeCell: cell ?? undefined,
        }))
      })
    },
    []
  )

  const blocks =
    gameState?.puzzle.grid.flatMap((row, r) =>
      row
        .map((cell, c) => (cell.type === "block" ? { row: r, col: c } : null))
        .filter((x): x is { row: number; col: number } => x !== null)
    ) ?? []

  useEngagementRecorder({
    gameId: "crossword",
    variant: String(size),
    status: visibleState?.status ?? "playing",
    isDaily: mode === "daily",
    time:
      visibleState?.status === "won"
        ? Math.floor(visibleState.elapsedMs / 1000)
        : undefined,
    completionDate: mode === "daily" ? roundDate : undefined,
  })

  return {
    gameState: visibleState,
    loadStatus,
    loadError,
    retryLoad,
    newPuzzle,
    updateInput,
    recheckStatus,
    blocks: isStale ? [] : blocks,
    setActiveCell,
    direction,
    setDirection,
    activeClue: isStale ? null : activeClue,
    rollover: {
      showBanner: dailyRollover.showBanner,
      dismiss: dailyRollover.dismiss,
      startNewPuzzle: dailyRollover.startNewPuzzle,
    },
  }
}

export type { CrosswordCell }
