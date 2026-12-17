import { getCellKey } from "@pasttime/domain/games/crossword"
import type { CrosswordPuzzle } from "@pasttime/domain/games/crossword"

import { GameShareCard } from "@/features/games/components/game-share-card"

interface CrosswordShareVisualProps {
  puzzle: CrosswordPuzzle
  inputs: Readonly<Record<string, string>>
}

/**
 * Compact mini filled/empty grid for the post-solve modal — shape and
 * completion pattern only, never answer letters.
 */
export function CrosswordShareVisual({
  puzzle,
  inputs,
}: CrosswordShareVisualProps) {
  const rows = puzzle.grid.length
  const columns = puzzle.grid[0]?.length ?? 0
  if (rows === 0 || columns === 0) return null

  const counts = { filled: 0, empty: 0, block: 0 }
  const cells = puzzle.grid.flatMap((row) =>
    row.map((cell) => {
      const key = getCellKey(cell.row, cell.col)
      if (cell.type === "block") {
        counts.block += 1
        return { key, state: "block" as const }
      }
      const filled = Boolean(inputs[key])
      if (filled) {
        counts.filled += 1
      } else {
        counts.empty += 1
      }
      return {
        key,
        state: filled ? ("filled" as const) : ("empty" as const),
      }
    })
  )

  return (
    <GameShareCard title="Pasttime Crossword" subtitle={`${rows}×${columns}`}>
      <div
        role="img"
        aria-label={`Crossword ${rows}×${columns} grid: ${counts.filled} filled, ${counts.empty} empty, ${counts.block} blocks`}
        className="grid gap-px"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          width: `min(100%, ${Math.min(columns * 0.7, 12)}rem)`,
        }}
      >
        {cells.map((cell) => (
          <span
            key={cell.key}
            data-cell-state={cell.state}
            aria-hidden="true"
            className={
              cell.state === "block"
                ? "aspect-square rounded-[1px] bg-foreground"
                : cell.state === "filled"
                  ? "aspect-square rounded-[1px] bg-emerald-600"
                  : "aspect-square rounded-[1px] border border-border/70 bg-background"
            }
          />
        ))}
      </div>
    </GameShareCard>
  )
}
