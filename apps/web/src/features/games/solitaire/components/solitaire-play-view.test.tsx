import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { GameDefinition } from "@pasttime/domain/games"
import type { DailyCompletion } from "@pasttime/domain/engagement"
import type { FreeCellState } from "@pasttime/domain/games/solitaire"

import { SolitairePlayView } from "./solitaire-play-view"

const storageMap = new Map<string, unknown>()

vi.mock("nuqs", () => ({
  useQueryState: (key: string) => [
    key === "mode" ? "freecell" : "daily",
    vi.fn(),
  ],
}))

vi.mock("@/infrastructure/storage", () => ({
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
}))

vi.mock("@/platform/navigation", () => ({
  PlatformLink: ({
    children,
    href,
  }: {
    children: React.ReactNode
    href: string
  }) => <a href={href}>{children}</a>,
}))

vi.mock(
  "@/features/games/solitaire/context/solitaire-play-preferences-context",
  () => ({
    SolitairePlayPreferencesProvider: ({
      children,
    }: {
      children: React.ReactNode
    }) => <>{children}</>,
    useSolitairePlayPreferencesContext: () => ({
      cardVariant: "minimal",
      setCardVariant: () => {},
      autoStackEnabled: false,
      setAutoStackEnabled: () => {},
    }),
  })
)

vi.mock("@/features/games/solitaire/components/freecell-play-card", () => ({
  FreeCellPlayCard: () => null,
}))

vi.mock("@/features/games/solitaire/components/klondike-play-card", () => ({
  KlondikePlayCard: () => null,
}))

const freeCellState = {
  status: "won",
  moves: 64,
  elapsedMs: 185_000,
} as FreeCellState

vi.mock("@/features/games/solitaire/hooks/use-freecell-game", () => ({
  useFreeCellGame: () => ({
    loadStatus: "ready",
    state: freeCellState,
    newGame: vi.fn(),
    rollover: {
      showBanner: false,
      dismiss: vi.fn(),
      startNewPuzzle: vi.fn(),
    },
  }),
}))

vi.mock("@/features/games/solitaire/hooks/use-klondike-game", () => ({
  useKlondikeGame: () => {
    throw new Error("Klondike hook should not run in freecell mode")
  },
}))

const game: GameDefinition = {
  id: "solitaire",
  title: "Solitaire",
  description: "Solitaire",
  status: "available",
  icon: "solitaire",
  tags: [],
}

function freeCellCompletion(): DailyCompletion {
  return {
    date: new Date().toISOString().slice(0, 10),
    game: "solitaire",
    variant: "freecell",
    status: "won",
    timestamp: Date.now(),
    moves: 64,
    time: 185,
  }
}

beforeEach(() => {
  storageMap.clear()
  storageMap.set("solitaire:daily:completions", [freeCellCompletion()])
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  })
})

afterEach(() => {
  cleanup()
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: undefined,
  })
})

describe("SolitairePlayView FreeCell daily win surfaces", () => {
  it("shows rankings and copies a FreeCell share result", async () => {
    render(<SolitairePlayView game={game} modeLabel="Solitaire" />)

    const dialog = await screen.findByRole("dialog", { name: "Nice work!" })
    expect(dialog).toBeInTheDocument()
    expect(screen.getByText("64 moves · 3:05")).toBeInTheDocument()
    expect(screen.getByText(/Your win rate beats/)).toBeInTheDocument()
    expect(
      screen.getByText(/Your solve time is faster than/)
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Copy Result" }))
    await waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining("FreeCell")
      )
    )
    const copiedText = vi.mocked(navigator.clipboard.writeText).mock
      .calls[0]?.[0]
    expect(copiedText).toContain("64 moves")
    expect(copiedText).toContain("3:05")
  })
})
