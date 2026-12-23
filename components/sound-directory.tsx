import { useMemo, useState } from "react"
import {
  ArrowRight,
  ListMusic,
  Play,
  Search,
  Sparkles,
  Volume2,
  X,
} from "lucide-react"
import {
  contrasts,
  families,
  findSymbol,
  type ContrastPair,
  type PhoneticSound,
  type SoundFamily,
} from "@/lib/pronunciation-data"
import {
  loadLastVisitedSound,
  loadScoreStore,
  type ScoreStore,
} from "@/lib/score-storage"
import {
  CURATED_PLAYLISTS,
  getSmartPlaylists,
  type Playlist,
} from "@/lib/playlists"
import { useSpeech } from "@/lib/use-speech"
import { PlaylistsPanel } from "@/components/playlists-panel"
import { TourTriggerButton } from "@/components/onboarding-tour"
import { IntroTriggerButton } from "@/components/welcome-intro"
import { LanguagePicker } from "@/components/language-picker"
import { getFamilyText, getPlaylistText, useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type HomeTab = "sounds" | "playlists"

type CategoryFilter = "all" | "vowels" | "consonants" | "pairs" | "needs-work"

const VOWEL_FAMILY_IDS = new Set(["long-vowels", "short-vowels", "diphthongs"])
const CONSONANT_FAMILY_IDS = new Set(["consonant-pairs", "other-consonants"])
const MASTERY_THRESHOLD = 85

type SoundDirectoryProps = {
  activeTab: HomeTab
  onTabChange: (tab: HomeTab) => void
  onSelect: (familyId: string, symbol: string) => void
  onStartPlaylist: (playlist: Playlist) => void
  onStartIntro: () => void
  onStartTour: () => void
}

function findMatchedWord(sound: PhoneticSound, normalizedQuery: string): string | null {
  if (!normalizedQuery) return null
  const symbolLower = sound.symbol.toLowerCase()
  const labelLower = sound.label.toLowerCase()
  const keywordLower = sound.keyword.toLowerCase()

  if (
    symbolLower.includes(normalizedQuery) ||
    labelLower.includes(normalizedQuery) ||
    keywordLower.includes(normalizedQuery)
  ) {
    return ""
  }

  for (const item of sound.items) {
    if (item.type === "word" && item.text.toLowerCase().includes(normalizedQuery)) {
      return item.text
    }
  }

  for (const item of sound.items) {
    if (item.type === "sentence" && item.text.toLowerCase().includes(normalizedQuery)) {
      const matchedToken = item.text
        .split(/\s+/)
        .map((w) => w.replace(/[^a-zA-Z'-]/g, ""))
        .find((w) => w.toLowerCase().includes(normalizedQuery))
      return matchedToken || item.text
    }
  }

  return null
}

export function SoundDirectory({
  activeTab,
  onTabChange,
  onSelect,
  onStartPlaylist,
  onStartIntro,
  onStartTour,
}: SoundDirectoryProps) {
  const { messages, t } = useI18n()
  const [scoreStore] = useState<ScoreStore>(() => loadScoreStore())
  const [lastVisited] = useState(() => loadLastVisitedSound())
  const [filter, setFilter] = useState<CategoryFilter>("all")
  const [query, setQuery] = useState("")
  const [previewingSymbol, setPreviewingSymbol] = useState<string | null>(null)

  const { speak, stop, speaking, supported: speechSupported } = useSpeech()

  const normalizedQuery = query.trim().toLowerCase().replace(/^\/+|\/+$/g, "")

  // Aggregate unique sound mastery stats across the 44 IPA symbols
  const stats = useMemo(() => {
    const seen = new Set<string>()
    let totalSounds = 0
    let practicedCount = 0
    let masteredCount = 0
    let needsWorkCount = 0
    let scoreSum = 0
    let recentScored: { familyId: string; symbol: PhoneticSound; updatedAt: number } | null = null

    for (const family of families) {
      for (const s of family.symbols) {
        if (seen.has(s.symbol)) continue
        seen.add(s.symbol)
        totalSounds++

        const entry = scoreStore[s.symbol]
        if (entry && entry.attempts > 0) {
          practicedCount++
          scoreSum += entry.bestScore
          if (entry.bestScore >= MASTERY_THRESHOLD) {
            masteredCount++
          } else {
            needsWorkCount++
          }
          const ts = entry.updatedAt ?? 0
          if (!recentScored || ts > recentScored.updatedAt) {
            recentScored = { familyId: family.id, symbol: s, updatedAt: ts }
          }
        }
      }
    }

    const avgScore = practicedCount > 0 ? Math.round(scoreSum / practicedCount) : 0
    return {
      totalSounds,
      practicedCount,
      masteredCount,
      needsWorkCount,
      avgScore,
      recentScored,
    }
  }, [scoreStore])

  const continueTarget = useMemo(() => {
    if (lastVisited) {
      const found = findSymbol(lastVisited.familyId, lastVisited.symbol)
      if (found) return found
    }
    if (stats.recentScored) {
      return {
        familyId: stats.recentScored.familyId,
        familyName:
          families.find((f) => f.id === stats.recentScored?.familyId)?.name ?? "",
        symbol: stats.recentScored.symbol,
      }
    }
    return null
  }, [lastVisited, stats.recentScored])

  const smartPlaylists = useMemo(() => getSmartPlaylists(scoreStore), [scoreStore])
  const needsPracticePlaylist = smartPlaylists.find((p) => p.id === "smart-needs-practice")
  const unexploredPlaylist = smartPlaylists.find((p) => p.id === "smart-unexplored")
  const starterPlaylist = CURATED_PLAYLISTS[0]

  const handlePreviewSound = (sound: PhoneticSound) => {
    if (!speechSupported) return
    if (speaking && previewingSymbol === sound.symbol) {
      stop()
      setPreviewingSymbol(null)
      return
    }
    setPreviewingSymbol(sound.symbol)
    speak(sound.keyword, 0.85, () => {
      setPreviewingSymbol((current) => (current === sound.symbol ? null : current))
    })
  }

  // Filter families + symbols according to active category filter and search query
  const filteredSections = useMemo(() => {
    if (filter === "pairs" && !normalizedQuery) {
      return []
    }

    const result: Array<{
      family: SoundFamily
      symbols: Array<{ sound: PhoneticSound; matchedWord: string }>
      masteredInFamily: number
      practicedInFamily: number
    }> = []

    for (const family of families) {
      if (!normalizedQuery) {
        if (filter === "vowels" && !VOWEL_FAMILY_IDS.has(family.id)) continue
        if (filter === "consonants" && !CONSONANT_FAMILY_IDS.has(family.id)) continue
      }

      let masteredInFamily = 0
      let practicedInFamily = 0
      for (const s of family.symbols) {
        const entry = scoreStore[s.symbol]
        if (entry && entry.attempts > 0) {
          practicedInFamily++
          if (entry.bestScore >= MASTERY_THRESHOLD) masteredInFamily++
        }
      }

      const matchingSymbols: Array<{ sound: PhoneticSound; matchedWord: string }> = []
      for (const s of family.symbols) {
        if (filter === "needs-work") {
          const entry = scoreStore[s.symbol]
          if (!entry || entry.attempts === 0 || entry.bestScore >= MASTERY_THRESHOLD) {
            continue
          }
        }

        if (normalizedQuery) {
          const match = findMatchedWord(s, normalizedQuery)
          if (match === null) continue
          matchingSymbols.push({ sound: s, matchedWord: match })
        } else {
          matchingSymbols.push({ sound: s, matchedWord: "" })
        }
      }

      if (matchingSymbols.length > 0) {
        result.push({
          family,
          symbols: matchingSymbols,
          masteredInFamily,
          practicedInFamily,
        })
      }
    }

    return result
  }, [filter, normalizedQuery, scoreStore])

  const filteredContrasts = useMemo(() => {
    const showByCategory = filter === "all" || filter === "pairs" || Boolean(normalizedQuery)
    if (!showByCategory) return []

    return contrasts.filter((pair) => {
      const left = findSymbol(pair.left.familyId, pair.left.symbol)
      const right = findSymbol(pair.right.familyId, pair.right.symbol)
      if (!left || !right) return false

      if (filter === "needs-work") {
        const leftScore = scoreStore[left.symbol.symbol]
        const rightScore = scoreStore[right.symbol.symbol]
        const leftNeeds = leftScore && leftScore.attempts > 0 && leftScore.bestScore < MASTERY_THRESHOLD
        const rightNeeds = rightScore && rightScore.attempts > 0 && rightScore.bestScore < MASTERY_THRESHOLD
        if (!leftNeeds && !rightNeeds) return false
      }

      if (!normalizedQuery) return true

      if (pair.example.toLowerCase().includes(normalizedQuery)) return true
      return (
        findMatchedWord(left.symbol, normalizedQuery) !== null ||
        findMatchedWord(right.symbol, normalizedQuery) !== null
      )
    })
  }, [filter, normalizedQuery, scoreStore])

  // Decide the primary recommended workout in the Coach Hub card
  const recommendation = useMemo(() => {
    if (needsPracticePlaylist && needsPracticePlaylist.sounds.length > 0) {
      return {
        eyebrow: messages.home.adaptiveDrill,
        title: messages.home.fixWeakSpots,
        description: t(messages.home.fixWeakSpotsDesc, {
          count: needsPracticePlaylist.sounds.length,
          unit:
            needsPracticePlaylist.sounds.length === 1
              ? messages.common.soundSingular
              : messages.common.soundPlural,
          threshold: MASTERY_THRESHOLD,
        }),
        playlist: needsPracticePlaylist,
        ctaLabel: messages.home.drillWeakSpots,
      }
    }
    if (stats.practicedCount === 0) {
      const starterText = getPlaylistText(messages, starterPlaylist)
      return {
        eyebrow: messages.home.recommendedStart,
        title: starterText.name,
        description: messages.home.recommendedStartDesc,
        playlist: starterPlaylist,
        ctaLabel: messages.home.startThreeMinWorkout,
      }
    }
    if (unexploredPlaylist && unexploredPlaylist.sounds.length > 0) {
      return {
        eyebrow: messages.home.freshMix,
        title: messages.home.exploreNewSounds,
        description: t(messages.home.exploreNewSoundsDesc, {
          count: unexploredPlaylist.sounds.length,
        }),
        playlist: unexploredPlaylist,
        ctaLabel: messages.home.startFreshMix,
      }
    }
    const starterText = getPlaylistText(messages, starterPlaylist)
    return {
      eyebrow: messages.home.keepSharp,
      title: starterText.name,
      description: messages.home.keepSharpDesc,
      playlist: starterPlaylist,
      ctaLabel: messages.home.startContrastDrill,
    }
  }, [messages, needsPracticePlaylist, starterPlaylist, stats.practicedCount, t, unexploredPlaylist])

  const masteredPct = (stats.masteredCount / Math.max(1, stats.totalSounds)) * 100
  const needsWorkPct = (stats.needsWorkCount / Math.max(1, stats.totalSounds)) * 100

  const filterOptions: Array<{ id: CategoryFilter; label: string; count?: number }> = [
    { id: "all", label: messages.home.filterAll, count: stats.totalSounds },
    { id: "vowels", label: messages.home.filterVowels, count: 20 },
    { id: "consonants", label: messages.home.filterConsonants, count: 24 },
    { id: "pairs", label: messages.home.filterPairs, count: contrasts.length },
    ...(stats.needsWorkCount > 0
      ? [{ id: "needs-work" as const, label: messages.home.filterNeedsWork, count: stats.needsWorkCount }]
      : []),
  ]

  const hasAnyResults = filteredSections.length > 0 || filteredContrasts.length > 0

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-4xl flex-col px-4 py-6 sm:py-10">
      {/* Compact Top Navigation Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Volume2 className="size-4" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight">{messages.common.appName}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label={messages.header.practiceMode}
            data-tour="home-tabs"
            className="inline-flex items-center rounded-lg border border-border bg-card p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "sounds"}
              onClick={() => onTabChange("sounds")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                activeTab === "sounds"
                  ? "bg-secondary text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Volume2 className="size-3.5" aria-hidden="true" />
              {messages.common.sounds}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "playlists"}
              onClick={() => onTabChange("playlists")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                activeTab === "playlists"
                  ? "bg-secondary text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <ListMusic className="size-3.5" aria-hidden="true" />
              {messages.common.playlists}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <LanguagePicker />
            <IntroTriggerButton onClick={onStartIntro} />
            <TourTriggerButton onClick={onStartTour} />
          </div>
        </div>
      </header>

      {activeTab === "playlists" ? (
        <div className="mt-6">
          <PlaylistsPanel scoreStore={scoreStore} onStartPlaylist={onStartPlaylist} />
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-8">
          {/* Coach Hub Bento: Next Workout + Mastery Overview */}
          <section aria-label={messages.home.practiceOverview} className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Recommended Next Workout */}
            <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 sm:p-6 md:col-span-7">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-primary">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  {recommendation.eyebrow}
                </div>
                <h1 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">
                  {recommendation.title}
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">{recommendation.description}</p>

                {recommendation.playlist.sounds.length > 0 ? (
                  <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                    {recommendation.playlist.sounds.slice(0, 6).map((ref) => {
                      const info = findSymbol(ref.familyId, ref.symbol)
                      return (
                        <span
                          key={`${ref.familyId}-${ref.symbol}`}
                          className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-background/60 px-2 py-0.5 text-xs"
                        >
                          <span className="font-mono font-semibold text-foreground">/{ref.symbol}/</span>
                          {info ? <span className="text-muted-foreground">{info.symbol.keyword}</span> : null}
                        </span>
                      )
                    })}
                  </div>
                ) : null}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Button
                  size="lg"
                  onClick={() => {
                    stop()
                    onStartPlaylist(recommendation.playlist)
                  }}
                  className="gap-2 px-4"
                >
                  <Play className="size-3.5 fill-current" aria-hidden="true" />
                  {recommendation.ctaLabel}
                </Button>

                {continueTarget ? (
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => {
                      stop()
                      onSelect(continueTarget.familyId, continueTarget.symbol.symbol)
                    }}
                    className="gap-1.5 px-3.5"
                  >
                    {messages.home.continue}
                    <span className="font-mono font-semibold">/{continueTarget.symbol.symbol}/</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => {
                      stop()
                      onSelect("long-vowels", "iː")
                    }}
                    className="gap-1.5 px-3.5"
                  >
                    {messages.home.trySample} <span className="font-mono font-semibold">/iː/</span> (see)
                  </Button>
                )}
              </div>
            </div>

            {/* Mastery Progress Summary */}
            <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 sm:p-6 md:col-span-5">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {messages.home.chartMastery}
                  </span>
                  {stats.practicedCount > 0 ? (
                    <span className="text-xs text-muted-foreground">
                      {messages.home.avg}{" "}
                      <span className="font-mono font-semibold text-foreground">{stats.avgScore}%</span>
                    </span>
                  ) : null}
                </div>

                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-bold tracking-tight">{stats.masteredCount}</span>
                  <span className="text-sm text-muted-foreground">
                    {t(messages.home.masteredOf, {
                      total: stats.totalSounds,
                      threshold: MASTERY_THRESHOLD,
                    })}
                  </span>
                </div>

                {/* Segmented progress bar: mastered (emerald) + needs work (amber) */}
                <div
                  className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-label={messages.home.chartMasteryProgress}
                  aria-valuenow={stats.masteredCount}
                  aria-valuemin={0}
                  aria-valuemax={stats.totalSounds}
                >
                  {masteredPct > 0 ? (
                    <div
                      className="h-full bg-emerald-500 transition-[width] duration-500 motion-reduce:transition-none"
                      style={{ width: `${masteredPct}%` }}
                    />
                  ) : null}
                  {needsWorkPct > 0 ? (
                    <div
                      className="h-full bg-amber-400 transition-[width] duration-500 motion-reduce:transition-none"
                      style={{ width: `${needsWorkPct}%` }}
                    />
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
                    {stats.masteredCount} {messages.common.mastered}
                  </span>
                  {stats.needsWorkCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => setFilter(filter === "needs-work" ? "all" : "needs-work")}
                      className="inline-flex items-center gap-1.5 underline-offset-4 hover:text-foreground hover:underline"
                    >
                      <span className="size-2 rounded-full bg-amber-400" aria-hidden="true" />
                      {t(
                        stats.needsWorkCount === 1
                          ? messages.home.needsWorkSingular
                          : messages.home.needsWorkPlural,
                        { count: stats.needsWorkCount },
                      )}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-muted-foreground/40" aria-hidden="true" />
                      {stats.totalSounds - stats.practicedCount} {messages.common.unexplored}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                {stats.practicedCount === 0 ? (
                  <span>{messages.home.tapSpeakerHint}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onTabChange("playlists")}
                    className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {messages.home.browsePlaylists}
                    <ArrowRight className="size-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Word Search & Category Filter Strip */}
          <section aria-label={messages.home.searchAndFilterAria} className="flex flex-col gap-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={messages.home.searchPlaceholder}
                aria-label={messages.home.searchAria}
                className="h-10 w-full rounded-xl border border-border bg-card pr-9 pl-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={messages.home.clearSearch}
                  className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {filterOptions.map((opt) => {
                const active = filter === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilter(opt.id)}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-primary/60 bg-secondary text-foreground"
                        : "border-border/80 bg-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground",
                    )}
                  >
                    <span>{opt.label}</span>
                    {typeof opt.count === "number" ? (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[0.65rem] leading-none",
                          active ? "bg-background/70 text-foreground" : "bg-muted/70 text-muted-foreground",
                        )}
                      >
                        {opt.count}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Filtered Sound Chart */}
          {!hasAnyResults ? (
            <div className="rounded-2xl border border-border bg-card px-6 py-10 text-center">
              <p className="text-sm font-medium text-foreground">
                {query
                  ? t(messages.home.noMatchQuery, { query: query.trim() })
                  : messages.home.noMatchFilter}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{messages.home.noMatchHint}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery("")
                  setFilter("all")
                }}
                className="mt-4"
              >
                {messages.home.resetSearchFilters}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-9">
              {filteredSections.map(({ family, symbols, masteredInFamily, practicedInFamily }, index) => {
                const familyText = getFamilyText(messages, family.id, family.name, family.description)
                const showPairLayout =
                  Boolean(family.pairs) && !normalizedQuery && filter !== "needs-work"
                const countLabel =
                  practicedInFamily > 0
                    ? t(messages.home.masteredRatio, {
                        mastered: masteredInFamily,
                        total: family.symbols.length,
                      })
                    : t(messages.home.soundsCount, { count: family.symbols.length })

                return (
                  <Section
                    key={family.id}
                    id={family.id}
                    title={familyText.name}
                    description={familyText.description}
                    count={countLabel}
                    dataTour={index === 0 ? "sound-families" : undefined}
                  >
                    {showPairLayout && family.pairs ? (
                      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {family.pairs.map((pair) => {
                          const voiceless = family.symbols.find((s) => s.symbol === pair.voiceless)
                          const voiced = family.symbols.find((s) => s.symbol === pair.voiced)
                          if (!voiceless || !voiced) return null
                          return (
                            <li key={`${pair.voiceless}-${pair.voiced}`}>
                              <PairCard
                                left={{
                                  symbol: voiceless,
                                  caption: messages.common.voiceless,
                                  bestScore: scoreStore[voiceless.symbol]?.bestScore,
                                  isPreviewing: speaking && previewingSymbol === voiceless.symbol,
                                  onPreview: () => handlePreviewSound(voiceless),
                                }}
                                right={{
                                  symbol: voiced,
                                  caption: messages.common.voiced,
                                  bestScore: scoreStore[voiced.symbol]?.bestScore,
                                  isPreviewing: speaking && previewingSymbol === voiced.symbol,
                                  onPreview: () => handlePreviewSound(voiced),
                                }}
                                canPreview={speechSupported}
                                onLeft={() => {
                                  stop()
                                  onSelect(family.id, voiceless.symbol)
                                }}
                                onRight={() => {
                                  stop()
                                  onSelect(family.id, voiced.symbol)
                                }}
                              />
                            </li>
                          )
                        })}
                      </ul>
                    ) : (
                      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                        {symbols.map(({ sound, matchedWord }) => (
                          <li key={sound.symbol}>
                            <SymbolCard
                              symbol={sound}
                              matchedWord={matchedWord}
                              bestScore={scoreStore[sound.symbol]?.bestScore}
                              isPreviewing={speaking && previewingSymbol === sound.symbol}
                              canPreview={speechSupported}
                              onPreview={() => handlePreviewSound(sound)}
                              onClick={() => {
                                stop()
                                onSelect(family.id, sound.symbol)
                              }}
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                  </Section>
                )
              })}

              {filteredContrasts.length > 0 ? (
                <Section
                  id="tricky-pairs"
                  title={messages.home.trickyPairsTitle}
                  description={messages.home.trickyPairsDescription}
                  count={t(messages.home.pairsCount, {
                    count: filteredContrasts.length,
                    unit:
                      filteredContrasts.length === 1
                        ? messages.common.pairSingular
                        : messages.common.pairPlural,
                  })}
                  dataTour={filteredSections.length === 0 ? "sound-families" : undefined}
                >
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {filteredContrasts.map((pair: ContrastPair) => {
                      const left = findSymbol(pair.left.familyId, pair.left.symbol)
                      const right = findSymbol(pair.right.familyId, pair.right.symbol)
                      if (!left || !right) return null
                      return (
                        <li key={pair.id}>
                          <PairCard
                            left={{
                              symbol: left.symbol,
                              bestScore: scoreStore[left.symbol.symbol]?.bestScore,
                              isPreviewing: speaking && previewingSymbol === left.symbol.symbol,
                              onPreview: () => handlePreviewSound(left.symbol),
                            }}
                            right={{
                              symbol: right.symbol,
                              bestScore: scoreStore[right.symbol.symbol]?.bestScore,
                              isPreviewing: speaking && previewingSymbol === right.symbol.symbol,
                              onPreview: () => handlePreviewSound(right.symbol),
                            }}
                            canPreview={speechSupported}
                            example={pair.example}
                            onLeft={() => {
                              stop()
                              onSelect(pair.left.familyId, pair.left.symbol)
                            }}
                            onRight={() => {
                              stop()
                              onSelect(pair.right.familyId, pair.right.symbol)
                            }}
                          />
                        </li>
                      )
                    })}
                  </ul>
                </Section>
              ) : null}
            </div>
          )}
        </div>
      )}
    </main>
  )
}

function Section({
  id,
  title,
  description,
  count,
  dataTour,
  children,
}: {
  id: string
  title: string
  description: string
  count: string
  dataTour?: string
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={`family-${id}`} data-tour={dataTour}>
      <div className="mb-3.5 flex items-baseline justify-between gap-4">
        <div>
          <h2 id={`family-${id}`} className="text-base font-semibold tracking-tight sm:text-lg">
            {title}
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">{description}</p>
        </div>
        <span className="shrink-0 font-mono text-xs text-muted-foreground">{count}</span>
      </div>
      {children}
    </section>
  )
}

function ScorePill({ bestScore }: { bestScore: number }) {
  const mastered = bestScore >= MASTERY_THRESHOLD
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[0.68rem] font-medium leading-none",
        mastered
          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
          : "bg-amber-500/15 text-amber-600 dark:text-amber-400",
      )}
    >
      {bestScore}%
    </span>
  )
}

function SymbolCard({
  symbol,
  matchedWord,
  bestScore,
  isPreviewing,
  canPreview,
  onPreview,
  onClick,
}: {
  symbol: PhoneticSound
  matchedWord?: string
  bestScore?: number
  isPreviewing: boolean
  canPreview: boolean
  onPreview: () => void
  onClick: () => void
}) {
  const { messages, t } = useI18n()
  return (
    <div className="group relative rounded-xl border border-border bg-card transition-colors hover:border-primary/50 hover:bg-accent/60">
      <button
        type="button"
        onClick={onClick}
        className="flex w-full flex-col items-start rounded-xl p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <span className="pr-9 font-mono text-2xl font-bold leading-none text-foreground transition-colors group-hover:text-primary">
          /{symbol.symbol}/
        </span>

        <div className="mt-3.5 flex w-full items-center justify-between gap-2">
          <span className="truncate text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{symbol.keyword}</span>
            {matchedWord ? (
              <span className="text-primary"> · &ldquo;{matchedWord}&rdquo;</span>
            ) : null}
          </span>
          {typeof bestScore === "number" ? <ScorePill bestScore={bestScore} /> : null}
        </div>
      </button>

      {canPreview ? (
        <button
          type="button"
          onClick={onPreview}
          aria-label={t(messages.home.hearSymbolAria, {
            symbol: symbol.symbol,
            keyword: symbol.keyword,
          })}
          aria-pressed={isPreviewing}
          className={cn(
            "absolute top-2 right-2 flex size-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isPreviewing
              ? "bg-primary/15 text-primary"
              : "text-muted-foreground/70 hover:bg-background/80 hover:text-foreground",
          )}
        >
          <Volume2 className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}

type PairHalf = {
  symbol: PhoneticSound
  caption?: string
  bestScore?: number
  isPreviewing?: boolean
  onPreview?: () => void
}

function PairCard({
  left,
  right,
  canPreview,
  example,
  onLeft,
  onRight,
}: {
  left: PairHalf
  right: PairHalf
  canPreview: boolean
  example?: string
  onLeft: () => void
  onRight: () => void
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch">
        <PairButton half={left} canPreview={canPreview} onClick={onLeft} align="right" />
        <div className="flex items-center px-1 text-xs font-medium text-muted-foreground" aria-hidden="true">
          vs
        </div>
        <PairButton half={right} canPreview={canPreview} onClick={onRight} align="left" />
      </div>
      {example ? (
        <p className="border-t border-border/70 px-4 py-1.5 text-center text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{example}</span>
        </p>
      ) : null}
    </div>
  )
}

function PairButton({
  half,
  canPreview,
  onClick,
  align,
}: {
  half: PairHalf
  canPreview: boolean
  onClick: () => void
  align: "left" | "right"
}) {
  const { messages, t } = useI18n()
  return (
    <div className="group relative flex">
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "flex w-full flex-col gap-1 p-3.5 transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          align === "right" ? "items-end pl-10 text-right" : "items-start pr-10 text-left",
        )}
      >
        {half.caption ? (
          <span className="text-[0.62rem] font-medium uppercase tracking-wider text-muted-foreground">
            {half.caption}
          </span>
        ) : null}
        <div className="flex items-center gap-2">
          {align === "right" && typeof half.bestScore === "number" ? (
            <ScorePill bestScore={half.bestScore} />
          ) : null}
          <span className="font-mono text-2xl font-bold leading-none text-foreground transition-colors group-hover:text-primary">
            /{half.symbol.symbol}/
          </span>
          {align === "left" && typeof half.bestScore === "number" ? (
            <ScorePill bestScore={half.bestScore} />
          ) : null}
        </div>
        <span className="text-xs text-muted-foreground">{half.symbol.keyword}</span>
      </button>

      {canPreview && half.onPreview ? (
        <button
          type="button"
          onClick={half.onPreview}
          aria-label={t(messages.home.hearSymbolAria, {
            symbol: half.symbol.symbol,
            keyword: half.symbol.keyword,
          })}
          aria-pressed={Boolean(half.isPreviewing)}
          className={cn(
            "absolute top-2 flex size-7 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            align === "right" ? "left-2" : "right-2",
            half.isPreviewing
              ? "bg-primary/15 text-primary"
              : "text-muted-foreground/70 hover:bg-background/80 hover:text-foreground",
          )}
        >
          <Volume2 className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}
