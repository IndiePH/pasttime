import {
  buildWordGuessShareGridLines,
  type WordGuessGuessEvaluation,
} from "@pasttime/domain/games/word-guess"

import { GameShareCard } from "@/features/games/components/game-share-card"

interface WordGuessShareVisualProps {
  guesses: readonly WordGuessGuessEvaluation[]
  maxTries: number
}

/**
 * Spoiler-free Wordle-style emoji square preview for the post-solve modal.
 * Shows colors only — no guess words or answer letters.
 */
export function WordGuessShareVisual({
  guesses,
  maxTries,
}: WordGuessShareVisualProps) {
  const lines = buildWordGuessShareGridLines(guesses)
  if (lines.length === 0) return null

  return (
    <GameShareCard
      title="Pasttime Word Guess"
      subtitle={`${guesses.length}/${maxTries}`}
    >
      <div
        className="flex flex-col items-center gap-0.5 leading-none"
        role="img"
        aria-label={`Word guess pattern with ${guesses.length} guesses`}
      >
        {lines.map((line, index) => (
          <p
            key={index}
            className="text-base whitespace-nowrap"
            aria-hidden="true"
          >
            {line}
          </p>
        ))}
      </div>
    </GameShareCard>
  )
}
