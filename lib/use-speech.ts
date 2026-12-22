import { useCallback, useEffect, useRef, useState } from "react"

/**
 * Small wrapper around the browser Web Speech Synthesis API.
 * Prefers a natural en-US/en-GB voice and exposes a speaking state.
 */
export function useSpeech() {
  const [supported, setSupported] = useState(true)
  const [speaking, setSpeaking] = useState(false)
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null)

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false)
      return
    }

    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices()
      if (!voices.length) return
      const preferred =
        voices.find((v) => /en-GB/i.test(v.lang) && /female|Google|Natural/i.test(v.name)) ||
        voices.find((v) => /en-US/i.test(v.lang) && /Google|Natural|Samantha/i.test(v.name)) ||
        voices.find((v) => /^en/i.test(v.lang)) ||
        voices[0]
      voiceRef.current = preferred ?? null
    }

    pickVoice()
    window.speechSynthesis.addEventListener("voiceschanged", pickVoice)
    return () => window.speechSynthesis.removeEventListener("voiceschanged", pickVoice)
  }, [])

  const stop = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return
    window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [])

  const speak = useCallback((text: string, rate = 1, onEnd?: () => void) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    if (voiceRef.current) {
      utterance.voice = voiceRef.current
      utterance.lang = voiceRef.current.lang
    }
    utterance.rate = rate
    utterance.pitch = 1
    utterance.onstart = () => setSpeaking(true)
    utterance.onend = () => {
      setSpeaking(false)
      onEnd?.()
    }
    utterance.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }, [])

  return { speak, stop, speaking, supported }
}
