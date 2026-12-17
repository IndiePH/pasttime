"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CardDescription, CardTitle } from "@/components/ui/card"
import { GameContentPanel } from "@/features/games/components/game-content-panel"
import {
  GamePlayCard,
  GamePlayCardContent,
  GamePlayCardHeader,
} from "@/features/games/components/game-play-card"
import { PlayClockReadout } from "@/features/games/components/play-clock-readout"
import { FreeCellBoard } from "@/features/games/solitaire/components/freecell-board"
import type { useFreeCellGame } from "@/features/games/solitaire/hooks/use-freecell-game"
import { cn } from "@/lib/utils"

const SIDE_INSET = "calc(var(--game-card-w) * 0.35)"

type FreeCellGameSession = ReturnType<typeof useFreeCellGame>

interface FreeCellPlayCardProps {
  session: FreeCellGameSession
}

export function FreeCellPlayCard({ session }: FreeCellPlayCardProps) {
  return (
    <GamePlayCard inset={SIDE_INSET} className="freecell-vars">
      <GamePlayCardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>FreeCell</CardTitle>
          <PlayClockReadout clock={session.state} />
        </div>
        <CardDescription className="max-w-2xl landscape:hidden">
          All cards are face up. Build four suited foundations from ace to king
          and use the four free cells. Tap a card, then tap a valid destination.
          Double-tap to send a card to a foundation.
        </CardDescription>
        <div className="flex flex-wrap items-center gap-2 py-0.5 text-sm">
          <Badge variant="outline" className="leading-normal">
            Moves {session.state.moves}
          </Badge>
          <Badge variant="outline" className="leading-normal">
            {session.state.status === "won" ? "Won" : "Playing"}
          </Badge>
        </div>
      </GamePlayCardHeader>
      <GamePlayCardContent className="space-y-4 landscape:space-y-3">
        <GameContentPanel className="pb-2.5">
          <FreeCellBoard
            state={session.state}
            selection={session.selection}
            autoFoundation={session.autoFoundation}
            handleTableauCardClick={session.handleTableauCardClick}
            handleFreeCellClick={session.handleFreeCellClick}
            handleFoundationClick={session.handleFoundationClick}
            handleEmptyTableauClick={session.handleEmptyTableauClick}
            moveCards={session.moveCards}
            selectFrom={session.selectFrom}
            clearSelection={session.clearSelection}
          />
        </GameContentPanel>

        <div className="flex flex-col items-center gap-2 px-[var(--game-play-inset)]">
          <p
            className="min-h-5 w-full text-center text-sm text-muted-foreground"
            role="status"
            aria-live="polite"
          >
            {session.feedback ?? "\u00A0"}
          </p>

          <Button
            type="button"
            variant="outline"
            onClick={session.clearSelection}
            className={cn(
              !session.selection && "pointer-events-none invisible"
            )}
            tabIndex={session.selection ? 0 : -1}
            aria-hidden={!session.selection}
          >
            Clear selection
          </Button>
        </div>
      </GamePlayCardContent>
    </GamePlayCard>
  )
}
