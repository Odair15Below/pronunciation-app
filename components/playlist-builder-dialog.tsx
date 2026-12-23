import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { Check, ListPlus, Plus, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { families } from "@/lib/pronunciation-data"
import { getFamilyText, useI18n } from "@/lib/i18n"
import {
  PLAYLISTS_CHANGED_EVENT,
  createCustomPlaylist,
  isSoundInPlaylist,
  loadCustomPlaylists,
  toggleSoundInCustomPlaylist,
  type CustomPlaylist,
  type SoundRef,
} from "@/lib/playlists"

export type PlaylistBuilderDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialPlaylist?: { id?: string; name: string; description?: string; sounds: SoundRef[] } | null
  onSave: (data: { id?: string; name: string; description: string; sounds: SoundRef[] }) => void
}

function soundKey(sound: SoundRef): string {
  return `${sound.familyId}::${sound.symbol}`
}

export function PlaylistBuilderDialog({
  open,
  onOpenChange,
  initialPlaylist,
  onSave,
}: PlaylistBuilderDialogProps) {
  const { messages, t } = useI18n()
  const titleId = useId()
  const descId = useId()
  const nameInputId = useId()
  const descriptionInputId = useId()

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [selectedSounds, setSelectedSounds] = useState<SoundRef[]>([])

  const nameInputRef = useRef<HTMLInputElement | null>(null)
  const isEditing = Boolean(initialPlaylist?.id)

  useEffect(() => {
    if (!open) return
    setName(initialPlaylist?.name ?? "")
    setDescription(initialPlaylist?.description ?? "")
    setSelectedSounds(initialPlaylist?.sounds ? [...initialPlaylist.sounds] : [])

    const timer = window.setTimeout(() => {
      nameInputRef.current?.focus()
    }, 20)
    return () => window.clearTimeout(timer)
  }, [open, initialPlaylist])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onOpenChange(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [open, onOpenChange])

  const selectedSet = useMemo(() => new Set(selectedSounds.map(soundKey)), [selectedSounds])

  const toggleSound = (ref: SoundRef) => {
    const key = soundKey(ref)
    setSelectedSounds((prev) => {
      if (prev.some((s) => soundKey(s) === key)) {
        return prev.filter((s) => soundKey(s) !== key)
      }
      return [...prev, ref]
    })
  }

  const canSave = name.trim().length > 0 && selectedSounds.length > 0

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!canSave) return
    onSave({
      id: initialPlaylist?.id,
      name: name.trim(),
      description: description.trim(),
      sounds: selectedSounds,
    })
    onOpenChange(false)
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-3 backdrop-blur-xs sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onOpenChange(false)
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="flex max-h-[90svh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xl"
      >
        {/* Sticky Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border bg-card px-5 py-4 sm:px-6">
          <div>
            <h2 id={titleId} className="text-lg font-semibold tracking-tight text-foreground">
              {isEditing ? messages.builder.editTitle : messages.builder.createTitle}
            </h2>
            <p id={descId} className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              {messages.builder.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label={messages.builder.closeDialogAria}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form id="playlist-builder-form" onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
            {/* Name & Description */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={nameInputId} className="mb-1.5 block text-xs font-medium text-foreground">
                  {messages.builder.nameLabel} <span className="text-destructive">*</span>
                </label>
                <input
                  ref={nameInputRef}
                  id={nameInputId}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  required
                  placeholder={messages.builder.namePlaceholder}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                />
              </div>

              <div>
                <label htmlFor={descriptionInputId} className="mb-1.5 block text-xs font-medium text-foreground">
                  {messages.builder.descLabel}{" "}
                  <span className="text-muted-foreground">{messages.builder.optional}</span>
                </label>
                <input
                  id={descriptionInputId}
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={140}
                  placeholder={messages.builder.descPlaceholder}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                />
              </div>
            </div>

            {/* Selected sounds summary */}
            <div className="rounded-xl border border-border bg-background/60 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-foreground" aria-live="polite">
                  {selectedSounds.length === 0 ? (
                    <span className="text-muted-foreground">{messages.builder.noneSelected}</span>
                  ) : (
                    <>
                      {t(messages.builder.selectedSummary, {
                        count: selectedSounds.length,
                        unit:
                          selectedSounds.length === 1
                            ? messages.common.soundSingular
                            : messages.common.soundPlural,
                      })}
                      <span className="ml-1.5 font-normal text-muted-foreground">
                        · ~{selectedSounds.length * 5} {messages.common.itemPlural}
                      </span>
                    </>
                  )}
                </p>
                {selectedSounds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setSelectedSounds([])}
                    className="rounded px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {messages.builder.clearAll}
                  </button>
                ) : null}
              </div>

              {selectedSounds.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {selectedSounds.map((ref) => (
                    <button
                      key={soundKey(ref)}
                      type="button"
                      onClick={() => toggleSound(ref)}
                      aria-label={t(messages.builder.removeSymbolAria, { symbol: ref.symbol })}
                      className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-xs font-medium text-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      /{ref.symbol}/
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Multi-select IPA sound picker grouped by families */}
            <div className="space-y-5">
              {families.map((family) => {
                const familySelectedCount = family.symbols.filter((s) =>
                  selectedSet.has(soundKey({ familyId: family.id, symbol: s.symbol })),
                ).length

                const familyText = getFamilyText(messages, family.id, family.name, family.description)
                return (
                  <fieldset key={family.id} className="space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2 border-l-2 border-primary pl-2.5">
                      <legend className="text-sm font-semibold text-foreground">{familyText.name}</legend>
                      <span className="text-xs text-muted-foreground">
                        {familySelectedCount > 0
                          ? t(messages.builder.selectedCount, { count: familySelectedCount })
                          : t(messages.builder.soundsCount, { count: family.symbols.length })}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                      {family.symbols.map((s) => {
                        const ref: SoundRef = { familyId: family.id, symbol: s.symbol }
                        const selected = selectedSet.has(soundKey(ref))
                        return (
                          <button
                            key={s.symbol}
                            type="button"
                            onClick={() => toggleSound(ref)}
                            aria-pressed={selected}
                            className={cn(
                              "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                              selected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card text-card-foreground hover:border-primary/60 hover:bg-accent",
                            )}
                          >
                            <div className="min-w-0">
                              <div className="font-mono text-base font-bold leading-none">/{s.symbol}/</div>
                              <div
                                className={cn(
                                  "mt-1 truncate text-xs",
                                  selected ? "text-primary-foreground/80" : "text-muted-foreground",
                                )}
                              >
                                {s.keyword}
                              </div>
                            </div>
                            <span
                              aria-hidden="true"
                              className={cn(
                                "flex size-4 shrink-0 items-center justify-center rounded-full border",
                                selected
                                  ? "border-primary-foreground/40 bg-primary-foreground/20 text-primary-foreground"
                                  : "border-border bg-background",
                              )}
                            >
                              {selected ? <Check className="size-3" /> : null}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </fieldset>
                )
              })}
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-5 py-3.5 sm:px-6">
            <p className="text-xs text-muted-foreground">
              {!name.trim()
                ? messages.builder.enterNameHint
                : selectedSounds.length === 0
                  ? messages.builder.selectOneHint
                  : messages.builder.readyToSave}
            </p>
            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
                {messages.common.cancel}
              </Button>
              <Button type="submit" disabled={!canSave}>
                {isEditing ? messages.builder.saveChanges : messages.builder.createPlaylist}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export type AddToPlaylistButtonProps = {
  familyId: string
  symbol: string
  className?: string
}

export function AddToPlaylistButton({ familyId, symbol, className }: AddToPlaylistButtonProps) {
  const { messages, t } = useI18n()
  const [open, setOpen] = useState(false)
  const [playlists, setPlaylists] = useState<CustomPlaylist[]>(() => loadCustomPlaylists())
  const [newName, setNewName] = useState("")
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({})

  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)

  const soundRef = useMemo<SoundRef>(() => ({ familyId, symbol }), [familyId, symbol])

  const syncPlaylists = useCallback(() => {
    setPlaylists(loadCustomPlaylists())
  }, [])

  useEffect(() => {
    syncPlaylists()
    window.addEventListener(PLAYLISTS_CHANGED_EVENT, syncPlaylists)
    window.addEventListener("storage", syncPlaylists)
    return () => {
      window.removeEventListener(PLAYLISTS_CHANGED_EVENT, syncPlaylists)
      window.removeEventListener("storage", syncPlaylists)
    }
  }, [syncPlaylists])

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const viewportW = window.innerWidth
    const viewportH = window.innerHeight
    const margin = 12
    const width = Math.min(300, viewportW - margin * 2)

    // Center roughly under trigger, clamped safely inside viewport
    let left = rect.left + rect.width / 2 - width / 2
    left = Math.max(margin, Math.min(left, viewportW - width - margin))

    const estimatedHeight = 320
    const spaceBelow = viewportH - rect.bottom - margin
    const openAbove = spaceBelow < 220 && rect.top > spaceBelow

    if (openAbove) {
      setPopoverStyle({
        position: "fixed",
        width,
        left,
        bottom: Math.max(margin, viewportH - rect.top + 8),
        maxHeight: Math.min(estimatedHeight, rect.top - margin * 2),
      })
    } else {
      setPopoverStyle({
        position: "fixed",
        width,
        left,
        top: rect.bottom + 8,
        maxHeight: Math.min(estimatedHeight, viewportH - rect.bottom - margin * 2),
      })
    }
  }, [])

  useEffect(() => {
    if (!open) return
    syncPlaylists()
    updatePosition()

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return
      setOpen(false)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    window.addEventListener("mousedown", handlePointerDown)
    window.addEventListener("touchstart", handlePointerDown)
    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("resize", updatePosition)
    window.addEventListener("scroll", updatePosition, true)
    return () => {
      window.removeEventListener("mousedown", handlePointerDown)
      window.removeEventListener("touchstart", handlePointerDown)
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("resize", updatePosition)
      window.removeEventListener("scroll", updatePosition, true)
    }
  }, [open, syncPlaylists, updatePosition])

  const savedCount = useMemo(
    () => playlists.filter((p) => isSoundInPlaylist(p, soundRef)).length,
    [playlists, soundRef],
  )

  const handleToggle = (playlistId: string) => {
    const next = toggleSoundInCustomPlaylist(playlistId, soundRef)
    setPlaylists(next)
  }

  const handleQuickCreate = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = newName.trim()
    if (!trimmed) return
    createCustomPlaylist({
      name: trimmed,
      sounds: [soundRef],
    })
    setNewName("")
    setPlaylists(loadCustomPlaylists())
  }

  const triggerLabel =
    savedCount === 0
      ? messages.builder.addToPlaylist
      : savedCount === 1
        ? messages.builder.inOnePlaylist
        : t(messages.builder.inManyPlaylists, { count: savedCount })

  return (
    <div className={cn("relative inline-block", className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          savedCount > 0
            ? "border-primary/50 bg-primary/10 text-foreground hover:bg-primary/15"
            : "border-border bg-card text-muted-foreground hover:border-primary/60 hover:bg-accent hover:text-foreground",
        )}
      >
        <ListPlus className="size-3.5 text-primary" aria-hidden="true" />
        <span>{triggerLabel}</span>
      </button>

      {open ? (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={t(messages.builder.addSymbolAria, { symbol })}
          style={popoverStyle}
          className="z-50 flex flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
            <span className="text-xs font-semibold text-foreground">
              {t(messages.builder.saveSymbolToPlaylist, { symbol })}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={messages.builder.closeMenuAria}
              className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {playlists.length === 0 ? (
              <p className="px-2 py-3 text-center text-xs text-muted-foreground">
                {t(messages.builder.noCustomYet, { symbol })}
              </p>
            ) : (
              <ul className="space-y-1">
                {playlists.map((playlist) => {
                  const active = isSoundInPlaylist(playlist, soundRef)
                  return (
                    <li key={playlist.id}>
                      <button
                        type="button"
                        onClick={() => handleToggle(playlist.id)}
                        aria-pressed={active}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "bg-primary/10 text-foreground"
                            : "text-foreground hover:bg-accent",
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex size-4 shrink-0 items-center justify-center rounded border transition-colors",
                              active
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-background",
                            )}
                          >
                            {active ? <Check className="size-3" /> : null}
                          </span>
                          <span className="truncate font-medium">{playlist.name}</span>
                        </span>
                        <span className="shrink-0 text-[0.7rem] text-muted-foreground">
                          {playlist.sounds.length}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <form onSubmit={handleQuickCreate} className="border-t border-border bg-card/50 p-2.5">
            <label htmlFor={`quick-playlist-${familyId}-${symbol}`} className="sr-only">
              {messages.builder.newPlaylistNameLabel}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id={`quick-playlist-${familyId}-${symbol}`}
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={60}
                placeholder={messages.builder.newPlaylistNamePlaceholder}
                className="min-w-0 flex-1 rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button type="submit" size="sm" disabled={!newName.trim()} className="shrink-0 px-2.5">
                <Plus className="size-3.5" aria-hidden="true" />
                {messages.builder.createAndAdd}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}
