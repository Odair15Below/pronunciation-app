import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { en } from "@/lib/i18n/en"
import { ptBR } from "@/lib/i18n/pt-BR"
import type { BuiltInPlaylistId, FamilyId, Locale, TranslationDictionary } from "@/lib/i18n/types"

export { SUPPORTED_LOCALES, type Locale, type LocaleOption, type FlagCode, type TranslationDictionary } from "@/lib/i18n/types"

const LOCALE_STORAGE_KEY = "pronunciapp:locale:v1"

const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  en,
  "pt-BR": ptBR,
}

function isSupportedLocale(value: string | null | undefined): value is Locale {
  return value === "en" || value === "pt-BR"
}

function matchBrowserLocale(tag: string | undefined): Locale | null {
  if (!tag) return null
  const normalized = tag.trim().toLowerCase()
  if (normalized === "pt-br" || normalized.startsWith("pt")) return "pt-BR"
  if (normalized.startsWith("en")) return "en"
  return null
}

export function detectInitialLocale(): Locale {
  if (typeof window === "undefined") return "en"

  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    if (isSupportedLocale(saved)) return saved
  } catch {
    // Ignore storage quota / privacy mode errors
  }

  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ]

  for (const tag of candidates) {
    const matched = matchBrowserLocale(tag)
    if (matched) return matched
  }

  return "en"
}

export function persistLocale(locale: Locale): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function formatMessage(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key]
    return value === undefined ? match : String(value)
  })
}

export function getFamilyText(
  messages: TranslationDictionary,
  familyId: string,
  fallbackName?: string,
  fallbackDescription?: string,
): { name: string; description: string } {
  const entry = messages.families[familyId as FamilyId]
  if (entry) return entry
  return {
    name: fallbackName ?? familyId,
    description: fallbackDescription ?? "",
  }
}

export function getPlaylistText(
  messages: TranslationDictionary,
  playlist: { id: string; name: string; description: string; badge?: string; emptyHint?: string },
): { name: string; description: string; badge?: string; emptyHint?: string } {
  const entry = messages.playlists.items[playlist.id as BuiltInPlaylistId]
  if (!entry) {
    return {
      name: playlist.name,
      description: playlist.description,
      badge: playlist.badge,
      emptyHint: playlist.emptyHint,
    }
  }
  return {
    name: entry.name,
    description: entry.description,
    badge: entry.badge,
    emptyHint: playlist.emptyHint !== undefined ? entry.emptyHint : undefined,
  }
}

type I18nContextValue = {
  locale: Locale
  setLocale: (next: Locale) => void
  messages: TranslationDictionary
  t: (template: string, vars?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => detectInitialLocale())

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    persistLocale(next)
  }, [])

  const messages = DICTIONARIES[locale]

  useEffect(() => {
    if (typeof document === "undefined") return
    document.documentElement.lang = locale
    document.title = messages.meta.title
    const descMeta = document.querySelector('meta[name="description"]')
    if (descMeta) {
      descMeta.setAttribute("content", messages.meta.description)
    }
  }, [locale, messages.meta.description, messages.meta.title])

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      messages,
      t: formatMessage,
    }),
    [locale, messages, setLocale],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext)
  if (!ctx) {
    throw new Error("useI18n must be used within an I18nProvider")
  }
  return ctx
}
