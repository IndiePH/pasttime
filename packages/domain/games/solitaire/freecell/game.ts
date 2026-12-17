import { dealFreeCellState } from "./deal"
import {
  canPlaceOnFreeCellFoundation,
  canStackOnFreeCellTableau,
  getFreeCellMoveCapacity,
} from "./rules"
import type {
  FreeCellCard,
  FreeCellFreeCellIndex,
  FreeCellMove,
  FreeCellMoveRejectReason,
  FreeCellMoveResult,
  FreeCellPileRef,
  FreeCellState,
  FreeCellTableauIndex,
} from "./types"

interface CreateFreeCellGameOptions {
  seed?: number | null
}

function cloneState(state: FreeCellState): FreeCellState {
  return {
    ...state,
    freeCells: [...state.freeCells] as FreeCellState["freeCells"],
    foundations: state.foundations.map((pile) => [
      ...pile,
    ]) as FreeCellState["foundations"],
    tableau: state.tableau.map((column) => [
      ...column,
    ]) as FreeCellState["tableau"],
    autoStackExcludedCardIds: [...(state.autoStackExcludedCardIds ?? [])],
  }
}

function getAutoStackExcludedCardIds(state: FreeCellState): string[] {
  return state.autoStackExcludedCardIds ?? []
}

function excludeCardFromAutoStack(state: FreeCellState, cardId: string): void {
  const excluded = getAutoStackExcludedCardIds(state)
  if (!excluded.includes(cardId)) {
    state.autoStackExcludedCardIds = [...excluded, cardId]
  }
}

function clearAutoStackExclusion(state: FreeCellState, cardId: string): void {
  const excluded = getAutoStackExcludedCardIds(state)
  if (excluded.includes(cardId)) {
    state.autoStackExcludedCardIds = excluded.filter((id) => id !== cardId)
  }
}

function withMove(state: FreeCellState): FreeCellState {
  return {
    ...state,
    moves: state.moves + 1,
  }
}

function isWon(state: FreeCellState): boolean {
  return state.foundations.every((pile) => pile.length === 13)
}

function finalizeState(state: FreeCellState): FreeCellState {
  return {
    ...state,
    status: isWon(state) ? "won" : state.status,
  }
}

function reject(reason: FreeCellMoveRejectReason): FreeCellMoveResult {
  return { ok: false, reason }
}

function pileKey(ref: FreeCellPileRef): string {
  return `${ref.pile}:${ref.index}`
}

function isSamePile(a: FreeCellPileRef, b: FreeCellPileRef): boolean {
  return pileKey(a) === pileKey(b)
}

function getTopCard(
  state: FreeCellState,
  ref: FreeCellPileRef
): FreeCellCard | undefined {
  switch (ref.pile) {
    case "freecell":
      return state.freeCells[ref.index] ?? undefined
    case "foundation": {
      const pile = state.foundations[ref.index]
      return pile[pile.length - 1]
    }
    case "tableau": {
      const pile = state.tableau[ref.index]
      return pile[pile.length - 1]
    }
  }
}

export function createFreeCellGame(
  options: CreateFreeCellGameOptions = {}
): FreeCellState {
  const { seed = null } = options
  return dealFreeCellState(seed)
}

function getSourceCards(
  state: FreeCellState,
  from: FreeCellPileRef,
  cardCount: number
): FreeCellCard[] | null {
  if (from.pile === "foundation") {
    if (cardCount !== 1) {
      return null
    }
    const pile = state.foundations[from.index]
    const card = pile[pile.length - 1]
    return card?.faceUp ? [card] : null
  }

  if (from.pile === "freecell") {
    if (cardCount !== 1) {
      return null
    }
    const card = state.freeCells[from.index]
    return card?.faceUp ? [card] : null
  }

  const column = state.tableau[from.index]
  if (cardCount < 1 || cardCount > column.length) {
    return null
  }

  const cards = column.slice(column.length - cardCount)
  return cards.every((card) => card.faceUp) ? cards : null
}

function removeFromSource(
  state: FreeCellState,
  from: FreeCellPileRef,
  cardCount: number
): void {
  if (from.pile === "freecell") {
    state.freeCells[from.index] = null
    return
  }

  if (from.pile === "foundation") {
    state.foundations[from.index].pop()
    return
  }

  if (from.pile === "tableau") {
    const column = state.tableau[from.index]
    column.splice(column.length - cardCount, cardCount)
  }
}

function addToDestination(
  state: FreeCellState,
  to: FreeCellPileRef,
  cards: FreeCellCard[]
): void {
  if (to.pile === "freecell") {
    state.freeCells[to.index] = cards[0] ?? null
    return
  }

  if (to.pile === "foundation") {
    const card = cards[0]
    if (card) {
      state.foundations[to.index].push(card)
    }
    return
  }

  state.tableau[to.index].push(...cards)
}

export function applyFreeCellMove(
  state: FreeCellState,
  move: FreeCellMove
): FreeCellMoveResult {
  if (state.status === "won") {
    return reject("game-complete")
  }

  const next = cloneState(state)

  if (move.type === "auto-foundation") {
    if (move.from.pile === "foundation") {
      return reject("invalid-move")
    }

    const card = getTopCard(next, move.from)
    if (!card) {
      return reject("invalid-move")
    }

    const foundationIndex = next.foundations.findIndex((foundation) =>
      canPlaceOnFreeCellFoundation(card, foundation)
    )
    if (foundationIndex < 0) {
      return reject("invalid-move")
    }

    removeFromSource(next, move.from, 1)
    next.foundations[foundationIndex]?.push(card)
    clearAutoStackExclusion(next, card.id)

    return {
      ok: true,
      state: finalizeState(withMove({ ...next, status: "playing" })),
    }
  }

  const { from, to, cardCount } = move
  if (
    isSamePile(from, to) ||
    (from.pile === "foundation" && to.pile === "foundation")
  ) {
    return reject("invalid-move")
  }

  const movingCards = getSourceCards(next, from, cardCount)
  if (!movingCards) {
    return reject("invalid-move")
  }

  if (to.pile === "freecell") {
    if (cardCount !== 1 || next.freeCells[to.index] !== null) {
      return reject("invalid-move")
    }
  }

  if (to.pile === "foundation") {
    const card = movingCards[0]
    if (
      cardCount !== 1 ||
      !card ||
      !canPlaceOnFreeCellFoundation(card, next.foundations[to.index])
    ) {
      return reject("invalid-move")
    }
  }

  if (to.pile === "tableau") {
    if (cardCount > getFreeCellMoveCapacity(next, to)) {
      return reject("invalid-move")
    }

    if (!canStackOnFreeCellTableau(movingCards, next.tableau[to.index])) {
      return reject("invalid-move")
    }
  }

  removeFromSource(next, from, cardCount)
  addToDestination(next, to, movingCards)

  const movedCard = movingCards[0]
  if (movedCard) {
    if (from.pile === "foundation") {
      excludeCardFromAutoStack(next, movedCard.id)
    }
    if (to.pile === "foundation") {
      clearAutoStackExclusion(next, movedCard.id)
    }
  }

  return {
    ok: true,
    state: finalizeState(withMove({ ...next, status: "playing" })),
  }
}

export function canApplyFreeCellMove(
  state: FreeCellState,
  move: FreeCellMove
): boolean {
  return applyFreeCellMove(state, move).ok
}

export function getFreeCellAutoFoundationMove(
  state: FreeCellState,
  from: FreeCellPileRef,
  options: { skipAutoStackExcluded?: boolean } = {}
): FreeCellMove | null {
  if (state.status === "won" || from.pile === "foundation") {
    return null
  }

  const card = getTopCard(state, from)
  if (!card?.faceUp) {
    return null
  }

  if (
    options.skipAutoStackExcluded &&
    getAutoStackExcludedCardIds(state).includes(card.id)
  ) {
    return null
  }

  const hasFoundation = state.foundations.some((foundation) =>
    canPlaceOnFreeCellFoundation(card, foundation)
  )
  if (!hasFoundation) {
    return null
  }

  return { type: "auto-foundation", from }
}

/** Move every playable free-cell or tableau top card to a foundation. */
export function applyFreeCellAutoStack(state: FreeCellState): FreeCellState {
  if (state.status === "won") {
    return state
  }

  let current = state

  while (current.status !== "won") {
    let move: FreeCellMove | null = null

    for (let index = 0; index < current.freeCells.length; index += 1) {
      const from: FreeCellPileRef = {
        pile: "freecell",
        index: index as FreeCellFreeCellIndex,
      }
      move = getFreeCellAutoFoundationMove(current, from, {
        skipAutoStackExcluded: true,
      })
      if (move) {
        break
      }
    }

    if (!move) {
      for (let index = 0; index < current.tableau.length; index += 1) {
        const from: FreeCellPileRef = {
          pile: "tableau",
          index: index as FreeCellTableauIndex,
        }
        move = getFreeCellAutoFoundationMove(current, from, {
          skipAutoStackExcluded: true,
        })
        if (move) {
          break
        }
      }
    }

    if (!move) {
      break
    }

    const result = applyFreeCellMove(current, move)
    if (!result.ok) {
      break
    }
    current = result.state
  }

  return current
}

/**
 * True when foundation moves alone finish the deal. The play surface can run
 * auto-complete without moving cards through free cells or tableau columns.
 */
export function isFreeCellAutoCompleteReady(state: FreeCellState): boolean {
  if (state.status === "won") {
    return false
  }

  return applyFreeCellAutoStack(state).status === "won"
}
