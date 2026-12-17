"use client"

import * as React from "react"
import { PlatformLink } from "@/platform/navigation"
import { useQueryState } from "nuqs"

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
  formatWordGuessRoundModeLabel,
  formatWordLengthLabel,
  getWordGuessSoloStorageKey,
  wordGuessLaunchPath,
  type WordGuessLength,
  type WordGuessRoundMode,
} from "@pasttime/domain/games/word-guess"

import {
  useWordDefinition,
  useWordGuessLexicon,
} from "@/features/games/lexicon/use-word-guess-lexicon"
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
import { WordDefinitionBlock } from "@/features/games/word-guess/components/word-definition-block"
import { WordGuessShareVisual } from "@/features/games/word-guess/components/word-guess-share-visual"
import { useDailyPostSolveDialog } from "@/features/games/hooks/use-daily-post-solve-dialog"
import { usePostSolveRankings } from "@/features/games/hooks/use-post-solve-rankings"
import { buildWordGuessShareText } from "@pasttime/domain/games/word-guess"
import { WordGuessBoard } from "@/features/games/word-guess/components/word-guess-board"
import { WordGuessKeyboard } from "@/features/games/word-guess/components/word-guess-keyboard"
import {
  WordGuessPlayPreferencesProvider,
  useWordGuessPlayPreferences,
} from "@/features/games/word-guess/context/word-guess-play-preferences-context"
import { useWordGuessGame } from "@/features/games/word-guess/hooks/use-word-guess-game"
import { wordGuessSearchParams } from "@/features/games/word-guess/search-params"
import { useStorage } from "@/infrastructure/storage"

interface WordGuessPlayViewProps {
  game: GameDefinition
  modeLabel: string
}

interface WordGuessPlayCardProps {
  wordLength: WordGuessLength
  roundMode: WordGuessRoundMode
}

const SIDE_INSET = "0.75rem"

function WordGuessPlayCard({
  wordLength,
  roundMode,
  session,
  hardMode = false,
}: WordGuessPlayCardProps & {
  session: ReturnType<typeof useWordGuessGame>
  hardMode?: boolean
}) {
  const { flipEnabled } = useWordGuessPlayPreferences()
  const {
    attemptsUsed,
    boardRows,
    feedback,
    flipRowIndex,
    flipTrigger,
    invalidWordShake,
    isPlaying,
    keyboardStates,
    round,
    addLetter,
    removeLetter,
    selectColumn,
    selectedColumn,
    submitGuess,
  } = session

  // Prevent stale flip animation when flipEnabled is toggled ON after guesses
  // were already made with it OFF. Track the flipTrigger value at the moment
  // flipEnabled becomes true — only newer triggers (from new guesses) animate.
  // Uses the React "adjust state during render" pattern (recognised by the
  // compiler) instead of reading/writing refs during render.
  const [prevFlipEnabled, setPrevFlipEnabled] = React.useState(flipEnabled)
  const [flipEpochTrigger, setFlipEpochTrigger] = React.useState(flipTrigger)
  if (flipEnabled && !prevFlipEnabled) {
    setFlipEpochTrigger(flipTrigger)
  }
  if (prevFlipEnabled !== flipEnabled) {
    setPrevFlipEnabled(flipEnabled)
  }
  const effectiveFlipRowIndex =
    flipEnabled && flipTrigger > flipEpochTrigger ? flipRowIndex : null
  const modeLabelText = formatWordGuessRoundModeLabel(roundMode)
  const attemptDisplay = Math.min(
    isPlaying ? attemptsUsed + 1 : attemptsUsed,
    round.maxTries
  )
  const shakeRowIndex = isPlaying ? (invalidWordShake?.rowIndex ?? null) : null
  const shakeTrigger = invalidWordShake?.trigger ?? 0

  const roundComplete = round.status !== "playing"
  const isDailyComplete = roundMode === "daily" && roundComplete

  const { definition: answerDefinition, loading: definitionLoading } =
    useWordDefinition(round.answer, roundComplete)

  const {
    open: resultsOpen,
    setOpen: setResultsOpen,
    canReview,
  } = useDailyPostSolveDialog(isDailyComplete)

  const rankings = usePostSolveRankings(
    "word-guess",
    resultsOpen,
    round.status === "won" ? round.guesses.length : undefined
  )

  const shareText =
    round.status === "won" && roundMode === "daily"
      ? buildWordGuessShareText({
          guesses: round.guesses,
          maxTries: round.maxTries,
          shareUrl: buildGameShareUrl("word-guess"),
        })
      : null

  const dialogTitle =
    round.status === "won" ? "Nice work!" : "Better luck tomorrow"
  const dialogDescription = `${round.guesses.length}/${round.maxTries}`

  return (
    <>
      <GamePlayCard inset={SIDE_INSET}>
        <GamePlayCardHeader className="landscape:flex-row landscape:items-start landscape:justify-between landscape:space-y-0">
          <div className="space-y-1.5">
            <CardTitle>Game board</CardTitle>
            <CardDescription className="max-w-2xl landscape:hidden">
              Guess the hidden word in six tries. Tap a tile to edit one letter.
              Enter submits and Backspace deletes.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2 py-0.5 text-sm landscape:justify-end">
            <Badge variant="outline" className="leading-normal">
              Attempt {attemptDisplay} / {round.maxTries}
            </Badge>
            <Badge variant="outline" className="leading-normal">
              {modeLabelText}
            </Badge>
            <Badge variant="outline" className="leading-normal">
              {formatWordLengthLabel(wordLength)}
            </Badge>
            {hardMode && (
              <Badge variant="default" className="leading-normal">
                Hard Mode
              </Badge>
            )}
          </div>
        </GamePlayCardHeader>
        <GamePlayCardContent className="space-y-4 landscape:space-y-3">
          <GameContentPanel>
            <div className="flex justify-center">
              <WordGuessBoard
                rows={boardRows}
                shakeRowIndex={shakeRowIndex}
                shakeTrigger={shakeTrigger}
                flipRowIndex={effectiveFlipRowIndex}
                flipTrigger={flipTrigger}
                activeRowIndex={isPlaying ? attemptsUsed : null}
                selectedColumn={selectedColumn}
                onSelectColumn={isPlaying ? selectColumn : undefined}
              />
            </div>
          </GameContentPanel>

          <div className="flex flex-col items-center gap-2 px-[var(--game-play-inset)]">
            <p
              className="min-h-5 w-full text-center text-sm text-muted-foreground"
              role="status"
              aria-live="polite"
            >
              {feedback ?? "\u00A0"}
            </p>

            {round.status === "lost" ? (
              <p className="text-center text-sm text-muted-foreground">
                Out of tries.
              </p>
            ) : null}

            {roundMode !== "daily" && roundComplete ? (
              <div className="w-full max-w-sm pt-1">
                <WordDefinitionBlock
                  word={round.answer}
                  definition={answerDefinition}
                  loading={definitionLoading}
                />
              </div>
            ) : null}

            <ViewResultsLink
              visible={canReview}
              onClick={() => setResultsOpen(true)}
            />
          </div>

          <div className="px-[var(--game-play-inset)]">
            <WordGuessKeyboard
              keyStates={keyboardStates}
              disabled={!isPlaying}
              onLetter={addLetter}
              onEnter={submitGuess}
              onBackspace={removeLetter}
            />
          </div>
        </GamePlayCardContent>
      </GamePlayCard>

      <GamePostSolveDialog
        open={resultsOpen}
        onOpenChange={setResultsOpen}
        title={dialogTitle}
        description={dialogDescription}
        footer={
          <GamePostSolveActionStack>
            {round.status === "won" && shareText ? (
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
        <WordDefinitionBlock
          word={round.answer}
          definition={answerDefinition}
          loading={definitionLoading}
        />
        <ComparativeRankingsList rankings={rankings} />
        {round.status === "won" && shareText ? (
          <WordGuessShareVisual
            guesses={round.guesses}
            maxTries={round.maxTries}
          />
        ) : null}
      </GamePostSolveDialog>
    </>
  )
}

function WordGuessPlaySession({
  game,
  modeLabel,
  wordLength,
  roundMode,
}: WordGuessPlayCardProps & {
  game: GameDefinition
  modeLabel: string
}) {
  const [hardModeParam] = useQueryState(
    "hardMode",
    wordGuessSearchParams.hardMode
  )
  const appliedHardMode: boolean = hardModeParam ?? false
  const lexicon = useWordGuessLexicon(wordLength)

  if (lexicon.status === "loading") {
    return <GameBoardLoading label="Loading dictionary…" />
  }

  if (lexicon.status === "error") {
    return (
      <Card className="mx-auto w-full text-left">
        <CardHeader>
          <CardTitle>Could not load dictionary</CardTitle>
          <CardDescription>{lexicon.error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={lexicon.retry}>
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <WordGuessPlaySessionReady
      game={game}
      modeLabel={modeLabel}
      wordLength={wordLength}
      roundMode={roundMode}
      appliedHardMode={appliedHardMode}
      answerWords={lexicon.answerWords}
      guessableSet={lexicon.guessableSet}
    />
  )
}

function WordGuessPlaySessionReady({
  game,
  modeLabel,
  wordLength,
  roundMode,
  appliedHardMode,
  answerWords,
  guessableSet,
}: WordGuessPlayCardProps & {
  game: GameDefinition
  modeLabel: string
  appliedHardMode: boolean
  answerWords: readonly string[]
  guessableSet: ReadonlySet<string>
}) {
  const session = useWordGuessGame({
    wordLength,
    roundMode,
    hardMode: appliedHardMode,
    answerWords,
    guessableSet,
  })

  const modeLabelText = formatWordGuessRoundModeLabel(roundMode)

  return (
    <GamePlaySection
      game={game}
      subtitle={`${modeLabel} · ${modeLabelText} · ${formatWordLengthLabel(wordLength)}`}
      headerDensity="compact"
      contentLayout="board"
      footer={
        <GamePlayFooterActions>
          {roundMode !== "daily" && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={session.resetRound}
            >
              New Game
            </Button>
          )}
          <Button variant="outline" className="w-full" asChild>
            <PlatformLink
              href={wordGuessLaunchPath(
                wordLength,
                roundMode,
                appliedHardMode ? true : undefined
              )}
            >
              Back To Setup
            </PlatformLink>
          </Button>
        </GamePlayFooterActions>
      }
    >
      <>
        <GameDailyRolloverNotice rollover={session.rollover} />
        <WordGuessPlayCard
          wordLength={wordLength}
          roundMode={roundMode}
          hardMode={appliedHardMode}
          session={session}
        />
      </>
    </GamePlaySection>
  )
}

export function WordGuessPlayView({ game, modeLabel }: WordGuessPlayViewProps) {
  const [lettersParam] = useQueryState("letters", wordGuessSearchParams.letters)
  const [modeParam] = useQueryState("mode", wordGuessSearchParams.mode)
  const wordLength = Number(lettersParam) as WordGuessLength
  const roundMode = modeParam as WordGuessRoundMode
  const sessionKey = `${roundMode}:${wordLength}`
  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const storage = useStorage()

  // When entering daily mode, clear any lingering endless-mode session
  // so the player starts fresh when they return to endless later.
  React.useEffect(() => {
    if (roundMode === "daily") {
      const randomKey = getWordGuessSoloStorageKey(wordLength, "random")
      storage.remove(randomKey)
    }
  }, [roundMode, wordLength, storage])

  if (!isMounted) {
    return (
      <GamePlayShell layout="board">
        <GameBoardLoading label="Loading game…" />
      </GamePlayShell>
    )
  }

  return (
    <GamePlayShell layout="board">
      <WordGuessPlayPreferencesProvider>
        <WordGuessPlaySession
          key={sessionKey}
          game={game}
          modeLabel={modeLabel}
          wordLength={wordLength}
          roundMode={roundMode}
        />
      </WordGuessPlayPreferencesProvider>
    </GamePlayShell>
  )
}
