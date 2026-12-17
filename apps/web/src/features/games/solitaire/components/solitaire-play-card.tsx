"use client"

import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { PlayClock } from "@pasttime/domain/games/shared/play-clock"
import { GameContentPanel } from "@/features/games/components/game-content-panel"
import { PlayClockReadout } from "@/features/games/components/play-clock-readout"
import { cn } from "@/lib/utils"

const SIDE_INSET = "calc(var(--game-card-w) * 0.35)"

interface SolitairePlayCardProps {
  variant: "klondike"
  title: string
  description: string
  state: PlayClock & { moves: number; status: string }
  hasSelection: boolean
  feedback: string | null
  onClearSelection: () => void
  children: ReactNode
}

export function SolitairePlayCard({
  variant,
  title,
  description,
  state,
  hasSelection,
  feedback,
  onClearSelection,
  children,
}: SolitairePlayCardProps) {
  return (
    <Card
      className={`${variant}-vars mx-auto overflow-visible py-0 text-left`}
      style={{ paddingBlock: SIDE_INSET }}
    >
      <CardHeader className="gap-3" style={{ paddingInline: SIDE_INSET }}>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>{title}</CardTitle>
          <PlayClockReadout clock={state} />
        </div>
        <CardDescription className="max-w-2xl landscape:hidden">
          {description}
        </CardDescription>
        <div className="flex flex-wrap items-center gap-2 py-0.5 text-sm">
          <Badge variant="outline" className="leading-normal">
            Moves {state.moves}
          </Badge>
          <Badge variant="outline" className="leading-normal">
            {state.status === "won" ? "Won" : "Playing"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 px-0 pt-4 landscape:space-y-3 landscape:pt-3">
        <GameContentPanel sideInset={SIDE_INSET} className="pb-2.5">
          {children}
        </GameContentPanel>

        <div
          className="flex flex-col items-center gap-2"
          style={{ paddingInline: SIDE_INSET }}
        >
          <p
            className="min-h-5 w-full text-center text-sm text-muted-foreground"
            role="status"
            aria-live="polite"
          >
            {feedback ?? "\u00A0"}
          </p>

          <Button
            type="button"
            variant="outline"
            onClick={onClearSelection}
            className={cn(!hasSelection && "pointer-events-none invisible")}
            tabIndex={hasSelection ? 0 : -1}
            aria-hidden={!hasSelection}
          >
            Clear selection
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
