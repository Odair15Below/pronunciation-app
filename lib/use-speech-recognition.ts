import { useCallback, useEffect, useRef, useState } from "react"

export type ModelStatus = "loading" | "ready" | "error"

const TARGET_SAMPLE_RATE = 16000
const SILENCE_THRESHOLD = 0.015
const SILENCE_DURATION_MS = 1200
const MIN_RECORD_BEFORE_SILENCE_MS = 700

function resampleTo16k(samples: Float32Array, fromRate: number): Float32Array {
  if (fromRate === TARGET_SAMPLE_RATE) return samples
  const ratio = fromRate / TARGET_SAMPLE_RATE
  const outLength = Math.max(1, Math.round(samples.length / ratio))
  const out = new Float32Array(outLength)
  for (let i = 0; i < outLength; i++) {
    const srcIdx = i * ratio
    const low = Math.floor(srcIdx)
    const high = Math.min(samples.length - 1, low + 1)
    const frac = srcIdx - low
    out[i] = samples[low] * (1 - frac) + samples[high] * frac
  }
  return out
}

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  writeString(0, "RIFF")
  view.setUint32(4, 36 + samples.length * 2, true)
  writeString(8, "WAVE")
  writeString(12, "fmt ")
  view.setUint32(16, 16, true) // PCM chunk size
  view.setUint16(20, 1, true) // PCM format
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, "data")
  view.setUint32(40, samples.length * 2, true)

  let offset = 44
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true)
    offset += 2
  }

  return new Blob([buffer], { type: "audio/wav" })
}

type StartOptions = {
  maxDurationMs?: number
  onTranscript: (text: string) => void
}

export function useSpeechRecognition() {
  const [modelStatus, setModelStatus] = useState<ModelStatus>("loading")
  const [modelProgress, setModelProgress] = useState(0)
  const [modelError, setModelError] = useState<string | null>(null)

  const [recording, setRecording] = useState(false)
  const [evaluating, setEvaluating] = useState(false)
  const [micLevel, setMicLevel] = useState(0)
  const [micError, setMicError] = useState<string | null>(null)
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null)

  const micSupported =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia)

  const workerRef = useRef<Worker | null>(null)
  const pendingCallbacksRef = useRef<Map<number, (text: string) => void>>(new Map())
  const nextIdRef = useRef(1)

  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const chunksRef = useRef<Float32Array[]>([])
  const recordingUrlRef = useRef<string | null>(null)
  const onTranscriptRef = useRef<((text: string) => void) | null>(null)
  const maxTimerRef = useRef<number | null>(null)
  const isRecordingRef = useRef(false)

  // Lazy-load Whisper worker when PronunciationGym mounts
  useEffect(() => {
    const worker = new Worker(new URL("./whisper-worker.ts", import.meta.url), {
      type: "module",
    })
    workerRef.current = worker

    worker.addEventListener("message", (event: MessageEvent) => {
      const msg = event.data as { type: string; progress?: number; id?: number; text?: string; message?: string }
      if (msg.type === "progress" && typeof msg.progress === "number") {
        setModelProgress(msg.progress)
      } else if (msg.type === "ready") {
        setModelProgress(100)
        setModelStatus("ready")
      } else if (msg.type === "result" && typeof msg.id === "number") {
        setEvaluating(false)
        const cb = pendingCallbacksRef.current.get(msg.id)
        if (cb) {
          pendingCallbacksRef.current.delete(msg.id)
          cb(msg.text ?? "")
        }
      } else if (msg.type === "error") {
        if (typeof msg.id === "number") {
          setEvaluating(false)
          pendingCallbacksRef.current.delete(msg.id)
          setMicError(msg.message ?? "Speech recognition failed")
        } else {
          setModelStatus("error")
          setModelError(msg.message ?? "Failed to load speech model")
        }
      }
    })

    worker.postMessage({ type: "load" })

    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [])

  const cleanupAudioGraph = useCallback(() => {
    if (maxTimerRef.current !== null) {
      window.clearTimeout(maxTimerRef.current)
      maxTimerRef.current = null
    }
    processorRef.current?.disconnect()
    processorRef.current = null
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      void audioCtxRef.current.close()
    }
    audioCtxRef.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      cleanupAudioGraph()
      if (recordingUrlRef.current) {
        URL.revokeObjectURL(recordingUrlRef.current)
      }
    }
  }, [cleanupAudioGraph])

  const clearRecording = useCallback(() => {
    if (recordingUrlRef.current) {
      URL.revokeObjectURL(recordingUrlRef.current)
      recordingUrlRef.current = null
    }
    setRecordingUrl(null)
  }, [])

  const stopRecording = useCallback(() => {
    if (!isRecordingRef.current) return
    isRecordingRef.current = false
    setRecording(false)
    setMicLevel(0)

    const sampleRate = audioCtxRef.current?.sampleRate ?? TARGET_SAMPLE_RATE
    cleanupAudioGraph()

    const chunks = chunksRef.current
    chunksRef.current = []
    const totalLength = chunks.reduce((sum, c) => sum + c.length, 0)
    if (totalLength === 0) return

    const merged = new Float32Array(totalLength)
    let offset = 0
    for (const c of chunks) {
      merged.set(c, offset)
      offset += c.length
    }

    const audio16k = resampleTo16k(merged, sampleRate)

    // Save WAV blob for "Play my recording"
    const wavBlob = encodeWav(audio16k, TARGET_SAMPLE_RATE)
    if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current)
    const url = URL.createObjectURL(wavBlob)
    recordingUrlRef.current = url
    setRecordingUrl(url)

    const cb = onTranscriptRef.current
    onTranscriptRef.current = null
    if (cb && workerRef.current) {
      const id = nextIdRef.current++
      pendingCallbacksRef.current.set(id, cb)
      setEvaluating(true)
      workerRef.current.postMessage({ type: "transcribe", id, audio: audio16k }, [audio16k.buffer])
    }
  }, [cleanupAudioGraph])

  const startRecording = useCallback(
    async ({ maxDurationMs = 7000, onTranscript }: StartOptions) => {
      if (!micSupported) {
        setMicError("Microphone recording is not supported in this browser.")
        return
      }
      if (isRecordingRef.current) return

      setMicError(null)
      onTranscriptRef.current = onTranscript
      chunksRef.current = []

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        })
        streamRef.current = stream

        const ctx = new AudioContext()
        audioCtxRef.current = ctx
        const source = ctx.createMediaStreamSource(stream)
        const processor = ctx.createScriptProcessor(4096, 1, 1)
        processorRef.current = processor

        const startedAt = performance.now()
        let heardSpeech = false
        let silenceStart: number | null = null

        processor.onaudioprocess = (e) => {
          if (!isRecordingRef.current) return
          const input = e.inputBuffer.getChannelData(0)
          chunksRef.current.push(new Float32Array(input))

          // Compute RMS for live animation + silence auto-stop
          let sumSq = 0
          for (let i = 0; i < input.length; i++) {
            sumSq += input[i] * input[i]
          }
          const rms = Math.sqrt(sumSq / input.length)
          setMicLevel(Math.min(1, rms * 8))

          const now = performance.now()
          if (rms > SILENCE_THRESHOLD) {
            heardSpeech = true
            silenceStart = null
          } else if (heardSpeech && now - startedAt > MIN_RECORD_BEFORE_SILENCE_MS) {
            if (silenceStart === null) {
              silenceStart = now
            } else if (now - silenceStart >= SILENCE_DURATION_MS) {
              stopRecording()
            }
          }
        }

        source.connect(processor)
        processor.connect(ctx.destination)

        isRecordingRef.current = true
        setRecording(true)

        maxTimerRef.current = window.setTimeout(() => {
          stopRecording()
        }, maxDurationMs)
      } catch (err) {
        cleanupAudioGraph()
        setMicError(
          err instanceof Error && err.name === "NotAllowedError"
            ? "Microphone access was denied. Enable mic permissions to rate your pronunciation."
            : "Could not access microphone.",
        )
      }
    },
    [cleanupAudioGraph, micSupported, stopRecording],
  )

  return {
    modelStatus,
    modelProgress,
    modelError,
    recording,
    evaluating,
    micLevel,
    micSupported,
    micError,
    recordingUrl,
    startRecording,
    stopRecording,
    clearRecording,
  }
}
