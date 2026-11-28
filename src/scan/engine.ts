/*
 * Moteur de lecture : PaddleOCR (modèles PP-OCRv4) exécuté dans le navigateur via ONNX Runtime.
 * Rien ne quitte le téléphone. Interchangeable : il suffit de renvoyer des OcrLine[].
 */
import * as ort from 'onnxruntime-web/wasm'
import type { OcrLine } from './extract'

type Engine = { detect: (img: { data: Uint8ClampedArray; width: number; height: number }) => Promise<{ texts: { text: string; mean: number; box: number[][] }[] }> }
let enginePromise: Promise<Engine> | null = null

export function loadEngine(): Promise<Engine> {
  if (!enginePromise) {
    const base = new URL('./', document.baseURI).href
    ort.env.wasm.numThreads = 1 // GitHub Pages n'active pas l'isolation multi-thread
    enginePromise = import('@gutenye/ocr-browser').then(({ default: Ocr }) =>
      Ocr.create({ models: { detectionPath: base + 'ocr/det.onnx', recognitionPath: base + 'ocr/rec.onnx', dictionaryPath: base + 'ocr/keys.txt' } }) as unknown as Promise<Engine>,
    )
    enginePromise.catch(() => { enginePromise = null })
  }
  return enginePromise
}

/** Réduit la photo (les photos de téléphone font 12 Mpx), la redresse selon l'EXIF et la lit. */
export async function readImage(file: Blob, maxSide = 1800): Promise<{ lines: OcrLine[]; preview: string; ms: number }> {
  const t = performance.now()
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k)
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bmp, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h)
  const engine = await loadEngine()
  const res = await engine.detect({ data: data.data, width: w, height: h })
  const lines: OcrLine[] = res.texts.map((t) => ({ text: t.text, box: t.box, score: t.mean }))
  return { lines, preview: canvas.toDataURL('image/jpeg', 0.6), ms: Math.round(performance.now() - t) }
}
