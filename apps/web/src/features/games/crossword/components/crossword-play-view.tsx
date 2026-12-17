"use client"

import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react"
import { useQueryState } from "nuqs"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { PlatformLink } from "@/platform/navigation"
import type { GameDefinition } from "@pasttime/domain/games"
import {
  buildCrosswordShareText,
  crosswordLaunchPath,
  CROSSWORD_GRID_SIZE_DEFAULT,
  findClueAtCell,
  type CrosswordClue,
  type CrosswordDirection,
  type CrosswordGridSize,
} from "@pasttime/domain/games/crossword"
import { PlayClockReadout } from "@/features/games/components/play-clock-readout"
import { isNewDay } from "@pasttime/domain/daily"
import { GameBoardLoading } from "@/features/games/components/game-board-loading"
import { GameContentPanel } from "@/features/games/components/game-content-panel"
import {
  GamePlayCard,
  GamePlayCardContent,
  GamePlayCardHeader,
} from "@/features/games/components/game-play-card"
import { GameDailyRolloverBanner } from "@/features/games/components"
import { GamePlayFooterActions } from "@/features/games/components/game-play-footer-actions"
import { GamePlaySection } from "@/features/games/components/game-play-section"
import { GamePlayShell } from "@/features/games/components/game-play-shell"
import {
  CrosswordPlayPreferencesProvider,
  useCrosswordPlayPreferences,
} from "@/features/games/crossword/context/crossword-play-preferences-context"
import { IS_CROSSWORD_DEV } from "@/features/games/crossword/context/dev-flag"
import { CrosswordGrid } from "@/features/games/crossword/components/crossword-grid"
import { useCrosswordGame } from "@/features/games/crossword/hooks/use-crossword-game"
import {
  GamePostSolveActionStack,
  GamePostSolveDialog,
  ViewResultsLink,
} from "@/features/games/components/game-post-solve-dialog"
import { ComparativeRankingsList } from "@/features/games/components/comparative-rankings-list"
import { CrosswordShareVisual } from "@/features/games/components/crossword-share-visual"
import {
  buildGameShareUrl,
  GameShareCopyButton,
} from "@/features/games/components/game-share-copy-button"
import { useDailyPostSolveDialog } from "@/features/games/hooks/use-daily-post-solve-dialog"
import { usePostSolveRankings } from "@/features/games/hooks/use-post-solve-rankings"
import { crosswordSearchParams } from "@/features/games/crossword/search-params"

interface CrosswordPlayViewProps {
  game: GameDefinition
  modeLabel: string
}

const SIDE_INSET = "calc(var(--crossword-cell-w) * 0.35)"

interface CrosswordCluesProps {
  across: CrosswordClue[]
  down: CrosswordClue[]
  activeClue?: { direction: CrosswordDirection; number: number } | null
  blinkActiveClue?: boolean
  onClueClick?: (clue: CrosswordClue) => void
}

export function CrosswordClues({
  across,
  down,
  activeClue,
  blinkActiveClue = true,
  onClueClick,
}: CrosswordCluesProps) {
  const liRefs = useRef<Map<string, HTMLLIElement>>(new Map())
  const blinkTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const setLiRef = useCallback((el: HTMLLIElement | null, key: string) => {
    if (el) liRefs.current.set(key, el)
    else liRefs.current.delete(key)
  }, [])

  // Scroll active clue into view and optionally blink
  useEffect(() => {
    if (!activeClue) return

    const key = `${activeClue.direction}-${activeClue.number}`
    const li = liRefs.current.get(key)
    if (!li) return

    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches
    li.scrollIntoView({
      block: "nearest",
      behavior: reduced ? "auto" : "smooth",
    })

    // Blink: skip when disabled or user prefers reduced motion
    if (!blinkActiveClue || reduced) return

    // Debounce: clear any pending blink timer
    if (blinkTimeoutRef.current) clearTimeout(blinkTimeoutRef.current)

    li.classList.add("bg-primary/20")
    blinkTimeoutRef.current = setTimeout(() => {
      li.classList.remove("bg-primary/20")
    }, 260)

    // Cleanup on unmount or re-key
    return () => {
      if (blinkTimeoutRef.current) {
        clearTimeout(blinkTimeoutRef.current)
        blinkTimeoutRef.current = null
      }
    }
  }, [activeClue, blinkActiveClue])

  return (
    <div className="grid grid-cols-1 gap-4">
      <div>
        <h3 className="text-sm font-medium">Across</h3>
        <ul className="mt-2 grid grid-cols-1 gap-y-1">
          {across.map((clue, i) => {
            const isActiveClue =
              activeClue?.direction === "across" &&
              activeClue.number === clue.number
            return (
              <li
                key={`across-${i}`}
                ref={(el) => setLiRef(el, `across-${clue.number}`)}
                className={cn(
                  "cursor-pointer text-sm",
                  isActiveClue &&
                    "rounded-sm bg-primary/10 font-semibold text-foreground"
                )}
                onClick={() => onClueClick?.(clue)}
              >
                <span className="font-medium">{clue.number}.</span> {clue.text}
              </li>
            )
          })}
        </ul>
      </div>
      <div>
        <h3 className="text-sm font-medium">Down</h3>
        <ul className="mt-2 grid grid-cols-1 gap-y-1">
          {down.map((clue, i) => {
            const isActiveClue =
              activeClue?.direction === "down" &&
              activeClue.number === clue.number
            return (
              <li
                key={`down-${i}`}
                ref={(el) => setLiRef(el, `down-${clue.number}`)}
                className={cn(
                  "cursor-pointer text-sm",
                  isActiveClue &&
                    "rounded-sm bg-primary/10 font-semibold text-foreground"
                )}
                onClick={() => onClueClick?.(clue)}
              >
                <span className="font-medium">{clue.number}.</span> {clue.text}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

type CrosswordPlaySessionProps = {
  game: GameDefinition
  modeLabel: string
  gridSize: CrosswordGridSize
  mode: "daily" | "random"
}

export function CrosswordPlaySession({
  game,
  modeLabel,
  gridSize,
  mode,
}: CrosswordPlaySessionProps) {
  const crossword = useCrosswordGame(gridSize, mode)

  if (crossword.loadStatus === "loading") {
    return <GameBoardLoading label="Loading crossword…" />
  }

  if (crossword.loadStatus === "error" || !crossword.gameState) {
    return (
      <Card className="crossword-vars mx-auto w-full text-left">
        <CardHeader>
          <CardTitle>Could not load crossword</CardTitle>
          <CardDescription>
            {crossword.loadError ?? "Unknown error"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={crossword.retryLoad}>
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <CrosswordPlaySessionReady
      game={game}
      modeLabel={modeLabel}
      gridSize={gridSize}
      mode={mode}
      gameState={crossword.gameState}
      newPuzzle={crossword.newPuzzle}
      updateInput={crossword.updateInput}
      recheckStatus={crossword.recheckStatus}
      blocks={crossword.blocks}
      setActiveCell={crossword.setActiveCell}
      direction={crossword.direction}
      setDirection={crossword.setDirection}
      activeClue={crossword.activeClue}
    />
  )
}

type CrosswordPlaySessionReadyProps = CrosswordPlaySessionProps & {
  gameState: NonNullable<ReturnType<typeof useCrosswordGame>["gameState"]>
  newPuzzle: ReturnType<typeof useCrosswordGame>["newPuzzle"]
  updateInput: ReturnType<typeof useCrosswordGame>["updateInput"]
  recheckStatus: ReturnType<typeof useCrosswordGame>["recheckStatus"]
  blocks: ReturnType<typeof useCrosswordGame>["blocks"]
  setActiveCell: ReturnType<typeof useCrosswordGame>["setActiveCell"]
  direction: ReturnType<typeof useCrosswordGame>["direction"]
  setDirection: ReturnType<typeof useCrosswordGame>["setDirection"]
  activeClue: ReturnType<typeof useCrosswordGame>["activeClue"]
}

function CrosswordPlaySessionReady({
  game,
  modeLabel,
  gridSize,
  mode,
  gameState,
  newPuzzle,
  updateInput,
  recheckStatus,
  blocks,
  setActiveCell,
  direction,
  setDirection,
  activeClue,
}: CrosswordPlaySessionReadyProps) {
  const {
    showErrors,
    autoCheck,
    showWordSpanHighlight,
    showCornerArrowGlyph,
    showDirectionBorderColor,
    blinkActiveClue,
  } = useCrosswordPlayPreferences()

  const dailyShareText = useMemo(() => {
    if (gameState.status !== "won" || mode !== "daily") {
      return null
    }
    return buildCrosswordShareText({
      puzzle: gameState.puzzle,
      inputs: gameState.inputs,
      shareUrl: buildGameShareUrl("crossword"),
    })
  }, [gameState.status, gameState.puzzle, gameState.inputs, mode])

  const isDailyWin = gameState.status === "won" && mode === "daily"
  const {
    open: resultsOpen,
    setOpen: setResultsOpen,
    canReview,
  } = useDailyPostSolveDialog(isDailyWin)
  const rankings = usePostSolveRankings("crossword", resultsOpen)

  // Keep the clues panel the same height as the grid panel (scroll inside).
  const gridPanelRef = useRef<HTMLDivElement>(null)
  const [cluesHeight, setCluesHeight] = useState<number | undefined>(undefined)

  useEffect(() => {
    const el = gridPanelRef.current
    if (!el || typeof ResizeObserver === "undefined") return

    const update = () => {
      setCluesHeight(el.getBoundingClientRect().height)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [gridSize, gameState.puzzle.id])

  // Daily rollover detection (D-02, D-03)
  const [showRollover, setShowRollover] = useState(false)
  // Reset the banner when switching away from daily mode (adjust state during
  // render — the React-recognised pattern, avoids setState-in-effect).
  const [prevMode, setPrevMode] = useState<"daily" | "random">(mode)
  if (mode !== prevMode) {
    setPrevMode(mode)
    if (mode !== "daily") setShowRollover(false)
  }
  // Seed initialised lazily inside the effect to avoid calling Date.now during
  // render (impure).
  const dailySeedRef = useRef<number | null>(null)

  useEffect(() => {
    if (mode !== "daily") return

    if (dailySeedRef.current === null) {
      dailySeedRef.current = Date.now()
    }

    // Check on focus — common case: user returns to tab after midnight
    const handleFocus = () => {
      if (
        dailySeedRef.current !== null &&
        isNewDay(dailySeedRef.current, Date.now())
      ) {
        setShowRollover(true)
      }
    }

    // Also check periodically (every 60s) for long-lived tabs
    const interval = setInterval(handleFocus, 60_000)

    // Initial check
    handleFocus()

    window.addEventListener("focus", handleFocus)
    return () => {
      window.removeEventListener("focus", handleFocus)
      clearInterval(interval)
    }
  }, [mode])

  // Recompute status after each input when auto-check is on.
  useEffect(() => {
    if (autoCheck) {
      recheckStatus()
    }
  }, [autoCheck, gameState, recheckStatus])

  // Helper: check if a given direction has a word at the cell.
  const otherDirectionHasWord = useCallback(
    (cell: { row: number; col: number }, dir: CrosswordDirection) => {
      return findClueAtCell(gameState.puzzle, cell, dir) !== null
    },
    [gameState.puzzle]
  )

  // Handle cell click: re-click on the active cell flips direction (D-02)
  // guarded so it never lands on a non-word direction (D-03).
  const handleCellClick = useCallback(
    (row: number, col: number) => {
      const clicked = { row, col }
      if (
        gameState.activeCell &&
        gameState.activeCell.row === row &&
        gameState.activeCell.col === col
      ) {
        // Re-click on already-active cell: flip to the other direction
        // only if it has a word at this cell.
        const other: CrosswordDirection =
          direction === "across" ? "down" : "across"
        if (otherDirectionHasWord(clicked, other)) {
          setDirection(other)
        }
        // No word in the other direction at this cell → no-op
      } else {
        // Fresh click: set active cell (direction resolves across-first
        // inside the hook's setActiveCell)
        setActiveCell(clicked)
      }
    },
    [
      gameState.activeCell,
      direction,
      setDirection,
      setActiveCell,
      otherDirectionHasWord,
    ]
  )

  // Handle clue click: navigate to the clue's starting cell and set direction
  const handleClueClick = useCallback(
    (clue: CrosswordClue) => {
      setActiveCell({ row: clue.row, col: clue.col })
      setDirection(clue.direction)
    },
    [setActiveCell, setDirection]
  )

  const subtitle = `${modeLabel} · ${mode === "daily" ? "Daily Puzzle" : "Random Puzzle"}`
  const modeLabelBadge = mode === "daily" ? "Daily Puzzle" : "Random Puzzle"

  return (
    <GamePlaySection
      game={game}
      subtitle={subtitle}
      headerDensity="compact"
      contentLayout="board"
      footer={
        <GamePlayFooterActions>
          {mode !== "daily" || gameState.status === "won" ? (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={newPuzzle}
            >
              New Game
            </Button>
          ) : null}
          <Button variant="outline" className="w-full" asChild>
            <PlatformLink href={crosswordLaunchPath(gridSize)}>
              Back To Setup
            </PlatformLink>
          </Button>
        </GamePlayFooterActions>
      }
    >
      <>
        {showRollover && mode === "daily" && (
          <div className="mx-auto mb-4 w-full max-w-md">
            <GameDailyRolloverBanner
              onNewPuzzle={() => {
                newPuzzle()
                setShowRollover(false)
              }}
              onDismiss={() => setShowRollover(false)}
            />
          </div>
        )}
        <GamePlayCard
          inset={SIDE_INSET}
          className="crossword-vars"
          style={{ "--crossword-grid-size": gridSize } as CSSProperties}
        >
          <GamePlayCardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Crossword</CardTitle>
              <PlayClockReadout clock={gameState} />
            </div>
            <CardDescription className="max-w-2xl landscape:hidden">
              Fill the grid using the across and down clues. Click a cell, then
              type letters. Backspace clears.
            </CardDescription>
            <div className="flex flex-wrap items-center gap-2 py-0.5 text-sm">
              <Badge variant="outline" className="leading-normal">
                {gridSize}×{gridSize}
              </Badge>
              <Badge variant="outline" className="leading-normal">
                {modeLabelBadge}
              </Badge>
              <Badge variant="outline" className="leading-normal">
                {gameState.status === "won" ? "Solved" : "Solving"}
              </Badge>
            </div>
          </GamePlayCardHeader>
          <GamePlayCardContent>
            <div className="mx-auto flex w-fit max-w-full flex-col items-center gap-2">
              <div className="flex w-full flex-col items-center landscape:flex-row landscape:items-start">
                <div ref={gridPanelRef} className="w-fit max-w-full">
                  <GameContentPanel sideInset={SIDE_INSET} className="pb-2.5">
                    <CrosswordGrid
                      gridSize={gridSize}
                      inputs={gameState.inputs}
                      activeCell={gameState.activeCell}
                      showErrors={IS_CROSSWORD_DEV && showErrors}
                      blocks={blocks}
                      onCellChange={updateInput}
                      onCellClick={handleCellClick}
                      gridData={gameState.puzzle.grid}
                      direction={direction}
                      onDirectionChange={setDirection}
                      activeClue={activeClue}
                      showWordSpanHighlight={showWordSpanHighlight}
                      showCornerArrowGlyph={showCornerArrowGlyph}
                      showDirectionBorderColor={showDirectionBorderColor}
                      puzzle={gameState.puzzle}
                    />
                  </GameContentPanel>
                </div>

                <div
                  className="min-h-0 w-full overflow-y-auto px-[var(--game-play-inset)] landscape:w-72 landscape:shrink-0"
                  style={{
                    height: cluesHeight,
                    maxHeight: cluesHeight ?? "60vh",
                  }}
                >
                  <CrosswordClues
                    across={gameState.puzzle.across}
                    down={gameState.puzzle.down}
                    activeClue={
                      activeClue
                        ? {
                            direction: activeClue.direction,
                            number: activeClue.number,
                          }
                        : null
                    }
                    blinkActiveClue={blinkActiveClue}
                    onClueClick={handleClueClick}
                  />
                </div>
              </div>

              {(() => {
                if (gameState.status === "won" && mode === "daily") {
                  return (
                    <div className="flex w-full flex-col items-center gap-2">
                      <p
                        className="text-sm text-muted-foreground"
                        role="status"
                        aria-live="polite"
                      >
                        Puzzle solved. Nice work!
                      </p>
                      <ViewResultsLink
                        visible={canReview}
                        onClick={() => setResultsOpen(true)}
                      />
                    </div>
                  )
                }
                if (gameState.status === "won") {
                  return (
                    <p
                      className="min-h-5 w-full px-[var(--game-play-inset)] text-center text-sm text-muted-foreground"
                      role="status"
                      aria-live="polite"
                    >
                      Puzzle solved. Nice work!
                    </p>
                  )
                }
                return (
                  <p
                    className="min-h-5 w-full px-[var(--game-play-inset)] text-center text-sm text-muted-foreground"
                    role="status"
                    aria-live="polite"
                  >
                    {`${gameState.puzzle.across.length + gameState.puzzle.down.length} clues to solve.`}
                  </p>
                )
              })()}
            </div>
          </GamePlayCardContent>
        </GamePlayCard>

        <GamePostSolveDialog
          open={resultsOpen}
          onOpenChange={setResultsOpen}
          title="Nice work!"
          description="Daily crossword complete"
          footer={
            <GamePostSolveActionStack>
              {dailyShareText ? (
                <GameShareCopyButton
                  shareText={dailyShareText}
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
          {dailyShareText ? (
            <CrosswordShareVisual
              puzzle={gameState.puzzle}
              inputs={gameState.inputs}
            />
          ) : null}
        </GamePostSolveDialog>
      </>
    </GamePlaySection>
  )
}

// ---------------------------------------------------------------------------
// Error boundary — catches generator failures from useCrosswordGame
// ---------------------------------------------------------------------------
interface CrosswordErrorState {
  hasError: boolean
}

export class CrosswordPlaySessionErrorBoundary extends Component<
  { children: ReactNode; onRetry?: () => void },
  CrosswordErrorState
> {
  constructor(props: { children: ReactNode; onRetry?: () => void }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): CrosswordErrorState {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    console.error("CrosswordPlaySession error:", error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="mx-auto w-full max-w-md">
          <CardHeader>
            <CardTitle>Could not generate puzzle</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Could not generate a puzzle for this size. Try a different size or
              try again.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                this.setState({ hasError: false })
                this.props.onRetry?.()
              }}
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      )
    }
    return this.props.children
  }
}

export function CrosswordPlayView({ game, modeLabel }: CrosswordPlayViewProps) {
  const [size] = useQueryState("size", crosswordSearchParams.size)
  const [mode] = useQueryState("mode", crosswordSearchParams.mode)

  const gridSize = (size ?? CROSSWORD_GRID_SIZE_DEFAULT) as CrosswordGridSize
  const playMode = (mode ?? "daily") as "daily" | "random"
  const sessionKey = `${playMode}:${gridSize}`
  const isMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )

  const handleErrorRetry = useCallback(() => {
    window.location.href = crosswordLaunchPath(gridSize)
  }, [gridSize])

  if (!isMounted) {
    return (
      <GamePlayShell layout="board">
        <GameBoardLoading label="Loading crossword…" />
      </GamePlayShell>
    )
  }

  return (
    <CrosswordPlayPreferencesProvider>
      <GamePlayShell layout="board">
        <CrosswordPlaySessionErrorBoundary onRetry={handleErrorRetry}>
          <CrosswordPlaySession
            key={sessionKey}
            game={game}
            modeLabel={modeLabel}
            gridSize={gridSize}
            mode={playMode}
          />
        </CrosswordPlaySessionErrorBoundary>
      </GamePlayShell>
    </CrosswordPlayPreferencesProvider>
  )
}
