import { useEffect, useState } from 'react'
import { useInView, useRevealAll } from './hooks'
import { Phone } from './components/Phone'
import { ScanScreen } from './components/Screens'
import { Journey } from './components/Journey'
import { Guide } from './components/Guide'
import { Offers } from './components/Offers'
import { Pledges, Founder, Faq } from './components/Trust'
import { LeadForm } from './components/LeadForm'
import { Privacy } from './components/Privacy'
import { IS_LIVE } from './config'

export default function App() {
  useRevealAll()
  const [scrolled, setScrolled] = useState(false)
  const [heroRef, heroIn] = useInView<HTMLElement>()
  const [phoneRef, phoneIn] = useInView<HTMLDivElement>()
  const [formRef, formIn] = useInView<HTMLDivElement>()
  const [docPrefill, setDocPrefill] = useState<string | null>(null)
  const [privacyOpen, setPrivacyOpen] = useState(false)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    const sync = () => setPrivacyOpen(location.hash === '#confidentialite')
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const askFor = (docId: string) => {
    setDocPrefill(docId)
    document.getElementById('analyse')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      {!IS_LIVE && (
        <div className="demo-banner">
          <b>Version de démonstration.</b> Le dossier présenté est fictif et le formulaire n’envoie aucune donnée.
        </div>
      )}

      <header className={'nav' + (scrolled ? ' scrolled' : '')}>
        <div className="wrap nav-in">
          <a className="brand" href="#top">Kayit <small>papiers fonciers · Sénégal</small></a>
          <nav className="nav-links">
            <a href="#parcours">Comment ça marche</a>
            <a href="#guide">Le guide des papiers</a>
            <a href="#offres">Offres</a>
            <a href="#questions">Questions</a>
          </nav>
          <a className="btn" href="#analyse">Analyser mon dossier</a>
        </div>
      </header>

      <main id="top">
        {/* 1. Promesse */}
        <section className="hero" ref={heroRef}>
          <div className="wrap hero-grid">
            <div>
              <p className="eyebrow">Pour les propriétaires de la diaspora</p>
              <h1 style={{ marginTop: 20 }}>Vos papiers fonciers, <em>enfin clairs.</em></h1>
              <p className="hero-lede">
                Une photo tamponnée, deux reçus, un croquis. Envoyez-nous ce que vous avez : on vous dit ce que vous détenez vraiment, et ce qu’il manque pour sécuriser votre terrain au Sénégal.
              </p>
              <div className="hero-cta">
                <a className="btn" href="#analyse">Recevoir l’analyse de mon dossier <span className="arrow">→</span></a>
                <a className="btn btn-ghost" href="#parcours">Voir un dossier complet</a>
              </div>
              <div className="hero-proof">
                <span>Gratuit</span><span>Analyse sous 48 h</span><span>Chaque dossier relu par un analyste</span>
              </div>
            </div>
            <div ref={phoneRef}>
              <Phone caption="Dossier fictif. Les documents de démonstration portent la mention SPÉCIMEN.">
                <ScanScreen active={phoneIn} />
              </Phone>
            </div>
          </div>
        </section>

        {/* 2. Le problème, dit avec les mots du lecteur */}
        <section className="section">
          <div className="wrap">
            <div className="guide-intro">
              <h2 className="reveal">Vous avez payé le terrain.<br /><em>Mais qu’avez-vous entre les mains ?</em></h2>
              <div className="reveal">
                <p className="muted" style={{ fontSize: 17 }}>
                  Vous avez acheté à distance, souvent par un proche, sans voir le terrain. Les papiers sont arrivés en photos sur WhatsApp. Ils sont tamponnés, signés, mais personne ne vous a expliqué ce qu’ils valent.
                </p>
                <ul className="muted" style={{ marginTop: 18, paddingLeft: 18, fontSize: 16, display: 'grid', gap: 8 }}>
                  <li>Ce papier prouve-t-il que le terrain est à moi ?</li>
                  <li>Est-il à mon nom, ou à celui de la personne qui a acheté pour moi ?</li>
                  <li>Quelqu’un d’autre peut-il avoir le même terrain sur un autre papier ?</li>
                  <li>Que faire avant de construire, de vendre ou de transmettre ?</li>
                </ul>
                <p style={{ marginTop: 18, fontSize: 16 }}>Ces questions ont des réponses précises. Elles dépendent du papier que vous avez.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Le processus de A à Z, sur un dossier fictif */}
        <Journey />

        {/* 4. Éduquer : tous les papiers, le circuit, les chiffres */}
        <Guide onAsk={askFor} />

        {/* 5. Offres */}
        <Offers />

        {/* 6. Confiance */}
        <Pledges />
        <Founder />
        <Faq />

        {/* 7. Une seule demande */}
        <div ref={formRef}>
          <LeadForm prefill={docPrefill} />
        </div>

        {privacyOpen && <Privacy />}
      </main>

      <section className="teaser">
        <div className="wrap teaser-in">
          <p>Et bientôt, <em>votre terrain en 3D.</em></p>
          <div className="plot3d" aria-hidden="true"><div className="plane"><div className="lot" /></div></div>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <div className="foot">
            <span>Kayit · un projet Djiam & Co</span>
            <nav>
              <a href="#guide">Le guide des papiers</a>
              <a href="#confidentialite">Confidentialité</a>
              <a href="#scan">Scanner (bêta)</a>
              <a href="#analyse">Nous écrire</a>
            </nav>
          </div>
          <p className="disclaimer">
            Kayit ne remplace pas un notaire. Nos analyses vous aident à comprendre vos documents ; elles ne constituent pas un avis juridique. Toute question juridique est confiée à un notaire partenaire. Kayit n’est pas un service de l’État et n’obtient aucun document à votre place : nous vous accompagnons dans les démarches officielles, au tarif officiel, sans aucun « raccourci ».
          </p>
        </div>
      </footer>

      <div className={'mobile-cta' + (!heroIn && !formIn ? ' show' : '')}>
        <a className="btn" href="#analyse">Recevoir l’analyse de mon dossier</a>
      </div>
    </>
  )
}
