import { areOppositeCardColors } from "../card"

import type { FreeCellCard, FreeCellPileRef, FreeCellState } from "./types"

export function canPlaceOnFreeCellFoundation(
  card: FreeCellCard,
  foundation: FreeCellCard[]
): boolean {
  if (!card.faceUp) {
    return false
  }

  const top = foundation[foundation.length - 1]
  if (!top) {
    return card.rank === 1
  }

  return card.suit === top.suit && card.rank === top.rank + 1
}

export function canPlaceOnFreeCellTableau(
  card: FreeCellCard,
  column: FreeCellCard[]
): boolean {
  if (!card.faceUp) {
    return false
  }

  const top = column[column.length - 1]
  if (!top) {
    return true
  }

  if (!top.faceUp) {
    return false
  }

  return areOppositeCardColors(card, top) && card.rank === top.rank - 1
}

export function canStackOnFreeCellTableau(
  movingCards: FreeCellCard[],
  column: FreeCellCard[]
): boolean {
  if (movingCards.length === 0) {
    return false
  }

  for (const card of movingCards) {
    if (!card.faceUp) {
      return false
    }
  }

  for (let index = 1; index < movingCards.length; index += 1) {
    const previous = movingCards[index - 1]
    const current = movingCards[index]
    if (
      !previous ||
      !current ||
      previous.rank !== current.rank + 1 ||
      !areOppositeCardColors(previous, current)
    ) {
      return false
    }
  }

  const bottomCard = movingCards[0]
  return bottomCard ? canPlaceOnFreeCellTableau(bottomCard, column) : false
}

/**
 * Max cards that can move as a stack: each empty free cell holds one card and
 * each empty tableau column doubles capacity. An empty destination column is
 * not counted as extra workspace.
 */
export function getFreeCellMoveCapacity(
  state: FreeCellState,
  to: FreeCellPileRef
): number {
  const emptyFreeCells = state.freeCells.filter((cell) => cell === null).length

  if (to.pile !== "tableau") {
    return emptyFreeCells + 1
  }

  const emptyColumns = state.tableau.filter(
    (column) => column.length === 0
  ).length
  const destinationIsEmpty = state.tableau[to.index].length === 0
  const usableEmptyColumns = destinationIsEmpty
    ? Math.max(0, emptyColumns - 1)
    : emptyColumns

  return (emptyFreeCells + 1) * 2 ** usableEmptyColumns
}
