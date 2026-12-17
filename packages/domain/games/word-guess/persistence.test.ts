import { describe, expect, it } from "vitest"

import { evaluateWordGuessGuess } from "./evaluate-guess"
import {
  getWordGuessSoloStorageKey,
  isWordGuessDailyCompleted,
  parseStoredWordGuessGame,
  type StoredWordGuessGame,
} from "./persistence"
import type { WordGuessRoundState } from "./types"

const correctGuess = evaluateWordGuessGuess("ABOUT", "ABOUT")
const wrongGuess = evaluateWordGuessGuess("ABOUT", "ALPHA")

const finishedDailyRound: WordGuessRoundState = {
  answer: "ABOUT",
  length: 5,
  mode: "daily",
  hardMode: false,
  maxTries: 6,
  guesses: [correctGuess],
  status: "won",
}

describe("getWordGuessSoloStorageKey", () => {
  it("includes daily seed for daily mode", () => {
    const key = getWordGuessSoloStorageKey(
      5,
      "daily",
      new Date("2026-06-11T12:00:00Z")
    )

    expect(key).toBe("word-guess:solo:daily:5:20260611")
  })

  it("uses single shared slot for random mode", () => {
    const key = getWordGuessSoloStorageKey(6, "random")

    expect(key).toBe("word-guess:solo:random:session")
  })

  it("uses same slot regardless of word length for random mode", () => {
    const key5 = getWordGuessSoloStorageKey(5, "random")
    const key8 = getWordGuessSoloStorageKey(8, "random")

    expect(key5).toBe("word-guess:solo:random:session")
    expect(key8).toBe("word-guess:solo:random:session")
  })
})

describe("isWordGuessDailyCompleted", () => {
  it("returns false when no stored game exists", () => {
    expect(isWordGuessDailyCompleted(null, 5)).toBe(false)
  })

  it("returns false when daily round is still playing", () => {
    const stored = {
      round: {
        ...finishedDailyRound,
        guesses: [],
        status: "playing" as const,
      },
      currentGuess: "",
    }

    expect(isWordGuessDailyCompleted(stored, 5)).toBe(false)
  })

  it("returns true when daily round is won for matching length", () => {
    const stored = {
      round: finishedDailyRound,
      currentGuess: "",
    }

    expect(isWordGuessDailyCompleted(stored, 5)).toBe(true)
  })

  it("returns false for a different word length", () => {
    const stored = {
      round: { ...finishedDailyRound, length: 5 as const },
      currentGuess: "",
    }

    expect(isWordGuessDailyCompleted(stored, 6)).toBe(false)
  })

  it("returns false when stored round is random mode", () => {
    const stored = {
      round: { ...finishedDailyRound, mode: "random" as const },
      currentGuess: "",
    }

    expect(isWordGuessDailyCompleted(stored, 5)).toBe(false)
  })
})

describe("parseStoredWordGuessGame — corrupted saves", () => {
  function validStoredGame(): StoredWordGuessGame {
    return {
      round: {
        answer: "ABOUT",
        length: 5,
        mode: "daily",
        hardMode: false,
        maxTries: 6,
        guesses: [],
        status: "playing",
      },
      currentGuess: "",
      status: "playing",
    }
  }

  const corruptionCases: Array<
    [string, (game: StoredWordGuessGame) => StoredWordGuessGame]
  > = [
    [
      "a guess evaluation that disagrees with the answer",
      (game) => ({
        ...game,
        round: {
          ...game.round,
          guesses: [{ ...correctGuess, isCorrect: false }],
        },
      }),
    ],
    [
      "a won round without a correct final guess",
      (game) => ({
        ...game,
        round: { ...game.round, guesses: [wrongGuess], status: "won" },
        status: "won",
      }),
    ],
    [
      "a lost round with too few guesses",
      (game) => ({
        ...game,
        round: { ...game.round, status: "lost" },
        status: "lost",
      }),
    ],
    [
      "a playing round that already used every try",
      (game) => ({
        ...game,
        round: {
          ...game.round,
          guesses: Array.from({ length: 6 }, () => wrongGuess),
        },
      }),
    ],
    [
      "max tries that do not match the word length",
      (game) => ({
        ...game,
        round: { ...game.round, maxTries: 5 },
      }),
    ],
    [
      "an answer with a non-letter",
      (game) => ({
        ...game,
        round: { ...game.round, answer: "AB0UT" },
      }),
    ],
    [
      "a current guess longer than the word",
      (game) => ({ ...game, currentGuess: "ABCDEF" }),
    ],
    [
      "a won round with a leftover current guess",
      (game) => ({
        ...game,
        round: { ...game.round, guesses: [correctGuess], status: "won" },
        currentGuess: "A",
        status: "won",
      }),
    ],
    [
      "a hard mode guess that drops a correct letter",
      (game) => ({
        ...game,
        round: {
          ...game.round,
          hardMode: true,
          guesses: [
            evaluateWordGuessGuess("ABOUT", "ABIDE"),
            evaluateWordGuessGuess("ABOUT", "CBIDE"),
          ],
        },
      }),
    ],
  ]

  it.each(corruptionCases)("rejects %s", (_label, corrupt) => {
    const stored = corrupt(validStoredGame())

    expect(parseStoredWordGuessGame(stored, 5, "daily")).toBeNull()
  })

  it("rejects an answer outside the provided answer pool", () => {
    const stored = validStoredGame()

    expect(parseStoredWordGuessGame(stored, 5, "daily", ["OTHER"])).toBeNull()
    expect(
      parseStoredWordGuessGame(stored, 5, "daily", ["ABOUT"])
    ).not.toBeNull()
  })
})
