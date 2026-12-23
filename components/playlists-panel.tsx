import { useCallback, useEffect, useMemo, useState } from "react"
import { Copy, Pencil, Play, Plus, Sparkles, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { findSymbol } from "@/lib/pronunciation-data"
import type { ScoreStore } from "@/lib/score-storage"
import {
  CURATED_PLAYLISTS,
  PLAYLISTS_CHANGED_EVENT,
  buildPlaylistQueue,
  clonePlaylistToCustom,
  createCustomPlaylist,
  deleteCustomPlaylist,
  getSmartPlaylists,
  loadCustomPlaylists,
  updateCustomPlaylist,
  type CustomPlaylist,
  type Playlist,
  type SoundRef,
} from "@/lib/playlists"
import { PlaylistBuilderDialog } from "@/components/playlist-builder-dialog"
import { getPlaylistText, useI18n } from "@/lib/i18n"

const MASTERY_THRESHOLD = 85

export type PlaylistsPanelProps = {
  scoreStore: ScoreStore
  onStartPlaylist: (playlist: Playlist) => void
}

type BuilderInitialState = {
  id?: string
  name: string
  description?: string
  sounds: SoundRef[]
} | null

function estimateMinutes(itemCount: number): number {
  return Math.max(1, Math.round((itemCount * 6) / 60))
}

function getPlaylistMastery(playlist: Playlist, scoreStore: ScoreStore) {
  let mastered = 0
  let needsWork = 0
  for (const ref of playlist.sounds) {
    const entry = scoreStore[ref.symbol]
    if (entry && entry.attempts > 0) {
      if (entry.bestScore >= MASTERY_THRESHOLD) {
        mastered++
      } else {
        needsWork++
      }
    }
  }
  const total = playlist.sounds.length
  return {
    total,
    mastered,
    needsWork,
    masteredPct: total > 0 ? (mastered / total) * 100 : 0,
    needsWorkPct: total > 0 ? (needsWork / total) * 100 : 0,
  }
}

export function PlaylistsPanel({ scoreStore, onStartPlaylist }: PlaylistsPanelProps) {
  const { messages, t } = useI18n()
  const [customPlaylists, setCustomPlaylists] = useState<CustomPlaylist[]>(() => loadCustomPlaylists())
  const [builderOpen, setBuilderOpen] = useState(false)
  const [builderInitial, setBuilderInitial] = useState<BuilderInitialState>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const syncCustomPlaylists = useCallback(() => {
    setCustomPlaylists(loadCustomPlaylists())
  }, [])

  useEffect(() => {
    syncCustomPlaylists()
    window.addEventListener(PLAYLISTS_CHANGED_EVENT, syncCustomPlaylists)
    window.addEventListener("storage", syncCustomPlaylists)
    return () => {
      window.removeEventListener(PLAYLISTS_CHANGED_EVENT, syncCustomPlaylists)
      window.removeEventListener("storage", syncCustomPlaylists)
    }
  }, [syncCustomPlaylists])

  const smartPlaylists = useMemo(() => getSmartPlaylists(scoreStore), [scoreStore])
  const needsPractice = smartPlaylists.find((p) => p.id === "smart-needs-practice")
  const unexplored = smartPlaylists.find((p) => p.id === "smart-unexplored")

  const hasWeakSpots = Boolean(needsPractice && needsPractice.sounds.length > 0)
  const hasUnexplored = Boolean(unexplored && unexplored.sounds.length > 0)

  // Always spotlight an immediately playable workout — never a dead empty card
  const spotlight = useMemo(() => {
    if (hasWeakSpots && needsPractice) {
      return {
        playlist: needsPractice,
        eyebrow: messages.playlists.pickedAdaptive,
      }
    }
    if (hasUnexplored && unexplored) {
      return {
        playlist: unexplored,
        eyebrow: messages.playlists.pickedFreshMix,
      }
    }
    return {
      playlist: CURATED_PLAYLISTS[0],
      eyebrow: messages.playlists.pickedContrastDrill,
    }
  }, [hasUnexplored, hasWeakSpots, messages.playlists.pickedAdaptive, messages.playlists.pickedContrastDrill, messages.playlists.pickedFreshMix, needsPractice, unexplored])

  // Secondary sets grid: include Unexplored when Weak Spots took the spotlight, plus all curated sets
  const readySets = useMemo(() => {
    const sets: Playlist[] = []
    if (hasWeakSpots && hasUnexplored && unexplored) {
      sets.push(unexplored)
    }
    for (const curated of CURATED_PLAYLISTS) {
      if (curated.id !== spotlight.playlist.id) {
        sets.push(curated)
      }
    }
    return sets
  }, [hasUnexplored, hasWeakSpots, spotlight.playlist.id, unexplored])

  const handleOpenNew = () => {
    setConfirmDeleteId(null)
    setBuilderInitial(null)
    setBuilderOpen(true)
  }

  const handleOpenEdit = (playlist: CustomPlaylist) => {
    setConfirmDeleteId(null)
    setBuilderInitial({
      id: playlist.id,
      name: playlist.name,
      description: playlist.description,
      sounds: playlist.sounds,
    })
    setBuilderOpen(true)
  }

  const handleCustomizeCopy = (source: Playlist) => {
    setConfirmDeleteId(null)
    const localized = getPlaylistText(messages, source)
    const cloned = clonePlaylistToCustom({
      ...source,
      name: localized.name,
      description: localized.description,
    })
    setCustomPlaylists(loadCustomPlaylists())
    setBuilderInitial({
      id: cloned.id,
      name: cloned.name,
      description: cloned.description,
      sounds: cloned.sounds,
    })
    setBuilderOpen(true)
  }

  const handleSaveDialog = (data: { id?: string; name: string; description: string; sounds: SoundRef[] }) => {
    if (data.id) {
      const next = updateCustomPlaylist(data.id, {
        name: data.name,
        description: data.description,
        sounds: data.sounds,
      })
      setCustomPlaylists(next)
    } else {
      createCustomPlaylist({
        name: data.name,
        description: data.description,
        sounds: data.sounds,
      })
      setCustomPlaylists(loadCustomPlaylists())
    }
  }

  const handleConfirmDelete = (id: string) => {
    const next = deleteCustomPlaylist(id)
    setCustomPlaylists(next)
    setConfirmDeleteId(null)
  }

  const spotlightItemCount = useMemo(() => buildPlaylistQueue(spotlight.playlist).length, [spotlight.playlist])
  const spotlightMinutes = estimateMinutes(spotlightItemCount)
  const spotlightText = getPlaylistText(messages, spotlight.playlist)

  return (
    <div className="flex flex-col gap-7">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{messages.playlists.title}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{messages.playlists.subtitle}</p>
        </div>
        <Button type="button" variant="outline" size="default" onClick={handleOpenNew} className="gap-1.5">
          <Plus className="size-4" aria-hidden="true" />
          {messages.playlists.buildCustom}
        </Button>
      </div>

      {/* Spotlight Hero Card */}
      <section aria-label={messages.playlists.recommendedWorkout}>
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-primary/30 bg-card p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-primary">
              <span className="inline-flex items-center gap-1 uppercase tracking-wider">
                <Sparkles className="size-3.5" aria-hidden="true" />
                {spotlight.eyebrow}
              </span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">
                {t(messages.playlists.approxMeta, {
                  minutes: spotlightMinutes,
                  count: spotlight.playlist.sounds.length,
                  unit:
                    spotlight.playlist.sounds.length === 1
                      ? messages.common.soundSingular
                      : messages.common.soundPlural,
                })}
              </span>
            </div>

            <h2 className="mt-1.5 text-xl font-bold tracking-tight sm:text-2xl">{spotlightText.name}</h2>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">{spotlightText.description}</p>

            <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
              {spotlight.playlist.sounds.map((ref) => {
                const loc = findSymbol(ref.familyId, ref.symbol)
                const best = scoreStore[ref.symbol]?.bestScore
                return (
                  <span
                    key={`${ref.familyId}::${ref.symbol}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border/80 bg-background/70 px-2 py-0.5 text-xs"
                  >
                    <span className="font-mono font-semibold text-foreground">/{ref.symbol}/</span>
                    {loc ? <span className="text-muted-foreground">{loc.symbol.keyword}</span> : null}
                    {typeof best === "number" ? (
                      <span
                        className={cn(
                          "font-mono text-[0.65rem]",
                          best >= MASTERY_THRESHOLD
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400",
                        )}
                      >
                        {best}%
                      </span>
                    ) : null}
                  </span>
                )
              })}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
            <Button
              type="button"
              size="lg"
              onClick={() => onStartPlaylist(spotlight.playlist)}
              className="gap-2 px-5"
            >
              <Play className="size-3.5 fill-current" aria-hidden="true" />
              {messages.playlists.startDrill}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleCustomizeCopy(spotlight.playlist)}
              className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <Copy className="size-3.5" aria-hidden="true" />
              {messages.playlists.customizeCopy}
            </Button>
          </div>
        </div>
      </section>

      {/* Custom Mixes — only shown as its own section when the user actually has some */}
      {customPlaylists.length > 0 ? (
        <section aria-labelledby="playlists-custom-heading">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="playlists-custom-heading" className="text-base font-semibold tracking-tight sm:text-lg">
              {messages.playlists.yourMixes}
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              {customPlaylists.length}{" "}
              {customPlaylists.length === 1
                ? messages.common.mixSingular
                : messages.common.mixPlural}
            </span>
          </div>

          <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {customPlaylists.map((playlist) => {
              const itemCount = buildPlaylistQueue(playlist).length
              const isEmpty = playlist.sounds.length === 0 || itemCount === 0
              const isConfirming = confirmDeleteId === playlist.id
              return (
                <li key={playlist.id}>
                  <WorkoutBentoCard
                    playlist={playlist}
                    itemCount={itemCount}
                    scoreStore={scoreStore}
                    empty={isEmpty}
                    onLaunch={() => {
                      if (isEmpty) {
                        handleOpenEdit(playlist)
                      } else {
                        onStartPlaylist(playlist)
                      }
                    }}
                    cornerActions={
                      isConfirming ? (
                        <div className="flex items-center gap-1 rounded-lg border border-destructive/30 bg-background/95 px-2 py-1 shadow-xs">
                          <span className="mr-1 text-[0.7rem] font-medium text-destructive">
                            {messages.playlists.deleteConfirm}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(playlist.id)}
                            className="rounded px-1.5 py-0.5 text-[0.7rem] font-semibold text-destructive transition-colors hover:bg-destructive/15"
                          >
                            {messages.common.yes}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded px-1.5 py-0.5 text-[0.7rem] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          >
                            {messages.common.no}
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(playlist)}
                            aria-label={t(messages.playlists.editAria, { name: playlist.name })}
                            title={messages.playlists.editMix}
                            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-background/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(playlist.id)}
                            aria-label={t(messages.playlists.deleteAria, { name: playlist.name })}
                            title={messages.playlists.deleteMix}
                            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )
                    }
                  />
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      {/* Ready-to-Play Bento Grid */}
      <section aria-labelledby="playlists-ready-heading">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="playlists-ready-heading" className="text-base font-semibold tracking-tight sm:text-lg">
            {messages.playlists.readyToPlaySets}
          </h2>
          <span className="font-mono text-xs text-muted-foreground">
            {readySets.length}{" "}
            {readySets.length === 1
              ? messages.common.workoutSingular
              : messages.common.workoutPlural}
          </span>
        </div>

        <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {readySets.map((playlist) => {
            const itemCount = buildPlaylistQueue(playlist).length
            const localizedName = getPlaylistText(messages, playlist).name
            return (
              <li key={playlist.id}>
                <WorkoutBentoCard
                  playlist={playlist}
                  itemCount={itemCount}
                  scoreStore={scoreStore}
                  empty={itemCount === 0}
                  onLaunch={() => onStartPlaylist(playlist)}
                  cornerActions={
                    <button
                      type="button"
                      onClick={() => handleCustomizeCopy(playlist)}
                      aria-label={t(messages.playlists.customizeCopyAria, { name: localizedName })}
                      title={messages.playlists.customizeCopyTitle}
                      className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-background/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Copy className="size-3.5" aria-hidden="true" />
                    </button>
                  }
                />
              </li>
            )
          })}

          {/* Compact inline builder tile when user has no custom mixes yet */}
          {customPlaylists.length === 0 ? (
            <li>
              <button
                type="button"
                onClick={handleOpenNew}
                className="group flex h-full min-h-36 w-full flex-col items-start justify-between rounded-2xl border border-dashed border-border bg-card/40 p-5 text-left transition-colors hover:border-primary/50 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <div>
                  <span className="inline-flex size-8 items-center justify-center rounded-lg bg-secondary text-foreground transition-colors group-hover:bg-primary/15 group-hover:text-primary">
                    <Plus className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground">
                    {messages.playlists.buildOwnMixTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {messages.playlists.buildOwnMixDesc}
                  </p>
                </div>
                <span className="mt-4 text-xs font-medium text-primary group-hover:underline">
                  {messages.playlists.chooseSounds}
                </span>
              </button>
            </li>
          ) : null}
        </ul>
      </section>

      <PlaylistBuilderDialog
        open={builderOpen}
        onOpenChange={setBuilderOpen}
        initialPlaylist={builderInitial}
        onSave={handleSaveDialog}
      />
    </div>
  )
}

function WorkoutBentoCard({
  playlist,
  itemCount,
  scoreStore,
  empty,
  onLaunch,
  cornerActions,
}: {
  playlist: Playlist
  itemCount: number
  scoreStore: ScoreStore
  empty: boolean
  onLaunch: () => void
  cornerActions?: React.ReactNode
}) {
  const { messages, t } = useI18n()
  const minutes = estimateMinutes(itemCount)
  const mastery = getPlaylistMastery(playlist, scoreStore)
  const playlistText = getPlaylistText(messages, playlist)
  const previewSounds = playlist.sounds.slice(0, 4)
  const extraCount = Math.max(0, playlist.sounds.length - previewSounds.length)

  return (
    <article className="group relative h-full rounded-2xl border border-border bg-card transition-colors hover:border-primary/50 hover:bg-accent/40">
      <button
        type="button"
        onClick={onLaunch}
        className="flex h-full w-full flex-col justify-between rounded-2xl p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <div className="w-full">
          {/* Title & Meta */}
          <div className="pr-16">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
                {playlistText.name}
              </h3>
              {playlist.kind === "smart" && playlistText.badge ? (
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[0.65rem] font-medium text-primary">
                  {playlistText.badge}
                </span>
              ) : null}
            </div>

            {!empty ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {t(messages.playlists.masteredCardMeta, {
                  minutes,
                  mastered: mastery.mastered,
                  total: mastery.total,
                })}
              </p>
            ) : (
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                {messages.playlists.emptySelection}
              </p>
            )}
          </div>

          {/* Mini mastery bar */}
          {!empty && mastery.total > 0 ? (
            <div className="mt-3 flex h-1 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
              {mastery.masteredPct > 0 ? (
                <div className="h-full bg-emerald-500" style={{ width: `${mastery.masteredPct}%` }} />
              ) : null}
              {mastery.needsWorkPct > 0 ? (
                <div className="h-full bg-amber-400" style={{ width: `${mastery.needsWorkPct}%` }} />
              ) : null}
            </div>
          ) : null}

          {playlistText.description ? (
            <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {playlistText.description}
            </p>
          ) : null}
        </div>

        {/* Bottom row: sound + keyword preview & Play pill */}
        <div className="mt-4 flex w-full items-end justify-between gap-3 pt-1">
          {empty ? (
            <span className="text-xs text-muted-foreground">
              {playlistText.emptyHint ?? messages.playlists.emptyHintFallback}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {previewSounds.map((ref) => {
                const loc = findSymbol(ref.familyId, ref.symbol)
                return (
                  <span
                    key={`${ref.familyId}::${ref.symbol}`}
                    className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-background/70 px-1.5 py-0.5 text-[0.7rem]"
                  >
                    <span className="font-mono font-semibold text-foreground">/{ref.symbol}/</span>
                    {loc ? <span className="text-muted-foreground">{loc.symbol.keyword}</span> : null}
                  </span>
                )
              })}
              {extraCount > 0 ? (
                <span className="px-1 text-[0.7rem] text-muted-foreground">+{extraCount}</span>
              ) : null}
            </div>
          )}

          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
          >
            <Play className="ml-0.5 size-3.5 fill-current" />
          </span>
        </div>
      </button>

      {cornerActions ? <div className="absolute top-3.5 right-3.5 z-10">{cornerActions}</div> : null}
    </article>
  )
}
