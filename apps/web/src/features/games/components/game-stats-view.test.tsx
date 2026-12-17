import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { GameDefinition } from "@pasttime/domain/games"
import type { DailyCompletion } from "@pasttime/domain/engagement"

import { GameStatsView } from "./game-stats-view"

const storageMap = new Map<string, unknown>()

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

vi.mock("@/components/ui/icons", () => ({
  GameIcon: () => null,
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
})

afterEach(cleanup)

describe("GameStatsView", () => {
  it("includes a FreeCell daily win in stats and comparative rankings", async () => {
    storageMap.set("solitaire:daily:completions", [freeCellCompletion()])

    render(<GameStatsView game={game} />)

    await waitFor(() => expect(screen.getByText("Solves")).toBeInTheDocument())
    expect(screen.getByText("Solves").parentElement).toHaveTextContent(
      "Solves1"
    )
    expect(screen.getByText("100.0%")).toBeInTheDocument()
    expect(screen.getByText("3m 5s")).toBeInTheDocument()
    expect(screen.getByText("Best moves").parentElement).toHaveTextContent(
      "Best moves64"
    )
    expect(screen.getByText(/Your win rate beats/)).toBeInTheDocument()
    expect(
      screen.getByText(/Your best win used fewer moves than/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Your solve time is faster than/)
    ).toBeInTheDocument()
  })
})
