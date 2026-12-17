"use client"

import type { ReactNode } from "react"
import { PlatformLink } from "@/platform/navigation"
import { useQueryState } from "nuqs"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { GameDefinition } from "@pasttime/domain/games"
import {
  buildFreeCellShareText,
  buildKlondikeShareText,
  formatSolitaireModeLabel,
  parseSolitaireMode,
  SOLITAIRE_MODE_INFO,
  solitaireLaunchPath,
  type SolitaireMode,
  type SolitaireRoundMode,
} from "@pasttime/domain/games/solitaire"
import { formatPlayElapsed } from "@pasttime/domain/games/shared/play-clock"
import { GameBoardLoading } from "@/features/games/components/game-board-loading"
import { GameDailyRolloverNotice } from "@/features/games/components/game-daily-rollover-banner"
import { ComparativeRankingsList } from "@/features/games/components/comparative-rankings-list"
import { GamePlayFooterActions } from "@/features/games/components/game-play-footer-actions"
import { GamePlaySection } from "@/features/games/components/game-play-section"
import { GamePlayShell } from "@/features/games/components/game-play-shell"
import {
  GamePostSolveActionStack,
  GamePostSolveDialog,
} from "@/features/games/components/game-post-solve-dialog"
import {
  buildGameShareUrl,
  GameShareCopyButton,
} from "@/features/games/components/game-share-copy-button"
import type { DailyRolloverControls } from "@/features/games/hooks/use-daily-rollover"
import { useDailyPostSolveDialog } from "@/features/games/hooks/use-daily-post-solve-dialog"
import { usePostSolveRankings } from "@/features/games/hooks/use-post-solve-rankings"
import { SolitairePlayPreferencesProvider } from "@/features/games/solitaire/context/solitaire-play-preferences-context"
import { FreeCellPlayCard } from "@/features/games/solitaire/components/freecell-play-card"
import { KlondikePlayCard } from "@/features/games/solitaire/components/klondike-play-card"
import { useFreeCellGame } from "@/features/games/solitaire/hooks/use-freecell-game"
import { useKlondikeGame } from "@/features/games/solitaire/hooks/use-klondike-game"
import { solitaireSearchParams } from "@/features/games/solitaire/search-params"

interface SolitairePlayViewProps {
  game: GameDefinition
  modeLabel: string
}

function roundLabel(round: SolitaireRoundMode): string {
  return round === "daily" ? "Daily Puzzle" : "Random Puzzle"
}

interface SolitaireRoundViewProps {
  game: GameDefinition
  mode: SolitaireMode
  round: SolitaireRoundMode
  loadStatus: "loading" | "ready"
  status: "playing" | "won"
  moves: number
  elapsedLabel: string
  shareText: string | null
  onNewGame: () => void
  rollover: DailyRolloverControls
  children: ReactNode
}

function SolitaireRoundView({
  game,
  mode,
  round,
  loadStatus,
  status,
  moves,
  elapsedLabel,
  shareText,
  onNewGame,
  rollover,
  children,
}: SolitaireRoundViewProps) {
  const isDailyWin =
    loadStatus === "ready" && round === "daily" && status === "won"
  const { open: resultsOpen, setOpen: setResultsOpen } =
    useDailyPostSolveDialog(isDailyWin)
  const rankings = usePostSolveRankings("solitaire", resultsOpen)

  if (loadStatus === "loading") {
    return <GameBoardLoading label="Dealing cards…" />
  }

  return (
    <GamePlaySection
      game={game}
      subtitle={`${formatSolitaireModeLabel(mode)} · ${roundLabel(round)}`}
      headerDensity="compact"
      contentLayout="board"
      footer={
        <GamePlayFooterActions>
          {round === "random" ? (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={onNewGame}
            >
              New Game
            </Button>
          ) : null}
          <Button variant="outline" className="w-full" asChild>
            <PlatformLink href={solitaireLaunchPath(mode)}>
              Back To Setup
            </PlatformLink>
          </Button>
        </GamePlayFooterActions>
      }
    >
      <GameDailyRolloverNotice rollover={rollover} />
      {children}
      <GamePostSolveDialog
        open={resultsOpen}
        onOpenChange={setResultsOpen}
        title="Nice work!"
        description={`${moves} moves · ${elapsedLabel}`}
        footer={
          <GamePostSolveActionStack>
            {shareText ? (
              <GameShareCopyButton
                shareText={shareText}
                className="w-full gap-2"
              />
            ) : null}
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setResultsOpen(false)}
            >
              Close
            </Button>
          </GamePostSolveActionStack>
        }
      >
        <ComparativeRankingsList rankings={rankings} />
      </GamePostSolveDialog>
    </GamePlaySection>
  )
}

function KlondikePlayInner({
  game,
  mode,
  round,
}: {
  game: GameDefinition
  mode: SolitaireMode
  round: SolitaireRoundMode
}) {
  const drawCount: 1 | 3 = mode === "klondike-draw3" ? 3 : 1
  const klondike = useKlondikeGame(drawCount, round)
  const elapsedLabel = formatPlayElapsed(klondike.state.elapsedMs)
  const isDailyWin =
    klondike.loadStatus === "ready" &&
    round === "daily" &&
    klondike.state.status === "won"
  const shareText = isDailyWin
    ? buildKlondikeShareText({
        drawCount,
        moves: klondike.state.moves,
        elapsedLabel,
        shareUrl: buildGameShareUrl("solitaire"),
      })
    : null

  return (
    <SolitaireRoundView
      game={game}
      mode={mode}
      round={round}
      loadStatus={klondike.loadStatus}
      status={klondike.state.status}
      moves={klondike.state.moves}
      elapsedLabel={elapsedLabel}
      shareText={shareText}
      onNewGame={klondike.newGame}
      rollover={klondike.rollover}
    >
      <KlondikePlayCard session={klondike} />
    </SolitaireRoundView>
  )
}

function FreeCellPlayInner({
  game,
  round,
}: {
  game: GameDefinition
  round: SolitaireRoundMode
}) {
  const freecell = useFreeCellGame(round)
  const elapsedLabel = formatPlayElapsed(freecell.state.elapsedMs)
  const isDailyWin =
    freecell.loadStatus === "ready" &&
    round === "daily" &&
    freecell.state.status === "won"
  const shareText = isDailyWin
    ? buildFreeCellShareText({
        moves: freecell.state.moves,
        elapsedLabel,
        shareUrl: buildGameShareUrl("solitaire"),
      })
    : null

  return (
    <SolitaireRoundView
      game={game}
      mode="freecell"
      round={round}
      loadStatus={freecell.loadStatus}
      status={freecell.state.status}
      moves={freecell.state.moves}
      elapsedLabel={elapsedLabel}
      shareText={shareText}
      onNewGame={freecell.newGame}
      rollover={freecell.rollover}
    >
      <FreeCellPlayCard session={freecell} />
    </SolitaireRoundView>
  )
}

function KlondikePlaySection({
  game,
  mode,
  round,
}: {
  game: GameDefinition
  mode: SolitaireMode
  round: SolitaireRoundMode
}) {
  return (
    <SolitairePlayPreferencesProvider>
      <KlondikePlayInner game={game} mode={mode} round={round} />
    </SolitairePlayPreferencesProvider>
  )
}

function FreeCellPlaySection({
  game,
  round,
}: {
  game: GameDefinition
  round: SolitaireRoundMode
}) {
  return (
    <SolitairePlayPreferencesProvider>
      <FreeCellPlayInner game={game} round={round} />
    </SolitairePlayPreferencesProvider>
  )
}

export function SolitairePlayView({ game, modeLabel }: SolitairePlayViewProps) {
  const [modeParam] = useQueryState("mode", solitaireSearchParams.mode)
  const [roundParam] = useQueryState("round", solitaireSearchParams.round)
  const mode = parseSolitaireMode(modeParam)
  const round = roundParam
  const { tagline } = SOLITAIRE_MODE_INFO[mode]
  const isKlondike = mode === "klondike-draw1" || mode === "klondike-draw3"
  const isFreeCell = mode === "freecell"
  const isBoardLayout = isKlondike || isFreeCell

  return (
    <GamePlayShell layout={isBoardLayout ? "board" : "default"}>
      {isKlondike ? (
        <KlondikePlaySection
          key={`${mode}:${round}`}
          game={game}
          mode={mode}
          round={round}
        />
      ) : isFreeCell ? (
        <FreeCellPlaySection
          key={`${mode}:${round}`}
          game={game}
          round={round}
        />
      ) : (
        <GamePlaySection
          game={game}
          subtitle={`${formatSolitaireModeLabel(mode)} · ${modeLabel}`}
          footer={
            <GamePlayFooterActions>
              <Button variant="outline" className="w-full" asChild>
                <PlatformLink href={solitaireLaunchPath(mode)}>
                  Back To Setup
                </PlatformLink>
              </Button>
            </GamePlayFooterActions>
          }
        >
          <Card className="w-full text-left">
            <CardHeader>
              <CardTitle>{formatSolitaireModeLabel(mode)}</CardTitle>
              <CardDescription>{tagline}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex min-h-40 items-center justify-center rounded-lg border border-dashed border-border/80 bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
                {formatSolitaireModeLabel(mode)} gameplay is coming soon.
              </div>
            </CardContent>
          </Card>
        </GamePlaySection>
      )}
    </GamePlayShell>
  )
}
