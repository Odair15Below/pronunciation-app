import fs from "fs"
import { dictionary } from "cmu-pronouncing-dictionary"
import { allSounds } from "../lib/pronunciation-data.ts"

/**
 * IPA symbol → ARPABET phoneme bases (stress digits stripped before compare).
 * Multiple options mean any match counts as valid (dialect / transcription variance).
 */
const IPA_TO_ARPABET = {
  ɪ: ["IH"],
  iː: ["IY"],
  ʊ: ["UH"],
  uː: ["UW"],
  e: ["EH"],
  ə: ["AH"], // schwa / weak vowel ≈ unstressed AH in CMU
  ɜː: ["ER"],
  ɔː: ["AO"],
  æ: ["AE"],
  ʌ: ["AH"],
  ɑː: ["AA"],
  ɒ: ["AA", "AO"], // LOT often AA in GA; AO in some accents
  eə: ["EH R", "AE R"], // square
  aɪ: ["AY"],
  aʊ: ["AW"],
  ʊə: ["UH R", "UW R"],
  ɔɪ: ["OY"],
  oʊ: ["OW"],
  ɪə: ["IH R", "IY R"],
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
  r: ["R"],
  s: ["S"],
  ʃ: ["SH"],
  t: ["T"],
  tʃ: ["CH"],
  θ: ["TH"],
  ð: ["DH"],
  v: ["V"],
  w: ["W"],
  z: ["Z"],
  ʒ: ["ZH"],
  dʒ: ["JH"],
}

function lookupPronunciations(word) {
  const key = word.trim().toLowerCase().replace(/'/g, "")
  const altKey = word.trim().toLowerCase()
  const results = []

  const exact = dictionary[altKey] ?? dictionary[key]
  if (exact) results.push(exact)

  for (let i = 2; i <= 6; i++) {
    const variant = dictionary[`${altKey}(${i})`] ?? dictionary[`${key}(${i})`]
    if (variant) results.push(variant)
  }

  if (results.length === 0 && altKey.endsWith("s") && altKey.length > 2) {
    const stem = altKey.slice(0, -1)
    if (dictionary[stem]) results.push(dictionary[stem] + " S")
  }

  return results
}

function phones(pron) {
  return pron.split(/\s+/).map((p) => p.replace(/[0-9]/g, ""))
}

function containsPhoneme(prons, expected) {
  for (const pron of prons) {
    const seq = phones(pron)
    for (const target of expected) {
      const parts = target.split(/\s+/)
      if (parts.length === 1) {
        if (seq.includes(parts[0])) return true
      } else {
        for (let i = 0; i <= seq.length - parts.length; i++) {
          if (parts.every((p, j) => seq[i + j] === p)) return true
        }
      }
    }
  }
  return false
}

function validateWord(symbol, word) {
  const expected = IPA_TO_ARPABET[symbol]
  if (!expected) {
    return {
      symbol,
      word,
      status: "unmapped",
      pronunciations: [],
      expected: [],
    }
  }

  const prons = lookupPronunciations(word)
  if (prons.length === 0) {
    return {
      symbol,
      word,
      status: "missing",
      pronunciations: [],
      expected,
    }
  }

  let targets = expected
  if (symbol === "eə") targets = [...expected, "ER"]
  if (symbol === "ɪə") targets = [...expected, "IH R", "IY R", "IY AH", "IH AH", "ER"]
  if (symbol === "ʊə") targets = [...expected, "UH R", "UW R", "ER"]
  if (symbol === "ɜː") targets = [...expected, "ER"]
  // CMU folds many /r/ syllables into ER (e.g. sir, color)
  if (symbol === "r") targets = [...expected, "ER"]
  // BrE baths /bɑːðz/ vs GA /bæθs/ — accept either dental
  if (symbol === "ð") targets = [...expected, "TH"]
  // BrE clerk /klɑːk/; GA uses ER
  if (symbol === "ɑː") targets = [...expected, "ER"]
  // BrE raw /rɔː/; GA often AA
  if (symbol === "ɔː") targets = [...expected, "AA"]
  // Unstressed onset sometimes transcribed ER0 for /ə/ in CMU (arise, around)
  if (symbol === "ə") targets = [...expected, "ER"]

  const ok = containsPhoneme(prons, targets)
  return {
    symbol,
    word,
    status: ok ? "ok" : "mismatch",
    pronunciations: prons,
    expected: targets,
  }
}

function validateSound(sound) {
  const findings = []
  for (const item of sound.items) {
    if (item.type === "sentence") {
      findings.push({
        symbol: sound.symbol,
        word: item.text,
        status: "sentence",
        pronunciations: [],
        expected: IPA_TO_ARPABET[sound.symbol] ?? [],
      })
      continue
    }
    findings.push(validateWord(sound.symbol, item.text))
  }
  return findings
}

const allFindings = allSounds.flatMap(validateSound)
const wordsOnly = allFindings.filter((f) => f.status !== "sentence")

const summary = {
  totalWords: wordsOnly.length,
  ok: wordsOnly.filter((f) => f.status === "ok").length,
  mismatch: wordsOnly.filter((f) => f.status === "mismatch").length,
  missing: wordsOnly.filter((f) => f.status === "missing").length,
  unmapped: wordsOnly.filter((f) => f.status === "unmapped").length,
}

const bySymbol = allSounds.map((sound) => {
  const findings = allFindings.filter(
    (f) => f.symbol === sound.symbol && f.status !== "sentence",
  )
  return {
    symbol: sound.symbol,
    keyword: sound.keyword,
    total: findings.length,
    ok: findings.filter((f) => f.status === "ok").length,
    mismatch: findings.filter((f) => f.status === "mismatch").length,
    missing: findings.filter((f) => f.status === "missing").length,
    mismatches: findings
      .filter((f) => f.status === "mismatch")
      .map((f) => ({
        word: f.word,
        pronunciations: f.pronunciations,
        expected: f.expected,
      })),
    missingWords: findings
      .filter((f) => f.status === "missing")
      .map((f) => f.word),
  }
})

const report = {
  generatedAt: new Date().toISOString(),
  method:
    "CMU Pronouncing Dictionary (ARPABET). A word passes if any listed pronunciation contains the mapped phoneme(s) for its IPA symbol. GA English; British-only distinctions (ɒ/ɑː, non-rhotic centring diphthongs) may false-flag.",
  summary,
  bySymbol,
}

fs.mkdirSync("d:/Git/pronunciapp/scripts", { recursive: true })
fs.writeFileSync(
  "d:/Git/pronunciapp/scripts/phoneme-validation-report.json",
  JSON.stringify(report, null, 2),
)

console.log(JSON.stringify(summary, null, 2))
console.log("\nWorst symbols (most mismatches):")
;[...bySymbol]
  .sort((a, b) => b.mismatch - a.mismatch)
  .slice(0, 20)
  .forEach((s) => {
    console.log(
      `/${s.symbol}/  mismatch=${s.mismatch} missing=${s.missing} ok=${s.ok}/${s.total}`,
    )
    s.mismatches.slice(0, 10).forEach((m) => {
      console.log(`    x ${m.word}  ->  ${m.pronunciations.join(" | ")}`)
    })
    if (s.mismatches.length > 10)
      console.log(`    ... +${s.mismatches.length - 10} more`)
  })

console.log("\nMissing from CMUdict:")
const missing = wordsOnly.filter((f) => f.status === "missing")
missing.forEach((f) => console.log(`  /${f.symbol}/ ${f.word}`))
