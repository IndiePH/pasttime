import type { GameDefinition } from "@pasttime/domain/games"
import { cn } from "@/lib/utils"

import { GamePlaySettings } from "./game-play-settings"
import type { GamePlayLayout } from "./game-play-shell"
import { GameSessionHeader } from "./game-session-header"

export const gamePlaySettingsClassName = "mt-4 landscape:mt-3"

export type GamePlayContentLayout = GamePlayLayout

const contentLayoutClassNames: Record<GamePlayContentLayout, string> = {
  default: "mt-3 w-full max-w-lg text-left",
  board: "mt-3 w-fit max-w-full landscape:mt-2 text-left",
}

interface GamePlaySectionProps {
  game: GameDefinition
  subtitle?: string
  headerDensity?: "default" | "compact"
  contentLayout?: GamePlayContentLayout
  contentClassName?: string
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
}

/**
 * Standard play-area layout: session header, gameplay settings, board content,
 * then optional footer actions.
 */
export function GamePlaySection({
  game,
  subtitle,
  headerDensity = "default",
  contentLayout = "default",
  contentClassName,
  children,
  footer,
  className,
}: GamePlaySectionProps) {
  return (
    <div className={cn("flex w-full flex-col items-center", className)}>
      <GameSessionHeader
        game={game}
        subtitle={subtitle}
        density={headerDensity}
      />
      <GamePlaySettings game={game} className={gamePlaySettingsClassName} />
      <div
        data-play-field
        className={cn(contentLayoutClassNames[contentLayout], contentClassName)}
      >
        {children}
      </div>
      {footer}
    </div>
  )
}
