import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Pause,
  Play,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Mic,
  Square,
  Loader2,
  Star,
  Volume2,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useSpeech } from "@/lib/use-speech"
import { useSpeechRecognition } from "@/lib/use-speech-recognition"
import { evaluatePronunciation, type EvaluationResult } from "@/lib/pronunciation-score"
import { loadScoreStore, recordItemScore, recordLastVisitedSound, type ScoreStore } from "@/lib/score-storage"
import { families } from "@/lib/pronunciation-data"
import { AddToPlaylistButton } from "@/components/playlist-builder-dialog"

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

type PronunciationGymProps = {
  familyId: string
  initialSymbol: string
  onBack: () => void
}

export function PronunciationGym({ familyId, initialSymbol, onBack }: PronunciationGymProps) {
  const family = useMemo(() => families.find((f) => f.id === familyId) ?? families[0], [familyId])
  const initialIndex = Math.max(
    0,
    family.symbols.findIndex((s) => s.symbol === initialSymbol),
  )

  const [symbolIndex, setSymbolIndex] = useState(initialIndex)
  const [itemIndex, setItemIndex] = useState(0)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(0.75)
  const [autoPlay, setAutoPlay] = useState(true)
  const [autoRecord, setAutoRecord] = useState(true)
  const [autoAdvance, setAutoAdvance] = useState(true)
  const [attempts, setAttempts] = useState(0)
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null)
  const [countdown, setCountdown] = useState<CountdownState | null>(null)
  const [scoreStore, setScoreStore] = useState<ScoreStore>(() => loadScoreStore())
  const [playingUserAudio, setPlayingUserAudio] = useState(false)

  const userAudioRef = useRef<HTMLAudioElement | null>(null)
  const autoAdvanceRef = useRef(autoAdvance)
  const itemIndexRef = useRef(itemIndex)
  const totalRef = useRef(0)
  const attemptsRef = useRef(attempts)
  const nextItemRef = useRef<() => void>(() => {})
  const retryItemRef = useRef<() => void>(() => {})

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

  const phoneme = family.symbols[symbolIndex]
  const item = phoneme.items[itemIndex]
  const total = phoneme.items.length
  const isLastItem = itemIndex >= total - 1
  const progress = useMemo(() => ((itemIndex + 1) / total) * 100, [itemIndex, total])
  const savedItemScore = scoreStore[phoneme.symbol]?.items[item.text]

  autoAdvanceRef.current = autoAdvance
  itemIndexRef.current = itemIndex
  totalRef.current = total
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

  const triggerRecordForItem = useCallback(
    (targetItem: typeof item, targetSymbol: string) => {
      if (!micSupported || modelStatus !== "ready") return
      cancelCountdown()
      stopUserAudio()
      setEvaluation(null)
      void startRecording({
        maxDurationMs: targetItem.type === "sentence" ? 13000 : 6000,
        onTranscript: (transcript) => {
          const result = evaluatePronunciation(targetItem.text, transcript, targetSymbol, targetItem.type)
          setEvaluation(result)
          setScoreStore(recordItemScore(targetSymbol, targetItem.text, result.score))
          const nextAttempts = attemptsRef.current + 1
          attemptsRef.current = nextAttempts
          setAttempts(nextAttempts)
          if (result.verdict === "great") {
            if (autoAdvanceRef.current && itemIndexRef.current < totalRef.current - 1) {
              setCountdown({
                mode: "next",
                endAt: Date.now() + ADVANCE_MS_GREAT,
                remainingMs: ADVANCE_MS_GREAT,
                totalMs: ADVANCE_MS_GREAT,
              })
            }
          } else if (nextAttempts >= MAX_RETRY_ATTEMPTS) {
            if (autoAdvanceRef.current && itemIndexRef.current < totalRef.current - 1) {
              setCountdown({
                mode: "next",
                endAt: Date.now() + ADVANCE_MS_RETRY,
                remainingMs: ADVANCE_MS_RETRY,
                totalMs: ADVANCE_MS_RETRY,
              })
            }
          } else if (autoAdvanceRef.current) {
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
    cancelCountdown()
    if (speaking) {
      stop()
    } else {
      if (recording) stopRecording()
      speak(
        item.text,
        speed,
        autoRecord ? () => triggerRecordForItem(item, phoneme.symbol) : undefined,
      )
    }
  }

  const handleRecordToggle = () => {
    cancelCountdown()
    if (recording) {
      stopRecording()
    } else {
      if (speaking) stop()
      triggerRecordForItem(item, phoneme.symbol)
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

  const clearAttemptState = () => {
    cancelCountdown()
    stopRecording()
    stopUserAudio()
    clearRecording()
    setEvaluation(null)
  }

  const selectSymbol = (index: number) => {
    stop()
    clearAttemptState()
    attemptsRef.current = 0
    setAttempts(0)
    setSymbolIndex(index)
    setItemIndex(0)
    recordLastVisitedSound(family.id, family.symbols[index].symbol)
  }

  const nextItem = () => {
    clearAttemptState()
    attemptsRef.current = 0
    setAttempts(0)
    const nextIndex = (itemIndex + 1) % total
    const nextPracticeItem = phoneme.items[nextIndex]
    setItemIndex(nextIndex)
    if (autoPlay && supported) {
      speak(
        nextPracticeItem.text,
        speed,
        autoRecord ? () => triggerRecordForItem(nextPracticeItem, phoneme.symbol) : undefined,
      )
    } else {
      stop()
    }
  }

  const retryCurrentItem = () => {
    cancelCountdown()
    stopUserAudio()
    clearRecording()
    setEvaluation(null)
    if (supported) {
      speak(item.text, speed, () => triggerRecordForItem(item, phoneme.symbol))
    } else {
      triggerRecordForItem(item, phoneme.symbol)
    }
  }

  nextItemRef.current = nextItem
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
          nextItemRef.current()
        }
      } else {
        setCountdown((current) => (current ? { ...current, remainingMs: remaining } : null))
      }
    }, 80)
    return () => window.clearInterval(timer)
  }, [countdown?.endAt, countdown?.mode])

  useEffect(() => {
    if (!autoAdvance) {
      setCountdown(null)
    }
  }, [autoAdvance])

  const resetPractice = () => {
    stop()
    clearAttemptState()
    attemptsRef.current = 0
    setAttempts(0)
    setItemIndex(0)
  }

  const isNextCountdown = countdown?.mode === "next"
  const isRetryCountdown = countdown?.mode === "retry"
  const countdownSeconds = countdown ? Math.max(1, Math.ceil(countdown.remainingMs / 1000)) : 0
  const countdownProgress = countdown
    ? Math.min(100, Math.max(0, ((countdown.totalMs - countdown.remainingMs) / countdown.totalMs) * 100))
    : 0

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col items-center px-4 py-6 sm:py-10">
      <header className="w-full">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stop()
              clearAttemptState()
              onBack()
            }}
            className="inline-flex items-center gap-1.5 rounded text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            All sounds
          </button>
          <div data-tour="add-to-playlist">
            <AddToPlaylistButton familyId={family.id} symbol={phoneme.symbol} />
          </div>
        </div>

        {/* Compact sound title row */}
        <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">/{phoneme.symbol}/</h1>
            <span className="text-sm text-muted-foreground">{family.name}</span>
          </div>
          {phoneme.youtubeId ? (
            <a
              href={`https://www.youtube.com/watch?v=${phoneme.youtubeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Watch lesson
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </header>

      {/* Slim single-row sibling sound switcher */}
      <section aria-label="Choose a phonetic symbol" className="mt-4 w-full">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {family.symbols.map((s, index) => {
            const active = index === symbolIndex
            const symbolBest = scoreStore[s.symbol]?.bestScore
            return (
              <button
                key={s.symbol}
                type="button"
                onClick={() => selectSymbol(index)}
                aria-pressed={active}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors",
                  active
                    ? "border-primary/60 bg-secondary font-medium text-foreground"
                    : "border-border/80 bg-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground",
                )}
              >
                <span className="font-mono text-sm leading-none">/{s.symbol}/</span>
                <span className={cn(active ? "text-foreground/75" : "text-muted-foreground")}>{s.keyword}</span>
                {typeof symbolBest === "number" ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[0.65rem] leading-none",
                      active ? "bg-background/70 text-foreground" : "bg-muted/70 text-muted-foreground",
                    )}
                  >
                    {symbolBest}%
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      </section>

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
              <span>Loading speech recognition model…</span>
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
          Speech model unavailable ({modelError}). Listen-only mode is still active.
        </p>
      ) : null}

      {/* Slim progress indicator */}
      <section className="mt-6 w-full" aria-label="Practice progress">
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
          {/* Quiet item metadata */}
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            {item.type}
            {savedItemScore ? (
              <span className="font-normal tracking-normal"> · Best {savedItemScore.bestScore}%</span>
            ) : null}
          </p>

          {/* Hero prompt */}
          <p
            className={cn(
              "mt-6 text-balance font-bold tracking-tight",
              item.type === "word"
                ? "text-5xl leading-none sm:text-6xl"
                : "text-2xl font-semibold leading-snug sm:text-3xl",
            )}
          >
            {item.text}
          </p>

          {/* Primary Listen & Record controls */}
          <div className="mt-10 flex items-start justify-center gap-8">
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={handlePlay}
                disabled={!supported}
                data-tour="listen-button"
                aria-label={speaking ? "Stop audio" : "Play audio"}
                className={cn(
                  "flex size-16 items-center justify-center rounded-full text-primary-foreground transition-transform",
                  "bg-primary hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50",
                )}
              >
                {speaking ? (
                  <Pause className="size-7" aria-hidden="true" />
                ) : (
                  <Play className="ml-0.5 size-7" aria-hidden="true" />
                )}
              </button>
              <span className="text-xs text-muted-foreground">{speaking ? "Stop" : "Listen"}</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <div className="relative flex items-center justify-center" data-tour="record-button">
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
                      ? "Evaluating pronunciation"
                      : recording
                        ? "Stop recording"
                        : "Record your pronunciation"
                  }
                  className={cn(
                    "relative flex size-16 items-center justify-center rounded-full border transition-all",
                    "hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50",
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
                {evaluating ? "Scoring…" : recording ? "Tap to stop" : "Speak"}
              </span>
            </div>
          </div>

          {micError ? <p className="mt-4 text-xs text-destructive">{micError}</p> : null}
          {!supported ? (
            <p className="mt-4 text-xs text-muted-foreground">
              Audio isn&apos;t supported in this browser. Try Chrome, Edge, or Safari.
            </p>
          ) : null}

          {/* Evaluation feedback */}
          {evaluation ? (
            <div className="mt-7 w-full rounded-xl border border-border bg-background/60 p-4 text-left">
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
                    {evaluation.verdict === "great" ? "Great" : evaluation.verdict === "close" ? "Close" : "Try again"}
                  </span>
                  {recordingUrl ? (
                    <button
                      type="button"
                      onClick={handlePlayUserRecording}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                    >
                      <Volume2 className="size-3" aria-hidden="true" />
                      {playingUserAudio ? "Stop" : "My audio"}
                    </button>
                  ) : null}
                </div>
              </div>

              {evaluation.transcript ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Heard: <span className="font-medium text-foreground">“{evaluation.transcript}”</span>
                </p>
              ) : null}
              <p className="mt-1 text-sm text-foreground">{evaluation.feedback}</p>
              {evaluation.verdict !== "great" && attempts < MAX_RETRY_ATTEMPTS ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                  <span className="text-xs text-muted-foreground">
                    Attempt {attempts} of {MAX_RETRY_ATTEMPTS}
                    {isRetryCountdown
                      ? ` · Replaying & recording in ${countdownSeconds}s`
                      : ` · ${MAX_RETRY_ATTEMPTS - attempts} ${MAX_RETRY_ATTEMPTS - attempts === 1 ? "try" : "tries"} left`}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isRetryCountdown ? (
                      <button
                        type="button"
                        onClick={cancelCountdown}
                        className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      >
                        Pause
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
                        {isRetryCountdown ? `Retry in ${countdownSeconds}s` : "Retry now"}
                      </span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Footer actions — subtle Reset, primary Next with integrated countdown */}
        <div className="mt-10 flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={resetPractice}
            className="gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset
          </Button>

          <div className="flex items-center gap-2">
            {isNextCountdown ? (
              <Button
                variant="ghost"
                size="default"
                onClick={cancelCountdown}
                className="gap-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
                Stay
              </Button>
            ) : null}

            <Button
              size="lg"
              onClick={nextItem}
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
                  ? `Next in ${countdownSeconds}s`
                  : isLastItem
                    ? "Start over"
                    : "Next"}
                {isLastItem && !isNextCountdown ? (
                  <RotateCcw className="size-4" aria-hidden="true" />
                ) : (
                  <ArrowRight className="size-4" aria-hidden="true" />
                )}
              </span>
            </Button>
          </div>
        </div>
      </section>

      {/* Quiet playback settings strip below the focus card */}
      <div
        data-tour="playback-controls"
        className="mt-5 flex w-full flex-col items-center justify-between gap-3 sm:flex-row"
      >
        <div
          className="inline-flex items-center rounded-lg border border-border bg-card/60 p-0.5"
          role="group"
          aria-label="Playback speed"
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
            Auto play
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground">
            <input
              type="checkbox"
              checked={autoRecord}
              onChange={(e) => setAutoRecord(e.target.checked)}
              disabled={!micSupported}
              className="size-3.5 accent-primary"
            />
            Auto record
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground">
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={(e) => setAutoAdvance(e.target.checked)}
              className="size-3.5 accent-primary"
            />
            Auto next
          </label>
        </div>
      </div>
    </main>
  )
}
