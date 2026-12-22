const STORAGE_KEY = "pronunciapp:onboarding:v1"

export type TourScreen = "home" | "gym"

export type TourStep = {
  id: string
  screen: TourScreen
  target: string
  title: string
  description: string
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: "home-tabs",
    screen: "home",
    target: "home-tabs",
    title: "All Sounds & Playlists",
    description:
      "Switch between All Sounds to browse the full IPA chart and Playlists for curated, adaptive, and custom practice workouts.",
  },
  {
    id: "sound-families",
    screen: "home",
    target: "sound-families",
    title: "Pick Any Sound or Tricky Pair",
    description:
      "Tap any phonetic sound or Tricky Pair card to start practicing. Saved star ratings and percentage badges track your best scores.",
  },
  {
    id: "listen-button",
    screen: "gym",
    target: "listen-button",
    title: "Hear the Model Pronunciation",
    description:
      "Press Listen to play clear model pronunciation for individual words and full practice sentences before you try them yourself.",
  },
  {
    id: "record-button",
    screen: "gym",
    target: "record-button",
    title: "Record for On-Device AI Feedback",
    description:
      "Tap Record to speak and get local on-device Whisper AI scoring with phoneme-level feedback. No microphone is needed during this tour.",
  },
  {
    id: "playback-controls",
    screen: "gym",
    target: "playback-controls",
    title: "Tune Speed & Hands-Free Flow",
    description:
      "Adjust playback speed from 0.5x to 1.5x and toggle Auto play or Auto record for smooth, hands-free repetition.",
  },
  {
    id: "add-to-playlist",
    screen: "gym",
    target: "add-to-playlist",
    title: "Save to Custom Playlists",
    description:
      "Bookmark tricky sounds straight into your own custom practice playlists so you can drill them anytime.",
  },
]

export function hasCompletedTour(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "completed"
  } catch {
    return false
  }
}

export function markTourCompleted(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, "completed")
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resetTour(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
