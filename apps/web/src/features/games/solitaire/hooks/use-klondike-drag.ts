"use client"

import type {
  KlondikeCard,
  KlondikeFoundationIndex,
  KlondikePileRef,
  KlondikeState,
  KlondikeTableauIndex,
} from "@pasttime/domain/games/solitaire"

import {
  useSolitaireCardDrag,
  type SolitaireDragSession,
} from "./use-solitaire-card-drag"

export type KlondikeDragSession = SolitaireDragSession<KlondikePileRef>

interface UseKlondikeDragOptions {
  enabled: boolean
  state: KlondikeState
  selectFrom: (from: KlondikePileRef, cardCount: number) => void
  moveCards: (
    from: KlondikePileRef,
    cardCount: number,
    to: KlondikePileRef
  ) => boolean
  clearSelection: () => void
}

function getPileCards(
  state: KlondikeState,
  from: KlondikePileRef
): readonly KlondikeCard[] {
  switch (from.pile) {
    case "stock":
      return state.stock
    case "waste":
      return state.waste
    case "foundation":
      return state.foundations[from.index]
    case "tableau":
      return state.tableau[from.index]
  }
}

function parseDropTarget(value: string | null): KlondikePileRef | null {
  if (!value) {
    return null
  }

  if (value.startsWith("foundation-")) {
    const index = Number(value.slice("foundation-".length))
    if (index >= 0 && index <= 3) {
      return { pile: "foundation", index: index as KlondikeFoundationIndex }
    }
    return null
  }

  if (value.startsWith("tableau-")) {
    const index = Number(value.slice("tableau-".length))
    if (index >= 0 && index <= 6) {
      return { pile: "tableau", index: index as KlondikeTableauIndex }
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
  dragSession: KlondikeDragSession | null
  state: KlondikeState
  from: KlondikePileRef
  cardIndex?: number
}): boolean {
  if (!dragSession) {
    return false
  }

  if (dragSession.from.pile !== from.pile) {
    return false
  }

  if (
    from.pile === "tableau" &&
    dragSession.from.pile === "tableau" &&
    from.index !== dragSession.from.index
  ) {
    return false
  }

  if (from.pile === "waste") {
    return true
  }

  if (from.pile === "tableau" && cardIndex !== undefined) {
    const column = state.tableau[from.index]
    const hiddenFromIndex = column.length - dragSession.cardCount
    return cardIndex >= hiddenFromIndex
  }

  return false
}

export function useKlondikeDrag({
  enabled,
  state,
  selectFrom,
  moveCards,
  clearSelection,
}: UseKlondikeDragOptions) {
  return useSolitaireCardDrag<KlondikeState, KlondikePileRef>({
    enabled,
    state,
    boardSelector: ".klondike-board",
    getPileCards,
    parseDropTarget,
    isSourceHidden,
    selectFrom,
    moveCards,
    clearSelection,
  })
}
