import type { PlayingCardSuit } from "../../playing-cards"

import { areOppositeCardColors, solitaireCardColor } from "../card"
import type { KlondikeCard } from "./types"

export function klondikeCardColor(suit: PlayingCardSuit): "red" | "black" {
  return solitaireCardColor(suit)
}

export function areOppositeColors(a: KlondikeCard, b: KlondikeCard): boolean {
  return areOppositeCardColors(a, b)
}

export function isValidRank(rank: number): boolean {
  return Number.isInteger(rank) && rank >= 1 && rank <= 13
}
