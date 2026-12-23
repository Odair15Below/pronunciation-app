export type Locale = "en" | "pt-BR"

export type FlagCode = "au" | "br"

export type LocaleOption = {
  code: Locale
  label: string
  shortLabel: string
  flag: FlagCode
}

export const SUPPORTED_LOCALES: readonly LocaleOption[] = [
  { code: "en", label: "English", shortLabel: "EN", flag: "au" },
  { code: "pt-BR", label: "Português (BR)", shortLabel: "PT-BR", flag: "br" },
] as const

export type FamilyId =
  | "long-vowels"
  | "short-vowels"
  | "diphthongs"
  | "consonant-pairs"
  | "other-consonants"

export type BuiltInPlaylistId =
  | "smart-needs-practice"
  | "smart-unexplored"
  | "vowel-length-contrasts"
  | "th-rl-vw-challenges"
  | "sibilants-affricates"
  | "schwa-short-vowels"

export type IntroCardId =
  | "pronunciation"
  | "muscle-memory"
  | "confidence"
  | "ai-feedback"
  | "daily-habit"

export type TourStepId =
  | "home-tabs"
  | "sound-families"
  | "listen-button"
  | "record-button"
  | "playback-controls"
  | "add-to-playlist"

export type ScoreFeedbackKey =
  | "noSpeech"
  | "spotOn"
  | "closeWord"
  | "missingPhoneme"
  | "wrongWord"
  | "sentenceGreat"
  | "sentenceRetry"

export type TranslationDictionary = {
  meta: {
    title: string
    description: string
  }
  common: {
    appName: string
    allSounds: string
    workouts: string
    sounds: string
    playlists: string
    next: string
    back: string
    finish: string
    skip: string
    cancel: string
    close: string
    reset: string
    stay: string
    listen: string
    stop: string
    speak: string
    scoring: string
    tapToStop: string
    tryAgain: string
    great: string
    closeScore: string
    myAudio: string
    heard: string
    word: string
    sentence: string
    best: string
    voiceless: string
    voiced: string
    mastered: string
    unexplored: string
    pause: string
    retryNow: string
    yes: string
    no: string
    language: string
    languageAria: string
    selectLanguage: string
    playAudioAria: string
    stopAudioAria: string
    evaluatingAria: string
    stopRecordingAria: string
    recordPronunciationAria: string
    ratedOutOfFive: string
    browserAudioUnsupported: string
    loadingSpeechModel: string
    speechModelUnavailable: string
    playbackSpeed: string
    autoPlay: string
    autoRecord: string
    autoNext: string
    soundSingular: string
    soundPlural: string
    itemSingular: string
    itemPlural: string
    pairSingular: string
    pairPlural: string
    attemptSingular: string
    attemptPlural: string
    trySingular: string
    tryPlural: string
    mixSingular: string
    mixPlural: string
    workoutSingular: string
    workoutPlural: string
  }
  header: {
    practiceMode: string
    intro: string
    takeATour: string
  }
  home: {
    practiceOverview: string
    adaptiveDrill: string
    fixWeakSpots: string
    fixWeakSpotsDesc: string
    drillWeakSpots: string
    recommendedStart: string
    recommendedStartDesc: string
    startThreeMinWorkout: string
    freshMix: string
    exploreNewSounds: string
    exploreNewSoundsDesc: string
    startFreshMix: string
    keepSharp: string
    keepSharpDesc: string
    startContrastDrill: string
    continue: string
    trySample: string
    chartMastery: string
    avg: string
    masteredOf: string
    chartMasteryProgress: string
    needsWorkSingular: string
    needsWorkPlural: string
    tapSpeakerHint: string
    browsePlaylists: string
    searchAndFilterAria: string
    searchPlaceholder: string
    searchAria: string
    clearSearch: string
    filterAll: string
    filterVowels: string
    filterConsonants: string
    filterPairs: string
    filterNeedsWork: string
    noMatchQuery: string
    noMatchFilter: string
    noMatchHint: string
    resetSearchFilters: string
    masteredRatio: string
    soundsCount: string
    trickyPairsTitle: string
    trickyPairsDescription: string
    pairsCount: string
    hearSymbolAria: string
  }
  families: Record<FamilyId, { name: string; description: string }>
  playlists: {
    title: string
    subtitle: string
    buildCustom: string
    recommendedWorkout: string
    pickedAdaptive: string
    pickedFreshMix: string
    pickedContrastDrill: string
    approxMeta: string
    startDrill: string
    customizeCopy: string
    yourMixes: string
    deleteConfirm: string
    editAria: string
    editMix: string
    deleteAria: string
    deleteMix: string
    readyToPlaySets: string
    customizeCopyAria: string
    customizeCopyTitle: string
    buildOwnMixTitle: string
    buildOwnMixDesc: string
    chooseSounds: string
    emptySelection: string
    emptyHintFallback: string
    masteredCardMeta: string
    copySuffix: string
    untitled: string
    items: Record<
      BuiltInPlaylistId,
      {
        name: string
        description: string
        badge: string
        emptyHint?: string
      }
    >
  }
  builder: {
    editTitle: string
    createTitle: string
    subtitle: string
    closeDialogAria: string
    nameLabel: string
    namePlaceholder: string
    descLabel: string
    optional: string
    descPlaceholder: string
    noneSelected: string
    selectedSummary: string
    clearAll: string
    removeSymbolAria: string
    selectedCount: string
    soundsCount: string
    enterNameHint: string
    selectOneHint: string
    readyToSave: string
    saveChanges: string
    createPlaylist: string
    addToPlaylist: string
    inOnePlaylist: string
    inManyPlaylists: string
    addSymbolAria: string
    saveSymbolToPlaylist: string
    closeMenuAria: string
    noCustomYet: string
    newPlaylistNameLabel: string
    newPlaylistNamePlaceholder: string
    createAndAdd: string
  }
  gym: {
    chooseSymbolAria: string
    practiceProgressAria: string
    watchLesson: string
    attemptStatus: string
    replayingIn: string
    triesLeft: string
    retryIn: string
    nextIn: string
    startOver: string
  }
  workout: {
    mixSounds: string
    watchSymbolLesson: string
    soundsInWorkoutAria: string
    noItemsTitle: string
    noItemsFallback: string
    backToWorkouts: string
    summaryAria: string
    completeTitle: string
    completeSummary: string
    sessionAverage: string
    recordedSummary: string
    listenOnlyTitle: string
    listenOnlyHint: string
    perSoundBreakdown: string
    itemsAndFamily: string
    listened: string
    practiceAgain: string
    progressAria: string
    finishIn: string
    nextIn: string
  }
  score: Record<ScoreFeedbackKey, string>
  whisper: {
    preparing: string
    ready: string
    offline: string
    retry: string
    dismissAria: string
  }
  mic: {
    notSupported: string
    denied: string
    generic: string
  }
  intro: {
    skip: string
    progressAria: string
    goToCardAria: string
    showMeAround: string
    startPracticing: string
    cards: Record<
      IntroCardId,
      {
        eyebrow: string
        title: string
        description: string
        highlight: string
      }
    >
    visuals: {
      longVowel: string
      shortVowel: string
      listen: string
      repeat: string
      lockIn: string
      before: string
      withHabit: string
      smoothFlow: string
      great: string
      heardPrefix: string
      onDevice: string
      perDay: string
    }
  }
  tour: {
    stepOf: string
    skipAndCloseAria: string
    skip: string
    back: string
    next: string
    finish: string
    steps: Record<TourStepId, { title: string; description: string }>
  }
}
