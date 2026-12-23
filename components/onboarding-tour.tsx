import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Check, Compass, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { markTourCompleted, TOUR_STEPS, type TourScreen } from "@/lib/onboarding-tour"
import { useI18n } from "@/lib/i18n"
import type { TourStepId } from "@/lib/i18n/types"
import { cn } from "@/lib/utils"

export type OnboardingTourProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeScreen: TourScreen
  onEnsureHomeSoundsTab: () => void
  onEnsureSampleGymSound: () => void
  onRestoreAfterTour?: () => void
}

type Rect = {
  top: number
  left: number
  width: number
  height: number
}

type Viewport = {
  width: number
  height: number
}

const SPOTLIGHT_PADDING = 10
const SPOTLIGHT_RADIUS = 14
const VIEWPORT_MARGIN = 16
const POPOVER_GAP = 14
const TARGET_POLL_TIMEOUT_MS = 650

function readViewport(): Viewport {
  if (typeof window === "undefined") {
    return { width: 1024, height: 768 }
  }
  return {
    width: window.innerWidth,
    height: window.innerHeight,
  }
}

function rectsNearlyEqual(a: Rect | null, b: Rect | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return (
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  )
}

export function OnboardingTour({
  open,
  onOpenChange,
  activeScreen,
  onEnsureHomeSoundsTab,
  onEnsureSampleGymSound,
  onRestoreAfterTour,
}: OnboardingTourProps) {
  const { messages, t } = useI18n()
  const [stepIndex, setStepIndex] = useState(0)
  const [prevOpen, setPrevOpen] = useState(open)
  const [targetRect, setTargetRect] = useState<Rect | null>(null)
  const [viewport, setViewport] = useState<Viewport>(readViewport)
  const [popoverSize, setPopoverSize] = useState<{ width: number; height: number }>({
    width: 352,
    height: 248,
  })

  const maskId = useId()
  const titleId = useId()
  const descId = useId()

  const dialogRef = useRef<HTMLDivElement | null>(null)
  const ensureHomeRef = useRef(onEnsureHomeSoundsTab)
  const ensureGymRef = useRef(onEnsureSampleGymSound)
  const onOpenChangeRef = useRef(onOpenChange)
  const onRestoreRef = useRef(onRestoreAfterTour)

  ensureHomeRef.current = onEnsureHomeSoundsTab
  ensureGymRef.current = onEnsureSampleGymSound
  onOpenChangeRef.current = onOpenChange
  onRestoreRef.current = onRestoreAfterTour

  // Reset step synchronously during render when `open` transitions to true
  // so effects never fire with a stale step index from a prior session.
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setStepIndex(0)
      setTargetRect(null)
    }
  }

  const totalSteps = TOUR_STEPS.length
  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0]
  const isFirstStep = stepIndex === 0
  const isLastStep = stepIndex === totalSteps - 1

  const closeTour = useCallback(() => {
    markTourCompleted()
    onOpenChangeRef.current(false)
    onRestoreRef.current?.()
  }, [])

  const handleNext = useCallback(() => {
    if (stepIndex >= totalSteps - 1) {
      closeTour()
    } else {
      setTargetRect(null)
      setStepIndex((prev) => Math.min(prev + 1, totalSteps - 1))
    }
  }, [closeTour, stepIndex, totalSteps])

  const handleBack = useCallback(() => {
    setTargetRect(null)
    setStepIndex((prev) => Math.max(prev - 1, 0))
  }, [])

  // Ensure the appropriate screen/tab is mounted whenever the tour opens or step changes.
  useEffect(() => {
    if (!open || !step) return
    if (step.screen === "home") {
      ensureHomeRef.current()
    } else {
      ensureGymRef.current()
    }
  }, [open, stepIndex, step])

  // Track viewport size while open.
  useEffect(() => {
    if (!open) return
    const handleResize = () => setViewport(readViewport())
    handleResize()
    window.addEventListener("resize", handleResize, { passive: true })
    return () => window.removeEventListener("resize", handleResize)
  }, [open])

  // Measure the popover card so clamping stays strictly inside viewport margins.
  useLayoutEffect(() => {
    if (!open) return
    const node = dialogRef.current
    if (!node) return

    const measure = () => {
      const rect = node.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        setPopoverSize((prev) =>
          Math.abs(prev.width - rect.width) < 0.5 && Math.abs(prev.height - rect.height) < 0.5
            ? prev
            : { width: rect.width, height: rect.height },
        )
      }
    }

    measure()

    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [open, stepIndex])

  // Focus the dialog when the tour opens for immediate keyboard accessibility.
  useEffect(() => {
    if (!open) return
    dialogRef.current?.focus({ preventScroll: true })
  }, [open])

  // Locate target element (polling up to ~650ms via rAF across screen transitions),
  // scroll it cleanly into view, and continuously track its bounding rect.
  useEffect(() => {
    if (!open || !step) return

    let cancelled = false
    let pollRafId = 0
    let resizeObserver: ResizeObserver | null = null
    let trackedElement: Element | null = null
    let removeListeners: (() => void) | null = null

    const selector = `[data-tour="${step.target}"]`

    const updateRect = () => {
      if (cancelled || !trackedElement) return
      const r = trackedElement.getBoundingClientRect()
      if (r.width === 0 && r.height === 0) {
        setTargetRect(null)
        return
      }
      const next: Rect = {
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      }
      setTargetRect((prev) => (rectsNearlyEqual(prev, next) ? prev : next))
    }

    const attachToElement = (el: Element) => {
      trackedElement = el

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

      el.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
        inline: "nearest",
      })

      updateRect()

      const handleReposition = () => {
        setViewport(readViewport())
        updateRect()
      }

      window.addEventListener("resize", handleReposition, { passive: true })
      window.addEventListener("scroll", handleReposition, { capture: true, passive: true })

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(updateRect)
        resizeObserver.observe(el)
      }

      // Follow smooth scroll animation smoothly even on browsers with coarse scroll events.
      const settleStart = performance.now()
      let settleRaf = 0
      const settleTick = (now: number) => {
        if (cancelled) return
        updateRect()
        if (now - settleStart < 420) {
          settleRaf = window.requestAnimationFrame(settleTick)
        }
      }
      settleRaf = window.requestAnimationFrame(settleTick)

      removeListeners = () => {
        window.cancelAnimationFrame(settleRaf)
        window.removeEventListener("resize", handleReposition)
        window.removeEventListener("scroll", handleReposition, true)
        resizeObserver?.disconnect()
        resizeObserver = null
      }
    }

    // Wait for the matching screen before locking onto a target.
    if (activeScreen !== step.screen) {
      setTargetRect(null)
      return
    }

    const startTime = performance.now()

    const findTarget = (now: number) => {
      if (cancelled) return
      const el = document.querySelector(selector)
      if (el) {
        const rect = el.getBoundingClientRect()
        if (rect.width > 0 || rect.height > 0) {
          attachToElement(el)
          return
        }
      }

      if (now - startTime < TARGET_POLL_TIMEOUT_MS) {
        pollRafId = window.requestAnimationFrame(findTarget)
      } else {
        setTargetRect(null)
      }
    }

    pollRafId = window.requestAnimationFrame(findTarget)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(pollRafId)
      removeListeners?.()
    }
  }, [open, step, activeScreen])

  // Keyboard shortcuts: Escape skips/closes, ArrowRight advances/finishes, ArrowLeft goes back.
  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return

      if (event.key === "Escape") {
        event.preventDefault()
        closeTour()
      } else if (event.key === "ArrowRight") {
        event.preventDefault()
        handleNext()
      } else if (event.key === "ArrowLeft") {
        if (!isFirstStep) {
          event.preventDefault()
          handleBack()
        }
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, closeTour, handleNext, handleBack, isFirstStep])

  if (!open || !step) return null

  const spotlight: Rect | null = targetRect
    ? {
        top: targetRect.top - SPOTLIGHT_PADDING,
        left: targetRect.left - SPOTLIGHT_PADDING,
        width: targetRect.width + SPOTLIGHT_PADDING * 2,
        height: targetRect.height + SPOTLIGHT_PADDING * 2,
      }
    : null

  // Compute clamped popover coordinates.
  const cardWidth = Math.min(popoverSize.width, Math.max(240, viewport.width - VIEWPORT_MARGIN * 2))
  const cardHeight = Math.min(popoverSize.height, Math.max(160, viewport.height - VIEWPORT_MARGIN * 2))
  const maxLeft = Math.max(VIEWPORT_MARGIN, viewport.width - cardWidth - VIEWPORT_MARGIN)
  const maxTop = Math.max(VIEWPORT_MARGIN, viewport.height - cardHeight - VIEWPORT_MARGIN)

  let popoverTop: number
  let popoverLeft: number

  if (!spotlight) {
    popoverTop = Math.min(maxTop, Math.max(VIEWPORT_MARGIN, (viewport.height - cardHeight) / 2))
    popoverLeft = Math.min(maxLeft, Math.max(VIEWPORT_MARGIN, (viewport.width - cardWidth) / 2))
  } else {
    const visibleSpotTop = Math.max(0, spotlight.top)
    const visibleSpotBottom = Math.min(viewport.height, spotlight.top + spotlight.height)
    const spaceBelow = viewport.height - visibleSpotBottom - VIEWPORT_MARGIN
    const spaceAbove = visibleSpotTop - VIEWPORT_MARGIN

    const placeBelow =
      spaceBelow >= cardHeight + POPOVER_GAP
        ? true
        : spaceAbove >= cardHeight + POPOVER_GAP
          ? false
          : spaceBelow >= spaceAbove

    const desiredTop = placeBelow
      ? spotlight.top + spotlight.height + POPOVER_GAP
      : spotlight.top - POPOVER_GAP - cardHeight

    const desiredLeft = spotlight.left + spotlight.width / 2 - cardWidth / 2

    popoverTop = Math.min(maxTop, Math.max(VIEWPORT_MARGIN, desiredTop))
    popoverLeft = Math.min(maxLeft, Math.max(VIEWPORT_MARGIN, desiredLeft))
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* SVG Dimming Backdrop with Rounded Spotlight Cutout */}
      <svg
        aria-hidden="true"
        className="pointer-events-auto fixed inset-0 h-full w-full"
        width={viewport.width}
        height={viewport.height}
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {spotlight && (
              <rect
                x={spotlight.left}
                y={spotlight.top}
                width={spotlight.width}
                height={spotlight.height}
                rx={SPOTLIGHT_RADIUS}
                ry={SPOTLIGHT_RADIUS}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(0, 0, 0, 0.62)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Spotlight Highlight Ring */}
      {spotlight && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-[14px] border-2 border-primary shadow-[0_0_0_4px_color-mix(in_oklch,var(--primary)_22%,transparent),0_0_24px_color-mix(in_oklch,var(--primary)_32%,transparent)] transition-[top,left,width,height] duration-200 ease-out"
          style={{
            top: spotlight.top,
            left: spotlight.left,
            width: spotlight.width,
            height: spotlight.height,
          }}
        />
      )}

      {/* Responsive Tour Dialog Card */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="fixed max-h-[calc(100svh-2rem)] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-border bg-popover p-5 text-popover-foreground shadow-2xl outline-none transition-[top,left] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        style={{
          top: popoverTop,
          left: popoverLeft,
        }}
      >
        {/* Header: Step badge & Close button */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-primary/12 px-2.5 py-0.5 font-mono text-xs font-medium text-primary">
            {t(messages.tour.stepOf, { current: stepIndex + 1, total: totalSteps })}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={closeTour}
            aria-label={messages.tour.skipAndCloseAria}
            className="rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>

        {/* Step Content */}
        <div className="mt-3" aria-live="polite">
          <h2 id={titleId} className="text-base font-semibold tracking-tight text-foreground">
            {messages.tour.steps[step.id as TourStepId]?.title ?? step.title}
          </h2>
          <p id={descId} className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {messages.tour.steps[step.id as TourStepId]?.description ?? step.description}
          </p>
        </div>

        {/* Progress Dots */}
        <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
          {TOUR_STEPS.map((tourStep, idx) => {
            const isCurrent = idx === stepIndex
            const isVisited = idx < stepIndex
            return (
              <span
                key={tourStep.id}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-200",
                  isCurrent
                    ? "w-5 bg-primary"
                    : isVisited
                      ? "w-1.5 bg-primary/45"
                      : "w-1.5 bg-muted-foreground/25",
                )}
              />
            )
          })}
        </div>

        {/* Footer Actions */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={closeTour}
            className="text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {messages.tour.skip}
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleBack}
              disabled={isFirstStep}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              {messages.tour.back}
            </Button>

            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={handleNext}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {isLastStep ? (
                <>
                  {messages.tour.finish}
                  <Check className="size-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  {messages.tour.next}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function TourTriggerButton({
  onClick,
  className,
}: {
  onClick: () => void
  className?: string
}) {
  const { messages } = useI18n()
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
      <Compass className="size-3.5 text-primary" aria-hidden="true" />
      <span>{messages.header.takeATour}</span>
    </Button>
  )
}
