const STORAGE_KEY = "pronunciapp:welcome-intro:v1"

export type WelcomeIntroCardId =
  | "pronunciation"
  | "muscle-memory"
  | "confidence"
  | "ai-feedback"
  | "daily-habit"

export type WelcomeIntroCard = {
  id: WelcomeIntroCardId
  eyebrow: string
  title: string
  description: string
  highlight: string
}

export const WELCOME_INTRO_CARDS: WelcomeIntroCard[] = [
  {
    id: "pronunciation",
    eyebrow: "Clearer speech",
    title: "Master the sounds that matter",
    description:
      "Practice the exact English vowels and consonants learners confuse most—first in clear words, then in real sentences.",
    highlight: "44 English sounds + minimal tricky pairs",
  },
  {
    id: "muscle-memory",
    eyebrow: "Physical training",
    title: "Build real muscle memory",
    description:
      "Pronunciation isn't just knowing rules—it's physical. Repeating sounds out loud trains your tongue, lips, and jaw until accurate sounds feel natural.",
    highlight: "Listen → Repeat → Lock it in",
  },
  {
    id: "confidence",
    eyebrow: "Natural flow",
    title: "Speak confidently, hesitate less",
    description:
      "When your mouth already knows how a sound feels, you stop pausing to second-guess words mid-sentence—so real conversations flow more smoothly.",
    highlight: "Less mental friction in live conversation",
  },
  {
    id: "ai-feedback",
    eyebrow: "Private coaching",
    title: "Instant on-device AI feedback",
    description:
      "Record your voice for immediate star ratings and phoneme feedback powered locally in your browser—100% private, with zero judgment.",
    highlight: "Runs privately in your browser",
  },
  {
    id: "daily-habit",
    eyebrow: "Your reward",
    title: "5 minutes a day compounds fast",
    description:
      "Short guided playlists and saved score badges let you watch tricky sounds climb from Needs Practice into 5-star strengths—making practice genuinely rewarding.",
    highlight: "Curated, adaptive & custom playlists",
  },
]

export function hasSeenWelcomeIntro(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "seen"
  } catch {
    return false
  }
}

export function markWelcomeIntroSeen(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, "seen")
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resetWelcomeIntro(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
