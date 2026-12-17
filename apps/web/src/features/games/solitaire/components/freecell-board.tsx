"use client"

import * as React from "react"

import { isCardDragEnabled } from "@pasttime/domain/games"
import type {
  FreeCellFoundationIndex,
  FreeCellFreeCellIndex,
  FreeCellPileRef,
  FreeCellTableauIndex,
} from "@pasttime/domain/games/solitaire"

import { SolitaireDragOverlay } from "@/features/games/solitaire/components/solitaire-drag-overlay"
import { useSolitairePlayPreferencesContext } from "@/features/games/solitaire/context/solitaire-play-preferences-context"
import type { FreeCellSelection } from "@/features/games/solitaire/hooks/use-freecell-game"
import { useFreeCellDrag } from "@/features/games/solitaire/hooks/use-freecell-drag"
import { cn } from "@/lib/utils"

import { CardSlot, PlayingCard } from "./playing-card"
import type { useFreeCellGame } from "../hooks/use-freecell-game"

type FreeCellBoardProps = Pick<
  ReturnType<typeof useFreeCellGame>,
  | "state"
  | "selection"
  | "autoFoundation"
  | "handleTableauCardClick"
  | "handleFreeCellClick"
  | "handleFoundationClick"
  | "handleEmptyTableauClick"
  | "moveCards"
  | "selectFrom"
  | "clearSelection"
>

const CARD_WIDTH_CLASS = "w-[var(--game-card-w)]"
const CARD_HEIGHT = "calc(var(--game-card-w) * 4 / 3)"
const TOP_ROW_MIN_HEIGHT = `calc(${CARD_HEIGHT} + 0.25rem)`
const STACK_OFFSET_CLASS =
  "top-[calc(var(--game-stack-step)*var(--stack-index))]"
const SOLITAIRE_GAME_ID = "solitaire"

function isSelected(
  selection: FreeCellSelection | null,
  pile: FreeCellSelection["from"]["pile"],
  index: number
): boolean {
  if (!selection || selection.from.pile !== pile) {
    return false
  }

  return selection.from.index === index
}

function dropTargetClassName(isActive: boolean) {
  return cn(isActive && "rounded-md ring-2 ring-primary/60")
}

export function FreeCellBoard({
  state,
  selection,
  autoFoundation,
  handleTableauCardClick,
  handleFreeCellClick,
  handleFoundationClick,
  handleEmptyTableauClick,
  moveCards,
  selectFrom,
  clearSelection,
}: FreeCellBoardProps) {
  const dragEnabled = isCardDragEnabled(SOLITAIRE_GAME_ID)
  const { cardVariant } = useSolitairePlayPreferencesContext()
  const columnGapClass = "gap-[var(--game-card-gap)]"

  const {
    dragSession,
    getDragSourceProps,
    getDropTargetProps,
    consumeSuppressedClick,
    isDragSourceHidden,
  } = useFreeCellDrag({
    enabled: dragEnabled && state.status === "playing",
    state,
    selectFrom,
    moveCards,
    clearSelection,
  })

  const tallestColumn = Math.max(
    1,
    ...state.tableau.map((column) => column.length)
  )
  const boardMinHeight = `calc(
    var(--game-card-w) * 4 / 3 * 2 +
    (${tallestColumn} - 1) * var(--game-stack-step) +
    var(--game-card-w) * 0.35 +
    0.625rem
  )`

  return (
    <>
      <div
        className={cn(
          "freecell-board",
          state.status === "won" && "pointer-events-none select-none"
        )}
        style={
          {
            "--stack-index": 0,
            width: "var(--freecell-board-w)",
            minHeight: boardMinHeight,
          } as React.CSSProperties
        }
      >
        <div className={cn("space-y-[calc(var(--game-card-w)*0.35)]")}>
          <div
            className="flex items-start justify-between pt-1"
            style={{
              width: "var(--freecell-board-w)",
              minHeight: TOP_ROW_MIN_HEIGHT,
            }}
          >
            <div className={cn("flex items-start", columnGapClass)}>
              {state.freeCells.map((cell, index) => {
                const freeCellIndex = index as FreeCellFreeCellIndex
                const from: FreeCellPileRef = {
                  pile: "freecell",
                  index: freeCellIndex,
                }
                const dropId = `freecell-${index}`
                const dropProps = getDropTargetProps(dropId)

                return (
                  <div
                    key={`freecell-${index}`}
                    className={cn(
                      CARD_WIDTH_CLASS,
                      dropTargetClassName(
                        dropProps["data-drop-active"] === "true"
                      )
                    )}
                    {...dropProps}
                  >
                    {cell ? (
                      <PlayingCard
                        card={cell}
                        variant={cardVariant}
                        selected={isSelected(
                          selection,
                          "freecell",
                          freeCellIndex
                        )}
                        dragSourceHidden={isDragSourceHidden(from, 1)}
                        onClick={() => {
                          if (consumeSuppressedClick()) {
                            return
                          }
                          handleFreeCellClick(freeCellIndex)
                        }}
                        onDoubleClick={() => autoFoundation(from)}
                        ariaLabel={`Free cell ${index + 1}`}
                        {...getDragSourceProps(from, 1)}
                      />
                    ) : (
                      <CardSlot
                        onClick={() => handleFreeCellClick(freeCellIndex)}
                        ariaLabel={`Empty free cell ${index + 1}`}
                      />
                    )}
                  </div>
                )
              })}
            </div>

            <div className={cn("flex items-start", columnGapClass)}>
              {state.foundations.map((pile, index) => {
                const foundationIndex = index as FreeCellFoundationIndex
                const top = pile[pile.length - 1]
                const dropId = `foundation-${index}`
                const dropProps = getDropTargetProps(dropId)
                const foundationFrom: FreeCellPileRef = {
                  pile: "foundation",
                  index: foundationIndex,
                }

                return (
                  <div
                    key={`foundation-${index}`}
                    className={cn(
                      CARD_WIDTH_CLASS,
                      dropTargetClassName(
                        dropProps["data-drop-active"] === "true"
                      )
                    )}
                    {...dropProps}
                  >
                    {top ? (
                      <PlayingCard
                        card={top}
                        variant={cardVariant}
                        selected={isSelected(
                          selection,
                          "foundation",
                          foundationIndex
                        )}
                        dragSourceHidden={isDragSourceHidden(foundationFrom, 1)}
                        onClick={() => {
                          if (consumeSuppressedClick()) {
                            return
                          }
                          handleFoundationClick(foundationIndex)
                        }}
                        ariaLabel={`Foundation pile ${index + 1}`}
                        {...getDragSourceProps(foundationFrom, 1)}
                      />
                    ) : (
                      <CardSlot
                        onClick={() => handleFoundationClick(foundationIndex)}
                        ariaLabel={`Empty foundation slot ${index + 1}`}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div
            className={cn("grid grid-cols-8 pb-2.5", columnGapClass)}
            style={{ width: "var(--freecell-board-w)" }}
          >
            {state.tableau.map((column, columnIndex) => {
              const tableauIndex = columnIndex as FreeCellTableauIndex
              const columnSelected = isSelected(
                selection,
                "tableau",
                tableauIndex
              )
              const stackStep = "var(--game-stack-step)"
              const columnHeight =
                column.length > 0
                  ? `calc(var(--game-card-w) * 4 / 3 + (${column.length - 1}) * ${stackStep})`
                  : undefined
              const dropId = `tableau-${columnIndex}`
              const dropProps = getDropTargetProps(dropId)
              const tableauFrom: FreeCellPileRef = {
                pile: "tableau",
                index: tableauIndex,
              }

              return (
                <div
                  key={`tableau-${columnIndex}`}
                  className={cn(
                    "relative",
                    CARD_WIDTH_CLASS,
                    dropTargetClassName(
                      dropProps["data-drop-active"] === "true"
                    )
                  )}
                  style={{ minHeight: columnHeight }}
                  {...dropProps}
                >
                  {column.length === 0 ? (
                    <CardSlot
                      onClick={() => handleEmptyTableauClick(tableauIndex)}
                      ariaLabel={`Empty tableau column ${columnIndex + 1}`}
                    />
                  ) : (
                    column.map((card, cardIndex) => {
                      const selectedStartIndex =
                        column.length - (selection?.cardCount ?? 0)
                      const isInSelectedStack =
                        columnSelected &&
                        selection !== null &&
                        cardIndex >= selectedStartIndex
                      const cardCount = column.length - cardIndex
                      const isTopCard = cardIndex === column.length - 1

                      return (
                        <div
                          key={card.id}
                          className={cn(
                            "absolute right-0 left-0",
                            STACK_OFFSET_CLASS
                          )}
                          style={
                            {
                              "--stack-index": cardIndex,
                            } as React.CSSProperties
                          }
                        >
                          <PlayingCard
                            card={card}
                            variant={cardVariant}
                            selected={isInSelectedStack}
                            dragSourceHidden={isDragSourceHidden(
                              tableauFrom,
                              cardIndex
                            )}
                            onClick={() => {
                              if (consumeSuppressedClick()) {
                                return
                              }
                              handleTableauCardClick(tableauIndex, cardIndex)
                            }}
                            onDoubleClick={
                              isTopCard
                                ? () => autoFoundation(tableauFrom)
                                : undefined
                            }
                            ariaLabel={`Tableau card ${card.suit} ${card.rank}`}
                            {...getDragSourceProps(tableauFrom, cardCount)}
                          />
                        </div>
                      )
                    })
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <SolitaireDragOverlay session={dragSession} />
    </>
  )
}
