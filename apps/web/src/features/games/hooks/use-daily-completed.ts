"use client"

import { useSyncExternalStore } from "react"
import { getDailySeed } from "@pasttime/domain/daily"
import { useStorage, type StorageAdapter } from "@/infrastructure/storage"

function isFinishedStatus(stored: unknown): boolean {
  if (!stored || typeof stored !== "object") return false
  const status = (stored as Record<string, unknown>).status
  return status === "won" || status === "lost"
}

/**
 * Subscribe to store-change signals. The daily completion value is derived
 * from localStorage, so we re-read whenever the tab regains focus or becomes
 * visible (player may complete the daily in another tab).
 */
function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener("focus", onStoreChange)
  document.addEventListener("visibilitychange", onStoreChange)
  return () => {
    window.removeEventListener("focus", onStoreChange)
    document.removeEventListener("visibilitychange", onStoreChange)
  }
}

/**
 * When `readCompleted` is omitted, reads `<gameId>:daily:<variant>:<seed>`
 * and checks for a top-level won/lost `status`. Games with a different key
 * or stored shape can pass their own reader.
 */
export function useDailyCompleted(
  gameId: string,
  variant: string,
  readCompleted?: (storage: StorageAdapter) => boolean
): boolean {
  const storage = useStorage()
  const key = `${gameId}:daily:${variant}:${getDailySeed(new Date())}`

  // Default to false during SSR/first render to avoid hydration mismatch;
  // useSyncExternalStore's getServerSnapshot keeps the server and the first
  // client render in sync, then re-reads from storage after hydration.
  const completed = useSyncExternalStore(
    subscribe,
    () =>
      readCompleted
        ? readCompleted(storage)
        : isFinishedStatus(storage.get(key)),
    () => false
  )

  return completed
}
