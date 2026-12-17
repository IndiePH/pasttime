"use client"

import * as React from "react"
import { Check, Copy } from "lucide-react"

import { Button } from "@/components/ui/button"

interface GameShareCopyButtonProps {
  shareText: string
  className?: string
  variant?: "default" | "outline"
}

type CopyStatus = "idle" | "copied" | "failed"

export function GameShareCopyButton({
  shareText,
  className,
  variant = "default",
}: GameShareCopyButtonProps) {
  const [status, setStatus] = React.useState<CopyStatus>("idle")
  const resetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    }
  }, [])

  function scheduleReset() {
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    resetTimerRef.current = setTimeout(() => setStatus("idle"), 2000)
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareText)
      setStatus("copied")
    } catch {
      setStatus("failed")
    }
    scheduleReset()
  }

  return (
    <Button
      type="button"
      variant={variant}
      className={className ?? "w-full gap-2"}
      onClick={handleCopy}
    >
      {status === "copied" ? (
        <>
          <Check className="size-4" aria-hidden />
          Copied
        </>
      ) : status === "failed" ? (
        <>
          <Copy className="size-4" aria-hidden />
          Copy failed
        </>
      ) : (
        <>
          <Copy className="size-4" aria-hidden />
          Copy Result
        </>
      )}
    </Button>
  )
}

export function buildGameShareUrl(gameId: string): string | undefined {
  if (typeof window === "undefined") {
    return undefined
  }
  return `${window.location.origin}/games/${gameId}`
}
