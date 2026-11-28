// Copie les modèles de lecture (PaddleOCR PP-OCRv4, format ONNX) dans public/ pour qu'il soit servi par le site lui-même.
import { cpSync, mkdirSync } from 'node:fs'
const m = 'node_modules/@gutenye/ocr-models/assets/'
mkdirSync('public/ocr', { recursive: true })
cpSync(m + 'ch_PP-OCRv4_det_infer.onnx', 'public/ocr/det.onnx')
cpSync(m + 'ch_PP-OCRv4_rec_infer.onnx', 'public/ocr/rec.onnx')
cpSync(m + 'ppocr_keys_v1.txt', 'public/ocr/keys.txt')
console.log('Moteur de lecture copié dans public/ocr')
