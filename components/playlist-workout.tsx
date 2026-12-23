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
  Trophy,
  Volume2,
  X,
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
import { LanguagePicker } from "@/components/language-picker"
import { getFamilyText, getPlaylistText, useI18n } from "@/lib/i18n"

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5] as const
const ADVANCE_MS_GREAT = 2500
const ADVANCE_MS_RETRY = 4500
const RETRY_COUNTDOWN_MS = 3000
const MAX_RETRY_ATTEMPTS = 3

type CountdownMode = "next" | "retry"

type CountdownState = {
  mode: CountdownMode
  endAt: number
  remainingMs: number
  totalMs: number
}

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
  const { messages, t } = useI18n()
  const [mixSounds, setMixSounds] = useState(false)
  const [itemIndex, setItemIndex] = useState(0)
  const [completed, setCompleted] = useState(false)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(0.75)
  const [autoPlay, setAutoPlay] = useState(true)
  const [autoRecord, setAutoRecord] = useState(true)
  const [autoAdvance, setAutoAdvance] = useState(true)
  const [attempts, setAttempts] = useState(0)
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null)
  const [countdown, setCountdown] = useState<CountdownState | null>(null)
  const [scoreStore, setScoreStore] = useState<ScoreStore>(() => loadScoreStore())
  const [sessionAttempts, setSessionAttempts] = useState<SessionAttempt[]>([])
  const [playingUserAudio, setPlayingUserAudio] = useState(false)

  const userAudioRef = useRef<HTMLAudioElement | null>(null)
  const autoAdvanceRef = useRef(autoAdvance)
  const attemptsRef = useRef(attempts)
  const nextOrFinishRef = useRef<() => void>(() => {})
  const retryItemRef = useRef<() => void>(() => {})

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
    micErrorCode,
    recordingUrl,
    startRecording,
    stopRecording,
    clearRecording,
  } = useSpeechRecognition()

  autoAdvanceRef.current = autoAdvance
  attemptsRef.current = attempts

  const cancelCountdown = useCallback(() => {
    setCountdown(null)
  }, [])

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
    cancelCountdown()
    stopRecording()
    stopUserAudio()
    clearRecording()
    setEvaluation(null)
  }, [cancelCountdown, clearRecording, stopRecording, stopUserAudio])

  // Reset if playlist id changes
  useEffect(() => {
    stop()
    clearAttemptState()
    attemptsRef.current = 0
    setAttempts(0)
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
      cancelCountdown()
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

          const nextAttempts = attemptsRef.current + 1
          attemptsRef.current = nextAttempts
          setAttempts(nextAttempts)

          if (!autoAdvanceRef.current) return

          if (result.verdict === "great") {
            setCountdown({
              mode: "next",
              endAt: Date.now() + ADVANCE_MS_GREAT,
              remainingMs: ADVANCE_MS_GREAT,
              totalMs: ADVANCE_MS_GREAT,
            })
          } else if (nextAttempts >= MAX_RETRY_ATTEMPTS) {
            setCountdown({
              mode: "next",
              endAt: Date.now() + ADVANCE_MS_RETRY,
              remainingMs: ADVANCE_MS_RETRY,
              totalMs: ADVANCE_MS_RETRY,
            })
          } else {
            setCountdown({
              mode: "retry",
              endAt: Date.now() + RETRY_COUNTDOWN_MS,
              remainingMs: RETRY_COUNTDOWN_MS,
              totalMs: RETRY_COUNTDOWN_MS,
            })
          }
        },
      })
    },
    [cancelCountdown, micSupported, modelStatus, startRecording, stopUserAudio],
  )

  const handlePlay = () => {
    if (!current) return
    cancelCountdown()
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
    cancelCountdown()
    if (recording) {
      stopRecording()
    } else {
      if (speaking) stop()
      triggerRecordForItem(current)
    }
  }

  const handlePlayUserRecording = () => {
    if (!recordingUrl) return
    cancelCountdown()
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
    attemptsRef.current = 0
    setAttempts(0)
    setMixSounds((prev) => !prev)
    setItemIndex(0)
    setCompleted(false)
    setSessionAttempts([])
  }

  const handleNextOrFinish = () => {
    clearAttemptState()
    attemptsRef.current = 0
    setAttempts(0)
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

  const retryCurrentItem = () => {
    if (!current) return
    cancelCountdown()
    stopUserAudio()
    clearRecording()
    setEvaluation(null)
    if (supported) {
      speak(current.item.text, speed, () => triggerRecordForItem(current))
    } else {
      triggerRecordForItem(current)
    }
  }

  nextOrFinishRef.current = handleNextOrFinish
  retryItemRef.current = retryCurrentItem

  useEffect(() => {
    if (!countdown) return
    const timer = window.setInterval(() => {
      const remaining = countdown.endAt - Date.now()
      if (remaining <= 0) {
        const mode = countdown.mode
        window.clearInterval(timer)
        setCountdown(null)
        if (mode === "retry") {
          retryItemRef.current()
        } else {
          nextOrFinishRef.current()
        }
      } else {
        setCountdown((prev) => (prev ? { ...prev, remainingMs: remaining } : null))
      }
    }, 80)
    return () => window.clearInterval(timer)
  }, [countdown?.endAt, countdown?.mode])

  useEffect(() => {
    if (!autoAdvance) {
      setCountdown(null)
    }
  }, [autoAdvance])

  const handleResetWorkout = () => {
    stop()
    clearAttemptState()
    attemptsRef.current = 0
    setAttempts(0)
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
      const soundAttempts = sessionAttempts.filter((a) => a.familyId === sound.familyId && a.symbol === sound.symbol)
      const avgScore =
        soundAttempts.length > 0
          ? Math.round(soundAttempts.reduce((sum, a) => sum + a.score, 0) / soundAttempts.length)
          : null
      return {
        ...sound,
        itemsCount,
        attemptsCount: soundAttempts.length,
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

  const isNextCountdown = countdown?.mode === "next"
  const isRetryCountdown = countdown?.mode === "retry"
  const countdownSeconds = countdown ? Math.max(1, Math.ceil(countdown.remainingMs / 1000)) : 0
  const countdownProgress = countdown
    ? Math.min(100, Math.max(0, ((countdown.totalMs - countdown.remainingMs) / countdown.totalMs) * 100))
    : 0

  const playlistText = getPlaylistText(messages, playlist)
  const localizedMicError = micErrorCode ? messages.mic[micErrorCode] : micError

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col items-center px-4 py-6 sm:py-10">
      {/* Slim Header */}
      <header className="w-full">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 rounded text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {messages.common.workouts}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <LanguagePicker />
            {total > 1 ? (
              <button
                type="button"
                onClick={handleToggleMix}
                aria-pressed={mixSounds}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  mixSounds
                    ? "border-primary/60 bg-secondary text-foreground"
                    : "border-border/80 bg-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground",
                )}
              >
                <Shuffle className="size-3.5" aria-hidden="true" />
                {messages.workout.mixSounds}
              </button>
            ) : null}

            {!completed && current ? (
              <AddToPlaylistButton familyId={current.familyId} symbol={current.symbol} />
            ) : null}
          </div>
        </div>

        {/* Compact workout title row */}
        <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{playlistText.name}</h1>
          {!completed && current?.youtubeId ? (
            <a
              href={`https://www.youtube.com/watch?v=${current.youtubeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t(messages.workout.watchSymbolLesson, { symbol: current.symbol })}
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </header>

      {/* Slim Single-Row Playlist Sounds Strip */}
      {playlistSounds.length > 0 ? (
        <section aria-label={messages.workout.soundsInWorkoutAria} className="mt-4 w-full">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {playlistSounds.map((sound) => {
              const isActive = !completed && current?.familyId === sound.familyId && current?.symbol === sound.symbol
              const stats = soundProgressMap.get(sound.key)
              const isDone = Boolean(stats && stats.total > 0 && stats.done >= stats.total)
              return (
                <span
                  key={sound.key}
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors",
                    isActive
                      ? "border-primary/60 bg-secondary font-medium text-foreground"
                      : isDone
                        ? "border-emerald-500/30 bg-emerald-500/10 text-foreground"
                        : "border-border/80 bg-transparent text-muted-foreground",
                  )}
                >
                  {isDone && !isActive ? (
                    <Check className="size-3 text-emerald-500" aria-hidden="true" />
                  ) : null}
                  <span className="font-mono text-sm leading-none">/{sound.symbol}/</span>
                  <span className={cn(isActive ? "text-foreground/75" : "text-muted-foreground")}>
                    {sound.keyword}
                  </span>
                  {mixSounds && stats && stats.total > 0 && !isDone ? (
                    <span className="rounded-full bg-background/70 px-1.5 py-0.5 font-mono text-[0.65rem] leading-none text-muted-foreground">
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
        <section className="mt-6 w-full rounded-2xl border border-border bg-card p-8 text-center">
          <p className="text-base font-semibold text-foreground">{messages.workout.noItemsTitle}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {playlistText.emptyHint ?? messages.workout.noItemsFallback}
          </p>
          <Button type="button" size="lg" onClick={handleBack} className="mt-6 gap-2">
            <ArrowLeft className="size-4" aria-hidden="true" />
            {messages.workout.backToWorkouts}
          </Button>
        </section>
      ) : completed ? (
        /* Workout Summary Card */
        <section
          aria-label={messages.workout.summaryAria}
          className="mt-6 w-full rounded-2xl border border-border bg-card p-6 sm:p-8"
        >
          <div className="flex flex-col items-center text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-primary/15 text-primary">
              {summaryStats.hasAttempts ? (
                <Trophy className="size-7" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="size-7" aria-hidden="true" />
              )}
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
              {messages.workout.completeTitle}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t(messages.workout.completeSummary, {
                total,
                itemUnit:
                  total === 1 ? messages.common.itemSingular : messages.common.itemPlural,
                sounds: playlistSounds.length,
                soundUnit:
                  playlistSounds.length === 1
                    ? messages.common.soundSingular
                    : messages.common.soundPlural,
                name: playlistText.name,
              })}
            </p>

            {summaryStats.hasAttempts && summaryStats.overallAvg !== null && summaryStats.overallStars !== null ? (
              <div className="mt-6 flex w-full flex-col items-center rounded-xl border border-border bg-background/60 px-5 py-4">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {messages.workout.sessionAverage}
                </span>
                <div className="mt-1.5 flex items-center gap-3">
                  <span className="text-3xl font-bold tracking-tight text-foreground">
                    {summaryStats.overallAvg}%
                  </span>
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={t(messages.common.ratedOutOfFive, {
                      stars: summaryStats.overallStars,
                    })}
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
                  {t(messages.workout.recordedSummary, {
                    recorded: summaryStats.uniqueScoredItems,
                    total,
                    attempts: sessionAttempts.length,
                    unit:
                      sessionAttempts.length === 1
                        ? messages.common.attemptSingular
                        : messages.common.attemptPlural,
                  })}
                </p>
              </div>
            ) : (
              <div className="mt-6 w-full rounded-xl border border-border bg-background/60 px-5 py-4 text-center">
                <p className="text-sm font-semibold text-foreground">
                  {messages.workout.listenOnlyTitle}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {messages.workout.listenOnlyHint}
                </p>
              </div>
            )}
          </div>

          {/* Per-sound breakdown */}
          <div className="mt-6">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {messages.workout.perSoundBreakdown}
            </h3>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-background/40">
              {summaryStats.perSound.map((entry) => {
                const stars = entry.avgScore !== null ? scoreToStarsCount(entry.avgScore) : null
                const entryFamily = getFamilyText(messages, entry.familyId, entry.familyName)
                return (
                  <li key={entry.key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex min-w-12 items-center justify-center rounded-lg bg-secondary px-2 py-1 font-mono text-sm font-bold text-secondary-foreground">
                        /{entry.symbol}/
                      </span>
                      <div>
                        <p className="text-sm font-medium text-foreground">{entry.keyword}</p>
                        <p className="text-xs text-muted-foreground">
                          {t(messages.workout.itemsAndFamily, {
                            count: entry.itemsCount,
                            unit:
                              entry.itemsCount === 1
                                ? messages.common.itemSingular
                                : messages.common.itemPlural,
                            family: entryFamily.name,
                          })}
                        </p>
                      </div>
                    </div>

                    {entry.avgScore !== null && stars !== null ? (
                      <div className="flex items-center gap-2">
                        <div
                          className="flex items-center gap-0.5"
                          aria-label={t(messages.common.ratedOutOfFive, { stars })}
                        >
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
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs font-semibold text-secondary-foreground">
                          {entry.avgScore}%
                        </span>
                      </div>
                    ) : (
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">
                        {messages.workout.listened}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Summary Actions */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <Button type="button" variant="outline" size="lg" onClick={handleBack} className="gap-2">
              <ArrowLeft className="size-4" aria-hidden="true" />
              {messages.workout.backToWorkouts}
            </Button>
            <Button type="button" size="lg" onClick={handleResetWorkout} className="gap-2 px-5">
              <RotateCcw className="size-4" aria-hidden="true" />
              {messages.workout.practiceAgain}
            </Button>
          </div>
        </section>
      ) : current ? (
        <>
          {/* Model download / status banner */}
          {modelStatus === "loading" ? (
            <div
              className="mt-4 flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-2.5 text-xs text-muted-foreground"
              role="status"
              aria-live="polite"
            >
              <Loader2 className="size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span>{messages.common.loadingSpeechModel}</span>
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
            <p className="mt-4 w-full rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-center text-xs text-destructive">
              {t(messages.common.speechModelUnavailable, { error: modelError ?? "" })}
            </p>
          ) : null}

          {/* Slim Progress Bar */}
          <section className="mt-6 w-full" aria-label={messages.workout.progressAria}>
            <div className="flex items-center gap-3">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                <span className="text-foreground">{itemIndex + 1}</span>/{total}
              </span>
            </div>
          </section>

          {/* Focused Practice Card */}
          <section
            className="mt-3 flex w-full flex-col rounded-2xl border border-border bg-card p-6 sm:p-10"
            aria-live="polite"
          >
            <div className="flex flex-col items-center text-center">
              {/* Quiet item + target sound metadata */}
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                {current.item.type === "word" ? messages.common.word : messages.common.sentence}
                <span className="font-normal tracking-normal">
                  {" "}
                  · <span className="font-mono font-semibold text-foreground">/{current.symbol}/</span> (
                  {current.keyword})
                </span>
                {savedItemScore ? (
                  <span className="font-normal tracking-normal">
                    {" "}
                    · {t(messages.common.best, { score: savedItemScore.bestScore })}
                  </span>
                ) : null}
              </p>

              {/* Hero prompt */}
              <p
                className={cn(
                  "mt-6 text-balance font-bold tracking-tight",
                  current.item.type === "word"
                    ? "text-5xl leading-none sm:text-6xl"
                    : "text-2xl font-semibold leading-snug sm:text-3xl",
                )}
              >
                {current.item.text}
              </p>

              {/* Primary Listen & Speak controls */}
              <div className="mt-10 flex items-start justify-center gap-8">
                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePlay}
                    disabled={!supported}
                    aria-label={speaking ? messages.common.stopAudioAria : messages.common.playAudioAria}
                    className={cn(
                      "flex size-16 items-center justify-center rounded-full text-primary-foreground transition-transform",
                      "bg-primary hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    )}
                  >
                    {speaking ? (
                      <Pause className="size-7" aria-hidden="true" />
                    ) : (
                      <Play className="ml-0.5 size-7" aria-hidden="true" />
                    )}
                  </button>
                  <span className="text-xs text-muted-foreground">
                    {speaking ? messages.common.stop : messages.common.listen}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <div className="relative flex items-center justify-center">
                    {recording ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-full bg-destructive/30 animate-ping motion-reduce:animate-none"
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
                          ? messages.common.evaluatingAria
                          : recording
                            ? messages.common.stopRecordingAria
                            : messages.common.recordPronunciationAria
                      }
                      className={cn(
                        "relative flex size-16 items-center justify-center rounded-full border transition-all",
                        "hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                        recording
                          ? "border-destructive bg-destructive text-white shadow-lg"
                          : "border-border bg-secondary text-secondary-foreground hover:border-foreground/40",
                      )}
                    >
                      {evaluating ? (
                        <Loader2 className="size-6 animate-spin" aria-hidden="true" />
                      ) : recording ? (
                        <Square className="size-5 fill-current" aria-hidden="true" />
                      ) : (
                        <Mic className="size-7" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <span
                    className={cn(
                      "text-xs",
                      recording ? "font-medium text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {evaluating
                      ? messages.common.scoring
                      : recording
                        ? messages.common.tapToStop
                        : messages.common.speak}
                  </span>
                </div>
              </div>

              {localizedMicError ? (
                <p className="mt-4 text-xs text-destructive">{localizedMicError}</p>
              ) : null}
              {!supported ? (
                <p className="mt-4 text-xs text-muted-foreground">
                  {messages.common.browserAudioUnsupported}
                </p>
              ) : null}

              {/* Evaluation feedback */}
              {evaluation ? (
                <div className="mt-7 w-full rounded-xl border border-border bg-background/60 p-4 text-left">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-1"
                      aria-label={t(messages.common.ratedOutOfFive, { stars: evaluation.stars })}
                    >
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

                    <div className="flex items-center gap-2">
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
                          ? messages.common.great
                          : evaluation.verdict === "close"
                            ? messages.common.closeScore
                            : messages.common.tryAgain}
                      </span>

                      {recordingUrl ? (
                        <button
                          type="button"
                          onClick={handlePlayUserRecording}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Volume2 className="size-3" aria-hidden="true" />
                          {playingUserAudio ? messages.common.stop : messages.common.myAudio}
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {evaluation.transcript ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      {messages.common.heard}{" "}
                      <span className="font-medium text-foreground">“{evaluation.transcript}”</span>
                    </p>
                  ) : null}
                  <p className="mt-1 text-sm text-foreground">
                    {t(messages.score[evaluation.feedbackKey], evaluation.feedbackParams)}
                  </p>

                  {evaluation.verdict !== "great" && attempts < MAX_RETRY_ATTEMPTS ? (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                      <span className="text-xs text-muted-foreground">
                        {t(messages.gym.attemptStatus, { attempt: attempts, max: MAX_RETRY_ATTEMPTS })}
                        {" · "}
                        {isRetryCountdown
                          ? t(messages.gym.replayingIn, { seconds: countdownSeconds })
                          : t(messages.gym.triesLeft, {
                              left: MAX_RETRY_ATTEMPTS - attempts,
                              unit:
                                MAX_RETRY_ATTEMPTS - attempts === 1
                                  ? messages.common.trySingular
                                  : messages.common.tryPlural,
                            })}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isRetryCountdown ? (
                          <button
                            type="button"
                            onClick={cancelCountdown}
                            className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          >
                            {messages.common.pause}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={retryCurrentItem}
                          className="relative overflow-hidden rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                        >
                          {isRetryCountdown ? (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 left-0 bg-primary/20 transition-[width] duration-75 ease-linear motion-reduce:transition-none"
                              style={{ width: `${countdownProgress}%` }}
                            />
                          ) : null}
                          <span className="relative z-10">
                            {isRetryCountdown
                              ? t(messages.gym.retryIn, { seconds: countdownSeconds })
                              : messages.common.retryNow}
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Footer actions — subtle Reset, primary Next/Finish with integrated countdown */}
            <div className="mt-10 flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetWorkout}
                className="gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                {messages.common.reset}
              </Button>

              <div className="flex items-center gap-2">
                {isNextCountdown ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="default"
                    onClick={cancelCountdown}
                    className="gap-1 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                    {messages.common.stay}
                  </Button>
                ) : null}

                <Button
                  type="button"
                  size="lg"
                  onClick={handleNextOrFinish}
                  className="relative min-w-36 overflow-hidden px-5"
                >
                  {isNextCountdown ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 bg-primary-foreground/25 transition-[width] duration-75 ease-linear motion-reduce:transition-none"
                      style={{ width: `${countdownProgress}%` }}
                    />
                  ) : null}
                  <span className="relative z-10 inline-flex items-center gap-2">
                    {isNextCountdown
                      ? t(
                          isLastItem ? messages.workout.finishIn : messages.workout.nextIn,
                          { seconds: countdownSeconds },
                        )
                      : isLastItem
                        ? messages.common.finish
                        : messages.common.next}
                    {isLastItem ? (
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="size-4" aria-hidden="true" />
                    )}
                  </span>
                </Button>
              </div>
            </div>
          </section>

          {/* Quiet playback settings strip below the focus card */}
          <div className="mt-5 flex w-full flex-col items-center justify-between gap-3 sm:flex-row">
            <div
              className="inline-flex items-center rounded-lg border border-border bg-card/60 p-0.5"
              role="group"
              aria-label={messages.common.playbackSpeed}
            >
              {SPEEDS.map((s) => {
                const active = s === speed
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs transition-colors",
                      active
                        ? "bg-secondary font-medium text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {s}x
                  </button>
                )
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground">
                <input
                  type="checkbox"
                  checked={autoPlay}
                  onChange={(e) => setAutoPlay(e.target.checked)}
                  className="size-3.5 accent-primary"
                />
                {messages.common.autoPlay}
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground">
                <input
                  type="checkbox"
                  checked={autoRecord}
                  onChange={(e) => setAutoRecord(e.target.checked)}
                  disabled={!micSupported}
                  className="size-3.5 accent-primary"
                />
                {messages.common.autoRecord}
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground">
                <input
                  type="checkbox"
                  checked={autoAdvance}
                  onChange={(e) => setAutoAdvance(e.target.checked)}
                  className="size-3.5 accent-primary"
                />
                {messages.common.autoNext}
              </label>
            </div>
          </div>
        </>
      ) : null}
    </main>
  )
}
