import { getDailySeed } from "../../daily"
import { boxIndex, indexToRowCol } from "./board"
import {
  isSudokuDifficulty,
  SUDOKU_DIFFICULTY_RANK,
  type SudokuDifficulty,
  type SudokuRoundMode,
} from "./settings"
import type {
  SudokuCell,
  SudokuDigit,
  SudokuGameState,
  SudokuGrid,
  SudokuPuzzle,
  SudokuTechnique,
} from "./types"

/** Ordered human-technique ladder — kept in sync with rate.ts's TECHNIQUE_ORDER. */
const VALID_TECHNIQUES = new Set<string>([
  "naked-single",
  "hidden-single",
  "naked-pair",
  "hidden-pair",
  "locked-candidate",
  "naked-triple",
  "hidden-triple",
])

const VALID_STATUSES = new Set<string>(["playing", "won", "abandoned"])

export function getSudokuStorageKey(
  difficulty: SudokuDifficulty,
  mode: SudokuRoundMode,
  date = new Date()
): string {
  if (mode === "daily") {
    return `sudoku:daily:${difficulty}:${getDailySeed(date)}`
  }
  return `sudoku:random:${difficulty}`
}

/**
 * Parses a persisted Sudoku game, validating shape and the difficulty
 * ceiling (the stored puzzle/state difficulty may be at or below the
 * requested `difficulty` — a fallback puzzle generated for a harder target
 * is correctly labeled with its easier actual rating, see `generateSudoku`).
 *
 * `now` (defaults to the current clock) becomes the fresh `startedAt` for a
 * still-`playing` round: the persisted `startedAt` is a wall-clock moment
 * from a previous session/tab, and continuing the live timer from it would
 * count all the time the app was closed as elapsed. The persisted
 * `elapsedMs` is kept as-is and used as the already-elapsed base instead.
 */
export function parseStoredSudokuGame(
  value: unknown,
  difficulty: SudokuDifficulty,
  mode: SudokuRoundMode,
  now: number = Date.now()
): SudokuGameState | null {
  if (!value || typeof value !== "object") return null
  const record = value as Record<string, unknown>

  if (record.mode !== mode) return null
  if (!isDifficultyAtOrBelow(record.difficulty, difficulty)) return null
  if (!isValidStatus(record.status)) return null
  if (typeof record.candidateMode !== "boolean") return null
  if (typeof record.autoCandidates !== "boolean") return null
  if (!isValidSelectedIndex(record.selectedIndex)) return null
  if (
    typeof record.startedAt !== "number" ||
    !Number.isFinite(record.startedAt) ||
    record.startedAt < 0
  ) {
    return null
  }
  if (
    typeof record.elapsedMs !== "number" ||
    !Number.isFinite(record.elapsedMs) ||
    record.elapsedMs < 0
  ) {
    return null
  }

  const puzzle = parsePuzzle(record.puzzle, difficulty)
  if (!puzzle) return null
  if (record.difficulty !== puzzle.difficulty) return null

  const cells = parseCells(record.cells, puzzle.givens)
  if (!cells) return null
  if (
    record.status === "won" &&
    !cells.every((cell, index) => cell.value === puzzle.solution[index])
  ) {
    return null
  }

  const undoStack = parseUndoStack(record.undoStack, puzzle.givens)
  if (!undoStack) return null

  return {
    puzzle,
    cells,
    status: record.status,
    mode,
    difficulty: record.difficulty,
    candidateMode: record.candidateMode,
    autoCandidates: record.autoCandidates,
    selectedIndex: record.selectedIndex,
    undoStack,
    startedAt: record.status === "playing" ? now : record.startedAt,
    elapsedMs: record.elapsedMs,
  }
}

function isValidStatus(value: unknown): value is SudokuGameState["status"] {
  return typeof value === "string" && VALID_STATUSES.has(value)
}

/** True when `value` is a real difficulty at or below `ceiling` — never
 * strictly equal-only, since a fallback puzzle generated for a harder
 * target is legitimately labeled with its easier actual rating. */
function isDifficultyAtOrBelow(
  value: unknown,
  ceiling: SudokuDifficulty
): value is SudokuDifficulty {
  return (
    typeof value === "string" &&
    isSudokuDifficulty(value) &&
    SUDOKU_DIFFICULTY_RANK[value] <= SUDOKU_DIFFICULTY_RANK[ceiling]
  )
}

function isValidSelectedIndex(value: unknown): value is number | null {
  if (value === null) return true
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 80
  )
}

function isValidGrid(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === 81 &&
    value.every(
      (v) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 9
    )
  )
}

function isCompleteSolution(grid: SudokuGrid): boolean {
  const rows = new Array(9).fill(0)
  const cols = new Array(9).fill(0)
  const boxes = new Array(9).fill(0)

  for (let index = 0; index < 81; index += 1) {
    const digit = grid[index]
    if (!Number.isInteger(digit) || digit < 1 || digit > 9) return false
    const { row, col } = indexToRowCol(index)
    const box = boxIndex(row, col)
    const bit = 1 << (digit - 1)
    if (rows[row] & bit || cols[col] & bit || boxes[box] & bit) {
      return false
    }
    rows[row] |= bit
    cols[col] |= bit
    boxes[box] |= bit
  }

  return true
}

function parsePuzzle(
  value: unknown,
  ceiling: SudokuDifficulty
): SudokuPuzzle | null {
  if (!value || typeof value !== "object") return null
  const record = value as Record<string, unknown>

  if (!isValidGrid(record.givens) || !isValidGrid(record.solution)) return null
  const givens = record.givens as SudokuGrid
  const solution = record.solution as SudokuGrid
  if (!isCompleteSolution(solution)) return null
  for (let index = 0; index < 81; index += 1) {
    if (givens[index] !== 0 && givens[index] !== solution[index]) return null
  }
  if (!isDifficultyAtOrBelow(record.difficulty, ceiling)) return null
  if (typeof record.seed !== "number" || !Number.isFinite(record.seed))
    return null
  if (
    typeof record.ratingTechnique !== "string" ||
    !VALID_TECHNIQUES.has(record.ratingTechnique)
  )
    return null

  return {
    givens: [...givens],
    solution: [...solution],
    difficulty: record.difficulty,
    seed: record.seed,
    ratingTechnique: record.ratingTechnique as SudokuTechnique,
  }
}

function isValidCell(
  value: unknown
): value is { given: boolean; value: number; candidates: SudokuDigit[] } {
  if (!value || typeof value !== "object") return false
  const record = value as Record<string, unknown>

  return (
    typeof record.given === "boolean" &&
    typeof record.value === "number" &&
    Number.isInteger(record.value) &&
    record.value >= 0 &&
    record.value <= 9 &&
    Array.isArray(record.candidates) &&
    record.candidates.every(
      (d) => typeof d === "number" && Number.isInteger(d) && d >= 1 && d <= 9
    )
  )
}

function parseCells(value: unknown, givens: SudokuGrid): SudokuCell[] | null {
  if (!Array.isArray(value) || value.length !== 81) return null

  const cells: SudokuCell[] = []
  for (let index = 0; index < value.length; index += 1) {
    const candidate = value[index]
    if (!isValidCell(candidate)) return null
    const givenFromPuzzle = givens[index] !== 0
    if (candidate.given !== givenFromPuzzle) return null
    if (givenFromPuzzle && candidate.value !== givens[index]) return null
    if (candidate.value !== 0 && candidate.candidates.length > 0) return null
    if (new Set(candidate.candidates).size !== candidate.candidates.length) {
      return null
    }
    cells.push({
      given: candidate.given,
      value: candidate.value,
      candidates: [...candidate.candidates],
    })
  }
  return cells
}

function parseUndoStack(
  value: unknown,
  givens: SudokuGrid
): SudokuCell[][] | null {
  if (!Array.isArray(value)) return null

  const stack: SudokuCell[][] = []
  for (const snapshot of value) {
    const cells = parseCells(snapshot, givens)
    if (!cells) return null
    stack.push(cells)
  }
  return stack
}
