"use client"

import type {
  FreeCellCard,
  FreeCellFoundationIndex,
  FreeCellFreeCellIndex,
  FreeCellPileRef,
  FreeCellState,
  FreeCellTableauIndex,
} from "@pasttime/domain/games/solitaire"

import {
  useSolitaireCardDrag,
  type SolitaireDragSession,
} from "./use-solitaire-card-drag"

export type FreeCellDragSession = SolitaireDragSession<FreeCellPileRef>

interface UseFreeCellDragOptions {
  enabled: boolean
  state: FreeCellState
  selectFrom: (from: FreeCellPileRef, cardCount: number) => void
  moveCards: (
    from: FreeCellPileRef,
    cardCount: number,
    to: FreeCellPileRef
  ) => boolean
  clearSelection: () => void
}

function getPileCards(
  state: FreeCellState,
  from: FreeCellPileRef
): readonly FreeCellCard[] {
  switch (from.pile) {
    case "freecell": {
      const card = state.freeCells[from.index]
      return card ? [card] : []
    }
    case "foundation":
      return state.foundations[from.index]
    case "tableau":
      return state.tableau[from.index]
  }
}

function parseDropTarget(value: string | null): FreeCellPileRef | null {
  if (!value) {
    return null
  }

  if (value.startsWith("freecell-")) {
    const index = Number(value.slice("freecell-".length))
    if (index >= 0 && index <= 3) {
      return { pile: "freecell", index: index as FreeCellFreeCellIndex }
    }
    return null
  }

  if (value.startsWith("foundation-")) {
    const index = Number(value.slice("foundation-".length))
    if (index >= 0 && index <= 3) {
      return { pile: "foundation", index: index as FreeCellFoundationIndex }
    }
    return null
  }

  if (value.startsWith("tableau-")) {
    const index = Number(value.slice("tableau-".length))
    if (index >= 0 && index <= 7) {
      return { pile: "tableau", index: index as FreeCellTableauIndex }
    }
  }

  return null
}

function isSourceHidden({
  dragSession,
  state,
  from,
  cardIndex,
}: {
  dragSession: FreeCellDragSession | null
  state: FreeCellState
  from: FreeCellPileRef
  cardIndex?: number
}): boolean {
  if (!dragSession) {
    return false
  }

  if (from.pile === "freecell") {
    return (
      dragSession.from.pile === "freecell" &&
      dragSession.from.index === from.index
    )
  }

  if (from.pile === "foundation") {
    return (
      dragSession.from.pile === "foundation" &&
      dragSession.from.index === from.index
    )
  }

  if (dragSession.from.pile !== "tableau" || from.pile !== "tableau") {
    return false
  }

  if (dragSession.from.index !== from.index) {
    return false
  }

  if (cardIndex === undefined) {
    return false
  }

  const column = state.tableau[from.index]
  const hiddenFromIndex = column.length - dragSession.cardCount
  return cardIndex >= hiddenFromIndex
}

export function useFreeCellDrag({
  enabled,
  state,
  selectFrom,
  moveCards,
  clearSelection,
}: UseFreeCellDragOptions) {
  return useSolitaireCardDrag<FreeCellState, FreeCellPileRef>({
    enabled,
    state,
    boardSelector: ".freecell-board",
    getPileCards,
    parseDropTarget,
    isSourceHidden,
    selectFrom,
    moveCards,
    clearSelection,
  })
}
