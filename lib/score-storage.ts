const STORAGE_KEY = "pronunciapp:scores:v1"
const LAST_SOUND_KEY = "pronunciapp:last-sound:v1"

export type ItemScore = {
  bestScore: number
  lastScore: number
  attempts: number
}

export type SymbolScores = {
  bestScore: number
  lastScore: number
  attempts: number
  updatedAt?: number
  items: Record<string, ItemScore>
}

export type ScoreStore = Record<string, SymbolScores>

export type LastVisitedSound = {
  familyId: string
  symbol: string
  updatedAt: number
}

export function loadScoreStore(): ScoreStore {
  if (typeof window === "undefined") return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as ScoreStore
  } catch {
    return {}
  }
}

export function recordItemScore(symbol: string, itemText: string, score: number): ScoreStore {
  const store = loadScoreStore()
  const existing = store[symbol] ?? {
    bestScore: 0,
    lastScore: 0,
    attempts: 0,
    items: {},
  }
  const prevItem = existing.items[itemText] ?? {
    bestScore: 0,
    lastScore: 0,
    attempts: 0,
  }

  const next: ScoreStore = {
    ...store,
    [symbol]: {
      bestScore: Math.max(existing.bestScore, score),
      lastScore: score,
      attempts: existing.attempts + 1,
      updatedAt: Date.now(),
      items: {
        ...existing.items,
        [itemText]: {
          bestScore: Math.max(prevItem.bestScore, score),
          lastScore: score,
          attempts: prevItem.attempts + 1,
        },
      },
    },
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota / privacy mode errors
  }

  return next
}

export function recordLastVisitedSound(familyId: string, symbol: string): void {
  if (typeof window === "undefined") return
  const payload: LastVisitedSound = { familyId, symbol, updatedAt: Date.now() }
  try {
    window.localStorage.setItem(LAST_SOUND_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadLastVisitedSound(): LastVisitedSound | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(LAST_SOUND_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LastVisitedSound>
    if (typeof parsed.familyId !== "string" || typeof parsed.symbol !== "string") return null
    return {
      familyId: parsed.familyId,
      symbol: parsed.symbol,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : 0,
    }
  } catch {
    return null
  }
}

export function scoreToStarsCount(score: number): 1 | 2 | 3 | 4 | 5 {
  if (score >= 90) return 5
  if (score >= 75) return 4
  if (score >= 55) return 3
  if (score >= 35) return 2
  return 1
}
