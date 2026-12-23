import phonemeDictRaw from "./phoneme-dict.json"
import type { ScoreFeedbackKey } from "@/lib/i18n/types"

const phonemeDict = phonemeDictRaw as Record<string, string>

export type EvaluationResult = {
  score: number
  stars: 1 | 2 | 3 | 4 | 5
  transcript: string
  target: string
  verdict: "great" | "close" | "retry"
  feedback: string
  feedbackKey: ScoreFeedbackKey
  feedbackParams: Record<string, string | number>
}

const IPA_TO_ARPABET: Record<string, string[]> = {
  ɪ: ["IH"],
  "iː": ["IY"],
  ʊ: ["UH"],
  "uː": ["UW"],
  e: ["EH"],
  ə: ["AH", "ER"],
  "ɜː": ["ER"],
  "ɔː": ["AO", "AA"],
  æ: ["AE"],
  ʌ: ["AH"],
  "ɑː": ["AA", "ER"],
  ɒ: ["AA", "AO"],
  eə: ["EH", "AE", "ER"],
  aɪ: ["AY"],
  aʊ: ["AW"],
  ʊə: ["UH", "UW", "ER"],
  ɔɪ: ["OY"],
  oʊ: ["OW"],
  ɪə: ["IH", "IY", "ER"],
  eɪ: ["EY"],
  b: ["B"],
  d: ["D"],
  f: ["F"],
  g: ["G"],
  h: ["HH"],
  j: ["Y"],
  k: ["K"],
  l: ["L"],
  m: ["M"],
  n: ["N"],
  ŋ: ["NG"],
  p: ["P"],
  r: ["R", "ER"],
  s: ["S"],
  ʃ: ["SH"],
  t: ["T"],
  tʃ: ["CH"],
  θ: ["TH"],
  ð: ["DH", "TH"],
  v: ["V"],
  w: ["W"],
  z: ["Z"],
  ʒ: ["ZH"],
  dʒ: ["JH"],
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function tokenize(text: string): string[] {
  const norm = normalize(text)
  return norm ? norm.split(" ") : []
}

function levenshtein<T>(a: readonly T[], b: readonly T[]): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m

  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    }
  }
  return dp[m][n]
}

function similarity<T>(a: readonly T[], b: readonly T[]): number {
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 1
  return Math.max(0, 1 - levenshtein(a, b) / maxLen)
}

/**
 * Lightweight fallback grapheme-to-ARPABET approximation for words
 * not present in the pre-built CMUdict subset.
 */
function approxPhones(word: string): string[] {
  const w = word.toLowerCase().replace(/[^a-z]/g, "")
  if (!w) return []
  const out: string[] = []
  let i = 0
  while (i < w.length) {
    const two = w.slice(i, i + 2)
    if (two === "sh") { out.push("SH"); i += 2; continue }
    if (two === "ch") { out.push("CH"); i += 2; continue }
    if (two === "th") { out.push("TH"); i += 2; continue }
    if (two === "ng") { out.push("NG"); i += 2; continue }
    if (two === "ee" || two === "ea") { out.push("IY"); i += 2; continue }
    if (two === "oo") { out.push("UW"); i += 2; continue }
    if (two === "ai" || two === "ay") { out.push("EY"); i += 2; continue }
    if (two === "ou" || two === "ow") { out.push("AW"); i += 2; continue }
    if (two === "oi" || two === "oy") { out.push("OY"); i += 2; continue }

    const ch = w[i]
    const map: Record<string, string> = {
      a: "AE", b: "B", c: "K", d: "D", e: "EH", f: "F", g: "G",
      h: "HH", i: "IH", j: "JH", k: "K", l: "L", m: "M", n: "N",
      o: "AA", p: "P", q: "K", r: "R", s: "S", t: "T", u: "AH",
      v: "V", w: "W", x: "K", y: "Y", z: "Z",
    }
    if (map[ch]) out.push(map[ch])
    i++
  }
  return out
}

function getPhones(word: string): string[] {
  const clean = word.toLowerCase().replace(/^'+|'+$/g, "")
  const entry = phonemeDict[clean] ?? phonemeDict[clean.replace(/'/g, "")]
  if (entry) return entry.split(" ")
  return approxPhones(clean)
}

function scoreToStars(score: number): 1 | 2 | 3 | 4 | 5 {
  if (score >= 90) return 5
  if (score >= 75) return 4
  if (score >= 55) return 3
  if (score >= 35) return 2
  return 1
}

function scoreToVerdict(score: number): "great" | "close" | "retry" {
  if (score >= 75) return "great"
  if (score >= 50) return "close"
  return "retry"
}

export function evaluatePronunciation(
  target: string,
  transcript: string,
  symbol: string,
  type: "word" | "sentence",
): EvaluationResult {
  const normTarget = normalize(target)
  const normHeard = normalize(transcript)

  if (!normHeard) {
    return {
      score: 0,
      stars: 1,
      transcript: transcript.trim(),
      target,
      verdict: "retry",
      feedback: "No speech detected. Try speaking a bit louder or closer to the mic.",
      feedbackKey: "noSpeech",
      feedbackParams: {},
    }
  }

  if (normTarget === normHeard) {
    return {
      score: 100,
      stars: 5,
      transcript: transcript.trim(),
      target,
      verdict: "great",
      feedback: `Spot on! Clear /${symbol}/ pronunciation.`,
      feedbackKey: "spotOn",
      feedbackParams: { symbol },
    }
  }

  const targetWords = tokenize(target)
  const heardWords = tokenize(transcript)
  const expectedArpabet = IPA_TO_ARPABET[symbol] ?? []

  if (type === "word") {
    const targetWord = targetWords[0] ?? normTarget
    // Pick the best-matching word if Whisper returned multiple words
    let bestHeard = heardWords[0] ?? normHeard
    let bestSim = -1
    for (const w of heardWords) {
      const s = similarity(targetWord.split(""), w.split(""))
      if (s > bestSim) {
        bestSim = s
        bestHeard = w
      }
    }

    const textSim = similarity(targetWord.split(""), bestHeard.split(""))
    const targetPhones = getPhones(targetWord)
    const heardPhones = getPhones(bestHeard)
    const phoneSim = similarity(targetPhones, heardPhones)

    // Check if the target phoneme was preserved in what was heard
    const targetHasPhoneme = expectedArpabet.some((p) => targetPhones.includes(p))
    const heardHasPhoneme = expectedArpabet.some((p) => heardPhones.includes(p))
    const phonemeBonus = targetHasPhoneme && heardHasPhoneme ? 0.1 : 0

    const raw = (textSim * 0.35 + phoneSim * 0.65 + phonemeBonus) * 100
    const score = Math.max(5, Math.min(99, Math.round(raw)))

    let feedback: string
    let feedbackKey: ScoreFeedbackKey
    let feedbackParams: Record<string, string | number>
    if (score >= 75) {
      feedback = `Close! Heard "${bestHeard}" — very similar to "${targetWord}".`
      feedbackKey = "closeWord"
      feedbackParams = { heard: bestHeard, target: targetWord }
    } else if (targetHasPhoneme && !heardHasPhoneme) {
      feedback = `Heard "${bestHeard}" instead of "${targetWord}" — focus on the /${symbol}/ sound.`
      feedbackKey = "missingPhoneme"
      feedbackParams = { heard: bestHeard, target: targetWord, symbol }
    } else {
      feedback = `Heard "${bestHeard}" instead of "${targetWord}". Listen again and retry.`
      feedbackKey = "wrongWord"
      feedbackParams = { heard: bestHeard, target: targetWord }
    }

    return {
      score,
      stars: scoreToStars(score),
      transcript: transcript.trim(),
      target,
      verdict: scoreToVerdict(score),
      feedback,
      feedbackKey,
      feedbackParams,
    }
  }

  // Sentence evaluation: combine word-level match and phonetic sequence similarity
  const wordSim = similarity(targetWords, heardWords)
  const targetPhones = targetWords.flatMap(getPhones)
  const heardPhones = heardWords.flatMap(getPhones)
  const phoneSim = similarity(targetPhones, heardPhones)

  const raw = (wordSim * 0.55 + phoneSim * 0.45) * 100
  const score = Math.max(5, Math.min(99, Math.round(raw)))

  const matchedCount = targetWords.filter((w) => heardWords.includes(w)).length
  const feedbackKey: ScoreFeedbackKey = score >= 75 ? "sentenceGreat" : "sentenceRetry"
  const feedbackParams: Record<string, string | number> =
    score >= 75
      ? { matched: matchedCount, total: targetWords.length }
      : { matched: matchedCount, total: targetWords.length, symbol }
  const feedback =
    score >= 75
      ? `Great fluency! Matched ${matchedCount} of ${targetWords.length} words.`
      : `Matched ${matchedCount} of ${targetWords.length} words. Slow down and emphasize /${symbol}/. `

  return {
    score,
    stars: scoreToStars(score),
    transcript: transcript.trim(),
    target,
    verdict: scoreToVerdict(score),
    feedback: feedback.trim(),
    feedbackKey,
    feedbackParams,
  }
}
