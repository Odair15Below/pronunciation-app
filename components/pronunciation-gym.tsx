import { useMemo, useState } from "react"
import { Pause, Play, RotateCcw, ArrowRight, Tag, ArrowLeft, ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useSpeech } from "@/lib/use-speech"
import { families } from "@/lib/pronunciation-data"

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
  const { speak, stop, speaking, supported } = useSpeech()

  const phoneme = family.symbols[symbolIndex]
  const item = phoneme.items[itemIndex]
  const total = phoneme.items.length
  const progress = useMemo(() => ((itemIndex + 1) / total) * 100, [itemIndex, total])

  const handlePlay = () => {
    if (speaking) {
      stop()
    } else {
      speak(item.text, speed)
    }
  }

  const selectSymbol = (index: number) => {
    stop()
    setSymbolIndex(index)
    setItemIndex(0)
  }

  const nextItem = () => {
    const nextIndex = (itemIndex + 1) % total
    setItemIndex(nextIndex)
    if (autoPlay && supported) {
      speak(phoneme.items[nextIndex].text, speed)
    } else {
      stop()
    }
  }

  const resetPractice = () => {
    stop()
    setItemIndex(0)
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col items-center px-4 py-10 sm:py-14">
      <header className="w-full">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-1.5 rounded text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          All sounds
        </button>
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
              </button>
            )
          })}
        </div>
      </section>

      {/* Progress */}
      <section className="mt-8 w-full" aria-label="Practice progress">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          Practiced <span className="font-medium text-foreground">{itemIndex + 1}</span> of {total} items
        </p>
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

          {/* Play button */}
          <button
            type="button"
            onClick={handlePlay}
            disabled={!supported}
            aria-label={speaking ? "Stop audio" : "Play audio"}
            className={cn(
              "mt-8 flex size-16 items-center justify-center rounded-full text-primary-foreground transition-transform",
              "bg-primary hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            {speaking ? (
              <Pause className="size-7" aria-hidden="true" />
            ) : (
              <Play className="ml-1 size-7" aria-hidden="true" />
            )}
          </button>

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

          <label className="mt-5 flex cursor-pointer items-center justify-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={autoPlay}
              onChange={(e) => setAutoPlay(e.target.checked)}
              className="size-4 accent-primary"
            />
            Auto play
          </label>

          <p className="mt-5 text-sm text-muted-foreground">
            {supported
              ? "Listen carefully, then repeat it out loud."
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
