import { useState } from "react"
import { Star, Volume2 } from "lucide-react"
import { families, contrasts, findSymbol, type PhoneticSound } from "@/lib/pronunciation-data"
import { loadScoreStore, scoreToStarsCount, type ScoreStore } from "@/lib/score-storage"

type SoundDirectoryProps = {
  onSelect: (familyId: string, symbol: string) => void
}

export function SoundDirectory({ onSelect }: SoundDirectoryProps) {
  const [scoreStore] = useState<ScoreStore>(() => loadScoreStore())

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-4xl flex-col px-4 py-10 sm:py-14">
      <header className="text-center">
        <p className="mb-2 flex items-center justify-center gap-2 text-sm font-medium text-primary">
          <Volume2 className="size-4" aria-hidden="true" />
          Pronunciation Gym
        </p>
        <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">Choose a sound to practice</h1>
        <p className="mx-auto mt-3 max-w-md text-pretty text-sm text-muted-foreground">
          Pick a phonetic symbol from a sound family. Each one is a short workout: listen, then repeat the words and
          sentences out loud.
        </p>
      </header>

      <div className="mt-10 flex flex-col gap-10">
        {families.map((family) => (
          <Section
            key={family.id}
            id={family.id}
            title={family.name}
            description={family.description}
            count={`${family.symbols.length} sounds`}
          >
            {family.pairs ? (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {family.pairs.map((pair) => {
                  const voiceless = family.symbols.find((s) => s.symbol === pair.voiceless)
                  const voiced = family.symbols.find((s) => s.symbol === pair.voiced)
                  if (!voiceless || !voiced) return null
                  return (
                    <li key={`${pair.voiceless}-${pair.voiced}`}>
                      <PairCard
                        left={{ symbol: voiceless, caption: "voiceless", bestScore: scoreStore[voiceless.symbol]?.bestScore }}
                        right={{ symbol: voiced, caption: "voiced", bestScore: scoreStore[voiced.symbol]?.bestScore }}
                        onLeft={() => onSelect(family.id, voiceless.symbol)}
                        onRight={() => onSelect(family.id, voiced.symbol)}
                      />
                    </li>
                  )
                })}
              </ul>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {family.symbols.map((s) => (
                  <li key={s.symbol}>
                    <SymbolCard
                      symbol={s}
                      bestScore={scoreStore[s.symbol]?.bestScore}
                      onClick={() => onSelect(family.id, s.symbol)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Section>
        ))}

        {/* Tricky Pairs — vowel length/quality contrasts */}
        <Section
          id="tricky-pairs"
          title="Tricky Pairs"
          description="Minimal pairs learners confuse — compare the two sounds side by side."
          count={`${contrasts.length} pairs`}
        >
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {contrasts.map((pair) => {
              const left = findSymbol(pair.left.familyId, pair.left.symbol)
              const right = findSymbol(pair.right.familyId, pair.right.symbol)
              if (!left || !right) return null
              return (
                <li key={pair.id}>
                  <PairCard
                    left={{ symbol: left.symbol, bestScore: scoreStore[left.symbol.symbol]?.bestScore }}
                    right={{ symbol: right.symbol, bestScore: scoreStore[right.symbol.symbol]?.bestScore }}
                    example={pair.example}
                    onLeft={() => onSelect(pair.left.familyId, pair.left.symbol)}
                    onRight={() => onSelect(pair.right.familyId, pair.right.symbol)}
                  />
                </li>
              )
            })}
          </ul>
        </Section>
      </div>
    </main>
  )
}

function Section({
  id,
  title,
  description,
  count,
  children,
}: {
  id: string
  title: string
  description: string
  count: string
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={`family-${id}`}>
      <div className="mb-4 flex items-baseline justify-between gap-4 border-l-2 border-primary pl-3">
        <div>
          <h2 id={`family-${id}`} className="text-lg font-semibold tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">{count}</span>
      </div>
      {children}
    </section>
  )
}

function ScoreBadge({ bestScore }: { bestScore: number }) {
  const stars = scoreToStarsCount(bestScore)
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[0.65rem] font-medium text-secondary-foreground">
      <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden="true" />
      {stars}/5 · {bestScore}%
    </span>
  )
}

function SymbolCard({
  symbol,
  bestScore,
  onClick,
}: {
  symbol: PhoneticSound
  bestScore?: number
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full flex-col items-start rounded-xl border border-border bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <div className="flex w-full items-start justify-between gap-2">
        <span className="font-mono text-2xl font-bold leading-none text-foreground group-hover:text-primary">
          /{symbol.symbol}/
        </span>
        {typeof bestScore === "number" ? <ScoreBadge bestScore={bestScore} /> : null}
      </div>
      <span className="mt-3 text-sm text-muted-foreground">
        as in <span className="font-medium text-foreground">{symbol.keyword}</span>
      </span>
      <span className="mt-1 text-xs text-muted-foreground">{symbol.items.length} items</span>
    </button>
  )
}

type PairHalf = { symbol: PhoneticSound; caption?: string; bestScore?: number }

function PairCard({
  left,
  right,
  example,
  onLeft,
  onRight,
}: {
  left: PairHalf
  right: PairHalf
  example?: string
  onLeft: () => void
  onRight: () => void
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch">
        <PairButton half={left} onClick={onLeft} align="right" />
        <div className="flex items-center px-1 text-sm font-medium text-muted-foreground" aria-hidden="true">
          /
        </div>
        <PairButton half={right} onClick={onRight} align="left" />
      </div>
      {example ? (
        <p className="border-t border-border px-4 py-2 text-center text-xs text-muted-foreground">
          e.g. <span className="font-medium text-foreground">{example}</span>
        </p>
      ) : null}
    </div>
  )
}

function PairButton({ half, onClick, align }: { half: PairHalf; onClick: () => void; align: "left" | "right" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-col gap-1 p-4 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
        align === "right" ? "items-end text-right" : "items-start text-left"
      }`}
    >
      {half.caption ? (
        <span className="text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">
          {half.caption}
        </span>
      ) : null}
      <span className="font-mono text-2xl font-bold leading-none text-foreground group-hover:text-primary">
        /{half.symbol.symbol}/
      </span>
      <span className="text-xs text-muted-foreground">{half.symbol.keyword}</span>
      {typeof half.bestScore === "number" ? <ScoreBadge bestScore={half.bestScore} /> : null}
    </button>
  )
}
