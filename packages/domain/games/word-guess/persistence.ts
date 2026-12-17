import { getDailySeed } from "../../daily"

export type { WordGuessLength } from "./settings"
import {
  getWordGuessMaxTries,
  isWordGuessLength,
  type WordGuessLength,
  type WordGuessRoundMode,
} from "./settings"
import { evaluateWordGuessGuess } from "./evaluate-guess"
import type {
  WordGuessGuessEvaluation,
  WordGuessRoundState,
  WordGuessRoundStatus,
} from "./types"

export interface StoredWordGuessGame {
  round: WordGuessRoundState
  currentGuess: string
  /** Mirrors round.status for universal useDailyCompleted hook. */
  status: WordGuessRoundState["status"]
}

const LETTERS_ONLY = /^[A-Z]+$/
const VALID_GUESS_STATUSES = new Set<WordGuessRoundStatus>([
  "playing",
  "won",
  "lost",
])

function isWordGuessEvaluation(
  value: unknown,
  answer: string,
  length: WordGuessLength
): value is WordGuessGuessEvaluation {
  if (!value || typeof value !== "object") {
    return false
  }

  const record = value as Record<string, unknown>
  const guess = record.guess
  if (
    typeof guess !== "string" ||
    guess.length !== length ||
    !LETTERS_ONLY.test(guess)
  ) {
    return false
  }
  if (typeof record.isCorrect !== "boolean") {
    return false
  }
  if (!Array.isArray(record.letters) || record.letters.length !== length) {
    return false
  }

  const expected = evaluateWordGuessGuess(answer, guess)
  if (record.isCorrect !== expected.isCorrect) {
    return false
  }

  for (let index = 0; index < length; index += 1) {
    const item = record.letters[index]
    if (!item || typeof item !== "object") {
      return false
    }
    const actual = item as Record<string, unknown>
    const expectedItem = expected.letters[index]
    if (
      !expectedItem ||
      actual.letter !== expectedItem.letter ||
      actual.state !== expectedItem.state
    ) {
      return false
    }
  }

  return true
}

function isWordGuessRoundState(
  value: unknown,
  length: WordGuessLength,
  mode: WordGuessRoundMode
): value is WordGuessRoundState {
  if (!value || typeof value !== "object") {
    return false
  }

  const record = value as Record<string, unknown>
  const answer = record.answer
  if (
    typeof answer !== "string" ||
    answer.length !== length ||
    !LETTERS_ONLY.test(answer)
  ) {
    return false
  }

  if (
    record.length !== length ||
    record.mode !== mode ||
    !isWordGuessLength(record.length as number)
  ) {
    return false
  }
  if (record.hardMode !== undefined && typeof record.hardMode !== "boolean") {
    return false
  }

  const maxTries = getWordGuessMaxTries(length)
  if (record.maxTries !== maxTries) {
    return false
  }

  if (!Array.isArray(record.guesses) || record.guesses.length > maxTries) {
    return false
  }
  if (
    !record.guesses.every((guess) =>
      isWordGuessEvaluation(guess, answer, length)
    )
  ) {
    return false
  }

  if (
    typeof record.status !== "string" ||
    !VALID_GUESS_STATUSES.has(record.status as WordGuessRoundStatus)
  ) {
    return false
  }

  const guesses = record.guesses as WordGuessGuessEvaluation[]
  const hasCorrect = guesses.some((guess) => guess.isCorrect)

  if (record.status === "won") {
    const last = guesses[guesses.length - 1]
    if (
      !last?.isCorrect ||
      guesses.slice(0, -1).some((guess) => guess.isCorrect)
    ) {
      return false
    }
  } else if (record.status === "lost") {
    if (hasCorrect || guesses.length !== maxTries) {
      return false
    }
  } else if (hasCorrect || guesses.length >= maxTries) {
    return false
  }

  if (record.hardMode === true) {
    for (let guessIndex = 1; guessIndex < guesses.length; guessIndex += 1) {
      const previous = guesses[guessIndex - 1]
      const current = guesses[guessIndex]
      if (!previous || !current) {
        return false
      }
      for (let letterIndex = 0; letterIndex < length; letterIndex += 1) {
        const previousLetter = previous.letters[letterIndex]
        if (
          previousLetter?.state === "correct" &&
          current.guess[letterIndex] !== previousLetter.letter
        ) {
          return false
        }
      }
    }
  }

  return true
}

export function parseStoredWordGuessGame(
  value: unknown,
  length: WordGuessLength,
  mode: WordGuessRoundMode,
  answerWords?: readonly string[]
): StoredWordGuessGame | null {
  if (!value || typeof value !== "object") {
    return null
  }

  const record = value as Record<string, unknown>
  const round = record.round
  const currentGuess = record.currentGuess

  if (
    !isWordGuessRoundState(round, length, mode) ||
    typeof currentGuess !== "string" ||
    currentGuess.length > length ||
    (currentGuess.length > 0 && !LETTERS_ONLY.test(currentGuess))
  ) {
    return null
  }

  if (round.status !== "playing" && currentGuess !== "") {
    return null
  }

  if (
    answerWords &&
    !answerWords.some((word) => word.toUpperCase() === round.answer)
  ) {
    return null
  }

  if (record.status !== undefined && record.status !== round.status) {
    return null
  }

  // Normalise hardMode so it's always defined, not undefined
  const normalizedRound = { ...round, hardMode: round.hardMode ?? false }

  return {
    round: normalizedRound,
    currentGuess,
    status: round.status,
  }
}

function getWordGuessStorageScope(
  mode: WordGuessRoundMode,
  date = new Date()
): string | number {
  if (mode === "daily") {
    return getDailySeed(date)
  }

  return "session"
}

export function getWordGuessSoloStorageKey(
  wordLength: WordGuessLength,
  mode: WordGuessRoundMode,
  date = new Date()
): string {
  if (mode === "random") {
    return "word-guess:solo:random:session"
  }
  return `word-guess:solo:daily:${wordLength}:${getWordGuessStorageScope(mode, date)}`
}

export function isWordGuessDailyRoundFinished(
  round: WordGuessRoundState
): boolean {
  return round.status === "won" || round.status === "lost"
}

export function isWordGuessDailyCompleted(
  stored: unknown,
  wordLength: WordGuessLength
): boolean {
  const parsed = parseStoredWordGuessGame(stored, wordLength, "daily")
  if (!parsed) {
    return false
  }

  return isWordGuessDailyRoundFinished(parsed.round)
}
