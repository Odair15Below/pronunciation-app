import { useCallback, useEffect, useMemo, useState } from "react"
import { Copy, ListMusic, Pencil, Play, Plus, Sparkles, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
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

export function PlaylistsPanel({ scoreStore, onStartPlaylist }: PlaylistsPanelProps) {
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
    const cloned = clonePlaylistToCustom(source)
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

  return (
    <div className="flex flex-col gap-10">
      {/* 1. Smart Playlists */}
      <section aria-labelledby="playlists-smart-heading">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3 border-l-2 border-primary pl-3">
          <div>
            <h2 id="playlists-smart-heading" className="text-lg font-semibold tracking-tight text-foreground">
              Smart Playlists
            </h2>
            <p className="text-sm text-muted-foreground">
              Adaptive workouts built automatically from your pronunciation scores.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            Auto-updated
          </span>
        </div>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {smartPlaylists.map((playlist) => {
            const itemCount = buildPlaylistQueue(playlist).length
            const isEmpty = playlist.sounds.length === 0 || itemCount === 0
            return (
              <li key={playlist.id}>
                <PlaylistCard
                  playlist={playlist}
                  itemCount={itemCount}
                  scoreStore={scoreStore}
                  empty={isEmpty}
                  actions={
                    <>
                      <Button
                        type="button"
                        size="sm"
                        disabled={isEmpty}
                        onClick={() => onStartPlaylist(playlist)}
                        className="gap-1.5"
                      >
                        <Play className="size-3.5" aria-hidden="true" />
                        Start Workout
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isEmpty}
                        onClick={() => handleCustomizeCopy(playlist)}
                        className="gap-1.5"
                      >
                        <Copy className="size-3.5" aria-hidden="true" />
                        Customize
                      </Button>
                    </>
                  }
                />
              </li>
            )
          })}
        </ul>
      </section>

      {/* 2. Your Custom Playlists */}
      <section aria-labelledby="playlists-custom-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-l-2 border-primary pl-3">
          <div>
            <h2 id="playlists-custom-heading" className="text-lg font-semibold tracking-tight text-foreground">
              Your Custom Playlists
            </h2>
            <p className="text-sm text-muted-foreground">
              Mix any IPA sounds into your own focused pronunciation drills.
            </p>
          </div>
          <Button type="button" size="sm" onClick={handleOpenNew} className="gap-1.5">
            <Plus className="size-3.5" aria-hidden="true" />
            New Playlist
          </Button>
        </div>

        {customPlaylists.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 px-5 py-8 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
              <ListMusic className="size-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-foreground">No custom playlists yet</h3>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Build a custom set of sounds you want to drill together, or customize one of the curated workouts below.
            </p>
            <Button type="button" size="sm" onClick={handleOpenNew} className="mt-4 gap-1.5">
              <Plus className="size-3.5" aria-hidden="true" />
              Create your first playlist
            </Button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {customPlaylists.map((playlist) => {
              const itemCount = buildPlaylistQueue(playlist).length
              const isEmpty = playlist.sounds.length === 0 || itemCount === 0
              const isConfirming = confirmDeleteId === playlist.id
              return (
                <li key={playlist.id}>
                  <PlaylistCard
                    playlist={playlist}
                    itemCount={itemCount}
                    scoreStore={scoreStore}
                    empty={isEmpty}
                    actions={
                      isConfirming ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium text-destructive">Delete this playlist?</span>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => handleConfirmDelete(playlist.id)}
                          >
                            Confirm delete
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            disabled={isEmpty}
                            onClick={() => onStartPlaylist(playlist)}
                            className="gap-1.5"
                          >
                            <Play className="size-3.5" aria-hidden="true" />
                            Start Workout
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => handleOpenEdit(playlist)}
                            className="gap-1.5"
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteId(playlist.id)}
                            aria-label={`Delete ${playlist.name}`}
                            className="gap-1.5 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                            Delete
                          </Button>
                        </>
                      )
                    }
                  />
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* 3. Curated Workouts */}
      <section aria-labelledby="playlists-curated-heading">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3 border-l-2 border-primary pl-3">
          <div>
            <h2 id="playlists-curated-heading" className="text-lg font-semibold tracking-tight text-foreground">
              Curated Workouts
            </h2>
            <p className="text-sm text-muted-foreground">
              Targeted contrast sets designed around classic English pronunciation challenges.
            </p>
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">{CURATED_PLAYLISTS.length} sets</span>
        </div>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {CURATED_PLAYLISTS.map((playlist) => {
            const itemCount = buildPlaylistQueue(playlist).length
            return (
              <li key={playlist.id}>
                <PlaylistCard
                  playlist={playlist}
                  itemCount={itemCount}
                  scoreStore={scoreStore}
                  empty={itemCount === 0}
                  actions={
                    <>
                      <Button
                        type="button"
                        size="sm"
                        disabled={itemCount === 0}
                        onClick={() => onStartPlaylist(playlist)}
                        className="gap-1.5"
                      >
                        <Play className="size-3.5" aria-hidden="true" />
                        Start Workout
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleCustomizeCopy(playlist)}
                        className="gap-1.5"
                      >
                        <Copy className="size-3.5" aria-hidden="true" />
                        Customize copy
                      </Button>
                    </>
                  }
                />
              </li>
            )
          })}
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

function PlaylistCard({
  playlist,
  itemCount,
  scoreStore,
  empty,
  actions,
}: {
  playlist: Playlist
  itemCount: number
  scoreStore: ScoreStore
  empty: boolean
  actions: React.ReactNode
}) {
  return (
    <article
      className={cn(
        "flex h-full flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors",
        !empty && "hover:border-primary/50",
      )}
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold tracking-tight text-foreground">{playlist.name}</h3>
              {playlist.badge ? (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[0.65rem] font-medium",
                    playlist.kind === "smart"
                      ? "bg-primary/15 text-primary"
                      : "bg-secondary text-secondary-foreground",
                  )}
                >
                  {playlist.badge}
                </span>
              ) : null}
            </div>
            {playlist.description ? (
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{playlist.description}</p>
            ) : null}
          </div>

          {!empty ? (
            <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-[0.7rem] font-medium text-secondary-foreground">
              ~{itemCount} items
            </span>
          ) : null}
        </div>

        {/* IPA Chips or Empty Hint */}
        {empty ? (
          <p className="mt-4 rounded-lg border border-border bg-background/60 px-3 py-2.5 text-xs text-muted-foreground">
            {playlist.emptyHint ?? "Add at least one sound to start this workout."}
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Sounds in playlist">
            {playlist.sounds.map((ref) => {
              const best = scoreStore[ref.symbol]?.bestScore
              return (
                <span
                  key={`${ref.familyId}::${ref.symbol}`}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-xs text-foreground"
                >
                  /{ref.symbol}/
                  {typeof best === "number" ? (
                    <span className="font-sans text-[0.65rem] text-muted-foreground">{best}%</span>
                  ) : null}
                </span>
              )
            })}
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">{actions}</div>
    </article>
  )
}
