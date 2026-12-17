import type { PlayingCardSuit } from "../playing-cards"

export interface SolitaireCard {
  id: string
  suit: PlayingCardSuit
  /** Pip value 1 (ace) through 13 (king). */
  rank: number
  faceUp: boolean
}

const RED_SUITS = new Set<PlayingCardSuit>(["diamond", "heart"])

export function solitaireCardColor(suit: PlayingCardSuit): "red" | "black" {
  return RED_SUITS.has(suit) ? "red" : "black"
}

export function areOppositeCardColors(
  a: SolitaireCard,
  b: SolitaireCard
): boolean {
  return solitaireCardColor(a.suit) !== solitaireCardColor(b.suit)
}
