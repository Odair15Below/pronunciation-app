import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { dictionary } from "cmu-pronouncing-dictionary"
import { allSounds, contrasts } from "../lib/pronunciation-data.ts"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outPath = path.resolve(__dirname, "../lib/phoneme-dict.json")

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z'\s-]/g, " ")
    .split(/[\s-]+/)
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter(Boolean)
}

function stripStress(pron) {
  return pron
    .split(/\s+/)
    .map((p) => p.replace(/[0-9]/g, ""))
    .join(" ")
}

const words = new Set()

for (const sound of allSounds) {
  tokenize(sound.keyword).forEach((w) => words.add(w))
  for (const item of sound.items) {
    tokenize(item.text).forEach((w) => words.add(w))
  }
}

for (const pair of contrasts) {
  tokenize(pair.example).forEach((w) => words.add(w))
}

const dict = {}
for (const word of [...words].sort()) {
  const key = word.replace(/'/g, "")
  const pron = dictionary[word] ?? dictionary[key]
  if (pron) {
    dict[word] = stripStress(pron)
  }
}

fs.writeFileSync(outPath, JSON.stringify(dict))
console.log(`Wrote ${Object.keys(dict).length} entries to ${outPath}`)
