import { useEffect, useRef, useState } from "react"
import { Check, Loader2, RotateCcw, X } from "lucide-react"
import { retryWhisperModel, useWhisperModelStatus } from "@/lib/use-speech-recognition"
import { useI18n } from "@/lib/i18n"

export type WhisperPreloadBarProps = {
  /** Whether to show the small floating status pill below the top hairline bar. */
  showLabel?: boolean
}

export function WhisperPreloadBar({ showLabel = true }: WhisperPreloadBarProps) {
  const { messages } = useI18n()
  const { status, progress } = useWhisperModelStatus()
  const sawLoadingRef = useRef(status === "loading")
  const [showReadyFlash, setShowReadyFlash] = useState(false)
  const [dismissedError, setDismissedError] = useState(false)

  useEffect(() => {
    if (status === "loading") {
      sawLoadingRef.current = true
      setDismissedError(false)
      setShowReadyFlash(false)
      return
    }

    if (status === "ready" && sawLoadingRef.current) {
      sawLoadingRef.current = false
      setShowReadyFlash(true)
      const timer = window.setTimeout(() => {
        setShowReadyFlash(false)
      }, 1600)
      return () => window.clearTimeout(timer)
    }
  }, [status])

  const visible =
    status === "loading" ||
    showReadyFlash ||
    (status === "error" && !dismissedError)

  if (!visible) return null

  const barWidth =
    status === "ready" || showReadyFlash
      ? 100
      : status === "error"
        ? 100
        : Math.max(5, progress)

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="whisper-preload-bar"
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex flex-col items-center"
    >
      {/* 2px top-edge hairline progress bar */}
      <div className="h-0.5 w-full overflow-hidden bg-border/50">
        <div
          className={
            status === "error"
              ? "h-full bg-destructive/70 transition-[width] duration-300 ease-out"
              : "h-full bg-primary transition-[width] duration-300 ease-out"
          }
          style={{ width: `${barWidth}%` }}
        />
      </div>

      {/* Subtle floating status pill */}
      {showLabel ? (
        <div className="mt-2 px-4">
          {status === "loading" ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/90 px-3 py-1 text-[0.7rem] text-muted-foreground shadow-xs backdrop-blur-xs animate-in fade-in slide-in-from-top-1 duration-200">
              <Loader2 className="size-3 shrink-0 animate-spin text-primary" aria-hidden="true" />
              <span>{messages.whisper.preparing}</span>
              <span className="font-mono font-medium text-foreground">{progress}%</span>
            </div>
          ) : showReadyFlash ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/90 px-3 py-1 text-[0.7rem] text-foreground shadow-xs backdrop-blur-xs animate-in fade-in duration-150">
              <Check className="size-3 shrink-0 text-emerald-500" aria-hidden="true" />
              <span>{messages.whisper.ready}</span>
            </div>
          ) : status === "error" ? (
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-destructive/30 bg-card/95 px-3 py-1 text-[0.7rem] text-muted-foreground shadow-xs backdrop-blur-xs">
              <span>{messages.whisper.offline}</span>
              <button
                type="button"
                onClick={() => retryWhisperModel()}
                className="inline-flex items-center gap-1 font-medium text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <RotateCcw className="size-2.5" aria-hidden="true" />
                {messages.whisper.retry}
              </button>
              <button
                type="button"
                onClick={() => setDismissedError(true)}
                aria-label={messages.whisper.dismissAria}
                className="rounded-full p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
