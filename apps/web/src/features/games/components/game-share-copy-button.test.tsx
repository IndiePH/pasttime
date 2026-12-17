import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { GameShareCopyButton } from "./game-share-copy-button"

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  })
}

afterEach(() => {
  cleanup()
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: undefined,
  })
})

describe("GameShareCopyButton", () => {
  it("copies the share text and shows Copied", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    stubClipboard(writeText)

    render(<GameShareCopyButton shareText="Pasttime Word Guess" />)
    fireEvent.click(screen.getByRole("button", { name: "Copy Result" }))

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith("Pasttime Word Guess")
    )
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument()
  })

  it("shows Copy failed when the clipboard rejects", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"))
    stubClipboard(writeText)

    render(<GameShareCopyButton shareText="Pasttime Crossword" />)
    fireEvent.click(screen.getByRole("button", { name: "Copy Result" }))

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Copy failed" })
      ).toBeInTheDocument()
    )
  })
})
