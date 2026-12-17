"use client"

import * as React from "react"
import { useQueryState } from "nuqs"

import { PlatformLink } from "@/platform/navigation"
import { Badge } from "@/components/ui/badge"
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
  buildSudokuShareText,
  formatSudokuDifficultyLabel,
  getSudokuStorageKey,
  sudokuLaunchPath,
  sudokuPlayPath,
  type SudokuCell,
  type SudokuDifficulty,
  type SudokuGameState,
  type SudokuRoundMode,
} from "@pasttime/domain/games/sudoku"

import { GameBoardLoading } from "@/features/games/components/game-board-loading"
import { GameDailyRolloverNotice } from "@/features/games/components/game-daily-rollover-banner"
import { GameContentPanel } from "@/features/games/components/game-content-panel"
import {
  GamePlayCard,
  GamePlayCardContent,
  GamePlayCardHeader,
} from "@/features/games/components/game-play-card"
import { GamePlayFooterActions } from "@/features/games/components/game-play-footer-actions"
import { GamePlaySection } from "@/features/games/components/game-play-section"
import { GamePlayShell } from "@/features/games/components/game-play-shell"
import {
  GamePostSolveActionStack,
  GamePostSolveDialog,
  ViewResultsLink,
} from "@/features/games/components/game-post-solve-dialog"
import { ComparativeRankingsList } from "@/features/games/components/comparative-rankings-list"
import {
  buildGameShareUrl,
  GameShareCopyButton,
} from "@/features/games/components/game-share-copy-button"
import type { DailyRolloverControls } from "@/features/games/hooks/use-daily-rollover"
import { useDailyPostSolveDialog } from "@/features/games/hooks/use-daily-post-solve-dialog"
import { usePostSolveRankings } from "@/features/games/hooks/use-post-solve-rankings"
import { useStorage } from "@/infrastructure/storage"

import {
  SudokuPlayPreferencesProvider,
  useSudokuPlayPreferences,
} from "@/features/games/sudoku/context/sudoku-play-preferences-context"
import { PlayClockReadout } from "@/features/games/components/play-clock-readout"
import { useSudokuGame } from "@/features/games/sudoku/hooks/use-sudoku-game"
import { sudokuSearchParams } from "@/features/games/sudoku/search-params"

import { formatPlayElapsed } from "@pasttime/domain/games/shared/play-clock"
import { SudokuGrid } from "./sudoku-grid"
import { SudokuNumberPad } from "./sudoku-number-pad"

interface SudokuPlayViewProps {
  game: GameDefinition
  modeLabel: string
}

const SIDE_INSET = "0.75rem"

/** `m:ss` under an hour, `h:mm:ss` once the round runs past 60 minutes. */
export function formatSudokuElapsed(ms: number): string {
  return formatPlayElapsed(ms)
}

function modeLabelText(mode: SudokuRoundMode): string {
  return mode === "daily" ? "Daily Puzzle" : "Endless Puzzle"
}

export interface SudokuPlaySessionReadyProps {
  game: GameDefinition
  modeLabel: string
  difficulty: SudokuDifficulty
  mode: SudokuRoundMode
  state: SudokuGameState
  selectCell: (index: number) => void
  placeDigit: ReturnType<typeof useSudokuGame>["placeDigit"]
  clearCell: () => void
  toggleCandidateMode: () => void
  setAutoCandidates: (on: boolean) => void
  undo: () => void
  rollover: DailyRolloverControls
}

export function SudokuPlaySessionReady({
  game,
  modeLabel,
  difficulty,
  mode,
  state,
  selectCell,
  placeDigit,
  clearCell,
  toggleCandidateMode,
  setAutoCandidates,
  undo,
  rollover,
}: SudokuPlaySessionReadyProps) {
  const { autoCandidates } = useSudokuPlayPreferences()
  const storage = useStorage()

  // Keep the domain state's auto-candidate flag in sync with the persisted
  // play preference (once on mount, and again whenever the preference
  // changes elsewhere, e.g. a future play-settings widget).
  React.useEffect(() => {
    setAutoCandidates(autoCandidates)
  }, [autoCandidates, setAutoCandidates])

  const isPlaying = state.status === "playing"
  const isWon = state.status === "won"
  const isDailyWin = isWon && mode === "daily"
  const cells: SudokuCell[] = state.cells

  const {
    open: resultsOpen,
    setOpen: setResultsOpen,
    canReview,
  } = useDailyPostSolveDialog(isDailyWin)
  const rankings = usePostSolveRankings("sudoku", resultsOpen)
  const shareText = isDailyWin
    ? buildSudokuShareText({
        difficultyLabel: formatSudokuDifficultyLabel(difficulty),
        elapsedLabel: formatSudokuElapsed(state.elapsedMs),
        shareUrl: buildGameShareUrl("sudoku"),
      })
    : null

  // Endless rounds resume from storage by design (see useSudokuGame), so a
  // fresh round requires clearing the slot before a full navigation forces
  // the hook to regenerate instead of rehydrating the finished board.
  const handleNewEndless = React.useCallback(() => {
    storage.remove(getSudokuStorageKey(difficulty, "random"))
    window.location.href = sudokuPlayPath(difficulty, "random")
  }, [storage, difficulty])

  return (
    <GamePlaySection
      game={game}
      subtitle={`${modeLabel} · ${modeLabelText(mode)}`}
      headerDensity="compact"
      contentLayout="board"
      footer={
        <GamePlayFooterActions>
          {mode !== "daily" ? (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleNewEndless}
            >
              New Game
            </Button>
          ) : null}
          <Button variant="outline" className="w-full" asChild>
            <PlatformLink href={sudokuLaunchPath(difficulty)}>
              Back To Setup
            </PlatformLink>
          </Button>
        </GamePlayFooterActions>
      }
    >
      <GameDailyRolloverNotice rollover={rollover} />
      <GamePlayCard inset={SIDE_INSET} className="sudoku-vars">
        <GamePlayCardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Sudoku</CardTitle>
            <PlayClockReadout clock={state} />
          </div>
          <CardDescription className="max-w-2xl landscape:hidden">
            Fill every row, column, and 3×3 box with 1–9. Click a cell, then
            type a number. Backspace clears.
          </CardDescription>
          <div className="flex flex-wrap items-center gap-2 py-0.5 text-sm">
            <Badge variant="outline" className="leading-normal">
              {formatSudokuDifficultyLabel(difficulty)}
            </Badge>
            <Badge variant="outline" className="leading-normal">
              {modeLabelText(mode)}
            </Badge>
            <Badge variant="outline" className="leading-normal">
              {isWon ? "Solved" : "Solving"}
            </Badge>
          </div>
        </GamePlayCardHeader>
        <GamePlayCardContent className="space-y-4 landscape:space-y-3">
          <GameContentPanel>
            <SudokuGrid
              cells={cells}
              selectedIndex={state.selectedIndex}
              disabled={!isPlaying}
              onSelect={selectCell}
              onPlaceDigit={placeDigit}
              onClear={clearCell}
              onToggleCandidateMode={toggleCandidateMode}
            />
          </GameContentPanel>

          <div className="px-[var(--game-play-inset)]">
            <SudokuNumberPad
              disabled={!isPlaying}
              candidateMode={state.candidateMode}
              canUndo={state.undoStack.length > 0}
              onDigit={placeDigit}
              onClear={clearCell}
              onToggleCandidateMode={toggleCandidateMode}
              onUndo={undo}
            />
          </div>

          {isWon ? (
            <div
              className="flex w-full flex-col items-center gap-3 px-[var(--game-play-inset)]"
              role="status"
              aria-live="polite"
            >
              <p className="text-center text-sm text-muted-foreground">
                Solved in{" "}
                <strong>{formatSudokuElapsed(state.elapsedMs)}</strong>. Nice
                work!
              </p>
              {mode === "daily" ? (
                <ViewResultsLink
                  visible={canReview}
                  onClick={() => setResultsOpen(true)}
                />
              ) : null}
              {mode !== "daily" ? (
                <div className="flex w-60 flex-col items-center gap-2">
                  <Button variant="outline" className="w-full" asChild>
                    <PlatformLink href="/games/sudoku/stats">
                      View Stats
                    </PlatformLink>
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <p
              className="min-h-5 w-full px-[var(--game-play-inset)] text-center text-sm text-muted-foreground"
              role="status"
              aria-live="polite"
            >
              {state.candidateMode
                ? "Candidate mode. Tap digits to mark notes."
                : "\u00A0"}
            </p>
          )}
        </GamePlayCardContent>
      </GamePlayCard>

      <GamePostSolveDialog
        open={resultsOpen}
        onOpenChange={setResultsOpen}
        title="Nice work!"
        description={`Solved in ${formatSudokuElapsed(state.elapsedMs)}`}
        footer={
          <GamePostSolveActionStack>
            {shareText ? (
              <GameShareCopyButton
                shareText={shareText}
                className="w-full gap-2"
              />
            ) : null}
            <Button variant="outline" className="w-full" asChild>
              <PlatformLink href="/games/sudoku/stats">View Stats</PlatformLink>
            </Button>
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

function SudokuPlaySession({
  game,
  modeLabel,
  difficulty,
  mode,
}: {
  game: GameDefinition
  modeLabel: string
  difficulty: SudokuDifficulty
  mode: SudokuRoundMode
}) {
  const sudoku = useSudokuGame(difficulty, mode)

  if (sudoku.status === "loading") {
    return <GameBoardLoading label="Generating sudoku…" />
  }

  if (sudoku.status === "error" || !sudoku.state) {
    return (
      <Card className="mx-auto w-full text-left">
        <CardHeader>
          <CardTitle>Could not load sudoku</CardTitle>
          <CardDescription>{sudoku.error ?? "Unknown error"}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={sudoku.retry}>
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <SudokuPlaySessionReady
      game={game}
      modeLabel={modeLabel}
      difficulty={difficulty}
      mode={mode}
      state={sudoku.state}
      selectCell={sudoku.selectCell}
      placeDigit={sudoku.placeDigit}
      clearCell={sudoku.clearCell}
      toggleCandidateMode={sudoku.toggleCandidateMode}
      setAutoCandidates={sudoku.setAutoCandidates}
      undo={sudoku.undo}
      rollover={sudoku.rollover}
    />
  )
}

export function SudokuPlayView({ game, modeLabel }: SudokuPlayViewProps) {
  const [difficultyParam] = useQueryState(
    "difficulty",
    sudokuSearchParams.difficulty
  )
  const [modeParam] = useQueryState("mode", sudokuSearchParams.mode)

  const difficulty = difficultyParam as SudokuDifficulty
  const mode = modeParam as SudokuRoundMode
  const sessionKey = `${mode}:${difficulty}`
  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )

  if (!isMounted) {
    return (
      <GamePlayShell layout="board">
        <GameBoardLoading label="Loading sudoku…" />
      </GamePlayShell>
    )
  }

  return (
    <GamePlayShell layout="board">
      <SudokuPlayPreferencesProvider>
        <SudokuPlaySession
          key={sessionKey}
          game={game}
          modeLabel={modeLabel}
          difficulty={difficulty}
          mode={mode}
        />
      </SudokuPlayPreferencesProvider>
    </GamePlayShell>
  )
}
