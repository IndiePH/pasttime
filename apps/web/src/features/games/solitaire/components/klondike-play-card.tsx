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
import { KlondikeBoard } from "@/features/games/solitaire/components/klondike-board"
import type { useKlondikeGame } from "@/features/games/solitaire/hooks/use-klondike-game"
import { cn } from "@/lib/utils"

const SIDE_INSET = "calc(var(--game-card-w) * 0.35)"

type KlondikeGameSession = ReturnType<typeof useKlondikeGame>

interface KlondikePlayCardProps {
  session: KlondikeGameSession
}

export function KlondikePlayCard({ session }: KlondikePlayCardProps) {
  return (
    <GamePlayCard inset={SIDE_INSET} className="klondike-vars">
      <GamePlayCardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Klondike</CardTitle>
          <PlayClockReadout clock={session.state} />
        </div>
        <CardDescription className="max-w-2xl landscape:hidden">
          Build four suited foundations from ace to king. Tap stock to draw,
          select a card, then tap a valid destination. Double-tap to auto-move
          to foundation.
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
        <GameContentPanel sideInset={SIDE_INSET} className="pb-2.5">
          <KlondikeBoard
            state={session.state}
            selection={session.selection}
            drawOrRecycle={session.drawOrRecycle}
            autoFoundation={session.autoFoundation}
            handleTableauCardClick={session.handleTableauCardClick}
            handleWasteClick={session.handleWasteClick}
            handleFoundationClick={session.handleFoundationClick}
            handleEmptyTableauClick={session.handleEmptyTableauClick}
            moveCards={session.moveCards}
            selectFrom={session.selectFrom}
            clearSelection={session.clearSelection}
            foundationFly={session.foundationFly}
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
