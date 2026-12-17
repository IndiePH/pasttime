"use client"

import * as React from "react"

import { PLAYING_CARD_SUITS } from "@pasttime/domain/games"
import {
  applyFreeCellAutoStack,
  applyFreeCellMove,
  createFreeCellGame,
  FREECELL_LAYOUT_ID,
  freecellDailySeed,
  getFreeCellAutoFoundationMove,
  getFreeCellStorageKey,
  isFreeCellAutoCompleteReady,
  type FreeCellCard,
  type FreeCellFoundationIndex,
  type FreeCellFreeCellIndex,
  type FreeCellMove,
  type FreeCellPileRef,
  type FreeCellState,
  type FreeCellTableauIndex,
  type SolitaireRoundMode,
} from "@pasttime/domain/games/solitaire"
import {
  readStoredPlayClock,
  reconcilePlayClock,
} from "@pasttime/domain/games/shared/play-clock"
import { useEngagementRecorder } from "@/features/games/hooks/use-engagement-recorder"
import { useDailyRollover } from "@/features/games/hooks/use-daily-rollover"
import { useSealPlayClockOnLeave } from "@/features/games/hooks/use-seal-play-clock-on-leave"
import { useSolitairePlayPreferencesContext } from "@/features/games/solitaire/context/solitaire-play-preferences-context"
import { useStorage } from "@/infrastructure/storage"

export interface FreeCellSelection {
  from: FreeCellPileRef
  cardCount: number
}

export type FreeCellLoadStatus = "loading" | "ready"

const SUIT_SET = new Set<string>(PLAYING_CARD_SUITS)

function isFreeCellCard(value: unknown): value is FreeCellCard {
  if (!value || typeof value !== "object") {
    return false
  }

  const record = value as Record<string, unknown>
  return (
    typeof record.id === "string" &&
    record.id.length > 0 &&
    typeof record.suit === "string" &&
    SUIT_SET.has(record.suit) &&
    typeof record.rank === "number" &&
    Number.isInteger(record.rank) &&
    record.rank >= 1 &&
    record.rank <= 13 &&
    record.faceUp === true
  )
}

function isCardPile(value: unknown): value is FreeCellCard[] {
  return Array.isArray(value) && value.every((card) => isFreeCellCard(card))
}

function isFoundationPile(value: unknown): value is FreeCellCard[] {
  if (!isCardPile(value)) {
    return false
  }

  const first = value[0]
  return (
    !first ||
    value.every(
      (card, index) => card.suit === first.suit && card.rank === index + 1
    )
  )
}

function isFreeCellState(value: unknown): value is FreeCellState {
  if (!value || typeof value !== "object") {
    return false
  }

  const record = value as Record<string, unknown>
  const freeCells = record.freeCells
  const foundations = record.foundations
  const tableau = record.tableau

  if (!Array.isArray(freeCells) || freeCells.length !== 4) {
    return false
  }
  if (
    !freeCells.every((cell: unknown) => cell === null || isFreeCellCard(cell))
  ) {
    return false
  }

  if (!Array.isArray(foundations) || foundations.length !== 4) {
    return false
  }
  if (!foundations.every((pile: unknown) => isFoundationPile(pile))) {
    return false
  }

  if (!Array.isArray(tableau) || tableau.length !== 8) {
    return false
  }
  if (!tableau.every((column: unknown) => isCardPile(column))) {
    return false
  }

  if (record.status !== "playing" && record.status !== "won") {
    return false
  }
  if (
    typeof record.moves !== "number" ||
    !Number.isInteger(record.moves) ||
    record.moves < 0
  ) {
    return false
  }
  if (
    record.seed !== null &&
    (typeof record.seed !== "number" || !Number.isFinite(record.seed))
  ) {
    return false
  }
  const excludedIds = record.autoStackExcludedCardIds
  if (
    excludedIds !== undefined &&
    (!Array.isArray(excludedIds) ||
      !excludedIds.every((id) => typeof id === "string"))
  ) {
    return false
  }

  const freeCellCards = (freeCells as (FreeCellCard | null)[]).filter(
    (cell): cell is FreeCellCard => cell !== null
  )
  const foundationPiles = foundations as FreeCellCard[][]
  const tableauColumns = tableau as FreeCellCard[][]
  const allCards = [
    ...freeCellCards,
    ...foundationPiles.flat(),
    ...tableauColumns.flat(),
  ]

  if (allCards.length !== 52) {
    return false
  }

  const cardIds = new Set(allCards.map((card) => card.id))
  if (cardIds.size !== allCards.length) {
    return false
  }

  const suitRanks = new Set(allCards.map((card) => `${card.suit}:${card.rank}`))
  if (suitRanks.size !== allCards.length) {
    return false
  }

  const foundationSuits = new Set<string>()
  for (const pile of foundationPiles) {
    const first = pile[0]
    if (!first) {
      continue
    }
    if (foundationSuits.has(first.suit)) {
      return false
    }
    foundationSuits.add(first.suit)
  }

  const allFoundationsComplete = foundationPiles.every(
    (pile) => pile.length === 13
  )
  if ((record.status === "won") !== allFoundationsComplete) {
    return false
  }

  return true
}

/** Placeholder board for the SSR + first client paint (never shown). */
function emptyFreeCellState(): FreeCellState {
  return {
    freeCells: [null, null, null, null],
    foundations: [[], [], [], []],
    tableau: [[], [], [], [], [], [], [], []],
    status: "playing",
    moves: 0,
    seed: null,
    elapsedMs: 0,
    startedAt: 0,
    autoStackExcludedCardIds: [],
  }
}

function pileKey(ref: FreeCellPileRef): string {
  return `${ref.pile}:${ref.index}`
}

function isSameSelectionSource(
  a: FreeCellSelection,
  b: FreeCellPileRef
): boolean {
  return pileKey(a.from) === pileKey(b)
}

function applyUserMove(
  state: FreeCellState,
  move: FreeCellMove,
  autoStackEnabled: boolean
): { state: FreeCellState; feedback: string | null; ok: boolean } {
  const result = applyFreeCellMove(state, move)
  if (!result.ok) {
    return { state, feedback: null, ok: false }
  }

  let nextState = result.state

  if (nextState.status === "playing" && autoStackEnabled) {
    nextState = applyFreeCellAutoStack(nextState)
  }

  if (
    nextState.status === "playing" &&
    isFreeCellAutoCompleteReady(nextState)
  ) {
    nextState = applyFreeCellAutoStack(nextState)
  }

  let feedback: string | null = null
  if (nextState.status === "won") {
    feedback = "You won!"
  } else if (move.type === "move" && move.cardCount > 1) {
    feedback = `Moved ${move.cardCount} cards`
  }

  return {
    state: reconcilePlayClock(state, nextState),
    feedback,
    ok: true,
  }
}

export function useFreeCellGame(round: SolitaireRoundMode) {
  const storage = useStorage()
  const storageRef = React.useRef(storage)
  React.useLayoutEffect(() => {
    storageRef.current = storage
  }, [storage])
  const { autoStackEnabled } = useSolitairePlayPreferencesContext()
  const {
    roundDate,
    showBanner,
    dismiss: dismissRollover,
    startNewPuzzle: resetDailyPuzzle,
  } = useDailyRollover(round === "daily")
  const storageKey = getFreeCellStorageKey(round, roundDate)
  // Start empty so SSR and the first client paint match. Stored boards and
  // new deals are loaded only after mount (same pattern as Klondike).
  const [state, setState] = React.useState<FreeCellState | null>(null)
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null)
  const ready = state !== null && loadedKey === storageKey
  const loadStatus: FreeCellLoadStatus = ready ? "ready" : "loading"
  const boardState = ready && state ? state : emptyFreeCellState()
  const stateRef = React.useRef(boardState)
  const [selection, setSelection] = React.useState<FreeCellSelection | null>(
    null
  )
  const [feedback, setFeedback] = React.useState<string | null>(null)

  // Hydrate once per deal key. A new adapter identity is not a new deal;
  // reloading on it races persist and restores the pre-win snapshot.
  React.useEffect(() => {
    let cancelled = false
    const stored = storageRef.current.get<unknown>(storageKey)
    const seed = round === "daily" ? freecellDailySeed(roundDate) : null
    const resumed =
      isFreeCellState(stored) && stored.seed === seed
        ? { ...stored, ...readStoredPlayClock(stored, Date.now()) }
        : createFreeCellGame({ seed })

    queueMicrotask(() => {
      if (cancelled) return
      setState(resumed)
      setLoadedKey(storageKey)
    })
    return () => {
      cancelled = true
    }
  }, [round, roundDate, storageKey])

  React.useLayoutEffect(() => {
    stateRef.current = boardState
  }, [boardState])

  React.useEffect(() => {
    if (!state || loadedKey !== storageKey) {
      return
    }
    storage.set(storageKey, state)
  }, [state, storage, storageKey, loadedKey])

  useSealPlayClockOnLeave(ready ? state : null, (sealed) => {
    storage.set(storageKey, sealed)
  })

  const isPlaying = loadStatus === "ready" && boardState.status === "playing"

  const clearSelection = React.useCallback(() => {
    setSelection(null)
  }, [])

  const applyAndUpdate = React.useCallback(
    (move: FreeCellMove) => {
      const next = applyUserMove(stateRef.current, move, autoStackEnabled)
      if (!next.ok) {
        return
      }

      setFeedback(next.feedback)
      setState(next.state)
      setSelection(null)
    },
    [autoStackEnabled]
  )

  const interactionEnabled = isPlaying

  const autoFoundation = React.useCallback(
    (from: FreeCellPileRef) => {
      if (!interactionEnabled) {
        return
      }

      const move = getFreeCellAutoFoundationMove(boardState, from)
      if (move) {
        applyAndUpdate(move)
      }
    },
    [applyAndUpdate, boardState, interactionEnabled]
  )

  const selectFrom = React.useCallback(
    (from: FreeCellPileRef, cardCount: number) => {
      if (!interactionEnabled || cardCount < 1) {
        return
      }

      setSelection({ from, cardCount })
      setFeedback(null)
    },
    [interactionEnabled]
  )

  const moveCards = React.useCallback(
    (from: FreeCellPileRef, cardCount: number, to: FreeCellPileRef) => {
      if (!interactionEnabled || cardCount < 1) {
        return false
      }

      const move: FreeCellMove = {
        type: "move",
        from,
        cardCount,
        to,
      }

      const next = applyUserMove(stateRef.current, move, autoStackEnabled)
      if (!next.ok) {
        return false
      }

      setFeedback(next.feedback)
      setState(next.state)
      setSelection(null)

      return true
    },
    [autoStackEnabled, interactionEnabled]
  )

  const attemptMoveTo = React.useCallback(
    (to: FreeCellPileRef) => {
      if (!selection || !interactionEnabled) {
        return false
      }

      return moveCards(selection.from, selection.cardCount, to)
    },
    [interactionEnabled, moveCards, selection]
  )

  const handleTableauCardClick = React.useCallback(
    (columnIndex: number, cardIndex: number) => {
      const column = boardState.tableau[columnIndex]
      const card = column[cardIndex]
      if (!card?.faceUp) {
        return
      }

      const from: FreeCellPileRef = {
        pile: "tableau",
        index: columnIndex as FreeCellTableauIndex,
      }
      const cardCount = column.length - cardIndex

      if (
        selection &&
        isSameSelectionSource(selection, from) &&
        selection.cardCount === cardCount
      ) {
        clearSelection()
        return
      }

      if (selection) {
        const moved = attemptMoveTo(from)
        if (moved) {
          return
        }
      }

      selectFrom(from, cardCount)
    },
    [attemptMoveTo, boardState.tableau, clearSelection, selectFrom, selection]
  )

  const handleFreeCellClick = React.useCallback(
    (cellIndex: number) => {
      const from: FreeCellPileRef = {
        pile: "freecell",
        index: cellIndex as FreeCellFreeCellIndex,
      }
      const cell = boardState.freeCells[cellIndex]

      if (!cell) {
        if (selection) {
          attemptMoveTo(from)
        }
        return
      }

      if (selection) {
        if (isSameSelectionSource(selection, from)) {
          clearSelection()
          return
        }

        if (attemptMoveTo(from)) {
          return
        }
      }

      selectFrom(from, 1)
    },
    [attemptMoveTo, boardState.freeCells, clearSelection, selectFrom, selection]
  )

  const handleFoundationClick = React.useCallback(
    (index: FreeCellFoundationIndex) => {
      const from: FreeCellPileRef = { pile: "foundation", index }
      const pile = boardState.foundations[index]
      const top = pile[pile.length - 1]

      if (!top) {
        if (selection) {
          attemptMoveTo(from)
        }
        return
      }

      if (selection) {
        if (isSameSelectionSource(selection, from)) {
          clearSelection()
          return
        }

        if (attemptMoveTo(from)) {
          return
        }
      }

      selectFrom(from, 1)
    },
    [
      attemptMoveTo,
      boardState.foundations,
      clearSelection,
      selectFrom,
      selection,
    ]
  )

  const handleEmptyTableauClick = React.useCallback(
    (columnIndex: number) => {
      if (!selection) {
        return
      }

      attemptMoveTo({
        pile: "tableau",
        index: columnIndex as FreeCellTableauIndex,
      })
    },
    [attemptMoveTo, selection]
  )

  const newGame = React.useCallback(() => {
    const seed = round === "daily" ? freecellDailySeed(roundDate) : null
    setState(createFreeCellGame({ seed }))
    setSelection(null)
    setFeedback(null)
  }, [round, roundDate])

  const startNewPuzzle = React.useCallback(() => {
    setSelection(null)
    setFeedback(null)
    resetDailyPuzzle()
  }, [resetDailyPuzzle])

  const won = ready && state?.status === "won" ? state : null
  useEngagementRecorder({
    gameId: "solitaire",
    variant: FREECELL_LAYOUT_ID,
    status: ready && state ? state.status : null,
    isDaily: round === "daily",
    completionDate: round === "daily" ? roundDate : undefined,
    moves: won ? won.moves : undefined,
    time: won ? Math.floor(won.elapsedMs / 1000) : undefined,
  })

  return {
    loadStatus,
    state: boardState,
    selection,
    feedback,
    isPlaying,
    autoFoundation,
    handleTableauCardClick,
    handleFreeCellClick,
    handleFoundationClick,
    handleEmptyTableauClick,
    moveCards,
    selectFrom,
    clearSelection,
    newGame,
    rollover: {
      showBanner,
      dismiss: dismissRollover,
      startNewPuzzle,
    },
  }
}
