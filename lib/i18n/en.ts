import type { TranslationDictionary } from "@/lib/i18n/types"

export const en: TranslationDictionary = {
  meta: {
    title: "Pronunciation Gym — English Sounds Practice",
    description:
      "Practice English pronunciation by listening and repeating words and sentences, one phonetic sound at a time.",
  },
  common: {
    appName: "Pronunciation Gym",
    allSounds: "All sounds",
    workouts: "Workouts",
    sounds: "Sounds",
    playlists: "Playlists",
    next: "Next",
    back: "Back",
    finish: "Finish",
    skip: "Skip",
    cancel: "Cancel",
    close: "Close",
    reset: "Reset",
    stay: "Stay",
    listen: "Listen",
    stop: "Stop",
    speak: "Speak",
    scoring: "Scoring…",
    tapToStop: "Tap to stop",
    tryAgain: "Try again",
    great: "Great",
    closeScore: "Close",
    myAudio: "My audio",
    heard: "Heard:",
    word: "word",
    sentence: "sentence",
    best: "Best {score}%",
    voiceless: "voiceless",
    voiced: "voiced",
    mastered: "mastered",
    unexplored: "unexplored",
    pause: "Pause",
    retryNow: "Retry now",
    yes: "Yes",
    no: "No",
    language: "Language",
    languageAria: "Language: {label}",
    selectLanguage: "Select interface language",
    playAudioAria: "Play audio",
    stopAudioAria: "Stop audio",
    evaluatingAria: "Evaluating pronunciation",
    stopRecordingAria: "Stop recording",
    recordPronunciationAria: "Record your pronunciation",
    ratedOutOfFive: "Rated {stars} out of 5 stars",
    browserAudioUnsupported:
      "Audio isn't supported in this browser. Try Chrome, Edge, or Safari.",
    loadingSpeechModel: "Loading speech recognition model…",
    speechModelUnavailable:
      "Speech model unavailable ({error}). Listen-only mode is still active.",
    playbackSpeed: "Playback speed",
    autoPlay: "Auto play",
    autoRecord: "Auto record",
    autoNext: "Auto next",
    soundSingular: "sound",
    soundPlural: "sounds",
    itemSingular: "item",
    itemPlural: "items",
    pairSingular: "pair",
    pairPlural: "pairs",
    attemptSingular: "attempt",
    attemptPlural: "attempts",
    trySingular: "try",
    tryPlural: "tries",
    mixSingular: "mix",
    mixPlural: "mixes",
    workoutSingular: "workout",
    workoutPlural: "workouts",
  },
  header: {
    practiceMode: "Practice mode",
    intro: "Intro",
    takeATour: "Take a tour",
  },
  home: {
    practiceOverview: "Practice overview",
    adaptiveDrill: "Adaptive Drill",
    fixWeakSpots: "Fix Weak Spots",
    fixWeakSpotsDesc:
      "Focus on {count} {unit} currently under {threshold}% until they click.",
    drillWeakSpots: "Drill weak spots",
    recommendedStart: "Recommended Start",
    recommendedStartDesc:
      "New to IPA symbols? Start with a short guided workout comparing held vs. short English vowels.",
    startThreeMinWorkout: "Start 3-min workout",
    freshMix: "Fresh Mix",
    exploreNewSounds: "Explore New Sounds",
    exploreNewSoundsDesc:
      "Try {count} sounds across the chart that you haven't recorded yet.",
    startFreshMix: "Start fresh mix",
    keepSharp: "Keep Sharp",
    keepSharpDesc:
      "You've scored 85%+ across the chart! Keep your muscle memory sharp with minimal pairs.",
    startContrastDrill: "Start contrast drill",
    continue: "Continue",
    trySample: "Try",
    chartMastery: "Chart Mastery",
    avg: "Avg",
    masteredOf: "/ {total} mastered (≥{threshold}%)",
    chartMasteryProgress: "Chart mastery progress",
    needsWorkSingular: "{count} needs work",
    needsWorkPlural: "{count} need work",
    tapSpeakerHint:
      "Tap any speaker icon below to hear a sound before practicing.",
    browsePlaylists: "Browse all smart & curated playlists",
    searchAndFilterAria: "Search and filter sounds",
    searchPlaceholder:
      'Search by any English word or symbol (e.g. "world", "think", "sheep")…',
    searchAria: "Search sounds by English word or phonetic symbol",
    clearSearch: "Clear search",
    filterAll: "All",
    filterVowels: "Vowels",
    filterConsonants: "Consonants",
    filterPairs: "Tricky Pairs",
    filterNeedsWork: "Needs Work",
    noMatchQuery: "No sounds matched “{query}”",
    noMatchFilter: "No sounds matched this filter",
    noMatchHint:
      'Try another everyday English word (like "bird", "beach", or "measure") or reset filters.',
    resetSearchFilters: "Reset search & filters",
    masteredRatio: "{mastered}/{total} mastered",
    soundsCount: "{count} sounds",
    trickyPairsTitle: "Tricky Pairs",
    trickyPairsDescription:
      "Minimal pairs learners often confuse — compare both sounds side by side.",
    pairsCount: "{count} {unit}",
    hearSymbolAria: "Hear /{symbol}/ as in {keyword}",
  },
  families: {
    "long-vowels": {
      name: "Long Vowels",
      description: "Held vowel sounds — stretch them out.",
    },
    "short-vowels": {
      name: "Short Vowels",
      description: "Quick, clipped vowel sounds.",
    },
    diphthongs: {
      name: "Diphthongs",
      description: "Gliding vowels that move between two sounds.",
    },
    "consonant-pairs": {
      name: "Consonant Pairs",
      description: "Voiceless and voiced partners — feel the buzz.",
    },
    "other-consonants": {
      name: "Other Consonants",
      description: "Nasals, liquids, and glides — no voicing partner.",
    },
  },
  playlists: {
    title: "Workouts",
    subtitle:
      "Short, hands-free drills built around tricky contrasts and your weak spots.",
    buildCustom: "Build Custom",
    recommendedWorkout: "Recommended workout",
    pickedAdaptive: "Picked for you · Adaptive",
    pickedFreshMix: "Picked for you · Fresh Mix",
    pickedContrastDrill: "Picked for you · Contrast Drill",
    approxMeta: "~{minutes} min · {count} {unit}",
    startDrill: "Start Drill",
    customizeCopy: "Customize copy",
    yourMixes: "Your Mixes",
    deleteConfirm: "Delete?",
    editAria: "Edit {name}",
    editMix: "Edit mix",
    deleteAria: "Delete {name}",
    deleteMix: "Delete mix",
    readyToPlaySets: "Ready-to-Play Sets",
    customizeCopyAria: "Customize a copy of {name}",
    customizeCopyTitle: "Customize a copy",
    buildOwnMixTitle: "Build Your Own Mix",
    buildOwnMixDesc:
      "Combine any vowels or consonants you want to drill back-to-back into a custom set.",
    chooseSounds: "Choose sounds →",
    emptySelection: "No sounds selected — tap to edit",
    emptyHintFallback: "Tap to pick sounds for this mix.",
    masteredCardMeta: "~{minutes} min · {mastered}/{total} mastered",
    copySuffix: "(Copy)",
    untitled: "Untitled Playlist",
    items: {
      "smart-needs-practice": {
        name: "Needs Practice",
        description:
          "Automatically gathers sounds you've recorded below 85% so you can turn weak spots into strengths.",
        badge: "Adaptive",
        emptyHint:
          "Record a few sounds first — any sound scoring under 85% appears here automatically.",
      },
      "smart-unexplored": {
        name: "Unexplored Sounds",
        description:
          "A balanced mix of sounds you haven't recorded yet, sampled across sound families.",
        badge: "Fresh Mix",
        emptyHint:
          "You've practiced every sound in the chart! Try Needs Practice or a curated workout.",
      },
      "vowel-length-contrasts": {
        name: "Vowel Length Contrasts",
        description:
          "Sharpen the ear and jaw between long held vowels and crisp short counterparts.",
        badge: "Curated",
      },
      "th-rl-vw-challenges": {
        name: "TH, R/L & V/W Challenges",
        description:
          "Target the most commonly confused English consonant placements in one focused set.",
        badge: "Curated",
      },
      "sibilants-affricates": {
        name: "Sibilants & Sh/Ch Contrasts",
        description:
          "Control airflow and voicing across crisp sibilants and explosive ch/j pairs.",
        badge: "Curated",
      },
      "schwa-short-vowels": {
        name: "Everyday Schwa & Short Vowels",
        description:
          "Master natural unstressed rhythm and core short vowels used in everyday speech.",
        badge: "Curated",
      },
    },
  },
  builder: {
    editTitle: "Edit Playlist",
    createTitle: "Create Practice Playlist",
    subtitle:
      "Choose the IPA sounds you want to drill together in one guided workout.",
    closeDialogAria: "Close dialog",
    nameLabel: "Playlist name",
    namePlaceholder: "e.g. Morning Vowel Warmup",
    descLabel: "Short description",
    optional: "(optional)",
    descPlaceholder: "e.g. Focus on tense vs lax vowels",
    noneSelected: "No sounds selected yet — pick at least one below",
    selectedSummary: "{count} {unit} selected",
    clearAll: "Clear all",
    removeSymbolAria: "Remove /{symbol}/",
    selectedCount: "{count} selected",
    soundsCount: "{count} sounds",
    enterNameHint: "Enter a playlist name to save.",
    selectOneHint: "Select at least one IPA sound.",
    readyToSave: "Ready to save.",
    saveChanges: "Save Changes",
    createPlaylist: "Create Playlist",
    addToPlaylist: "Add to playlist",
    inOnePlaylist: "In 1 playlist",
    inManyPlaylists: "In {count} playlists",
    addSymbolAria: "Add /{symbol}/ to playlist",
    saveSymbolToPlaylist: "Save /{symbol}/ to playlist",
    closeMenuAria: "Close playlist menu",
    noCustomYet: "No custom playlists yet. Create one below to save /{symbol}/.",
    newPlaylistNameLabel: "New playlist name",
    newPlaylistNamePlaceholder: "New playlist name…",
    createAndAdd: "Create & add",
  },
  gym: {
    chooseSymbolAria: "Choose a phonetic symbol",
    practiceProgressAria: "Practice progress",
    watchLesson: "Watch lesson",
    attemptStatus: "Attempt {attempt} of {max}",
    replayingIn: "Replaying & recording in {seconds}s",
    triesLeft: "{left} {unit} left",
    retryIn: "Retry in {seconds}s",
    nextIn: "Next in {seconds}s",
    startOver: "Start over",
  },
  workout: {
    mixSounds: "Mix sounds",
    watchSymbolLesson: "Watch /{symbol}/ lesson",
    soundsInWorkoutAria: "Sounds in this workout",
    noItemsTitle: "No items in this workout",
    noItemsFallback:
      "Add at least one sound to this playlist to begin practicing.",
    backToWorkouts: "Back to Workouts",
    summaryAria: "Workout summary",
    completeTitle: "Workout Complete!",
    completeSummary: "Finished {total} {itemUnit} across {sounds} {soundUnit} in {name}.",
    sessionAverage: "Session Average",
    recordedSummary: "Recorded {recorded} of {total} items ({attempts} {unit})",
    listenOnlyTitle: "Listen-only workout complete",
    listenOnlyHint:
      "Great ear training! Record a few items next round to get pronunciation scores and per-sound ratings.",
    perSoundBreakdown: "Per-Sound Breakdown",
    itemsAndFamily: "{count} {unit} · {family}",
    listened: "Listened",
    practiceAgain: "Practice Again",
    progressAria: "Workout progress",
    finishIn: "Finish in {seconds}s",
    nextIn: "Next in {seconds}s",
  },
  score: {
    noSpeech:
      "No speech detected. Try speaking a bit louder or closer to the mic.",
    spotOn: "Spot on! Clear /{symbol}/ pronunciation.",
    closeWord: 'Close! Heard "{heard}" — very similar to "{target}".',
    missingPhoneme:
      'Heard "{heard}" instead of "{target}" — focus on the /{symbol}/ sound.',
    wrongWord:
      'Heard "{heard}" instead of "{target}". Listen again and retry.',
    sentenceGreat: "Great fluency! Matched {matched} of {total} words.",
    sentenceRetry:
      "Matched {matched} of {total} words. Slow down and emphasize /{symbol}/.",
  },
  whisper: {
    preparing: "Preparing speech AI…",
    ready: "Speech AI ready",
    offline: "Speech AI offline · Listen-only mode",
    retry: "Retry",
    dismissAria: "Dismiss speech AI status",
  },
  mic: {
    notSupported: "Microphone recording is not supported in this browser.",
    denied:
      "Microphone access was denied. Enable mic permissions to rate your pronunciation.",
    generic: "Could not access microphone.",
  },
  intro: {
    skip: "Skip",
    progressAria: "Introduction progress",
    goToCardAria: "Go to card {index} of {total}",
    showMeAround: "Show me around",
    startPracticing: "Start practicing",
    cards: {
      pronunciation: {
        eyebrow: "Clearer speech",
        title: "Master the sounds that matter",
        description:
          "Practice the exact English vowels and consonants learners confuse most—first in clear words, then in real sentences.",
        highlight: "44 English sounds + minimal tricky pairs",
      },
      "muscle-memory": {
        eyebrow: "Physical training",
        title: "Build real muscle memory",
        description:
          "Pronunciation isn't just knowing rules—it's physical. Repeating sounds out loud trains your tongue, lips, and jaw until accurate sounds feel natural.",
        highlight: "Listen → Repeat → Lock it in",
      },
      confidence: {
        eyebrow: "Natural flow",
        title: "Speak confidently, hesitate less",
        description:
          "When your mouth already knows how a sound feels, you stop pausing to second-guess words mid-sentence—so real conversations flow more smoothly.",
        highlight: "Less mental friction in live conversation",
      },
      "ai-feedback": {
        eyebrow: "Private coaching",
        title: "Instant on-device AI feedback",
        description:
          "Record your voice for immediate star ratings and phoneme feedback powered locally in your browser—100% private, with zero judgment.",
        highlight: "Runs privately in your browser",
      },
      "daily-habit": {
        eyebrow: "Your reward",
        title: "5 minutes a day compounds fast",
        description:
          "Short guided playlists and saved score badges let you watch tricky sounds climb from Needs Practice into 5-star strengths—making practice genuinely rewarding.",
        highlight: "Curated, adaptive & custom playlists",
      },
    },
    visuals: {
      longVowel: "long vowel",
      shortVowel: "short vowel",
      listen: "Listen",
      repeat: "Repeat",
      lockIn: "Lock in",
      before: "Before",
      withHabit: "With habit",
      smoothFlow: "Smooth, natural flow",
      great: "Great",
      heardPrefix: "Heard:",
      onDevice: "100% private · on-device",
      perDay: "5 min / day",
    },
  },
  tour: {
    stepOf: "Step {current} of {total}",
    skipAndCloseAria: "Skip and close tour",
    skip: "Skip",
    back: "Back",
    next: "Next",
    finish: "Finish",
    steps: {
      "home-tabs": {
        title: "All Sounds & Playlists",
        description:
          "Switch between All Sounds to browse the full IPA chart and Playlists for curated, adaptive, and custom practice workouts.",
      },
      "sound-families": {
        title: "Pick Any Sound or Tricky Pair",
        description:
          "Tap any phonetic sound or Tricky Pair card to start practicing. Saved star ratings and percentage badges track your best scores.",
      },
      "listen-button": {
        title: "Hear the Model Pronunciation",
        description:
          "Press Listen to play clear model pronunciation for individual words and full practice sentences before you try them yourself.",
      },
      "record-button": {
        title: "Record for On-Device AI Feedback",
        description:
          "Tap Record to speak and get local on-device Whisper AI scoring with phoneme-level feedback. No microphone is needed during this tour.",
      },
      "playback-controls": {
        title: "Tune Speed & Hands-Free Flow",
        description:
          "Adjust playback speed from 0.5x to 1.5x and toggle Auto play or Auto record for smooth, hands-free repetition.",
      },
      "add-to-playlist": {
        title: "Save to Custom Playlists",
        description:
          "Bookmark tricky sounds straight into your own custom practice playlists so you can drill them anytime.",
      },
    },
  },
}
