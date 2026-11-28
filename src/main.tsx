import { StrictMode, Suspense, lazy, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import './styles.css'
import App from './App'

// Le scanner (moteur de lecture compris) ne se charge que sur #scan.
const ScanApp = lazy(() => import('./scan/ScanApp'))
const isScan = () => location.hash.startsWith('#scan')

function Root() {
  const [scan, setScan] = useState(isScan())
  useEffect(() => {
    const on = () => { const s = isScan(); setScan(s); if (!s && location.hash === '#top') scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return scan ? <Suspense fallback={<p style={{ padding: 24, color: 'var(--ink-3)' }}>Chargement…</p>}><ScanApp /></Suspense> : <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
