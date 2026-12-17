"use client"

import type { CSSProperties, ReactNode } from "react"

import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface GamePlayCardProps {
  /** CSS length inset on each side of the card content. */
  inset: string
  className?: string
  style?: CSSProperties
  children: ReactNode
}

/**
 * Board-game card shell. Sets `--game-play-inset` once so the card, header,
 * and inner rows share the same horizontal inset without inline styles.
 */
export function GamePlayCard({
  inset,
  className,
  style,
  children,
}: GamePlayCardProps) {
  return (
    <Card
      className={cn(
        "mx-auto overflow-visible py-[var(--game-play-inset)] text-left",
        className
      )}
      style={{ ...style, "--game-play-inset": inset } as CSSProperties}
    >
      {children}
    </Card>
  )
}

export function GamePlayCardHeader({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <CardHeader className={cn("gap-3 px-[var(--game-play-inset)]", className)}>
      {children}
    </CardHeader>
  )
}

export function GamePlayCardContent({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <CardContent className={cn("px-0 pt-4 landscape:pt-3", className)}>
      {children}
    </CardContent>
  )
}
