import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useSolitaireCardDrag } from "./use-solitaire-card-drag"

type PileRef = { pile: "tableau"; index: number }

function pointerEvent(
  type: string,
  init: {
    pointerId?: number
    clientX?: number
    clientY?: number
    button?: number
  } = {}
) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.assign(event, {
    pointerId: 1,
    clientX: 0,
    clientY: 0,
    button: 0,
    ...init,
  })
  return event
}

const draggedCard = {
  id: "card",
  suit: "club" as const,
  rank: 5,
  faceUp: true,
}

function renderDrag() {
  const moveCards = vi.fn(() => false)
  const clearSelection = vi.fn()
  const selectFrom = vi.fn()
  const hook = renderHook(() =>
    useSolitaireCardDrag<{ tableau: string[][] }, PileRef>({
      enabled: true,
      state: { tableau: [["card"]] },
      boardSelector: ".board",
      getPileCards: () => [draggedCard],
      parseDropTarget: () => null,
      isSourceHidden: () => false,
      selectFrom,
      moveCards,
      clearSelection,
    })
  )
  return { ...hook, moveCards, clearSelection, selectFrom }
}

function startDrag(result: ReturnType<typeof renderDrag>["result"]) {
  const target = document.createElement("button")
  target.getBoundingClientRect = () => ({ width: 80, height: 100 }) as DOMRect
  target.closest = () => null
  target.setPointerCapture = vi.fn()
  const props = result.current.getDragSourceProps(
    { pile: "tableau", index: 0 },
    1
  )

  act(() => {
    props.onPointerDown?.({
      button: 0,
      clientX: 0,
      clientY: 0,
      pointerId: 1,
      currentTarget: target,
    } as unknown as React.PointerEvent)
  })
  act(() => {
    window.dispatchEvent(
      pointerEvent("pointermove", { clientX: 20, clientY: 20 })
    )
  })
  expect(result.current.isDragging).toBe(true)
}

describe("useSolitaireCardDrag click suppression", () => {
  beforeEach(() => {
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: vi.fn(() => null),
    })
  })

  afterEach(() => {
    Reflect.deleteProperty(document, "elementFromPoint")
  })

  it("suppresses the click that follows a drag", () => {
    const { result } = renderDrag()
    startDrag(result)

    act(() => {
      window.dispatchEvent(
        pointerEvent("pointerup", { clientX: 20, clientY: 20 })
      )
    })

    expect(result.current.isDragging).toBe(false)
    expect(result.current.consumeSuppressedClick()).toBe(true)
  })

  it("does not swallow the next click after a drag with no click event", () => {
    const { result } = renderDrag()
    startDrag(result)

    act(() => {
      window.dispatchEvent(
        pointerEvent("pointercancel", { clientX: 20, clientY: 20 })
      )
    })
    expect(result.current.isDragging).toBe(false)

    act(() => {
      window.dispatchEvent(pointerEvent("pointerdown"))
    })
    expect(result.current.consumeSuppressedClick()).toBe(false)
  })
})
