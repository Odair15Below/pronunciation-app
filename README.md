# Pronunciapp

Practice English pronunciation by IPA sound. Pick a phoneme, listen with the browser’s speech synthesis, then repeat words and sentences out loud.

## Features

- **Sound directory** — IPA symbols grouped into families (long vowels, short vowels, diphthongs, consonant pairs, other consonants), plus common contrasts
- **Pronunciation gym** — per-sound practice with progress, playback speed, and auto-play
- **Lesson links** — each sound links to an English Language Club YouTube lesson for mouth position and examples
- **Offline-friendly TTS** — uses the Web Speech API (works best in Chrome, Edge, or Safari)

## Stack

- React 19 + Vite
- TypeScript
- Tailwind CSS + shadcn/ui
- pnpm

## Getting started

Requirements: Node.js 20+ and [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

### Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Vite dev server |
| `pnpm build` | Typecheck and build for production |
| `pnpm preview` | Preview the production build |
| `pnpm validate:phonemes` | Check practice words against the CMU pronouncing dictionary |

## Project layout

```
components/          UI (directory, gym, shadcn primitives)
lib/
  pronunciation-data.ts   IPA sounds, practice items, families, YouTube lesson ids
  use-speech.ts           Web Speech Synthesis wrapper
scripts/
  validate-phonemes.mjs   Phoneme / dictionary validation
src/                 App entry (Vite)
```

## Deploy (GitHub Pages)

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds with `base: /pronunciation-app/` and deploys the `dist` folder.

1. In the GitHub repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**
2. After the workflow succeeds, open:  
   [https://odair15below.github.io/pronunciation-app/](https://odair15below.github.io/pronunciation-app/)

Local production build (without the Pages base path):

```bash
pnpm build
pnpm preview
```

To preview the Pages base path locally:

```bash
# PowerShell
$env:GITHUB_PAGES="true"; pnpm build; pnpm preview
```

## Credits

Per-phoneme video lessons are from [English Language Club](https://www.youtube.com/@EngLanguageClub) on YouTube. Practice audio is generated in-browser via the Web Speech API.
