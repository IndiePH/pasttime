export interface KlondikeShareOptions {
  drawCount: 1 | 3
  moves: number
  /** Already formatted clock, `m:ss` or `h:mm:ss`. */
  elapsedLabel?: string
  puzzleDate?: Date
  siteLabel?: string
  shareUrl?: string
}

export interface FreeCellShareOptions {
  moves: number
  /** Already formatted clock, `m:ss` or `h:mm:ss`. */
  elapsedLabel?: string
  puzzleDate?: Date
  siteLabel?: string
  shareUrl?: string
}

function formatUtcDateLabel(date: Date): string {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, "0")
  const d = String(date.getUTCDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function buildShareLines({
  modeLabel,
  moves,
  elapsedLabel,
  puzzleDate,
  siteLabel,
  shareUrl,
}: {
  modeLabel: string
  moves: number
  elapsedLabel?: string
  puzzleDate: Date
  siteLabel: string
  shareUrl?: string
}): string {
  const lines = [
    siteLabel,
    `Daily · ${formatUtcDateLabel(puzzleDate)}`,
    "",
    modeLabel,
    `${moves} moves`,
  ]

  if (elapsedLabel) {
    lines.push(elapsedLabel)
  }

  if (shareUrl) {
    lines.push("", shareUrl)
  }

  return lines.join("\n")
}

/** Lines only. No tableau, ranks, or suits. */
export function buildKlondikeShareText({
  drawCount,
  moves,
  elapsedLabel,
  puzzleDate = new Date(),
  siteLabel = "Pasttime Solitaire",
  shareUrl,
}: KlondikeShareOptions): string {
  return buildShareLines({
    modeLabel: drawCount === 3 ? "Draw 3" : "Draw 1",
    moves,
    elapsedLabel,
    puzzleDate,
    siteLabel,
    shareUrl,
  })
}

/** Lines only. No cards or layout details. */
export function buildFreeCellShareText({
  moves,
  elapsedLabel,
  puzzleDate = new Date(),
  siteLabel = "Pasttime Solitaire",
  shareUrl,
}: FreeCellShareOptions): string {
  return buildShareLines({
    modeLabel: "FreeCell",
    moves,
    elapsedLabel,
    puzzleDate,
    siteLabel,
    shareUrl,
  })
}
