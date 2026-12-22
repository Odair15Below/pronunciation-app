import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Square,
  Star,
  Tag,
  Trophy,
  Volume2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useSpeech } from "@/lib/use-speech"
import { useSpeechRecognition } from "@/lib/use-speech-recognition"
import { evaluatePronunciation, type EvaluationResult } from "@/lib/pronunciation-score"
import { loadScoreStore, recordItemScore, scoreToStarsCount, type ScoreStore } from "@/lib/score-storage"
import { findSymbol } from "@/lib/pronunciation-data"
import { buildPlaylistQueue, type Playlist, type WorkoutQueueItem } from "@/lib/playlists"
import { AddToPlaylistButton } from "@/components/playlist-builder-dialog"

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5] as const

type SessionAttempt = {
  queueId: string
  familyId: string
  symbol: string
  itemText: string
  score: number
}

export type PlaylistWorkoutProps = {
  playlist: Playlist
  onBack: () => void
}

export function PlaylistWorkout({ playlist, onBack }: PlaylistWorkoutProps) {
  const [mixSounds, setMixSounds] = useState(false)
  const [itemIndex, setItemIndex] = useState(0)
  const [completed, setCompleted] = useState(false)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(0.75)
  const [autoPlay, setAutoPlay] = useState(true)
  const [autoRecord, setAutoRecord] = useState(false)
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null)
  const [scoreStore, setScoreStore] = useState<ScoreStore>(() => loadScoreStore())
  const [sessionAttempts, setSessionAttempts] = useState<SessionAttempt[]>([])
  const [playingUserAudio, setPlayingUserAudio] = useState(false)

  const userAudioRef = useRef<HTMLAudioElement | null>(null)

  const queue = useMemo(() => buildPlaylistQueue(playlist, { mixSounds }), [playlist, mixSounds])

  const playlistSounds = useMemo(() => {
    return playlist.sounds
      .map((ref) => {
        const loc = findSymbol(ref.familyId, ref.symbol)
        if (!loc) return null
        return {
          key: `${ref.familyId}::${ref.symbol}`,
          familyId: loc.familyId,
          familyName: loc.familyName,
          symbol: loc.symbol.symbol,
          keyword: loc.symbol.keyword,
        }
      })
      .filter((s): s is NonNullable<typeof s> => s !== null)
  }, [playlist.sounds])

  const { speak, stop, speaking, supported } = useSpeech()
  const {
    modelStatus,
    modelProgress,
    modelError,
    recording,
    evaluating,
    micLevel,
    micSupported,
    micError,
    recordingUrl,
    startRecording,
    stopRecording,
    clearRecording,
  } = useSpeechRecognition()

  const stopUserAudio = useCallback(() => {
    if (userAudioRef.current) {
      userAudioRef.current.pause()
      userAudioRef.current.currentTime = 0
      userAudioRef.current = null
    }
    setPlayingUserAudio(false)
  }, [])

  useEffect(() => {
    return () => stopUserAudio()
  }, [stopUserAudio])

  const clearAttemptState = useCallback(() => {
    stopRecording()
    stopUserAudio()
    clearRecording()
    setEvaluation(null)
  }, [clearRecording, stopRecording, stopUserAudio])

  // Reset if playlist id changes
  useEffect(() => {
    stop()
    clearAttemptState()
    setItemIndex(0)
    setCompleted(false)
    setSessionAttempts([])
  }, [playlist.id, stop, clearAttemptState])

  const current: WorkoutQueueItem | undefined = queue[itemIndex]
  const total = queue.length
  const isLastItem = total > 0 && itemIndex === total - 1
  const progress = total > 0 ? ((itemIndex + 1) / total) * 100 : 0
  const savedItemScore = current ? scoreStore[current.symbol]?.items[current.item.text] : undefined

  // Per-sound progress in the current queue
  const soundProgressMap = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>()
    queue.forEach((entry, idx) => {
      const key = `${entry.familyId}::${entry.symbol}`
      const prev = map.get(key) ?? { total: 0, done: 0 }
      prev.total += 1
      if (completed || idx < itemIndex) {
        prev.done += 1
      }
      map.set(key, prev)
    })
    return map
  }, [queue, itemIndex, completed])

  const triggerRecordForItem = useCallback(
    (target: WorkoutQueueItem) => {
      if (!micSupported || modelStatus !== "ready") return
      stopUserAudio()
      setEvaluation(null)
      void startRecording({
        maxDurationMs: target.item.type === "sentence" ? 13000 : 6000,
        onTranscript: (transcript) => {
          const result = evaluatePronunciation(target.item.text, transcript, target.symbol, target.item.type)
          setEvaluation(result)
          setScoreStore(recordItemScore(target.symbol, target.item.text, result.score))
          setSessionAttempts((prev) => [
            ...prev,
            {
              queueId: target.id,
              familyId: target.familyId,
              symbol: target.symbol,
              itemText: target.item.text,
              score: result.score,
            },
          ])
        },
      })
    },
    [micSupported, modelStatus, startRecording, stopUserAudio],
  )

  const handlePlay = () => {
    if (!current) return
    if (speaking) {
      stop()
    } else {
      if (recording) stopRecording()
      speak(
        current.item.text,
        speed,
        autoRecord ? () => triggerRecordForItem(current) : undefined,
      )
    }
  }

  const handleRecordToggle = () => {
    if (!current) return
    if (recording) {
      stopRecording()
    } else {
      if (speaking) stop()
      triggerRecordForItem(current)
    }
  }

  const handlePlayUserRecording = () => {
    if (!recordingUrl) return
    if (playingUserAudio) {
      stopUserAudio()
      return
    }
    if (speaking) stop()
    const audio = new Audio(recordingUrl)
    userAudioRef.current = audio
    setPlayingUserAudio(true)
    audio.onended = () => setPlayingUserAudio(false)
    audio.onerror = () => setPlayingUserAudio(false)
    void audio.play()
  }

  const handleToggleMix = () => {
    stop()
    clearAttemptState()
    setMixSounds((prev) => !prev)
    setItemIndex(0)
    setCompleted(false)
    setSessionAttempts([])
  }

  const handleNextOrFinish = () => {
    clearAttemptState()
    if (isLastItem) {
      stop()
      setCompleted(true)
      return
    }
    const nextIndex = itemIndex + 1
    const nextEntry = queue[nextIndex]
    setItemIndex(nextIndex)
    if (nextEntry && autoPlay && supported) {
      speak(
        nextEntry.item.text,
        speed,
        autoRecord ? () => triggerRecordForItem(nextEntry) : undefined,
      )
    } else {
      stop()
    }
  }

  const handleResetWorkout = () => {
    stop()
    clearAttemptState()
    setItemIndex(0)
    setCompleted(false)
    setSessionAttempts([])
  }

  const handleBack = () => {
    stop()
    clearAttemptState()
    onBack()
  }

  // Summary metrics
  const summaryStats = useMemo(() => {
    const hasAttempts = sessionAttempts.length > 0
    const overallAvg = hasAttempts
      ? Math.round(sessionAttempts.reduce((sum, a) => sum + a.score, 0) / sessionAttempts.length)
      : null
    const uniqueScoredItems = new Set(sessionAttempts.map((a) => a.queueId)).size

    const perSound = playlistSounds.map((sound) => {
      const itemsCount = queue.filter((q) => q.familyId === sound.familyId && q.symbol === sound.symbol).length
      const attempts = sessionAttempts.filter((a) => a.familyId === sound.familyId && a.symbol === sound.symbol)
      const avgScore =
        attempts.length > 0 ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length) : null
      return {
        ...sound,
        itemsCount,
        attemptsCount: attempts.length,
        avgScore,
      }
    })

    return {
      hasAttempts,
      overallAvg,
      overallStars: overallAvg !== null ? scoreToStarsCount(overallAvg) : null,
      uniqueScoredItems,
      perSound,
    }
  }, [sessionAttempts, playlistSounds, queue])

  const playlistBadgeLabel =
    playlist.badge ?? (playlist.kind === "custom" ? "Custom Playlist" : playlist.kind === "smart" ? "Smart" : "Curated")

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col items-center px-4 py-10 sm:py-14">
      {/* Header */}
      <header className="w-full">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 rounded text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Playlists
          </button>

          {total > 1 ? (
            <button
              type="button"
              onClick={handleToggleMix}
              aria-pressed={mixSounds}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                mixSounds
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:border-primary/60 hover:bg-accent hover:text-foreground",
              )}
            >
              <Shuffle className="size-3.5" aria-hidden="true" />
              Mix sounds
            </button>
          ) : null}
        </div>

        <div className="flex flex-col items-center text-center">
          <span className="mb-2 rounded-full bg-primary/15 px-3 py-0.5 text-xs font-medium text-primary">
            {playlistBadgeLabel}
          </span>
          <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">{playlist.name}</h1>
          {playlist.description ? (
            <p className="mt-2 max-w-lg text-pretty text-sm text-muted-foreground">{playlist.description}</p>
          ) : null}
        </div>
      </header>

      {/* Playlist Sounds Pill Strip */}
      {playlistSounds.length > 0 ? (
        <section aria-label="Sounds in this workout" className="mt-6 w-full">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {playlistSounds.map((sound) => {
              const isActive = !completed && current?.familyId === sound.familyId && current?.symbol === sound.symbol
              const stats = soundProgressMap.get(sound.key)
              const isDone = Boolean(stats && stats.total > 0 && stats.done >= stats.total)
              return (
                <span
                  key={sound.key}
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors",
                    isActive
                      ? "border-primary bg-primary text-primary-foreground shadow-xs"
                      : isDone
                        ? "border-primary/40 bg-primary/10 text-foreground"
                        : "border-border bg-card text-card-foreground",
                  )}
                >
                  {isDone && !isActive ? (
                    <Check className="size-3.5 text-primary" aria-hidden="true" />
                  ) : null}
                  <span className="font-mono text-sm leading-none">/{sound.symbol}/</span>
                  <span className={cn(isActive ? "text-primary-foreground/80" : "text-muted-foreground")}>
                    {sound.keyword}
                  </span>
                  {mixSounds && stats && stats.total > 0 && !isDone ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[0.65rem] font-medium",
                        isActive
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-secondary text-secondary-foreground",
                      )}
                    >
                      {stats.done}/{stats.total}
                    </span>
                  ) : null}
                </span>
              )
            })}
          </div>
        </section>
      ) : null}

      {/* Empty Queue Fallback */}
      {total === 0 ? (
        <section className="mt-8 w-full rounded-2xl border border-border bg-card p-8 text-center">
          <p className="text-base font-semibold text-foreground">No items in this playlist</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {playlist.emptyHint ?? "Add at least one sound to this playlist to begin practicing."}
          </p>
          <Button type="button" size="lg" onClick={handleBack} className="mt-6 gap-2">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Playlists
          </Button>
        </section>
      ) : completed ? (
        /* Workout Summary Card */
        <section
          aria-label="Workout summary"
          className="mt-8 w-full rounded-2xl border border-border bg-card p-6 sm:p-8"
        >
          <div className="flex flex-col items-center text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-primary/15 text-primary">
              {summaryStats.hasAttempts ? (
                <Trophy className="size-7" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="size-7" aria-hidden="true" />
              )}
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-foreground">Workout Complete!</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Finished {total} {total === 1 ? "item" : "items"} across {playlistSounds.length}{" "}
              {playlistSounds.length === 1 ? "sound" : "sounds"} in{" "}
              <span className="font-medium text-foreground">{playlist.name}</span>.
            </p>

            {/* Overall Score or Listen-only Banner */}
            {summaryStats.hasAttempts && summaryStats.overallAvg !== null && summaryStats.overallStars !== null ? (
              <div className="mt-6 flex w-full flex-col items-center rounded-xl border border-border bg-background/60 px-5 py-4">
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Session Average
                </span>
                <div className="mt-1.5 flex items-center gap-3">
                  <span className="text-3xl font-bold tracking-tight text-foreground">
                    {summaryStats.overallAvg}%
                  </span>
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`Rated ${summaryStats.overallStars} out of 5 stars`}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={cn(
                          "size-4",
                          n <= summaryStats.overallStars!
                            ? "fill-amber-400 text-amber-400"
                            : "text-muted-foreground/40",
                        )}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Recorded {summaryStats.uniqueScoredItems} of {total} items ({sessionAttempts.length}{" "}
                  {sessionAttempts.length === 1 ? "attempt" : "attempts"})
                </p>
              </div>
            ) : (
              <div className="mt-6 w-full rounded-xl border border-border bg-background/60 px-5 py-4 text-center">
                <p className="text-sm font-semibold text-foreground">Listen-only workout complete</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Great ear training! Try recording a few items next round to get instant pronunciation scores and
                  per-sound ratings.
                </p>
              </div>
            )}
          </div>

          {/* Per-sound breakdown */}
          <div className="mt-6">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Per-Sound Breakdown
            </h3>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-background/40">
              {summaryStats.perSound.map((entry) => {
                const stars = entry.avgScore !== null ? scoreToStarsCount(entry.avgScore) : null
                return (
                  <li key={entry.key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex min-w-12 items-center justify-center rounded-lg bg-secondary px-2 py-1 font-mono text-sm font-bold text-secondary-foreground">
                        /{entry.symbol}/
                      </span>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          as in <span className="font-semibold">{entry.keyword}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {entry.itemsCount} {entry.itemsCount === 1 ? "item" : "items"} · {entry.familyName}
                        </p>
                      </div>
                    </div>

                    {entry.avgScore !== null && stars !== null ? (
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5" aria-label={`${stars} out of 5 stars`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={cn(
                                "size-3.5",
                                n <= stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40",
                              )}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                          {entry.avgScore}%
                        </span>
                      </div>
                    ) : (
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">
                        Listened
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Summary Actions */}
          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button type="button" size="lg" onClick={handleResetWorkout} className="gap-2">
              <RotateCcw className="size-4" aria-hidden="true" />
              Practice Again
            </Button>
            <Button type="button" variant="secondary" size="lg" onClick={handleBack} className="gap-2">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to Playlists
            </Button>
          </div>
        </section>
      ) : current ? (
        <>
          {/* Model download / status banner */}
          {modelStatus === "loading" ? (
            <div
              className="mt-6 flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground"
              role="status"
              aria-live="polite"
            >
              <Loader2 className="size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span>Loading speech recognition model (cached after first download)…</span>
                  <span className="font-mono font-medium text-foreground">{modelProgress}%</span>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-300"
                    style={{ width: `${modelProgress}%` }}
                  />
                </div>
              </div>
            </div>
          ) : modelStatus === "error" ? (
            <p className="mt-6 w-full rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-center text-xs text-destructive">
              Speech model unavailable ({modelError}). Listen-only mode is still active.
            </p>
          ) : null}

          {/* Progress & Active Sound Context */}
          <section className="mt-6 w-full" aria-label="Workout progress">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
              <span>
                Item <span className="font-medium text-foreground">{itemIndex + 1}</span> of {total}
              </span>
              {savedItemScore ? (
                <span className="text-xs">
                  Best: <span className="font-medium text-foreground">{savedItemScore.bestScore}%</span>
                </span>
              ) : null}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card/60 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
                <span>
                  Practicing{" "}
                  <span className="font-mono text-sm font-semibold text-foreground">/{current.symbol}/</span> · as in{" "}
                  <span className="font-medium text-foreground">{current.keyword}</span>
                </span>
                {current.youtubeId ? (
                  <a
                    href={`https://www.youtube.com/watch?v=${current.youtubeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Watch lesson
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                ) : null}
              </div>

              <AddToPlaylistButton familyId={current.familyId} symbol={current.symbol} />
            </div>
          </section>

          {/* Practice Card */}
          <section className="mt-4 w-full rounded-2xl border border-border bg-card p-6 sm:p-10" aria-live="polite">
            <div className="flex flex-col items-center text-center">
              <span
                className={cn(
                  "mb-4 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wide",
                  current.item.type === "word"
                    ? "bg-secondary text-secondary-foreground"
                    : "bg-primary/15 text-primary",
                )}
              >
                {current.item.type}
              </span>

              <p className="text-pretty text-3xl font-bold leading-tight sm:text-4xl">{current.item.text}</p>

              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 font-mono text-sm text-secondary-foreground">
                <Tag className="size-3.5" aria-hidden="true" />/{current.symbol}/
              </span>

              {/* Listen & Record buttons */}
              <div className="mt-8 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={handlePlay}
                  disabled={!supported}
                  aria-label={speaking ? "Stop audio" : "Play audio"}
                  className={cn(
                    "flex size-16 items-center justify-center rounded-full text-primary-foreground transition-transform",
                    "bg-primary hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  )}
                >
                  {speaking ? (
                    <Pause className="size-7" aria-hidden="true" />
                  ) : (
                    <Play className="ml-1 size-7" aria-hidden="true" />
                  )}
                </button>

                <div className="relative flex items-center justify-center">
                  {recording ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full bg-destructive/30 animate-ping"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full bg-destructive/20 transition-transform duration-75"
                        style={{ transform: `scale(${1 + micLevel * 0.55})` }}
                      />
                    </>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleRecordToggle}
                    disabled={!micSupported || modelStatus !== "ready" || evaluating}
                    aria-pressed={recording}
                    aria-label={
                      evaluating
                        ? "Evaluating pronunciation"
                        : recording
                          ? "Stop recording"
                          : "Record your pronunciation"
                    }
                    className={cn(
                      "relative flex size-16 items-center justify-center rounded-full border-2 transition-all",
                      "hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      recording
                        ? "border-destructive bg-destructive text-white shadow-lg"
                        : "border-border bg-secondary text-secondary-foreground hover:border-primary/60",
                    )}
                  >
                    {evaluating ? (
                      <Loader2 className="size-6 animate-spin" aria-hidden="true" />
                    ) : recording ? (
                      <Square className="size-6 fill-current" aria-hidden="true" />
                    ) : (
                      <Mic className="size-7" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {recording ? (
                <p className="mt-3 text-xs font-medium text-destructive">Listening… tap to stop</p>
              ) : evaluating ? (
                <p className="mt-3 text-xs font-medium text-muted-foreground">Analyzing pronunciation…</p>
              ) : null}

              {micError ? <p className="mt-3 text-xs text-destructive">{micError}</p> : null}

              {/* Evaluation & Rating feedback */}
              {evaluation ? (
                <div className="mt-6 w-full rounded-xl border border-border bg-background/60 p-4 text-left">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1" aria-label={`Rated ${evaluation.stars} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={cn(
                            "size-4",
                            n <= evaluation.stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40",
                          )}
                          aria-hidden="true"
                        />
                      ))}
                      <span className="ml-2 text-sm font-semibold">{evaluation.score}%</span>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-medium",
                        evaluation.verdict === "great"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : evaluation.verdict === "close"
                            ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                            : "bg-destructive/15 text-destructive",
                      )}
                    >
                      {evaluation.verdict === "great"
                        ? "Great"
                        : evaluation.verdict === "close"
                          ? "Close"
                          : "Try again"}
                    </span>
                  </div>

                  {evaluation.transcript ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Heard: <span className="font-medium text-foreground">“{evaluation.transcript}”</span>
                    </p>
                  ) : null}
                  <p className="mt-1 text-sm text-foreground">{evaluation.feedback}</p>

                  {recordingUrl ? (
                    <button
                      type="button"
                      onClick={handlePlayUserRecording}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Volume2 className="size-3.5" aria-hidden="true" />
                      {playingUserAudio ? "Stop my recording" : "Play my recording"}
                    </button>
                  ) : null}
                </div>
              ) : null}

              {/* Speed selector */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Playback speed">
                {SPEEDS.map((s) => {
                  const active = s === speed
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeed(s)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-sm transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "border-primary bg-secondary font-medium text-foreground"
                          : "border-border bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground",
                      )}
                    >
                      {s}x
                    </button>
                  )
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-5">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={autoPlay}
                    onChange={(e) => setAutoPlay(e.target.checked)}
                    className="size-4 accent-primary"
                  />
                  Auto play
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={autoRecord}
                    onChange={(e) => setAutoRecord(e.target.checked)}
                    disabled={!micSupported}
                    className="size-4 accent-primary"
                  />
                  Auto record
                </label>
              </div>

              <p className="mt-5 text-sm text-muted-foreground">
                {supported
                  ? "Listen carefully, then tap the mic and repeat out loud."
                  : "Audio isn't supported in this browser. Try Chrome, Edge, or Safari."}
              </p>
            </div>

            {/* Actions */}
            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Button type="button" variant="secondary" size="lg" onClick={handleResetWorkout} className="gap-2">
                <RotateCcw className="size-4" aria-hidden="true" />
                Reset Workout
              </Button>
              <Button type="button" size="lg" onClick={handleNextOrFinish} className="gap-2">
                {isLastItem ? (
                  <>
                    Finish Workout
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    Next Item
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          </section>
        </>
      ) : null}
    </main>
  )
}
