"use client"

import type { ComponentProps, CSSProperties } from "react"

import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type GamePlayCardProps = ComponentProps<typeof Card> & {
  /** CSS length inset on each side of the card content. */
  inset: string
}

/**
 * Board-game card shell. Sets `--game-play-inset` once so the card, header,
 * content panel, and inner rows share the same horizontal inset.
 */
export function GamePlayCard({
  inset,
  className,
  style,
  ...props
}: GamePlayCardProps) {
  return (
    <Card
      {...props}
      className={cn(
        "mx-auto overflow-visible py-[var(--game-play-inset)] text-left",
        className
      )}
      style={{ ...style, "--game-play-inset": inset } as CSSProperties}
    />
  )
}

export function GamePlayCardHeader({
  className,
  ...props
}: ComponentProps<typeof CardHeader>) {
  return (
    <CardHeader
      {...props}
      className={cn("gap-3 px-[var(--game-play-inset)]", className)}
    />
  )
}

export function GamePlayCardContent({
  className,
  ...props
}: ComponentProps<typeof CardContent>) {
  return (
    <CardContent
      {...props}
      className={cn("px-0 pt-4 landscape:pt-3", className)}
    />
  )
}
