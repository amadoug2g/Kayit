import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Version en un seul fichier HTML (aperçu hors GitHub Pages) : npm run build:single
export default defineConfig({
  base: './',
  build: { target: 'es2022', outDir: 'dist-single', assetsInlineLimit: 100_000_000 },
  plugins: [react(), viteSingleFile()],
})
