import { useCallback, useEffect, useId, useRef, useState, type TouchEvent } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Flame,
  Mic,
  Repeat,
  ShieldCheck,
  Sparkles,
  Star,
  Volume2,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  markWelcomeIntroSeen,
  WELCOME_INTRO_CARDS,
  type WelcomeIntroCardId,
} from "@/lib/welcome-intro"
import { cn } from "@/lib/utils"

export type WelcomeIntroProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onStartTour: () => void
}

const SWIPE_THRESHOLD_PX = 45

function CardVisual({ id }: { id: WelcomeIntroCardId }) {
  switch (id) {
    case "pronunciation":
      return (
        <div className="flex w-full items-center justify-center gap-3">
          <div className="flex flex-1 flex-col items-center rounded-xl border border-primary/40 bg-card px-3 py-3 shadow-xs">
            <span className="font-mono text-2xl font-bold leading-none text-primary">/iː/</span>
            <span className="mt-1.5 text-xs font-medium text-foreground">sheep</span>
            <span className="mt-1 text-[0.65rem] text-muted-foreground">long vowel</span>
          </div>

          <div
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-xs font-semibold text-muted-foreground"
          >
            vs
          </div>

          <div className="flex flex-1 flex-col items-center rounded-xl border border-border bg-card px-3 py-3 shadow-xs">
            <span className="font-mono text-2xl font-bold leading-none text-foreground">/ɪ/</span>
            <span className="mt-1.5 text-xs font-medium text-foreground">ship</span>
            <span className="mt-1 text-[0.65rem] text-muted-foreground">short vowel</span>
          </div>
        </div>
      )

    case "muscle-memory":
      return (
        <div className="flex w-full flex-col items-center gap-3.5">
          <div className="flex w-full items-center justify-center gap-2">
            <div className="flex flex-1 flex-col items-center gap-1.5 rounded-xl border border-border bg-card px-2 py-2.5">
              <Volume2 className="size-4 text-primary" aria-hidden="true" />
              <span className="text-[0.7rem] font-medium text-foreground">Listen</span>
            </div>
            <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="flex flex-1 flex-col items-center gap-1.5 rounded-xl border border-primary/50 bg-primary/10 px-2 py-2.5">
              <Repeat className="size-4 text-primary" aria-hidden="true" />
              <span className="text-[0.7rem] font-semibold text-foreground">Repeat</span>
            </div>
            <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="flex flex-1 flex-col items-center gap-1.5 rounded-xl border border-border bg-card px-2 py-2.5">
              <Check className="size-4 text-emerald-500" aria-hidden="true" />
              <span className="text-[0.7rem] font-medium text-foreground">Lock in</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((bar) => (
              <span
                key={bar}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  bar <= 3 ? "w-6 bg-primary" : bar === 4 ? "w-4 bg-primary/60" : "w-3 bg-muted-foreground/30",
                )}
              />
            ))}
          </div>
        </div>
      )

    case "confidence":
      return (
        <div className="flex w-full flex-col gap-3">
          <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card/60 px-3 py-2">
            <span className="w-14 shrink-0 text-[0.65rem] font-medium text-muted-foreground">Before</span>
            <div className="flex flex-1 items-center gap-1.5" aria-hidden="true">
              <span className="h-2 w-6 rounded-full bg-muted-foreground/30" />
              <span className="h-2 w-2 rounded-full bg-muted-foreground/20" />
              <span className="h-2 w-4 rounded-full bg-muted-foreground/30" />
              <span className="h-2 w-2 rounded-full bg-muted-foreground/20" />
              <span className="h-2 w-8 rounded-full bg-muted-foreground/30" />
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-primary/40 bg-card px-3 py-2 shadow-xs">
            <span className="w-14 shrink-0 text-[0.65rem] font-semibold text-primary">With habit</span>
            <svg
              viewBox="0 0 180 24"
              className="h-6 flex-1 text-primary"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 12 C 18 2, 34 22, 50 12 C 66 2, 82 22, 98 12 C 114 2, 130 22, 146 12 C 158 5, 168 15, 178 12"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 text-[0.65rem] font-medium text-secondary-foreground">
              <Sparkles className="size-3 text-primary" aria-hidden="true" />
              Smooth, natural flow
            </span>
          </div>
        </div>
      )

    case "ai-feedback":
      return (
        <div className="flex w-full flex-col gap-2">
          <div className="w-full rounded-xl border border-border bg-card p-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className="size-3.5 fill-amber-400 text-amber-400"
                    aria-hidden="true"
                  />
                ))}
                <span className="ml-1.5 text-xs font-semibold text-foreground">94%</span>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.65rem] font-medium text-emerald-600 dark:text-emerald-400">
                Great
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[0.7rem] text-muted-foreground">
              <span>
                Heard: <span className="font-medium text-foreground">“sheep”</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 font-mono text-[0.65rem] text-secondary-foreground">
                <Mic className="size-2.5" aria-hidden="true" />
                /iː/
              </span>
            </div>
          </div>

          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 text-[0.65rem] font-medium text-secondary-foreground">
              <ShieldCheck className="size-3 text-primary" aria-hidden="true" />
              100% private · on-device
            </span>
          </div>
        </div>
      )

    case "daily-habit":
      return (
        <div className="flex w-full flex-col gap-2">
          <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-foreground">/θ/</span>
              <span className="text-xs text-muted-foreground">think</span>
            </div>
            <div className="flex items-center gap-1.5 text-[0.7rem]">
              <span className="text-muted-foreground">62%</span>
              <ArrowRight className="size-3 text-primary" aria-hidden="true" />
              <span className="font-semibold text-foreground">92%</span>
              <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden="true" />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-foreground">/iː/</span>
              <span className="text-xs text-muted-foreground">see</span>
            </div>
            <div className="flex items-center gap-1.5 text-[0.7rem]">
              <span className="font-semibold text-foreground">96%</span>
              <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden="true" />
            </div>
          </div>

          <div className="flex justify-center pt-0.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-[0.65rem] font-semibold text-primary">
              <Flame className="size-3" aria-hidden="true" />
              5 min / day
            </span>
          </div>
        </div>
      )
  }
}

export function WelcomeIntro({ open, onOpenChange, onStartTour }: WelcomeIntroProps) {
  const [cardIndex, setCardIndex] = useState(0)
  const [prevOpen, setPrevOpen] = useState(open)

  const titleId = useId()
  const descId = useId()
  const touchStartXRef = useRef<number | null>(null)
  const onOpenChangeRef = useRef(onOpenChange)
  const onStartTourRef = useRef(onStartTour)

  onOpenChangeRef.current = onOpenChange
  onStartTourRef.current = onStartTour

  // Reset synchronously when `open` transitions to true.
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setCardIndex(0)
    }
  }

  const totalCards = WELCOME_INTRO_CARDS.length
  const card = WELCOME_INTRO_CARDS[cardIndex] ?? WELCOME_INTRO_CARDS[0]
  const isFirst = cardIndex === 0
  const isLast = cardIndex === totalCards - 1

  const dismissIntro = useCallback(() => {
    markWelcomeIntroSeen()
    onOpenChangeRef.current(false)
  }, [])

  const handleStartTourFromIntro = useCallback(() => {
    markWelcomeIntroSeen()
    onOpenChangeRef.current(false)
    onStartTourRef.current()
  }, [])

  const handleNext = useCallback(() => {
    setCardIndex((prev) => Math.min(prev + 1, totalCards - 1))
  }, [totalCards])

  const handleBack = useCallback(() => {
    setCardIndex((prev) => Math.max(prev - 1, 0))
  }, [])

  // Lock body scroll while the overlay is open.
  useEffect(() => {
    if (!open || typeof document === "undefined") return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  // Keyboard navigation while open.
  useEffect(() => {
    if (!open || typeof window === "undefined") return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        dismissIntro()
      } else if (event.key === "ArrowRight") {
        if (cardIndex < totalCards - 1) {
          event.preventDefault()
          handleNext()
        }
      } else if (event.key === "ArrowLeft") {
        if (cardIndex > 0) {
          event.preventDefault()
          handleBack()
        }
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [cardIndex, dismissIntro, handleBack, handleNext, open, totalCards])

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.changedTouches[0]?.clientX ?? null
  }

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current
    touchStartXRef.current = null
    if (startX === null) return
    const endX = event.changedTouches[0]?.clientX
    if (typeof endX !== "number") return
    const deltaX = endX - startX
    if (deltaX < -SWIPE_THRESHOLD_PX && cardIndex < totalCards - 1) {
      handleNext()
    } else if (deltaX > SWIPE_THRESHOLD_PX && cardIndex > 0) {
      handleBack()
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={dismissIntro}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="w-[min(28rem,calc(100vw-2rem))] max-h-[90svh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Top bar: counter + Skip */}
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
            {cardIndex + 1} / {totalCards}
          </span>
          <button
            type="button"
            onClick={dismissIntro}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            Skip
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Animated card body */}
        <div
          key={card.id}
          className="mt-5 animate-in fade-in slide-in-from-bottom-1 duration-200"
        >
          {/* Tailored micro-visual stage */}
          <div className="flex h-40 w-full items-center justify-center rounded-xl border border-border bg-background/70 p-4">
            <CardVisual id={card.id} />
          </div>

          {/* Copy block */}
          <div className="mt-5 text-center">
            <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wide text-primary">
              {card.eyebrow}
            </span>
            <h2
              id={titleId}
              className="mt-2.5 text-balance text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              {card.title}
            </h2>
            <p
              id={descId}
              className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground"
            >
              {card.description}
            </p>
            <p className="mt-3 text-xs font-medium text-foreground/80">{card.highlight}</p>
          </div>
        </div>

        {/* Clickable progress dots */}
        <div
          className="mt-6 flex items-center justify-center gap-2"
          aria-label="Introduction progress"
        >
          {WELCOME_INTRO_CARDS.map((item, idx) => {
            const active = idx === cardIndex
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCardIndex(idx)}
                aria-label={`Go to card ${idx + 1} of ${totalCards}`}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                  active
                    ? "w-6 bg-primary"
                    : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50",
                )}
              />
            )
          })}
        </div>

        {/* Footer actions */}
        {isLast ? (
          <div className="mt-6 flex flex-col gap-2.5">
            <Button
              type="button"
              size="lg"
              onClick={handleStartTourFromIntro}
              className="w-full gap-2"
            >
              <Compass className="size-4" aria-hidden="true" />
              Show me around
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={dismissIntro}
              className="w-full gap-2"
            >
              Start practicing
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <button
              type="button"
              onClick={handleBack}
              className="mx-auto mt-1 inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back
            </button>
          </div>
        ) : (
          <div className="mt-6 flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleBack}
              disabled={isFirst}
              className={cn("gap-1", isFirst && "invisible")}
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back
            </Button>
            <Button type="button" size="default" onClick={handleNext} className="gap-1.5 px-5">
              Next
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export function IntroTriggerButton({
  onClick,
  className,
}: {
  onClick: () => void
  className?: string
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      className={cn(
        "rounded-full border-border bg-card/80 px-3 text-xs font-medium text-muted-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
      <span>Intro</span>
    </Button>
  )
}
