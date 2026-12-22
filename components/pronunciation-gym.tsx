import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Pause,
  Play,
  RotateCcw,
  ArrowRight,
  Tag,
  ArrowLeft,
  ExternalLink,
  Mic,
  Square,
  Loader2,
  Star,
  Volume2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useSpeech } from "@/lib/use-speech"
import { useSpeechRecognition } from "@/lib/use-speech-recognition"
import { evaluatePronunciation, type EvaluationResult } from "@/lib/pronunciation-score"
import { loadScoreStore, recordItemScore, type ScoreStore } from "@/lib/score-storage"
import { families } from "@/lib/pronunciation-data"
import { AddToPlaylistButton } from "@/components/playlist-builder-dialog"

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5] as const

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
  const [autoRecord, setAutoRecord] = useState(false)
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null)
  const [scoreStore, setScoreStore] = useState<ScoreStore>(() => loadScoreStore())
  const [playingUserAudio, setPlayingUserAudio] = useState(false)

  const userAudioRef = useRef<HTMLAudioElement | null>(null)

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
  const progress = useMemo(() => ((itemIndex + 1) / total) * 100, [itemIndex, total])
  const savedItemScore = scoreStore[phoneme.symbol]?.items[item.text]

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
      stopUserAudio()
      setEvaluation(null)
      void startRecording({
        maxDurationMs: targetItem.type === "sentence" ? 13000 : 6000,
        onTranscript: (transcript) => {
          const result = evaluatePronunciation(targetItem.text, transcript, targetSymbol, targetItem.type)
          setEvaluation(result)
          setScoreStore(recordItemScore(targetSymbol, targetItem.text, result.score))
        },
      })
    },
    [micSupported, modelStatus, startRecording, stopUserAudio],
  )

  const handlePlay = () => {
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
    if (recording) {
      stopRecording()
    } else {
      if (speaking) stop()
      triggerRecordForItem(item, phoneme.symbol)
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

  const clearAttemptState = () => {
    stopRecording()
    stopUserAudio()
    clearRecording()
    setEvaluation(null)
  }

  const selectSymbol = (index: number) => {
    stop()
    clearAttemptState()
    setSymbolIndex(index)
    setItemIndex(0)
  }

  const nextItem = () => {
    clearAttemptState()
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

  const resetPractice = () => {
    stop()
    clearAttemptState()
    setItemIndex(0)
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col items-center px-4 py-10 sm:py-14">
      <header className="w-full">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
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
        <p className="mb-2 text-center text-sm font-medium text-primary">{family.name}</p>
        <h1 className="text-balance text-center text-3xl font-bold tracking-tight sm:text-4xl">
          Practicing /{phoneme.symbol}/
        </h1>
        {phoneme.youtubeId ? (
          <p className="mt-3 text-center">
            <a
              href={`https://www.youtube.com/watch?v=${phoneme.youtubeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Watch lesson
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </p>
        ) : null}
      </header>

      {/* Symbol selector — scoped to the current family */}
      <section aria-label="Choose a phonetic symbol" className="mt-6 w-full">
        <p className="mb-3 text-center text-sm text-muted-foreground">Other sounds in {family.name}</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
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
                  "flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-card-foreground hover:border-primary/60 hover:bg-accent",
                )}
              >
                <span className="font-mono text-base leading-none">/{s.symbol}/</span>
                <span className={cn("text-xs", active ? "text-primary-foreground/80" : "text-muted-foreground")}>
                  {s.keyword}
                </span>
                {typeof symbolBest === "number" ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[0.65rem] font-medium",
                      active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-secondary text-secondary-foreground",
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

      {/* Progress */}
      <section className="mt-8 w-full" aria-label="Practice progress">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Practiced <span className="font-medium text-foreground">{itemIndex + 1}</span> of {total} items
          </span>
          {savedItemScore ? (
            <span className="text-xs">
              Best: <span className="font-medium text-foreground">{savedItemScore.bestScore}%</span>
            </span>
          ) : null}
        </div>
      </section>

      {/* Practice card */}
      <section className="mt-4 w-full rounded-2xl border border-border bg-card p-6 sm:p-10" aria-live="polite">
        <div className="flex flex-col items-center text-center">
          <span
            className={cn(
              "mb-4 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wide",
              item.type === "word" ? "bg-secondary text-secondary-foreground" : "bg-primary/15 text-primary",
            )}
          >
            {item.type}
          </span>

          <p className="text-pretty text-3xl font-bold leading-tight sm:text-4xl">{item.text}</p>

          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 font-mono text-sm text-secondary-foreground">
            <Tag className="size-3.5" aria-hidden="true" />/{phoneme.symbol}/
          </span>

          {/* Listen & Record buttons */}
          <div className="mt-8 flex items-center justify-center gap-5">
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
                <Play className="ml-1 size-7" aria-hidden="true" />
              )}
            </button>

            <div className="relative flex items-center justify-center" data-tour="record-button">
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
                  {evaluation.verdict === "great" ? "Great" : evaluation.verdict === "close" ? "Close" : "Try again"}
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
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <Volume2 className="size-3.5" aria-hidden="true" />
                  {playingUserAudio ? "Stop my recording" : "Play my recording"}
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Speed selector & hands-free toggles */}
          <div data-tour="playback-controls" className="mt-6 flex flex-col items-center">
            <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Playback speed">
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
          </div>

          <p className="mt-5 text-sm text-muted-foreground">
            {supported
              ? "Listen carefully, then tap the mic and repeat out loud."
              : "Audio isn't supported in this browser. Try Chrome, Edge, or Safari."}
          </p>
        </div>

        {/* Actions */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button variant="secondary" size="lg" onClick={resetPractice} className="gap-2">
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset Practice
          </Button>
          <Button size="lg" onClick={nextItem} className="gap-2">
            Next Item
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </section>
    </main>
  )
}
