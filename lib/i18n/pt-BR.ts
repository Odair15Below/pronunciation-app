import type { TranslationDictionary } from "@/lib/i18n/types"

export const ptBR: TranslationDictionary = {
  meta: {
    title: "Pronunciation Gym — Prática de Sons do Inglês",
    description:
      "Pratique a pronúncia em inglês ouvindo e repetindo palavras e frases, um som fonético de cada vez.",
  },
  common: {
    appName: "Pronunciation Gym",
    allSounds: "Todos os sons",
    workouts: "Treinos",
    sounds: "Sons",
    playlists: "Playlists",
    next: "Próximo",
    back: "Voltar",
    finish: "Concluir",
    skip: "Pular",
    cancel: "Cancelar",
    close: "Fechar",
    reset: "Reiniciar",
    stay: "Ficar",
    listen: "Ouvir",
    stop: "Parar",
    speak: "Falar",
    scoring: "Avaliando…",
    tapToStop: "Toque para parar",
    tryAgain: "Tentar novamente",
    great: "Ótimo",
    closeScore: "Quase lá",
    myAudio: "Meu áudio",
    heard: "Ouvido:",
    word: "palavra",
    sentence: "frase",
    best: "Melhor {score}%",
    voiceless: "surda",
    voiced: "sonora",
    mastered: "dominados",
    unexplored: "não explorados",
    pause: "Pausar",
    retryNow: "Tentar agora",
    yes: "Sim",
    no: "Não",
    language: "Idioma",
    languageAria: "Idioma: {label}",
    selectLanguage: "Selecionar idioma da interface",
    playAudioAria: "Reproduzir áudio",
    stopAudioAria: "Parar áudio",
    evaluatingAria: "Avaliando pronúncia",
    stopRecordingAria: "Parar gravação",
    recordPronunciationAria: "Gravar sua pronúncia",
    ratedOutOfFive: "Avaliado com {stars} de 5 estrelas",
    browserAudioUnsupported:
      "Áudio não é compatível com este navegador. Tente Chrome, Edge ou Safari.",
    loadingSpeechModel: "Carregando modelo de reconhecimento de fala…",
    speechModelUnavailable:
      "Modelo de fala indisponível ({error}). O modo apenas ouvir continua ativo.",
    playbackSpeed: "Velocidade de reprodução",
    autoPlay: "Reprodução auto.",
    autoRecord: "Gravação auto.",
    autoNext: "Avançar auto.",
    soundSingular: "som",
    soundPlural: "sons",
    itemSingular: "item",
    itemPlural: "itens",
    pairSingular: "par",
    pairPlural: "pares",
    attemptSingular: "tentativa",
    attemptPlural: "tentativas",
    trySingular: "tentativa",
    tryPlural: "tentativas",
    mixSingular: "mix",
    mixPlural: "mixes",
    workoutSingular: "treino",
    workoutPlural: "treinos",
  },
  header: {
    practiceMode: "Modo de prática",
    intro: "Intro",
    takeATour: "Fazer um tour",
  },
  home: {
    practiceOverview: "Resumo da prática",
    adaptiveDrill: "Treino Adaptativo",
    fixWeakSpots: "Corrigir Pontos Fracos",
    fixWeakSpotsDesc:
      "Foque em {count} {unit} atualmente abaixo de {threshold}% até dominar.",
    drillWeakSpots: "Treinar pontos fracos",
    recommendedStart: "Início Recomendado",
    recommendedStartDesc:
      "Novo nos símbolos IPA? Comece com um treino guiado comparando vogais longas e curtas do inglês.",
    startThreeMinWorkout: "Iniciar treino de 3 min",
    freshMix: "Mix Novo",
    exploreNewSounds: "Explorar Novos Sons",
    exploreNewSoundsDesc:
      "Experimente {count} sons da tabela que você ainda não gravou.",
    startFreshMix: "Iniciar mix novo",
    keepSharp: "Manter o Ritmo",
    keepSharpDesc:
      "Você atingiu 85%+ em toda a tabela! Mantenha a memória muscular afiada com pares mínimos.",
    startContrastDrill: "Iniciar treino de contraste",
    continue: "Continuar",
    trySample: "Testar",
    chartMastery: "Domínio da Tabela",
    avg: "Média",
    masteredOf: "/ {total} dominados (≥{threshold}%)",
    chartMasteryProgress: "Progresso de domínio da tabela",
    needsWorkSingular: "{count} precisa praticar",
    needsWorkPlural: "{count} precisam praticar",
    tapSpeakerHint:
      "Toque em qualquer ícone de alto-falante abaixo para ouvir um som antes de praticar.",
    browsePlaylists: "Ver todas as playlists inteligentes e curadas",
    searchAndFilterAria: "Buscar e filtrar sons",
    searchPlaceholder:
      'Buscar por palavra em inglês ou símbolo (ex.: "world", "think", "sheep")…',
    searchAria: "Buscar sons por palavra em inglês ou símbolo fonético",
    clearSearch: "Limpar busca",
    filterAll: "Todos",
    filterVowels: "Vogais",
    filterConsonants: "Consoantes",
    filterPairs: "Pares Difíceis",
    filterNeedsWork: "Precisa Praticar",
    noMatchQuery: "Nenhum som correspondeu a “{query}”",
    noMatchFilter: "Nenhum som correspondeu a este filtro",
    noMatchHint:
      'Tente outra palavra comum em inglês (como "bird", "beach" ou "measure") ou limpe os filtros.',
    resetSearchFilters: "Limpar busca e filtros",
    masteredRatio: "{mastered}/{total} dominados",
    soundsCount: "{count} sons",
    trickyPairsTitle: "Pares Difíceis",
    trickyPairsDescription:
      "Pares mínimos que estudantes costumam confundir — compare os dois sons lado a lado.",
    pairsCount: "{count} {unit}",
    hearSymbolAria: "Ouvir /{symbol}/ como em {keyword}",
  },
  families: {
    "long-vowels": {
      name: "Vogais Longas",
      description: "Sons vocálicos sustentados — prolongue-os.",
    },
    "short-vowels": {
      name: "Vogais Curtas",
      description: "Sons vocálicos rápidos e curtos.",
    },
    diphthongs: {
      name: "Ditongos",
      description: "Vogais deslizantes que se movem entre dois sons.",
    },
    "consonant-pairs": {
      name: "Pares de Consoantes",
      description: "Parceiros surdos e sonoros — sinta a vibração.",
    },
    "other-consonants": {
      name: "Outras Consoantes",
      description: "Nasais, líquidas e semivogais — sem par de vozeamento.",
    },
  },
  playlists: {
    title: "Treinos",
    subtitle:
      "Exercícios curtos e sem usar as mãos, focados em contrastes difíceis e nos seus pontos fracos.",
    buildCustom: "Criar Playlist",
    recommendedWorkout: "Treino recomendado",
    pickedAdaptive: "Selecionado para você · Adaptativo",
    pickedFreshMix: "Selecionado para você · Mix Novo",
    pickedContrastDrill: "Selecionado para você · Contraste",
    approxMeta: "~{minutes} min · {count} {unit}",
    startDrill: "Iniciar Treino",
    customizeCopy: "Personalizar cópia",
    yourMixes: "Seus Mixes",
    deleteConfirm: "Excluir?",
    editAria: "Editar {name}",
    editMix: "Editar mix",
    deleteAria: "Excluir {name}",
    deleteMix: "Excluir mix",
    readyToPlaySets: "Séries Prontas para Praticar",
    customizeCopyAria: "Personalizar uma cópia de {name}",
    customizeCopyTitle: "Personalizar uma cópia",
    buildOwnMixTitle: "Monte Seu Próprio Mix",
    buildOwnMixDesc:
      "Combine quaisquer vogais ou consoantes para treinar em sequência em uma série personalizada.",
    chooseSounds: "Escolher sons →",
    emptySelection: "Nenhum som selecionado — toque para editar",
    emptyHintFallback: "Toque para escolher sons para este mix.",
    masteredCardMeta: "~{minutes} min · {mastered}/{total} dominados",
    copySuffix: "(Cópia)",
    untitled: "Playlist sem título",
    items: {
      "smart-needs-practice": {
        name: "Precisa Praticar",
        description:
          "Reúne automaticamente os sons que você gravou abaixo de 85% para transformar pontos fracos em pontos fortes.",
        badge: "Adaptativo",
        emptyHint:
          "Grave alguns sons primeiro — qualquer som abaixo de 85% aparece aqui automaticamente.",
      },
      "smart-unexplored": {
        name: "Sons Não Explorados",
        description:
          "Uma mistura equilibrada de sons que você ainda não gravou, selecionados entre as famílias.",
        badge: "Mix Novo",
        emptyHint:
          "Você já praticou todos os sons da tabela! Experimente Precisa Praticar ou um treino curado.",
      },
      "vowel-length-contrasts": {
        name: "Contrastes de Duração Vocálica",
        description:
          "Afie o ouvido e a mandíbula entre vogais longas sustentadas e suas versões curtas.",
        badge: "Curada",
      },
      "th-rl-vw-challenges": {
        name: "Desafios de TH, R/L e V/W",
        description:
          "Pratique os posicionamentos de consoantes em inglês mais confundidos em uma série focada.",
        badge: "Curada",
      },
      "sibilants-affricates": {
        name: "Sibilantes e Contrastes Sh/Ch",
        description:
          "Controle o fluxo de ar e o vozeamento entre sibilantes e os pares ch/j.",
        badge: "Curada",
      },
      "schwa-short-vowels": {
        name: "Schwa e Vogais Curtas do Dia a Dia",
        description:
          "Domine o ritmo átono natural e as vogais curtas essenciais da fala cotidiana.",
        badge: "Curada",
      },
    },
  },
  builder: {
    editTitle: "Editar Playlist",
    createTitle: "Criar Playlist de Prática",
    subtitle:
      "Escolha os sons IPA que você quer treinar juntos em um único treino guiado.",
    closeDialogAria: "Fechar janela",
    nameLabel: "Nome da playlist",
    namePlaceholder: "ex.: Aquecimento Matinal de Vogais",
    descLabel: "Descrição curta",
    optional: "(opcional)",
    descPlaceholder: "ex.: Foco em vogais longas vs. curtas",
    noneSelected: "Nenhum som selecionado ainda — escolha pelo menos um abaixo",
    selectedSummary: "{count} {unit} selecionado(s)",
    clearAll: "Limpar tudo",
    removeSymbolAria: "Remover /{symbol}/",
    selectedCount: "{count} selecionado(s)",
    soundsCount: "{count} sons",
    enterNameHint: "Digite um nome para salvar a playlist.",
    selectOneHint: "Selecione pelo menos um som IPA.",
    readyToSave: "Pronto para salvar.",
    saveChanges: "Salvar Alterações",
    createPlaylist: "Criar Playlist",
    addToPlaylist: "Adicionar à playlist",
    inOnePlaylist: "Em 1 playlist",
    inManyPlaylists: "Em {count} playlists",
    addSymbolAria: "Adicionar /{symbol}/ à playlist",
    saveSymbolToPlaylist: "Salvar /{symbol}/ na playlist",
    closeMenuAria: "Fechar menu de playlists",
    noCustomYet:
      "Nenhuma playlist personalizada ainda. Crie uma abaixo para salvar /{symbol}/.",
    newPlaylistNameLabel: "Nome da nova playlist",
    newPlaylistNamePlaceholder: "Nome da nova playlist…",
    createAndAdd: "Criar e adicionar",
  },
  gym: {
    chooseSymbolAria: "Escolha um símbolo fonético",
    practiceProgressAria: "Progresso da prática",
    watchLesson: "Ver aula",
    attemptStatus: "Tentativa {attempt} de {max}",
    replayingIn: "Repetindo e gravando em {seconds}s",
    triesLeft: "{left} {unit} restante(s)",
    retryIn: "Repetir em {seconds}s",
    nextIn: "Próximo em {seconds}s",
    startOver: "Recomeçar",
  },
  workout: {
    mixSounds: "Misturar sons",
    watchSymbolLesson: "Ver aula de /{symbol}/",
    soundsInWorkoutAria: "Sons neste treino",
    noItemsTitle: "Nenhum item neste treino",
    noItemsFallback:
      "Adicione pelo menos um som a esta playlist para começar a praticar.",
    backToWorkouts: "Voltar aos Treinos",
    summaryAria: "Resumo do treino",
    completeTitle: "Treino Concluído!",
    completeSummary:
      "Você concluiu {total} {itemUnit} em {sounds} {soundUnit} de {name}.",
    sessionAverage: "Média da Sessão",
    recordedSummary:
      "Gravados {recorded} de {total} itens ({attempts} {unit})",
    listenOnlyTitle: "Treino de escuta concluído",
    listenOnlyHint:
      "Ótimo treino auditivo! Grave alguns itens na próxima rodada para receber pontuações e avaliações por som.",
    perSoundBreakdown: "Desempenho por Som",
    itemsAndFamily: "{count} {unit} · {family}",
    listened: "Ouvido",
    practiceAgain: "Praticar Novamente",
    progressAria: "Progresso do treino",
    finishIn: "Concluir em {seconds}s",
    nextIn: "Próximo em {seconds}s",
  },
  score: {
    noSpeech:
      "Nenhuma fala detectada. Tente falar um pouco mais alto ou mais perto do microfone.",
    spotOn: "Perfeito! Pronúncia clara de /{symbol}/.",
    closeWord: 'Quase! Ouvi "{heard}" — muito parecido com "{target}".',
    missingPhoneme:
      'Ouvi "{heard}" em vez de "{target}" — foque no som /{symbol}/.',
    wrongWord:
      'Ouvi "{heard}" em vez de "{target}". Ouça novamente e tente outra vez.',
    sentenceGreat: "Ótima fluência! Acertou {matched} de {total} palavras.",
    sentenceRetry:
      "Acertou {matched} de {total} palavras. Fale mais devagar e enfatize /{symbol}/.",
  },
  whisper: {
    preparing: "Preparando IA de fala…",
    ready: "IA de fala pronta",
    offline: "IA de fala offline · Modo apenas ouvir",
    retry: "Tentar novamente",
    dismissAria: "Dispensar aviso da IA de fala",
  },
  mic: {
    notSupported: "A gravação de microfone não é compatível com este navegador.",
    denied:
      "O acesso ao microfone foi negado. Ative a permissão do microfone para avaliar sua pronúncia.",
    generic: "Não foi possível acessar o microfone.",
  },
  intro: {
    skip: "Pular",
    progressAria: "Progresso da introdução",
    goToCardAria: "Ir para o cartão {index} de {total}",
    showMeAround: "Mostrar como funciona",
    startPracticing: "Começar a praticar",
    cards: {
      pronunciation: {
        eyebrow: "Fala mais clara",
        title: "Domine os sons que importam",
        description:
          "Pratique exatamente as vogais e consoantes do inglês que estudantes mais confundem — primeiro em palavras claras, depois em frases reais.",
        highlight: "44 sons do inglês + pares mínimos difíceis",
      },
      "muscle-memory": {
        eyebrow: "Treino físico",
        title: "Construa memória muscular real",
        description:
          "Pronúncia não é só saber regras — é físico. Repetir sons em voz alta treina língua, lábios e mandíbula até os sons corretos ficarem naturais.",
        highlight: "Ouvir → Repetir → Fixar",
      },
      confidence: {
        eyebrow: "Fluência natural",
        title: "Fale com confiança, hesite menos",
        description:
          "Quando sua boca já sabe como um som se forma, você para de hesitar no meio das frases — e as conversas reais fluem com muito mais naturalidade.",
        highlight: "Menos esforço mental em conversas reais",
      },
      "ai-feedback": {
        eyebrow: "Feedback privado",
        title: "Avaliação instantânea por IA local",
        description:
          "Grave sua voz para receber estrelas e feedback de fonemas localmente no seu navegador — 100% privado e sem julgamentos.",
        highlight: "Roda de forma privada no seu navegador",
      },
      "daily-habit": {
        eyebrow: "Sua evolução",
        title: "5 minutos por dia fazem diferença",
        description:
          "Playlists curtas e notas salvas permitem ver sons difíceis evoluindo de Precisa Praticar até 5 estrelas — tornando o treino recompensador.",
        highlight: "Playlists curadas, adaptativas e personalizadas",
      },
    },
    visuals: {
      longVowel: "vogal longa",
      shortVowel: "vogal curta",
      listen: "Ouvir",
      repeat: "Repetir",
      lockIn: "Fixar",
      before: "Antes",
      withHabit: "Com hábito",
      smoothFlow: "Fluxo leve e natural",
      great: "Ótimo",
      heardPrefix: "Ouvido:",
      onDevice: "100% privado · no dispositivo",
      perDay: "5 min / dia",
    },
  },
  tour: {
    stepOf: "Passo {current} de {total}",
    skipAndCloseAria: "Pular e fechar o tour",
    skip: "Pular",
    back: "Voltar",
    next: "Próximo",
    finish: "Concluir",
    steps: {
      "home-tabs": {
        title: "Todos os Sons e Playlists",
        description:
          "Alterne entre Todos os Sons para explorar a tabela IPA completa e Playlists para treinos curados, adaptativos e personalizados.",
      },
      "sound-families": {
        title: "Escolha Qualquer Som ou Par Difícil",
        description:
          "Toque em qualquer som fonético ou cartão de Pares Difíceis para começar a praticar. Estrelas e porcentagens salvas mostram suas melhores notas.",
      },
      "listen-button": {
        title: "Ouça a Pronúncia Modelo",
        description:
          "Pressione Ouvir para reproduzir uma pronúncia clara em palavras individuais e frases completas antes de tentar.",
      },
      "record-button": {
        title: "Grave para Receber Feedback da IA",
        description:
          "Toque em Falar para gravar e receber avaliação local com IA Whisper e dicas de fonemas. Não é preciso microfone durante este tour.",
      },
      "playback-controls": {
        title: "Ajuste a Velocidade e o Fluxo",
        description:
          "Ajuste a velocidade de 0.5x a 1.5x e ative Reprodução auto. ou Gravação auto. para repetir sem usar as mãos.",
      },
      "add-to-playlist": {
        title: "Salve em Playlists Personalizadas",
        description:
          "Salve sons difíceis diretamente nas suas próprias playlists para treiná-los quando quiser.",
      },
    },
  },
}
