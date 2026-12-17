"use client"

import * as React from "react"

import type { SolitaireCard } from "@pasttime/domain/games/solitaire"

const DRAG_THRESHOLD_PX = 8
const DROP_TARGET_ATTR = "data-solitaire-drop"

export interface SolitaireDragSession<TPileRef> {
  from: TPileRef
  cardCount: number
  cards: SolitaireCard[]
  x: number
  y: number
  cardWidthPx: number
  cardHeightPx: number
  stackStepPx: number
}

interface SolitaireCardMetrics {
  cardWidthPx: number
  cardHeightPx: number
  stackStepPx: number
}

function readSolitaireCardMetrics(
  element: Element,
  boardSelector: string
): SolitaireCardMetrics {
  const rect = element.getBoundingClientRect()
  const board = element.closest(boardSelector)
  const stackStepRaw = board
    ? getComputedStyle(board).getPropertyValue("--game-stack-step")
    : ""
  const stackStepPx = Number.parseFloat(stackStepRaw) || rect.width * 0.32

  return {
    cardWidthPx: rect.width,
    cardHeightPx: rect.height,
    stackStepPx,
  }
}

interface UseSolitaireCardDragOptions<TState, TPileRef> {
  enabled: boolean
  state: TState
  boardSelector: string
  getPileCards: (state: TState, from: TPileRef) => readonly SolitaireCard[]
  parseDropTarget: (value: string | null) => TPileRef | null
  isSourceHidden: (params: {
    dragSession: SolitaireDragSession<TPileRef> | null
    state: TState
    from: TPileRef
    cardIndex?: number
  }) => boolean
  selectFrom: (from: TPileRef, cardCount: number) => void
  moveCards: (from: TPileRef, cardCount: number, to: TPileRef) => boolean
  clearSelection: () => void
}

export function useSolitaireCardDrag<TState, TPileRef>({
  enabled,
  state,
  boardSelector,
  getPileCards,
  parseDropTarget,
  isSourceHidden,
  selectFrom,
  moveCards,
  clearSelection,
}: UseSolitaireCardDragOptions<TState, TPileRef>) {
  const [dragSession, setDragSession] =
    React.useState<SolitaireDragSession<TPileRef> | null>(null)
  const [hoverDropId, setHoverDropId] = React.useState<string | null>(null)
  const stateRef = React.useRef(state)
  const pendingRef = React.useRef<{
    from: TPileRef
    cardCount: number
    startX: number
    startY: number
    pointerId: number
    cardWidthPx: number
    cardHeightPx: number
    stackStepPx: number
  } | null>(null)
  const isDraggingRef = React.useRef(false)
  const suppressClickRef = React.useRef(false)

  React.useEffect(() => {
    stateRef.current = state
  }, [state])

  const resolveDropTarget = React.useCallback(
    (clientX: number, clientY: number): TPileRef | null => {
      const element = document.elementFromPoint(clientX, clientY)
      const dropTarget = element?.closest(`[${DROP_TARGET_ATTR}]`)
      if (!dropTarget) {
        return null
      }

      return parseDropTarget(dropTarget.getAttribute(DROP_TARGET_ATTR))
    },
    [parseDropTarget]
  )

  const endDrag = React.useCallback(
    (clientX: number, clientY: number) => {
      const pending = pendingRef.current
      const didDrag = isDraggingRef.current

      if (didDrag && pending) {
        const { from, cardCount } = pending
        const dropTarget = resolveDropTarget(clientX, clientY)
        if (dropTarget) {
          const moved = moveCards(from, cardCount, dropTarget)
          if (!moved) {
            clearSelection()
          }
        } else {
          clearSelection()
        }
        suppressClickRef.current = true
      }

      pendingRef.current = null
      isDraggingRef.current = false
      setDragSession(null)
      setHoverDropId(null)
    },
    [clearSelection, moveCards, resolveDropTarget]
  )

  React.useEffect(() => {
    if (!enabled) {
      return
    }

    function handlePointerMove(event: PointerEvent) {
      const pending = pendingRef.current
      if (!pending || event.pointerId !== pending.pointerId) {
        return
      }

      const deltaX = event.clientX - pending.startX
      const deltaY = event.clientY - pending.startY
      const distance = Math.hypot(deltaX, deltaY)

      if (!isDraggingRef.current && distance < DRAG_THRESHOLD_PX) {
        return
      }

      if (!isDraggingRef.current) {
        isDraggingRef.current = true
        selectFrom(pending.from, pending.cardCount)
        const pile = getPileCards(stateRef.current, pending.from)
        const cards = pile.slice(pile.length - pending.cardCount)
        setDragSession({
          from: pending.from,
          cardCount: pending.cardCount,
          cards,
          x: event.clientX,
          y: event.clientY,
          cardWidthPx: pending.cardWidthPx,
          cardHeightPx: pending.cardHeightPx,
          stackStepPx: pending.stackStepPx,
        })
        return
      }

      setDragSession((current) =>
        current ? { ...current, x: event.clientX, y: event.clientY } : current
      )

      const dropElement = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest(`[${DROP_TARGET_ATTR}]`)
      setHoverDropId(dropElement?.getAttribute(DROP_TARGET_ATTR) ?? null)
    }

    function handlePointerEnd(event: PointerEvent) {
      const pending = pendingRef.current
      if (!pending || event.pointerId !== pending.pointerId) {
        return
      }

      endDrag(event.clientX, event.clientY)
    }

    function clearSuppressedClick() {
      suppressClickRef.current = false
    }

    window.addEventListener("pointermove", handlePointerMove)
    window.addEventListener("pointerup", handlePointerEnd)
    window.addEventListener("pointercancel", handlePointerEnd)
    window.addEventListener("pointerdown", clearSuppressedClick)
    window.addEventListener("keydown", clearSuppressedClick)

    return () => {
      window.removeEventListener("pointermove", handlePointerMove)
      window.removeEventListener("pointerup", handlePointerEnd)
      window.removeEventListener("pointercancel", handlePointerEnd)
      window.removeEventListener("pointerdown", clearSuppressedClick)
      window.removeEventListener("keydown", clearSuppressedClick)
    }
  }, [enabled, endDrag, getPileCards, selectFrom])

  const getDragSourceProps = React.useCallback(
    (from: TPileRef, cardCount: number) => {
      if (!enabled) {
        return {}
      }

      return {
        onPointerDown: (event: React.PointerEvent) => {
          if (event.button !== 0) {
            return
          }

          const metrics = readSolitaireCardMetrics(
            event.currentTarget,
            boardSelector
          )
          pendingRef.current = {
            from,
            cardCount,
            startX: event.clientX,
            startY: event.clientY,
            pointerId: event.pointerId,
            ...metrics,
          }
          event.currentTarget.setPointerCapture(event.pointerId)
        },
      }
    },
    [boardSelector, enabled]
  )

  const getDropTargetProps = React.useCallback(
    (dropId: string) => ({
      [DROP_TARGET_ATTR]: dropId,
      "data-drop-active": hoverDropId === dropId ? "true" : undefined,
    }),
    [hoverDropId]
  )

  const consumeSuppressedClick = React.useCallback(() => {
    if (!suppressClickRef.current) {
      return false
    }

    suppressClickRef.current = false
    return true
  }, [])

  const isDragSourceHidden = React.useCallback(
    (from: TPileRef, cardIndex?: number) =>
      isSourceHidden({ dragSession, state, from, cardIndex }),
    [dragSession, isSourceHidden, state]
  )

  return {
    dragSession,
    getDragSourceProps,
    getDropTargetProps,
    consumeSuppressedClick,
    isDragSourceHidden,
    isDragging: dragSession !== null,
  }
}
