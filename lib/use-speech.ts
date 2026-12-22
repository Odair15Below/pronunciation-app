import { useCallback, useEffect, useRef, useState } from "react"

/**
 * Keeps the OS audio output endpoint (Windows WASAPI / Bluetooth / CoreAudio)
 * awake during active practice sessions using an imperceptible (-100 dB) signal,
 * preventing the audio driver from sleeping between words and clipping the
 * first 100–200ms of an utterance. Automatically suspends after 30s of idle time.
 */
const KEEP_WARM_IDLE_MS = 30_000
const COLD_HARDWARE_LEAD_IN_MS = 150
const CANCEL_FLUSH_LEAD_IN_MS = 90
const WARM_QUEUE_LEAD_IN_MS = 45

let warmAudioCtx: AudioContext | null = null
let warmOscillator: OscillatorNode | null = null
let warmSuspendTimer: number | null = null
let forceColdNextSpeak = false
let speechEnginePrimed = false

/**
 * Signals that another audio subsystem (such as microphone capture closing)
 * may have reset the OS / Bluetooth audio profile, so the next TTS playback
 * should use the full hardware warm-up cushion.
 */
export function markAudioOutputCold(): void {
  forceColdNextSpeak = true
}

function scheduleWarmAudioSuspend() {
  if (typeof window === "undefined") return
  if (warmSuspendTimer !== null) {
    window.clearTimeout(warmSuspendTimer)
  }
  warmSuspendTimer = window.setTimeout(() => {
    warmSuspendTimer = null
    if (warmAudioCtx && warmAudioCtx.state === "running") {
      void warmAudioCtx.suspend().catch(() => {})
    }
  }, KEEP_WARM_IDLE_MS)
}

function ensureAudioOutputWarm(): { wasCold: boolean; ready: Promise<void> } {
  if (typeof window === "undefined") {
    return { wasCold: false, ready: Promise.resolve() }
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

  if (!AudioCtx) {
    const wasCold = forceColdNextSpeak
    forceColdNextSpeak = false
    return { wasCold, ready: Promise.resolve() }
  }

  try {
    if (!warmAudioCtx || warmAudioCtx.state === "closed") {
      const ctx = new AudioCtx()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      // Non-zero (-100 dB) so OS audio drivers don't optimize away digital silence,
      // while completely imperceptible to human ears.
      osc.frequency.value = 20
      gain.gain.value = 0.00001
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      warmAudioCtx = ctx
      warmOscillator = osc
    }

    scheduleWarmAudioSuspend()

    const ctx = warmAudioCtx
    const wasCold = forceColdNextSpeak || ctx.state !== "running"
    forceColdNextSpeak = false

    if (ctx.state === "suspended") {
      const ready = ctx.resume().catch(() => {})
      return { wasCold: true, ready }
    }

    return { wasCold, ready: Promise.resolve() }
  } catch {
    forceColdNextSpeak = false
    return { wasCold: false, ready: Promise.resolve() }
  }
}

function pickPreferredEnglishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null

  // 1. Prefer Chromium/Google or Natural neural voices first — they stream
  //    through the browser audio mixer and avoid legacy Windows SAPI5 clipping.
  return (
    voices.find((v) => /en-GB/i.test(v.lang) && /Google|Natural|Neural/i.test(v.name)) ||
    voices.find((v) => /en-US/i.test(v.lang) && /Google|Natural|Neural/i.test(v.name)) ||
    // 2. High-quality macOS / non-Microsoft local English voices
    voices.find(
      (v) => /^en-(GB|US|AU)/i.test(v.lang) && !/Microsoft/i.test(v.name) && /Daniel|Samantha|Karen|Serena|Female/i.test(v.name),
    ) ||
    voices.find((v) => /^en-(GB|US)/i.test(v.lang) && !/Microsoft/i.test(v.name)) ||
    // 3. Windows Microsoft English voices (prefer clearer UK/US voices before generic fallback)
    voices.find((v) => /en-GB/i.test(v.lang) && /Hazel|Sonia|Libby|Ryan|Susan/i.test(v.name)) ||
    voices.find((v) => /en-US/i.test(v.lang) && /Aria|Jenny|Guy|Zira|Mark|David/i.test(v.name)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    voices[0] ||
    null
  )
}

/**
 * Small wrapper around the browser Web Speech Synthesis API.
 * Warms the OS audio output channel and avoids synchronous cancel/speak races
 * so the opening phoneme of words and sentences is never clipped.
 */
export function useSpeech() {
  const [supported, setSupported] = useState(true)
  const [speaking, setSpeaking] = useState(false)
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const speakTimerRef = useRef<number | null>(null)
  const requestSeqRef = useRef(0)

  const refreshVoice = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null
    const picked = pickPreferredEnglishVoice(window.speechSynthesis.getVoices())
    if (picked) {
      voiceRef.current = picked
    }
    return voiceRef.current
  }, [])

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false)
      return
    }

    refreshVoice()
    window.speechSynthesis.addEventListener("voiceschanged", refreshVoice)

    // Pre-warm the audio output channel & TTS engine on entering a practice view
    // when user activation is already active from clicking into the sound/playlist.
    const hasActivation =
      typeof navigator !== "undefined" &&
      "userActivation" in navigator &&
      Boolean((navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation?.hasBeenActive)

    if (hasActivation) {
      void ensureAudioOutputWarm()
    }

    let primeTimer: number | null = null
    if (!speechEnginePrimed) {
      primeTimer = window.setTimeout(() => {
        if (speechEnginePrimed) return
        const synth = window.speechSynthesis
        if (!synth.speaking && !synth.pending) {
          speechEnginePrimed = true
          try {
            const primer = new SpeechSynthesisUtterance(" ")
            primer.volume = 0
            primer.rate = 2
            synth.speak(primer)
          } catch {
            // Ignore primer errors
          }
        }
      }, 60)
    }

    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", refreshVoice)
      if (primeTimer !== null) {
        window.clearTimeout(primeTimer)
      }
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current)
        speakTimerRef.current = null
      }
      // Keep warmOscillator referenced so bundlers/GC never drop it while warmAudioCtx lives
      void warmOscillator
    }
  }, [refreshVoice])

  const stop = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return
    requestSeqRef.current += 1
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current)
      speakTimerRef.current = null
    }
    utteranceRef.current = null

    const synth = window.speechSynthesis
    if (synth.speaking || synth.pending || synth.paused) {
      synth.cancel()
    }
    setSpeaking(false)
  }, [])

  const speak = useCallback(
    (text: string, rate = 1, onEnd?: () => void) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return

      const seq = ++requestSeqRef.current
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current)
        speakTimerRef.current = null
      }

      const synth = window.speechSynthesis
      const hadActiveSpeech = synth.speaking || synth.pending || synth.paused
      if (hadActiveSpeech) {
        synth.cancel()
      }
      if (synth.paused) {
        synth.resume()
      }

      speechEnginePrimed = true
      setSpeaking(true)

      const { wasCold, ready } = ensureAudioOutputWarm()
      const leadInMs = wasCold
        ? COLD_HARDWARE_LEAD_IN_MS
        : hadActiveSpeech
          ? CANCEL_FLUSH_LEAD_IN_MS
          : WARM_QUEUE_LEAD_IN_MS

      void ready.finally(() => {
        if (seq !== requestSeqRef.current) return

        speakTimerRef.current = window.setTimeout(() => {
          speakTimerRef.current = null
          if (seq !== requestSeqRef.current) return

          const voice = voiceRef.current ?? refreshVoice()
          const utterance = new SpeechSynthesisUtterance(text)
          // Keep a strong ref so Chromium V8 GC cannot collect the active utterance mid-speech
          utteranceRef.current = utterance

          if (voice) {
            utterance.voice = voice
            utterance.lang = voice.lang
          } else {
            utterance.lang = "en-US"
          }
          utterance.rate = rate
          utterance.pitch = 1
          utterance.volume = 1

          utterance.onstart = () => {
            if (seq !== requestSeqRef.current) return
            scheduleWarmAudioSuspend()
            setSpeaking(true)
          }

          utterance.onend = () => {
            if (seq !== requestSeqRef.current) return
            utteranceRef.current = null
            scheduleWarmAudioSuspend()
            setSpeaking(false)
            onEnd?.()
          }

          utterance.onerror = (event) => {
            if (seq !== requestSeqRef.current) return
            utteranceRef.current = null
            // "canceled" / "interrupted" happen during intentional stop/replace
            if (event.error === "canceled" || event.error === "interrupted") {
              return
            }
            setSpeaking(false)
          }

          if (synth.paused) {
            synth.resume()
          }
          synth.speak(utterance)
        }, leadInMs)
      })
    },
    [refreshVoice],
  )

  return { speak, stop, speaking, supported }
}
