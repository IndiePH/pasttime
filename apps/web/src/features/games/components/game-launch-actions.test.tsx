import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { GameDefinition } from "@pasttime/domain/games"
import { GameLaunchActions } from "./game-launch-actions"

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }))

vi.mock("@/features/games/components/game-how-to-play", () => ({
  GameHowToPlay: () => <div data-testid="how-to-play">How to Play</div>,
}))

vi.mock("@/platform/navigation", () => ({
  PlatformLink: ({
    children,
    href,
  }: {
    children: React.ReactNode
    href: string
  }) => <a href={href}>{children}</a>,
  usePlatformRouter: () => ({ push: pushMock }),
}))

const mockGame = { id: "crossword", title: "Crossword" } as GameDefinition

describe("GameLaunchActions", () => {
  beforeEach(() => {
    pushMock.mockReset()
  })

  it("renders How To Play, Play, and Back To Catalog by default", () => {
    render(<GameLaunchActions game={mockGame} playHref="/play" />)
    expect(screen.getByTestId("how-to-play")).toBeInTheDocument()
    expect(screen.getByText("Play")).toBeInTheDocument()
    expect(screen.getByText("Back To Catalog")).toBeInTheDocument()
  })

  it('renders "Play Daily Puzzle" when dailyCompleted is false', () => {
    render(
      <GameLaunchActions
        game={mockGame}
        playHref="/play?mode=daily"
        dailyCompleted={false}
      />
    )
    expect(screen.getByText("Play Daily Puzzle")).toBeInTheDocument()
  })

  it('renders "Play Puzzle" when dailyCompleted is true', () => {
    render(
      <GameLaunchActions
        game={mockGame}
        playHref="/play?mode=random"
        dailyCompleted={true}
      />
    )
    expect(screen.getByText("Play Puzzle")).toBeInTheDocument()
  })

  it("uses custom playLabel when provided", () => {
    render(
      <GameLaunchActions
        game={mockGame}
        playHref="/play"
        playLabel="Start Game"
      />
    )
    expect(screen.getByText("Start Game")).toBeInTheDocument()
  })

  it("renders secondary action when provided", () => {
    render(
      <GameLaunchActions
        game={mockGame}
        playHref="/play"
        secondaryAction={{ label: "View Results", href: "/results" }}
      />
    )
    expect(screen.getByText("View Results")).toBeInTheDocument()
  })

  it("renders room controls when provided", () => {
    render(
      <GameLaunchActions
        game={mockGame}
        playHref="/play"
        onCreateRoom={vi.fn()}
        showJoinRoom
      />
    )
    expect(screen.getByText("Create Room")).toBeInTheDocument()
    expect(screen.getByText("Join Room")).toBeInTheDocument()
  })

  it("navigates to the room URL when a room code is submitted", () => {
    render(<GameLaunchActions game={mockGame} playHref="/play" showJoinRoom />)

    fireEvent.click(screen.getByRole("button", { name: "Join Room" }))
    fireEvent.change(screen.getByLabelText("Room code"), {
      target: { value: "abc234" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Join Room" }))

    expect(pushMock).toHaveBeenCalledWith("/games/crossword/room/ABC234")
  })

  it("uses roomHrefForCode to preserve game settings", () => {
    render(
      <GameLaunchActions
        game={mockGame}
        playHref="/play"
        showJoinRoom
        roomHrefForCode={(code) =>
          `/games/word-guess/room/${code}?letters=5&mode=random`
        }
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Join Room" }))
    fireEvent.change(screen.getByLabelText("Room code"), {
      target: { value: "xyz789" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Join Room" }))

    expect(pushMock).toHaveBeenCalledWith(
      "/games/word-guess/room/XYZ789?letters=5&mode=random"
    )
  })

  it("play link goes to playHref", () => {
    render(<GameLaunchActions game={mockGame} playHref="/crossword/play" />)
    expect(screen.getByText("Play").closest("a")).toHaveAttribute(
      "href",
      "/crossword/play"
    )
  })

  it("back to catalog links to /", () => {
    render(<GameLaunchActions game={mockGame} playHref="/play" />)
    expect(screen.getByText("Back To Catalog").closest("a")).toHaveAttribute(
      "href",
      "/"
    )
  })
})
