import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Chemins relatifs : marche sous amadoug2g.github.io/Kayit/ comme sur un nom de domaine propre.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 12000 },
  // Le scanner n'utilise que le moteur WASM d'ONNX Runtime (pas WebGPU/WebGL, plus lourds)
  resolve: { alias: [{ find: /^onnxruntime-web$/, replacement: 'onnxruntime-web/wasm' }] },
  plugins: [react()],
})
