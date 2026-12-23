import { useCallback, useEffect, useRef, useState } from "react"
import { SoundDirectory, type HomeTab } from "@/components/sound-directory"
import { PronunciationGym } from "@/components/pronunciation-gym"
import { PlaylistWorkout } from "@/components/playlist-workout"
import { OnboardingTour } from "@/components/onboarding-tour"
import { WelcomeIntro } from "@/components/welcome-intro"
import { WhisperPreloadBar } from "@/components/whisper-preload-bar"
import { type TourScreen } from "@/lib/onboarding-tour"
import { hasSeenWelcomeIntro } from "@/lib/welcome-intro"
import { preloadWhisperModel } from "@/lib/use-speech-recognition"
import { recordLastVisitedSound } from "@/lib/score-storage"
import type { Playlist } from "@/lib/playlists"

type ActiveView =
  | { kind: "home"; tab: HomeTab }
  | { kind: "gym"; familyId: string; symbol: string }
  | { kind: "playlist"; playlist: Playlist }

const SAMPLE_TOUR_SOUND = { familyId: "long-vowels", symbol: "iː" } as const

export default function App() {
  const [view, setView] = useState<ActiveView>({ kind: "home", tab: "sounds" })
  const [introOpen, setIntroOpen] = useState<boolean>(() => !hasSeenWelcomeIntro())
  const [tourOpen, setTourOpen] = useState<boolean>(false)

  const preTourViewRef = useRef<ActiveView | null>(null)
  const tourNavigatedToGymRef = useRef(false)

  useEffect(() => {
    preloadWhisperModel()
  }, [])

  const handleStartIntro = useCallback(() => {
    setIntroOpen(true)
  }, [])

  const handleStartTour = useCallback(() => {
    preTourViewRef.current = view
    tourNavigatedToGymRef.current = false
    setTourOpen(true)
  }, [view])

  const handleEnsureHomeSoundsTab = useCallback(() => {
    setView((current) =>
      current.kind === "home" && current.tab === "sounds"
        ? current
        : { kind: "home", tab: "sounds" },
    )
  }, [])

  const handleEnsureSampleGymSound = useCallback(() => {
    setView((current) => {
      if (current.kind === "gym") return current
      tourNavigatedToGymRef.current = true
      return {
        kind: "gym",
        familyId: SAMPLE_TOUR_SOUND.familyId,
        symbol: SAMPLE_TOUR_SOUND.symbol,
      }
    })
  }, [])

  const handleRestoreAfterTour = useCallback(() => {
    if (tourNavigatedToGymRef.current || preTourViewRef.current) {
      const targetView = preTourViewRef.current ?? { kind: "home", tab: "sounds" }
      setView(targetView)
    }
    preTourViewRef.current = null
    tourNavigatedToGymRef.current = false
  }, [])

  const activeScreen: TourScreen = view.kind === "gym" ? "gym" : "home"

  return (
    <>
      <WhisperPreloadBar showLabel={view.kind === "home"} />

      {view.kind === "home" ? (
        <SoundDirectory
          activeTab={view.tab}
          onTabChange={(tab) => setView({ kind: "home", tab })}
          onSelect={(familyId, symbol) => {
            recordLastVisitedSound(familyId, symbol)
            setView({ kind: "gym", familyId, symbol })
          }}
          onStartPlaylist={(playlist) => setView({ kind: "playlist", playlist })}
          onStartIntro={handleStartIntro}
          onStartTour={handleStartTour}
        />
      ) : view.kind === "gym" ? (
        <PronunciationGym
          familyId={view.familyId}
          initialSymbol={view.symbol}
          onBack={() => setView({ kind: "home", tab: "sounds" })}
        />
      ) : (
        <PlaylistWorkout
          playlist={view.playlist}
          onBack={() => setView({ kind: "home", tab: "playlists" })}
        />
      )}

      <WelcomeIntro
        open={introOpen}
        onOpenChange={setIntroOpen}
        onStartTour={handleStartTour}
      />

      <OnboardingTour
        open={tourOpen}
        onOpenChange={setTourOpen}
        activeScreen={activeScreen}
        onEnsureHomeSoundsTab={handleEnsureHomeSoundsTab}
        onEnsureSampleGymSound={handleEnsureSampleGymSound}
        onRestoreAfterTour={handleRestoreAfterTour}
      />
    </>
  )
}
