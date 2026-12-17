import { act, renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  createFreeCellGame,
  freecellDailySeed,
  getFreeCellStorageKey,
  type FreeCellCard,
  type FreeCellState,
} from "@pasttime/domain/games/solitaire"

import { useFreeCellGame } from "./use-freecell-game"

const storageMap = new Map<string, unknown>()

vi.mock("@/infrastructure/storage", () => {
  return {
    useStorage: () => ({
      get: <T,>(key: string) => (storageMap.get(key) as T) ?? null,
      set: <T,>(key: string, value: T) => {
        storageMap.set(key, value)
      },
      remove: (key: string) => {
        storageMap.delete(key)
      },
      clear: () => {
        storageMap.clear()
      },
    }),
  }
})

vi.mock(
  "@/features/games/solitaire/context/solitaire-play-preferences-context",
  () => ({
    useSolitairePlayPreferencesContext: () => ({
      cardVariant: "minimal",
      setCardVariant: () => {},
      autoStackEnabled: false,
      setAutoStackEnabled: () => {},
    }),
  })
)

function boardSignature(state: FreeCellState): string {
  return state.tableau
    .flatMap((column) => column.map((card) => card.id))
    .join(",")
}

async function mountReady(round: "daily" | "random") {
  const hook = renderHook(() => useFreeCellGame(round))
  await waitFor(() => expect(hook.result.current.loadStatus).toBe("ready"))
  return hook
}

describe("useFreeCellGame daily and random deals", () => {
  beforeEach(() => {
    storageMap.clear()
  })

  it("deals today's seeded board and stores it on the daily key", async () => {
    const { result } = await mountReady("daily")
    const seed = freecellDailySeed(new Date())
    const expected = createFreeCellGame({ seed })
    const key = getFreeCellStorageKey("daily")

    expect(result.current.state.seed).toBe(seed)
    expect(boardSignature(result.current.state)).toBe(boardSignature(expected))
    expect(storageMap.has(key)).toBe(true)
    expect((storageMap.get(key) as FreeCellState).status).toBe("playing")
  })

  it("resumes the same daily board on a second load", async () => {
    const first = await mountReady("daily")
    const opening = boardSignature(first.result.current.state)
    const key = getFreeCellStorageKey("daily")
    const saved = storageMap.get(key) as FreeCellState
    first.unmount()
    storageMap.set(key, { ...saved, moves: 9 })

    const second = await mountReady("daily")
    expect(boardSignature(second.result.current.state)).toBe(opening)
    expect(second.result.current.state.moves).toBe(9)
    expect(second.result.current.state.seed).toBe(freecellDailySeed(new Date()))
  })

  it("stores a random deal apart from today's daily", async () => {
    const daily = await mountReady("daily")
    const dailyKey = getFreeCellStorageKey("daily")
    const dailyBoard = boardSignature(daily.result.current.state)
    daily.unmount()
    const saved = storageMap.get(dailyKey)

    const random = await mountReady("random")
    expect(random.result.current.state.seed).toBeNull()
    expect(boardSignature(random.result.current.state)).not.toBe(dailyBoard)
    expect(storageMap.get(dailyKey)).toEqual(saved)
    expect(storageMap.has(getFreeCellStorageKey("random"))).toBe(true)
  })

  it("deals a new unseeded board from New Game in random mode", async () => {
    const random = vi.spyOn(Math, "random")
    let n = 0
    random.mockImplementation(() => {
      n += 1
      return (n % 11) / 11
    })

    const { result } = await mountReady("random")
    const firstBoard = boardSignature(result.current.state)

    act(() => {
      result.current.newGame()
    })

    expect(result.current.state.seed).toBeNull()
    expect(boardSignature(result.current.state)).not.toBe(firstBoard)
    random.mockRestore()
  })

  it("moves a foundation card back to the tableau through click handlers", async () => {
    const seed = freecellDailySeed(new Date())
    storageMap.set(getFreeCellStorageKey("daily"), {
      freeCells: [null, null, null, null],
      foundations: [
        [
          { id: "ace-heart", suit: "heart", rank: 1, faceUp: true },
          { id: "two-heart", suit: "heart", rank: 2, faceUp: true },
        ],
        [],
        [],
        [],
      ],
      tableau: [
        [{ id: "black-three", suit: "spade", rank: 3, faceUp: true }],
        [],
        [],
        [],
        [],
        [],
        [],
        [],
      ],
      status: "playing",
      moves: 0,
      seed,
      elapsedMs: 0,
      startedAt: Date.now(),
    })

    const { result } = await mountReady("daily")

    act(() => {
      result.current.handleFoundationClick(0)
    })
    expect(result.current.selection).toEqual({
      from: { pile: "foundation", index: 0 },
      cardCount: 1,
    })

    act(() => {
      result.current.handleTableauCardClick(0, 0)
    })

    expect(result.current.state.foundations[0]?.map((item) => item.id)).toEqual(
      ["ace-heart"]
    )
    expect(result.current.state.tableau[0]?.map((item) => item.id)).toEqual([
      "black-three",
      "two-heart",
    ])
  })
})

const COMPLETIONS_KEY = "solitaire:daily:completions"

function fullSuit(suit: FreeCellCard["suit"]): FreeCellCard[] {
  return Array.from({ length: 13 }, (_, index) => ({
    id: `${suit}-${index + 1}`,
    suit,
    rank: index + 1,
    faceUp: true,
  }))
}

function nearWin(seed: number | null): FreeCellState {
  return {
    freeCells: [
      { id: "last-spade", suit: "spade", rank: 13, faceUp: true },
      null,
      null,
      null,
    ],
    foundations: [
      fullSuit("club"),
      fullSuit("diamond"),
      fullSuit("heart"),
      fullSuit("spade").slice(0, 12),
    ],
    tableau: [[], [], [], [], [], [], [], []],
    status: "playing",
    moves: 40,
    seed,
    elapsedMs: 65_000,
    startedAt: Date.now(),
  }
}

type StoredCompletion = {
  date: string
  status: string
  variant: string
  moves?: number
  time?: number
}

function storedCompletions(): StoredCompletion[] {
  return (
    (storageMap.get(COMPLETIONS_KEY) as StoredCompletion[] | undefined) ?? []
  )
}

async function winStoredDeal(round: "daily" | "random") {
  const seed = round === "daily" ? freecellDailySeed(new Date()) : null
  storageMap.set(getFreeCellStorageKey(round), nearWin(seed))
  const hook = await mountReady(round)
  act(() => {
    hook.result.current.autoFoundation({ pile: "freecell", index: 0 })
  })
  return hook
}

describe("useFreeCellGame daily win recording", () => {
  beforeEach(() => {
    storageMap.clear()
  })

  it("records one daily completion with moves and does not duplicate it", async () => {
    const { result, rerender } = await winStoredDeal("daily")
    await waitFor(() => expect(storedCompletions()).toHaveLength(1))

    const [completion] = storedCompletions()
    expect(completion?.status).toBe("won")
    expect(completion?.variant).toBe("freecell")
    expect(completion?.moves).toBe(result.current.state.moves)
    expect(typeof completion?.time).toBe("number")

    rerender()
    expect(storedCompletions()).toHaveLength(1)
  })

  it("does not record a random win", async () => {
    const { result } = await winStoredDeal("random")
    expect(result.current.state.status).toBe("won")
    expect(storageMap.has(COMPLETIONS_KEY)).toBe(false)
  })
})
