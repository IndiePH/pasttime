import type { ReactNode } from "react"

interface GameShareCardProps {
  title: string
  subtitle?: string
  children: ReactNode
}

/**
 * Compact framed preview for a spoiler-free share result. The visual inside
 * must never show answer letters or guess words.
 */
export function GameShareCard({
  title,
  subtitle,
  children,
}: GameShareCardProps) {
  return (
    <section
      aria-label={`${title} share card`}
      className="mx-auto w-full max-w-xs rounded-xl border border-border/80 bg-muted/30 p-3"
    >
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-foreground">{title}</span>
        {subtitle ? (
          <span className="text-xs text-muted-foreground tabular-nums">
            {subtitle}
          </span>
        ) : null}
      </div>
      <div className="flex justify-center">{children}</div>
    </section>
  )
}
