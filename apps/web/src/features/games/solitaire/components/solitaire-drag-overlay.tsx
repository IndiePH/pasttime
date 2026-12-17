"use client"

import * as React from "react"
import { createPortal } from "react-dom"

import type { SolitaireCard } from "@pasttime/domain/games/solitaire"

import { useTheme } from "@/components/theme-provider"
import { PlayingCard } from "@/features/games/solitaire/components/playing-card"
import { useSolitairePlayPreferencesContext } from "@/features/games/solitaire/context/solitaire-play-preferences-context"

interface SolitaireDragVisualSession {
  cards: readonly SolitaireCard[]
  x: number
  y: number
  cardWidthPx: number
  cardHeightPx: number
  stackStepPx: number
}

interface SolitaireDragOverlayProps {
  session: SolitaireDragVisualSession | null
}

export function SolitaireDragOverlay({ session }: SolitaireDragOverlayProps) {
  const { resolvedTheme } = useTheme()
  const { cardVariant } = useSolitairePlayPreferencesContext()
  const backVariant = resolvedTheme === "dark" ? "light" : "dark"
  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )

  if (!isMounted || !session) {
    return null
  }

  const stackHeight =
    session.cardHeightPx + (session.cards.length - 1) * session.stackStepPx

  return createPortal(
    <div
      className="pointer-events-none fixed z-50"
      style={{
        left: session.x,
        top: session.y,
        width: session.cardWidthPx,
        height: stackHeight,
        transform: "translate(-50%, -12%)",
      }}
      aria-hidden
    >
      {session.cards.map((card, index) => (
        <div
          key={card.id}
          className="absolute left-0"
          style={{
            top: index * session.stackStepPx,
            width: session.cardWidthPx,
            height: session.cardHeightPx,
            zIndex: index,
          }}
        >
          <PlayingCard
            card={card}
            variant={cardVariant}
            backVariant={backVariant}
            className="aspect-auto h-full w-full shadow-lg"
          />
        </div>
      ))}
    </div>,
    document.body
  )
}
