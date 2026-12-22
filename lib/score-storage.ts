const STORAGE_KEY = "pronunciapp:scores:v1"

export type ItemScore = {
  bestScore: number
  lastScore: number
  attempts: number
}

export type SymbolScores = {
  bestScore: number
  lastScore: number
  attempts: number
  items: Record<string, ItemScore>
}

export type ScoreStore = Record<string, SymbolScores>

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

export function scoreToStarsCount(score: number): 1 | 2 | 3 | 4 | 5 {
  if (score >= 90) return 5
  if (score >= 75) return 4
  if (score >= 55) return 3
  if (score >= 35) return 2
  return 1
}
