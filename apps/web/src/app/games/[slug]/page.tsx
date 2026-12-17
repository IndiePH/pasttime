import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JsonLd, SiteShell } from "@/components/shared"
import { GAME_REGISTRY, gamePath, getGameById } from "@pasttime/domain/games"
import { GameLaunchFallback } from "@/features/games/components/game-launch-fallback"
import { GameLaunchSettings } from "@/features/games/components/game-launch-settings"
import { GamePageShell } from "@/features/games/components/game-page-shell"
import { GameSessionHeader } from "@/features/games/components/game-session-header"
import { GameOverviewSection } from "@/features/games/content/game-overview-section"
import { getGameModule } from "@/features/games/module-registry"
import { parseGameSearchParams } from "@/features/games/parse-game-search-params"
import { getGameOverview } from "@/features/games/content/game-overviews"
import {
  breadcrumbJsonLd,
  clipMetaDescription,
  gameApplicationJsonLd,
  pageMetadata,
} from "@/lib/seo"

type PageProps = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export function generateStaticParams() {
  return GAME_REGISTRY.map((game) => ({ slug: game.id }))
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params
  const game = getGameById(slug)
  if (!game) {
    return pageMetadata({
      title: "Game not found",
      description: "That game is not available on Pasttime.",
      path: gamePath(slug),
    })
  }
  const overview = getGameOverview(game.id)
  const lead = overview?.intro[0] ?? game.description
  return pageMetadata({
    title: game.title,
    description: clipMetaDescription(lead),
    path: gamePath(game.id),
  })
}

export default async function GamePage({ params, searchParams }: PageProps) {
  const { slug } = await params
  await parseGameSearchParams(slug, searchParams)
  const game = getGameById(slug)

  if (!game) {
    notFound()
  }

  const gameModule = getGameModule(slug)
  const overview = getGameOverview(game.id)
  const lead = overview?.intro[0] ?? game.description
  const structuredData = (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: game.title, path: gamePath(game.id) },
        ])}
      />
      {game.status === "available" ? (
        <JsonLd data={gameApplicationJsonLd(game, lead)} />
      ) : null}
    </>
  )

  if (game.status === "available" && gameModule?.LaunchView) {
    const LaunchView = gameModule.LaunchView
    return (
      <SiteShell>
        {structuredData}
        <LaunchView game={game} />
      </SiteShell>
    )
  }

  return (
    <SiteShell>
      {structuredData}
      <GamePageShell>
        <GameSessionHeader game={game} subtitle={game.description} />
        <GameLaunchSettings game={game} className="mt-6" />
        <GameLaunchFallback game={game} />
      </GamePageShell>
      <GameOverviewSection gameId={game.id} gameTitle={game.title} />
    </SiteShell>
  )
}
