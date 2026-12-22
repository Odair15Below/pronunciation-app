import { families, findSymbol, type PracticeItem } from "@/lib/pronunciation-data"
import type { ScoreStore } from "@/lib/score-storage"

const STORAGE_KEY = "pronunciapp:playlists:v1"
export const PLAYLISTS_CHANGED_EVENT = "pronunciapp:playlists-changed"

export type SoundRef = {
  familyId: string
  symbol: string
}

export type PlaylistKind = "smart" | "curated" | "custom"

export type Playlist = {
  id: string
  name: string
  description: string
  kind: PlaylistKind
  sounds: SoundRef[]
  badge?: string
  emptyHint?: string
}

export type CustomPlaylist = Playlist & {
  kind: "custom"
  createdAt: number
  updatedAt: number
}

export type WorkoutQueueItem = {
  id: string
  familyId: string
  familyName: string
  symbol: string
  keyword: string
  youtubeId: string
  item: PracticeItem
}

export const CURATED_PLAYLISTS: Playlist[] = [
  {
    id: "vowel-length-contrasts",
    name: "Vowel Length Contrasts",
    description: "Sharpen the ear and jaw between long held vowels and crisp short counterparts.",
    kind: "curated",
    badge: "Curated",
    sounds: [
      { familyId: "long-vowels", symbol: "iː" },
      { familyId: "short-vowels", symbol: "ɪ" },
      { familyId: "long-vowels", symbol: "uː" },
      { familyId: "short-vowels", symbol: "ʊ" },
      { familyId: "long-vowels", symbol: "ɑː" },
      { familyId: "short-vowels", symbol: "ʌ" },
    ],
  },
  {
    id: "th-rl-vw-challenges",
    name: "TH, R/L & V/W Challenges",
    description: "Target the most commonly confused English consonant placements in one focused set.",
    kind: "curated",
    badge: "Curated",
    sounds: [
      { familyId: "consonant-pairs", symbol: "θ" },
      { familyId: "consonant-pairs", symbol: "ð" },
      { familyId: "other-consonants", symbol: "r" },
      { familyId: "other-consonants", symbol: "l" },
      { familyId: "consonant-pairs", symbol: "v" },
      { familyId: "other-consonants", symbol: "w" },
    ],
  },
  {
    id: "sibilants-affricates",
    name: "Sibilants & Sh/Ch Contrasts",
    description: "Control airflow and voicing across crisp sibilants and explosive ch/j pairs.",
    kind: "curated",
    badge: "Curated",
    sounds: [
      { familyId: "consonant-pairs", symbol: "s" },
      { familyId: "consonant-pairs", symbol: "z" },
      { familyId: "consonant-pairs", symbol: "ʃ" },
      { familyId: "consonant-pairs", symbol: "ʒ" },
      { familyId: "consonant-pairs", symbol: "tʃ" },
      { familyId: "consonant-pairs", symbol: "dʒ" },
    ],
  },
  {
    id: "schwa-short-vowels",
    name: "Everyday Schwa & Short Vowels",
    description: "Master natural unstressed rhythm and core short vowels used in everyday speech.",
    kind: "curated",
    badge: "Curated",
    sounds: [
      { familyId: "short-vowels", symbol: "ə" },
      { familyId: "short-vowels", symbol: "æ" },
      { familyId: "short-vowels", symbol: "e" },
      { familyId: "short-vowels", symbol: "ɒ" },
    ],
  },
]

function dedupeSounds(sounds: SoundRef[]): SoundRef[] {
  const seen = new Set<string>()
  const result: SoundRef[] = []
  for (const s of sounds) {
    if (!s || typeof s.familyId !== "string" || typeof s.symbol !== "string") continue
    const key = `${s.familyId}::${s.symbol}`
    if (seen.has(key)) continue
    seen.add(key)
    result.push({ familyId: s.familyId, symbol: s.symbol })
  }
  return result
}

export function getSmartPlaylists(scoreStore: ScoreStore): Playlist[] {
  // 1. Needs Practice: sounds with attempts > 0 and bestScore < 85, sorted ascending by bestScore, capped at 6
  const lowScoring: Array<{ ref: SoundRef; bestScore: number }> = []
  const seenNeeds = new Set<string>()

  for (const family of families) {
    for (const s of family.symbols) {
      if (seenNeeds.has(s.symbol)) continue
      const entry = scoreStore[s.symbol]
      if (entry && entry.attempts > 0 && entry.bestScore < 85) {
        seenNeeds.add(s.symbol)
        lowScoring.push({
          ref: { familyId: family.id, symbol: s.symbol },
          bestScore: entry.bestScore,
        })
      }
    }
  }

  lowScoring.sort((a, b) => a.bestScore - b.bestScore)
  const needsPracticeSounds = lowScoring.slice(0, 6).map((x) => x.ref)

  const needsPracticePlaylist: Playlist = {
    id: "smart-needs-practice",
    name: "Needs Practice",
    description: "Automatically gathers sounds you've recorded below 85% so you can turn weak spots into strengths.",
    kind: "smart",
    badge: "Adaptive",
    sounds: needsPracticeSounds,
    ...(needsPracticeSounds.length === 0
      ? {
          emptyHint: "Record a few sounds first — any sound scoring under 85% appears here automatically.",
        }
      : {}),
  }

  // 2. Unexplored Sounds: sounds with no recorded score, up to 5 deterministic round-robin across families
  const unexploredByFamily: SoundRef[][] = families.map((family) =>
    family.symbols
      .filter((s) => {
        const entry = scoreStore[s.symbol]
        return !entry || entry.attempts === 0
      })
      .map((s) => ({ familyId: family.id, symbol: s.symbol })),
  )

  const unexploredSounds: SoundRef[] = []
  const maxDepth = unexploredByFamily.reduce((max, list) => Math.max(max, list.length), 0)
  for (let round = 0; round < maxDepth && unexploredSounds.length < 5; round++) {
    for (const list of unexploredByFamily) {
      if (unexploredSounds.length >= 5) break
      const candidate = list[round]
      if (candidate) {
        unexploredSounds.push(candidate)
      }
    }
  }

  const unexploredPlaylist: Playlist = {
    id: "smart-unexplored",
    name: "Unexplored Sounds",
    description: "A balanced mix of sounds you haven't recorded yet, sampled across sound families.",
    kind: "smart",
    badge: "Fresh Mix",
    sounds: unexploredSounds,
    ...(unexploredSounds.length === 0
      ? {
          emptyHint: "You've practiced every sound in the chart! Try Needs Practice or a curated workout.",
        }
      : {}),
  }

  return [needsPracticePlaylist, unexploredPlaylist]
}

export function loadCustomPlaylists(): CustomPlaylist[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    const valid: CustomPlaylist[] = []
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue
      const candidate = item as Partial<CustomPlaylist>
      if (typeof candidate.id !== "string" || typeof candidate.name !== "string") continue
      const sounds = Array.isArray(candidate.sounds) ? dedupeSounds(candidate.sounds) : []
      valid.push({
        id: candidate.id,
        name: candidate.name,
        description: typeof candidate.description === "string" ? candidate.description : "",
        kind: "custom",
        sounds,
        badge: typeof candidate.badge === "string" ? candidate.badge : undefined,
        createdAt: typeof candidate.createdAt === "number" ? candidate.createdAt : Date.now(),
        updatedAt: typeof candidate.updatedAt === "number" ? candidate.updatedAt : Date.now(),
      })
    }
    return valid
  } catch {
    return []
  }
}

export function saveCustomPlaylists(playlists: CustomPlaylist[]): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(playlists))
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  try {
    window.dispatchEvent(new CustomEvent(PLAYLISTS_CHANGED_EVENT))
  } catch {
    // Ignore event dispatch errors
  }
}

function generateCustomId(): string {
  return `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function createCustomPlaylist(input: {
  name: string
  description?: string
  sounds: SoundRef[]
}): CustomPlaylist {
  const now = Date.now()
  const created: CustomPlaylist = {
    id: generateCustomId(),
    name: input.name.trim() || "Untitled Playlist",
    description: (input.description ?? "").trim(),
    kind: "custom",
    sounds: dedupeSounds(input.sounds),
    createdAt: now,
    updatedAt: now,
  }
  const existing = loadCustomPlaylists()
  saveCustomPlaylists([created, ...existing])
  return created
}

export function updateCustomPlaylist(
  id: string,
  patch: { name?: string; description?: string; sounds?: SoundRef[] },
): CustomPlaylist[] {
  const existing = loadCustomPlaylists()
  const now = Date.now()
  const next = existing.map((playlist) => {
    if (playlist.id !== id) return playlist
    return {
      ...playlist,
      name: patch.name !== undefined ? patch.name.trim() || playlist.name : playlist.name,
      description: patch.description !== undefined ? patch.description.trim() : playlist.description,
      sounds: patch.sounds !== undefined ? dedupeSounds(patch.sounds) : playlist.sounds,
      updatedAt: now,
    }
  })
  saveCustomPlaylists(next)
  return next
}

export function deleteCustomPlaylist(id: string): CustomPlaylist[] {
  const existing = loadCustomPlaylists()
  const next = existing.filter((playlist) => playlist.id !== id)
  saveCustomPlaylists(next)
  return next
}

export function clonePlaylistToCustom(source: Playlist): CustomPlaylist {
  const baseName = source.name.trim()
  const copyName = baseName.endsWith("(Copy)") ? baseName : `${baseName} (Copy)`
  return createCustomPlaylist({
    name: copyName,
    description: source.description,
    sounds: source.sounds,
  })
}

export function isSoundInPlaylist(playlist: Playlist, sound: SoundRef): boolean {
  return playlist.sounds.some((s) => s.familyId === sound.familyId && s.symbol === sound.symbol)
}

export function toggleSoundInCustomPlaylist(playlistId: string, sound: SoundRef): CustomPlaylist[] {
  const existing = loadCustomPlaylists()
  const now = Date.now()
  const next = existing.map((playlist) => {
    if (playlist.id !== playlistId) return playlist
    const present = isSoundInPlaylist(playlist, sound)
    const nextSounds = present
      ? playlist.sounds.filter((s) => !(s.familyId === sound.familyId && s.symbol === sound.symbol))
      : [...playlist.sounds, { familyId: sound.familyId, symbol: sound.symbol }]
    return {
      ...playlist,
      sounds: dedupeSounds(nextSounds),
      updatedAt: now,
    }
  })
  saveCustomPlaylists(next)
  return next
}

export function buildPlaylistQueue(
  playlist: Playlist,
  options?: {
    mixSounds?: boolean
    wordsPerSound?: number
    sentencesPerSound?: number
  },
): WorkoutQueueItem[] {
  const mixSounds = options?.mixSounds ?? false
  const wordsPerSound = Math.max(0, options?.wordsPerSound ?? 4)
  const sentencesPerSound = Math.max(0, options?.sentencesPerSound ?? 1)

  type SoundBuckets = {
    words: WorkoutQueueItem[]
    sentences: WorkoutQueueItem[]
  }

  const buckets: SoundBuckets[] = []

  playlist.sounds.forEach((ref, soundIdx) => {
    const loc = findSymbol(ref.familyId, ref.symbol)
    if (!loc) return

    const words = loc.symbol.items
      .filter((item) => item.type === "word")
      .slice(0, wordsPerSound)
      .map((item, itemIdx): WorkoutQueueItem => ({
        id: `${soundIdx}-${loc.familyId}-${loc.symbol.symbol}-word-${itemIdx}`,
        familyId: loc.familyId,
        familyName: loc.familyName,
        symbol: loc.symbol.symbol,
        keyword: loc.symbol.keyword,
        youtubeId: loc.symbol.youtubeId,
        item,
      }))

    const sentences = loc.symbol.items
      .filter((item) => item.type === "sentence")
      .slice(0, sentencesPerSound)
      .map((item, itemIdx): WorkoutQueueItem => ({
        id: `${soundIdx}-${loc.familyId}-${loc.symbol.symbol}-sentence-${itemIdx}`,
        familyId: loc.familyId,
        familyName: loc.familyName,
        symbol: loc.symbol.symbol,
        keyword: loc.symbol.keyword,
        youtubeId: loc.symbol.youtubeId,
        item,
      }))

    if (words.length > 0 || sentences.length > 0) {
      buckets.push({ words, sentences })
    }
  })

  if (!mixSounds) {
    const queue: WorkoutQueueItem[] = []
    for (const bucket of buckets) {
      queue.push(...bucket.words, ...bucket.sentences)
    }
    return queue
  }

  // Interleaved contrast mode: round-robin words across all sounds first, then round-robin sentences
  const queue: WorkoutQueueItem[] = []
  const maxWords = buckets.reduce((max, b) => Math.max(max, b.words.length), 0)
  for (let round = 0; round < maxWords; round++) {
    for (const bucket of buckets) {
      const wordItem = bucket.words[round]
      if (wordItem) queue.push(wordItem)
    }
  }

  const maxSentences = buckets.reduce((max, b) => Math.max(max, b.sentences.length), 0)
  for (let round = 0; round < maxSentences; round++) {
    for (const bucket of buckets) {
      const sentenceItem = bucket.sentences[round]
      if (sentenceItem) queue.push(sentenceItem)
    }
  }

  return queue
}
