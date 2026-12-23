import { useCallback, useEffect, useId, useRef, useState } from "react"
import { Check, ChevronDown } from "lucide-react"
import { SUPPORTED_LOCALES, useI18n, type FlagCode, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

function AuFlag({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 20"
      aria-hidden="true"
      className={cn("h-3 w-4 shrink-0 rounded-[2px] ring-1 ring-inset ring-white/15", className)}
    >
      {/* Navy field */}
      <rect width="28" height="20" fill="#00247D" />

      {/* Canton: Union Jack */}
      <g>
        <path d="M0 0 L14 10 M14 0 L0 10" stroke="#FFFFFF" strokeWidth="2.4" />
        <path d="M0 0 L14 10 M14 0 L0 10" stroke="#CF142B" strokeWidth="1.1" />
        <path d="M7 0 V10 M0 5 H14" stroke="#FFFFFF" strokeWidth="3.6" />
        <path d="M7 0 V10 M0 5 H14" stroke="#CF142B" strokeWidth="2" />
      </g>

      {/* Commonwealth Star */}
      <circle cx="7" cy="15" r="2" fill="#FFFFFF" />

      {/* Southern Cross stars */}
      <circle cx="21" cy="4.2" r="1.2" fill="#FFFFFF" />
      <circle cx="24.2" cy="8.8" r="1.15" fill="#FFFFFF" />
      <circle cx="18" cy="10" r="1.1" fill="#FFFFFF" />
      <circle cx="21" cy="15.8" r="1.25" fill="#FFFFFF" />
      <circle cx="23.2" cy="12.2" r="0.7" fill="#FFFFFF" />
    </svg>
  )
}

function BrFlag({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 20"
      aria-hidden="true"
      className={cn("h-3 w-4 shrink-0 rounded-[2px] ring-1 ring-inset ring-black/15", className)}
    >
      {/* Green field */}
      <rect width="28" height="20" fill="#009B3A" />
      {/* Yellow diamond */}
      <polygon points="14,2.2 25.4,10 14,17.8 2.6,10" fill="#FEDF00" />
      {/* Blue globe */}
      <circle cx="14" cy="10" r="4.6" fill="#002776" />
      {/* White banner curve */}
      <path
        d="M9.6 8.9 C12.4 8.2, 15.6 8.6, 18.4 10.6"
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}

function FlagIcon({ code, className }: { code: FlagCode; className?: string }) {
  if (code === "br") return <BrFlag className={className} />
  return <AuFlag className={className} />
}

export type LanguagePickerProps = {
  className?: string
  align?: "left" | "right"
}

export function LanguagePicker({ className, align = "right" }: LanguagePickerProps) {
  const { locale, setLocale, messages, t } = useI18n()
  const [open, setOpen] = useState(false)
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({})

  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const listboxId = useId()

  const activeOption =
    SUPPORTED_LOCALES.find((opt) => opt.code === locale) ?? SUPPORTED_LOCALES[0]

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const viewportW = window.innerWidth
    const viewportH = window.innerHeight
    const margin = 12
    const width = 188

    let left = align === "right" ? rect.right - width : rect.left
    left = Math.max(margin, Math.min(left, viewportW - width - margin))

    const estimatedH = 104
    const spaceBelow = viewportH - rect.bottom - margin
    const openAbove = spaceBelow < estimatedH && rect.top > spaceBelow

    if (openAbove) {
      setPopoverStyle({
        position: "fixed",
        width,
        left,
        bottom: Math.max(margin, viewportH - rect.top + 6),
      })
    } else {
      setPopoverStyle({
        position: "fixed",
        width,
        left,
        top: rect.bottom + 6,
      })
    }
  }, [align])

  useEffect(() => {
    if (!open) return
    updatePosition()

    const activeIdx = Math.max(
      0,
      SUPPORTED_LOCALES.findIndex((opt) => opt.code === locale),
    )
    const rafId = window.requestAnimationFrame(() => {
      optionRefs.current[activeIdx]?.focus()
    })

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (triggerRef.current?.contains(target) || listRef.current?.contains(target)) return
      setOpen(false)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault()
        const count = SUPPORTED_LOCALES.length
        const currentIdx = optionRefs.current.findIndex((el) => el === document.activeElement)
        const dir = event.key === "ArrowDown" ? 1 : -1
        const nextIdx =
          currentIdx === -1 ? 0 : (currentIdx + dir + count) % count
        optionRefs.current[nextIdx]?.focus()
      }
    }

    window.addEventListener("mousedown", handlePointerDown)
    window.addEventListener("touchstart", handlePointerDown)
    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("resize", updatePosition)
    window.addEventListener("scroll", updatePosition, true)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener("mousedown", handlePointerDown)
      window.removeEventListener("touchstart", handlePointerDown)
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("resize", updatePosition)
      window.removeEventListener("scroll", updatePosition, true)
    }
  }, [locale, open, updatePosition])

  const handleSelect = (next: Locale) => {
    setLocale(next)
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <div className={cn("relative inline-flex", className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={t(messages.common.languageAria, { label: activeOption.label })}
        className={cn(
          "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card/80 px-2.5 text-xs font-medium text-muted-foreground shadow-xs transition-colors",
          "hover:border-primary/40 hover:bg-accent hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          open && "border-primary/50 bg-accent text-foreground",
        )}
      >
        <FlagIcon code={activeOption.flag} />
        <span className="leading-none">{activeOption.shortLabel}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn("size-3 opacity-70 transition-transform duration-150", open && "rotate-180")}
        />
      </button>

      {open ? (
        <div
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label={messages.common.selectLanguage}
          style={popoverStyle}
          className="z-[60] rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg animate-in fade-in zoom-in-95 duration-150"
        >
          {SUPPORTED_LOCALES.map((option, idx) => {
            const selected = option.code === locale
            return (
              <button
                key={option.code}
                ref={(el) => {
                  optionRefs.current[idx] = el
                }}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => handleSelect(option.code)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                  selected
                    ? "bg-primary/12 font-semibold text-foreground"
                    : "text-foreground/90 hover:bg-accent hover:text-foreground",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <FlagIcon code={option.flag} />
                  <span className="truncate">{option.label}</span>
                </span>
                {selected ? (
                  <Check className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                ) : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
