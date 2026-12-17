"use client"

import { cn } from "@/lib/utils"

interface GameContentPanelProps {
  children: React.ReactNode
  className?: string
  contentClassName?: string
}

export function GameContentPanel({
  children,
  className,
  contentClassName,
}: GameContentPanelProps) {
  return (
    <div
      className={cn(
        "game-content-panel mx-auto w-fit max-w-full overflow-x-auto px-[var(--game-play-inset,0.75rem)] pt-1",
        className
      )}
    >
      <div className={cn("w-fit", contentClassName)}>{children}</div>
    </div>
  )
}
