import { cn } from "@/lib/utils"

export const SOLITAIRE_GAME_ID = "solitaire"
export const CARD_WIDTH_CLASS = "w-[var(--game-card-w)]"
export const CARD_HEIGHT = "calc(var(--game-card-w) * 4 / 3)"
export const TOP_ROW_MIN_HEIGHT = `calc(${CARD_HEIGHT} + 0.25rem)`
export const STACK_OFFSET_CLASS =
  "top-[calc(var(--game-stack-step)*var(--stack-index))]"

export function dropTargetClassName(isActive: boolean) {
  return cn(isActive && "rounded-md ring-2 ring-primary/60")
}

export function isPileSelected(
  selection: { from: { pile: string; index?: number } } | null,
  pile: string,
  index?: number
): boolean {
  if (!selection || selection.from.pile !== pile) {
    return false
  }

  if (selection.from.index === undefined) {
    return true
  }

  return selection.from.index === index
}
