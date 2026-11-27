import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Chemins relatifs : marche sous amadoug2g.github.io/Kayit/ comme sur un nom de domaine propre.
export default defineConfig({
  base: './',
  build: { target: 'es2022' },
  plugins: [react()],
})
