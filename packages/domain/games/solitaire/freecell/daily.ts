import { getDailySeed, hashSeed } from "../../../daily"

import type { SolitaireRoundMode } from "../round"

export const FREECELL_LAYOUT_ID = "freecell"

/** Offset from Klondike seeds (draw 1: +97, draw 3: +291). */
const FREECELL_DAILY_SEED_OFFSET = 401

export function freecellDailySeed(date: Date): number {
  return hashSeed(getDailySeed(date) + FREECELL_DAILY_SEED_OFFSET)
}

/** Matches `useDailyCompleted("solitaire", "freecell")` for daily rounds. */
export function getFreeCellStorageKey(
  round: SolitaireRoundMode,
  date = new Date()
): string {
  if (round === "daily") {
    return `solitaire:daily:${FREECELL_LAYOUT_ID}:${getDailySeed(date)}`
  }
  return `solitaire:random:${FREECELL_LAYOUT_ID}`
}
