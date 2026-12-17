"use client"

import { KlondikeBoard } from "@/features/games/solitaire/components/klondike-board"
import { SolitairePlayCard } from "@/features/games/solitaire/components/solitaire-play-card"
import type { useKlondikeGame } from "@/features/games/solitaire/hooks/use-klondike-game"

type KlondikeGameSession = ReturnType<typeof useKlondikeGame>

interface KlondikePlayCardProps {
  session: KlondikeGameSession
}

export function KlondikePlayCard({ session }: KlondikePlayCardProps) {
  return (
    <SolitairePlayCard
      className="klondike-vars"
      title="Klondike"
      description="Build four suited foundations from ace to king. Tap stock to draw, select a card, then tap a valid destination. Double-tap to auto-move to foundation."
      state={session.state}
      hasSelection={session.selection !== null}
      feedback={session.feedback}
      onClearSelection={session.clearSelection}
    >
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
    </SolitairePlayCard>
  )
}
