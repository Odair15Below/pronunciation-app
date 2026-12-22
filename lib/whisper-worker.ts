import { pipeline, type AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers"

const MODEL_ID = "onnx-community/whisper-tiny.en"

let transcriber: AutomaticSpeechRecognitionPipeline | null = null
let loadingPromise: Promise<AutomaticSpeechRecognitionPipeline> | null = null

async function getDevice(): Promise<"webgpu" | "wasm"> {
  try {
    const nav = self.navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown | null> } }
    if (nav.gpu) {
      const adapter = await nav.gpu.requestAdapter()
      if (adapter) return "webgpu"
    }
  } catch {
    // Fall back to WASM
  }
  return "wasm"
}

async function loadModel() {
  if (transcriber) return transcriber
  if (loadingPromise) return loadingPromise

  loadingPromise = (async () => {
    const device = await getDevice()
    const fileProgress = new Map<string, { loaded: number; total: number }>()

    const instance = await pipeline("automatic-speech-recognition", MODEL_ID, {
      device,
      dtype: device === "webgpu" ? { encoder_model: "fp32", decoder_model_merged: "q4" } : "q8",
      progress_callback: (info: { status?: string; file?: string; loaded?: number; total?: number; progress?: number }) => {
        if (info.status === "progress" && info.file && typeof info.loaded === "number" && typeof info.total === "number" && info.total > 0) {
          fileProgress.set(info.file, { loaded: info.loaded, total: info.total })
          let loadedSum = 0
          let totalSum = 0
          for (const entry of fileProgress.values()) {
            loadedSum += entry.loaded
            totalSum += entry.total
          }
          const pct = totalSum > 0 ? Math.min(99, Math.round((loadedSum / totalSum) * 100)) : 0
          self.postMessage({ type: "progress", progress: pct })
        }
      },
    })

    transcriber = instance
    self.postMessage({ type: "ready" })
    return instance
  })()

  try {
    return await loadingPromise
  } catch (err) {
    loadingPromise = null
    throw err
  }
}

self.addEventListener("message", async (event: MessageEvent) => {
  const data = event.data as { type: string; id?: number; audio?: Float32Array }

  if (data.type === "load") {
    try {
      await loadModel()
    } catch (err) {
      self.postMessage({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to load speech model",
      })
    }
    return
  }

  if (data.type === "transcribe" && data.audio) {
    try {
      const model = await loadModel()
      const output = await model(data.audio)
      const text = Array.isArray(output) ? output.map((o) => o.text).join(" ") : output.text
      self.postMessage({ type: "result", id: data.id, text: text.trim() })
    } catch (err) {
      self.postMessage({
        type: "error",
        id: data.id,
        message: err instanceof Error ? err.message : "Transcription failed",
      })
    }
  }
})
