import { useEffect, useRef, useState } from 'react'

/** Fait apparaître les éléments .reveal au défilement. */
export function useRevealAll() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal')
    if (!('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))),
      { rootMargin: '0px 0px -8% 0px' },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])
}

/** Vrai tant que l'élément est visible. */
export function useInView<T extends Element>(margin = '0px') {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [margin])
  return [ref, inView] as const
}

/** Avance une séquence d'étapes (ms) en boucle tant que `active`. */
export function useSequence(durations: number[], active: boolean, loop = true) {
  const [step, setStep] = useState(0)
  const [cycle, setCycle] = useState(0)
  useEffect(() => {
    if (!active) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setStep(durations.length - 1); return }
    if (step >= durations.length - 1 && !loop) return
    const t = setTimeout(() => {
      if (step >= durations.length - 1) { setStep(0); setCycle((c) => c + 1) }
      else setStep(step + 1)
    }, durations[step])
    return () => clearTimeout(t)
  }, [step, active, loop, durations])
  return { step, cycle }
}
