"use client"

import * as React from "react"

import { PLAYING_CARD_SUITS } from "@pasttime/domain/games"
import {
  applyKlondikeMove,
  createKlondikeGame,
  getKlondikeAutoFoundationMove,
  getKlondikeNextAutoFoundationMove,
  getKlondikeNextAutoFoundationMoveBatch,
  getKlondikeStorageKey,
  isKlondikeAutoCompleteReady,
  klondikeDailySeed,
  klondikeLayoutId,
  type KlondikeCard,
  type KlondikeMove,
  type KlondikePileRef,
  type KlondikeState,
  type KlondikeTableauIndex,
  type SolitaireRoundMode,
} from "@pasttime/domain/games/solitaire"
import {
  readStoredPlayClock,
  reconcilePlayClock,
} from "@pasttime/domain/games/shared/play-clock"
import { useEngagementRecorder } from "@/features/games/hooks/use-engagement-recorder"
import { useDailyRollover } from "@/features/games/hooks/use-daily-rollover"
import { useSealPlayClockOnLeave } from "@/features/games/hooks/use-seal-play-clock-on-leave"
import { useStorage } from "@/infrastructure/storage"
import { useKlondikeFoundationFly } from "@/features/games/solitaire/hooks/use-klondike-foundation-fly"
import { useSolitairePlayPreferencesContext } from "@/features/games/solitaire/context/solitaire-play-preferences-context"
import { waitForNextPaint } from "@/features/games/solitaire/lib/klondike-pile-geometry"

export interface KlondikeSelection {
  from: KlondikePileRef
  cardCount: number
}

type FoundationFlyQueueMode = "auto-stack" | "auto-complete" | null

export type KlondikeLoadStatus = "loading" | "ready"

/** Placeholder board for the SSR + first client paint (never shown). */
function emptyKlondikeState(drawCount: 1 | 3): KlondikeState {
  return {
    stock: [],
    waste: [],
    foundations: [[], [], [], []],
    tableau: [[], [], [], [], [], [], []],
    status: "playing",
    moves: 0,
    seed: null,
    drawCount,
    elapsedMs: 0,
    startedAt: 0,
  }
}

const SUIT_SET = new Set<string>(PLAYING_CARD_SUITS)

function isKlondikeCard(value: unknown): value is KlondikeCard {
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
    typeof record.faceUp === "boolean"
  )
}

function isCardPile(value: unknown): value is KlondikeCard[] {
  return Array.isArray(value) && value.every((card) => isKlondikeCard(card))
}

function isFoundationPile(value: unknown): boolean {
  if (!isCardPile(value)) {
    return false
  }

  const first = value[0]
  if (!first) {
    return true
  }

  return value.every(
    (card, index) =>
      card.faceUp && card.suit === first.suit && card.rank === index + 1
  )
}

function isRedSuit(suit: KlondikeCard["suit"]): boolean {
  return suit === "diamond" || suit === "heart"
}

function isTableauColumn(value: unknown): boolean {
  if (!isCardPile(value)) {
    return false
  }

  const top = value[value.length - 1]
  if (top && !top.faceUp) {
    return false
  }

  let seenFaceUp = false
  let previousFaceUp: KlondikeCard | null = null
  for (const card of value) {
    if (!card.faceUp) {
      if (seenFaceUp) return false
      continue
    }

    if (previousFaceUp) {
      if (
        previousFaceUp.rank !== card.rank + 1 ||
        isRedSuit(previousFaceUp.suit) === isRedSuit(card.suit)
      ) {
        return false
      }
    }
    seenFaceUp = true
    previousFaceUp = card
  }

  return true
}

function isKlondikeState(
  value: unknown,
  expectedDrawCount?: 1 | 3
): value is KlondikeState {
  if (!value || typeof value !== "object") {
    return false
  }

  const record = value as Record<string, unknown>
  const stock = record.stock
  const waste = record.waste
  const foundations = record.foundations
  const tableau = record.tableau

  if (!isCardPile(stock) || !isCardPile(waste)) {
    return false
  }
  if (!stock.every((card) => !card.faceUp)) {
    return false
  }
  if (!waste.every((card) => card.faceUp)) {
    return false
  }
  if (!Array.isArray(foundations) || foundations.length !== 4) {
    return false
  }
  if (!foundations.every((pile) => isFoundationPile(pile))) {
    return false
  }
  if (!Array.isArray(tableau) || tableau.length !== 7) {
    return false
  }
  if (!tableau.every((column) => isTableauColumn(column))) {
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
  if (record.drawCount !== 1 && record.drawCount !== 3) {
    return false
  }
  if (
    expectedDrawCount !== undefined &&
    record.drawCount !== expectedDrawCount
  ) {
    return false
  }

  const foundationPiles = foundations as KlondikeCard[][]
  const tableauColumns = tableau as KlondikeCard[][]
  const allCards = [
    ...stock,
    ...waste,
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

function pileKey(ref: KlondikePileRef): string {
  if (ref.pile === "foundation") {
    return `foundation:${ref.index}`
  }
  if (ref.pile === "tableau") {
    return `tableau:${ref.index}`
  }
  return ref.pile
}

function isSameSelectionSource(
  a: KlondikeSelection,
  b: KlondikePileRef
): boolean {
  return pileKey(a.from) === pileKey(b)
}

function applyUserMove(
  state: KlondikeState,
  move: KlondikeMove
): { state: KlondikeState; feedback: string | null; ok: boolean } {
  const result = applyKlondikeMove(state, move)
  if (!result.ok) {
    return { state, feedback: null, ok: false }
  }

  let feedback: string | null = null

  if (move.type === "draw" && result.ok) {
    const cardsDrawn = result.state.waste.length - state.waste.length
    if (cardsDrawn > 0) {
      feedback = cardsDrawn === 1 ? "Drew 1 card" : `Drew ${cardsDrawn} cards`
    }
  }

  if (result.state.status === "won") {
    feedback = "You won!"
  }

  return { state: reconcilePlayClock(state, result.state), feedback, ok: true }
}

function shouldQueueAutoStack(
  nextState: KlondikeState,
  autoStackEnabled: boolean
): boolean {
  return (
    autoStackEnabled &&
    nextState.status === "playing" &&
    !isKlondikeAutoCompleteReady(nextState) &&
    getKlondikeNextAutoFoundationMove(nextState) !== null
  )
}

export function useKlondikeGame(drawCount: 1 | 3, round: SolitaireRoundMode) {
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
  const storageKey = getKlondikeStorageKey(
    klondikeLayoutId(drawCount),
    round,
    roundDate
  )
  // Start empty so SSR and the first client paint match. Stored boards and
  // new deals are loaded only after mount (same pattern as Sudoku).
  const [state, setState] = React.useState<KlondikeState | null>(null)
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null)
  const ready = state !== null && loadedKey === storageKey
  const loadStatus: KlondikeLoadStatus = ready ? "ready" : "loading"
  const boardState = ready && state ? state : emptyKlondikeState(drawCount)
  const stateRef = React.useRef(boardState)
  const foundationFlyModeRef = React.useRef<FoundationFlyQueueMode>(null)
  const [selection, setSelection] = React.useState<KlondikeSelection | null>(
    null
  )
  const [feedback, setFeedback] = React.useState<string | null>(null)

  // Hydrate once per deal key. A new adapter identity is not a new deal;
  // reloading on it races persist and restores the pre-win snapshot.
  React.useEffect(() => {
    let cancelled = false
    const stored = storageRef.current.get<unknown>(storageKey)
    const seed =
      round === "daily" ? klondikeDailySeed(roundDate, drawCount) : null
    const resumed =
      isKlondikeState(stored, drawCount) && stored.seed === seed
        ? { ...stored, ...readStoredPlayClock(stored, Date.now()) }
        : createKlondikeGame({ drawCount, seed })

    queueMicrotask(() => {
      if (cancelled) return
      setState(resumed)
      setLoadedKey(storageKey)
    })
    return () => {
      cancelled = true
    }
  }, [drawCount, round, roundDate, storageKey])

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

  const applyMovesOnly = React.useCallback((moves: KlondikeMove[]) => {
    if (moves.length === 0) {
      return
    }

    let feedback: string | null = null

    setState((current) => {
      if (current === null) {
        return current
      }

      let nextState = current
      let fb: string | null = null

      for (const move of moves) {
        const next = applyUserMove(nextState, move)
        if (!next.ok) {
          break
        }

        nextState = next.state
        if (next.feedback) {
          fb = next.feedback
        }
      }

      feedback = fb
      return nextState
    })

    if (feedback !== null) {
      setFeedback(feedback)
    }
    setSelection(null)
  }, [])

  const clearFoundationFlyMode = React.useCallback(() => {
    foundationFlyModeRef.current = null
  }, [])

  const handleFoundationFlyFinished = React.useCallback(
    (finalState: KlondikeState) => {
      clearFoundationFlyMode()
      if (finalState.status === "won") {
        setFeedback("You won!")
      }
    },
    [clearFoundationFlyMode]
  )

  const foundationFlyQueue = useKlondikeFoundationFly({
    state: boardState,
    getNextBatch: getKlondikeNextAutoFoundationMoveBatch,
    applyMoves: applyMovesOnly,
    onFinished: handleFoundationFlyFinished,
  })

  const {
    isActive: foundationFlyActive,
    flySessions: foundationFlyFlySessions,
    startQueue: startFoundationFlyQueue,
    cancelQueue: cancelFoundationFlyQueue,
    hiddenCardIds: foundationFlyHiddenCardIds,
    flyDurationMs: foundationFlyFlyDurationMs,
    handleFlyComplete: foundationFlyHandleFlyComplete,
    handleFlyMeasureFailed: foundationFlyHandleFlyMeasureFailed,
  } = foundationFlyQueue

  const applyAndUpdate = React.useCallback((move: KlondikeMove) => {
    const next = applyUserMove(stateRef.current, move)
    if (!next.ok) {
      return
    }

    setFeedback(next.feedback)
    setState(next.state)
    setSelection(null)
  }, [])

  React.useEffect(() => {
    if (
      !isPlaying ||
      foundationFlyActive ||
      foundationFlyFlySessions.length > 0
    ) {
      return
    }

    const autoCompleteReady = isKlondikeAutoCompleteReady(boardState)
    const shouldAutoStack = shouldQueueAutoStack(boardState, autoStackEnabled)

    if (!autoCompleteReady && !shouldAutoStack) {
      return
    }

    foundationFlyModeRef.current = autoCompleteReady
      ? "auto-complete"
      : "auto-stack"

    void waitForNextPaint().then(() => {
      startFoundationFlyQueue()
    })
  }, [
    autoStackEnabled,
    boardState,
    foundationFlyActive,
    foundationFlyFlySessions.length,
    isPlaying,
    startFoundationFlyQueue,
  ])

  React.useEffect(() => {
    if (foundationFlyModeRef.current !== "auto-complete") {
      return
    }

    if (boardState.stock.length > 0) {
      cancelFoundationFlyQueue()
      clearFoundationFlyMode()
    }
  }, [
    boardState.stock.length,
    cancelFoundationFlyQueue,
    clearFoundationFlyMode,
  ])

  const foundationFly = {
    isAutoCompleting: foundationFlyActive,
    flySessions: foundationFlyFlySessions,
    hiddenCardIds: foundationFlyHiddenCardIds,
    flyDurationMs: foundationFlyFlyDurationMs,
    handleFlyComplete: foundationFlyHandleFlyComplete,
    handleFlyMeasureFailed: foundationFlyHandleFlyMeasureFailed,
  }

  const interactionEnabled = isPlaying && !foundationFlyActive

  const drawOrRecycle = React.useCallback(() => {
    if (!interactionEnabled) {
      return
    }

    if (boardState.stock.length > 0) {
      applyAndUpdate({ type: "draw" })
      return
    }

    if (boardState.waste.length > 0) {
      applyAndUpdate({ type: "recycle" })
    }
  }, [
    applyAndUpdate,
    boardState.stock.length,
    boardState.waste.length,
    interactionEnabled,
  ])

  const autoFoundation = React.useCallback(
    (from: KlondikePileRef) => {
      if (!interactionEnabled) {
        return
      }

      const move = getKlondikeAutoFoundationMove(boardState, from)
      if (move) {
        applyAndUpdate(move)
      }
    },
    [applyAndUpdate, boardState, interactionEnabled]
  )

  const selectFrom = React.useCallback(
    (from: KlondikePileRef, cardCount: number) => {
      if (!interactionEnabled || cardCount < 1) {
        return
      }

      setSelection({ from, cardCount })
      setFeedback(null)
    },
    [interactionEnabled]
  )

  const moveCards = React.useCallback(
    (from: KlondikePileRef, cardCount: number, to: KlondikePileRef) => {
      if (!interactionEnabled || cardCount < 1) {
        return false
      }

      const move: KlondikeMove = {
        type: "move",
        from,
        cardCount,
        to,
      }

      const next = applyUserMove(stateRef.current, move)
      if (!next.ok) {
        return false
      }

      setFeedback(next.feedback)
      setState(next.state)
      setSelection(null)

      return true
    },
    [interactionEnabled]
  )

  const attemptMoveTo = React.useCallback(
    (to: KlondikePileRef) => {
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

      const from: KlondikePileRef = {
        pile: "tableau",
        index: columnIndex as KlondikeTableauIndex,
      }
      const cardCount = column.length - cardIndex

      if (selection && isSameSelectionSource(selection, from)) {
        if (selection.cardCount === cardCount) {
          clearSelection()
          return
        }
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

  const handleWasteClick = React.useCallback(() => {
    const from: KlondikePileRef = { pile: "waste" }
    if (!boardState.waste.length) {
      return
    }

    if (selection) {
      if (isSameSelectionSource(selection, from)) {
        clearSelection()
        return
      }

      const moved = attemptMoveTo(from)
      if (moved) {
        return
      }
    }

    selectFrom(from, 1)
  }, [
    attemptMoveTo,
    boardState.waste.length,
    clearSelection,
    selectFrom,
    selection,
  ])

  const handleFoundationClick = React.useCallback(
    (index: KlondikePileRef & { pile: "foundation" }) => {
      if (!selection) {
        return
      }

      attemptMoveTo(index)
    },
    [attemptMoveTo, selection]
  )

  const handleEmptyTableauClick = React.useCallback(
    (columnIndex: number) => {
      if (!selection) {
        return
      }

      attemptMoveTo({
        pile: "tableau",
        index: columnIndex as KlondikeTableauIndex,
      })
    },
    [attemptMoveTo, selection]
  )

  const newGame = React.useCallback(() => {
    cancelFoundationFlyQueue()
    clearFoundationFlyMode()
    const seed =
      round === "daily" ? klondikeDailySeed(roundDate, drawCount) : null
    setState(createKlondikeGame({ drawCount, seed }))
    setSelection(null)
    setFeedback(null)
  }, [
    cancelFoundationFlyQueue,
    clearFoundationFlyMode,
    drawCount,
    round,
    roundDate,
  ])

  const startNewPuzzle = React.useCallback(() => {
    cancelFoundationFlyQueue()
    clearFoundationFlyMode()
    setSelection(null)
    setFeedback(null)
    resetDailyPuzzle()
  }, [cancelFoundationFlyQueue, clearFoundationFlyMode, resetDailyPuzzle])

  const layout = klondikeLayoutId(drawCount)
  const won = ready && state?.status === "won" ? state : null
  useEngagementRecorder({
    gameId: "solitaire",
    variant: layout,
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
    drawOrRecycle,
    autoFoundation,
    handleTableauCardClick,
    handleWasteClick,
    handleFoundationClick,
    handleEmptyTableauClick,
    moveCards,
    selectFrom,
    clearSelection,
    newGame,
    foundationFly,
    rollover: {
      showBanner,
      dismiss: dismissRollover,
      startNewPuzzle,
    },
  }
}
