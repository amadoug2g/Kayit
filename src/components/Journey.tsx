import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Phone } from './Phone'
import { CareScreen, MissingScreen, PlanScreen, ScanScreen, StatusScreen, WhatsAppScreen } from './Screens'

type Step = { n: string; title: string; body: ReactNode; meta: string[]; screen: (active: boolean) => ReactNode }

const STEPS: Step[] = [
  {
    n: 'A',
    title: 'Moussa envoie ce qu’il a, comme il l’a.',
    body: (
      <>
        <p>Des photos prises au téléphone, un PDF, un scan de travers : tout convient. L’envoi se fait en privé, par WhatsApp ou par email, pas sur un site.</p>
        <p>Awa, analyste chez Kayit, accuse réception et pose une première question : à qui l’argent a-t-il été remis ?</p>
      </>
    ),
    meta: ['5 minutes de votre côté', 'Envoi privé'],
    screen: () => <WhatsAppScreen />,
  },
  {
    n: 'B',
    title: 'Chaque papier est lu, champ par champ.',
    body: (
      <>
        <p>Type de document, numéro, bénéficiaire, surface, date, autorité qui l’a délivré. Un outil aide à la lecture ; une personne vérifie chaque champ.</p>
        <p>Sur la délibération de Moussa, le bénéficiaire inscrit n’est pas Moussa. C’est son oncle.</p>
      </>
    ),
    meta: ['Lecture assistée', 'Relecture humaine'],
    screen: (a) => <ScanScreen active={a} />,
  },
  {
    n: 'C',
    title: 'Le statut de chaque pièce, en clair.',
    body: (
      <>
        <p>Une délibération donne un droit d’usage sur un terrain du domaine national. Elle est légale, mais la commune peut la retirer, par exemple si le terrain n’est pas mis en valeur.</p>
        <p>Les reçus prouvent un paiement, pas une propriété. Le croquis ne prouve aucun droit sur le terrain. Le guide plus bas détaille chaque type de papier.</p>
      </>
    ),
    meta: ['Propriété prouvée', 'Droit solide', 'Droit révocable', 'Preuve d’achat seulement', 'Ne prouve aucun droit'],
    screen: () => <StatusScreen />,
  },
  {
    n: 'D',
    title: 'Ce qu’il manque, dans l’ordre.',
    body: (
      <>
        <p>Pour Moussa, cinq actions. Vérifier que la délibération existe bien au registre de la mairie et qu’elle a été approuvée. Vérifier que la parcelle n’est pas dans le périmètre du pôle urbain de Diamniadio, immatriculé au nom de l’État : là, une délibération risque de n’avoir aucune base. La faire passer à son nom. Faire borner le terrain par un géomètre agréé. Puis engager la demande de bail et de titre foncier.</p>
      </>
    ),
    meta: ['Sous 48 h après réception', 'Par email ou WhatsApp'],
    screen: () => <MissingScreen />,
  },
  {
    n: 'E',
    title: 'Un plan qui part de son objectif.',
    body: (
      <>
        <p>Moussa veut construire pour ses parents. Le plan ne sera pas le même que pour vendre ou pour transmettre à ses enfants. On lui indique les étapes, les interlocuteurs et les délais habituels.</p>
      </>
    ),
    meta: ['Sécuriser', 'Construire', 'Vendre', 'Transmettre'],
    screen: () => <PlanScreen />,
  },
  {
    n: 'F',
    title: 'S’il le souhaite, on s’en occupe avec lui.',
    body: (
      <>
        <p>Un notaire et un géomètre partenaires, un devis fixe annoncé avant de commencer, un point chaque semaine. On l’accompagne jusqu’au titre foncier, sans rien promettre que l’administration seule peut décider.</p>
        <p>Moussa peut aussi s’arrêter à l’étape D et tout faire lui-même. L’analyse reste gratuite.</p>
      </>
    ),
    meta: ['Sur devis', 'Acompte remboursable'],
    screen: () => <CareScreen />,
  },
]

export function Journey() {
  const [active, setActive] = useState(0)
  const refs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: '-45% 0px -45% 0px' },
    )
    refs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <section className="section" id="parcours">
      <div className="wrap">
        <p className="eyebrow reveal">Un dossier, de A à Z</p>
        <h2 className="reveal" style={{ marginTop: 16, maxWidth: '16ch' }}>Suivez le dossier de Moussa.</h2>
        <div className="persona reveal">
          <div className="persona-av">M</div>
          <p>
            <b>Moussa, 38 ans, ingénieur à Paris.</b> Il y a six ans, il a envoyé 3,5 millions de francs CFA à son oncle pour une parcelle près de Diamniadio. Il ne l’a jamais vue. Il a une photo d’un papier tamponné, deux reçus et un croquis. <span className="tiny">Personnage et documents fictifs.</span>
          </p>
        </div>

        <div className="journey-grid">
          <div>
            {STEPS.map((s, i) => (
              <div
                key={s.n}
                ref={(el) => { refs.current[i] = el }}
                data-i={i}
                className={'step' + (active === i ? ' on' : '')}
              >
                <div className="step-n">Étape {s.n}</div>
                <h3>{s.title}</h3>
                {s.body}
                <div className="step-meta">{s.meta.map((m) => <span key={m}>{m}</span>)}</div>
                <div className="step-phone-inline"><Phone>{s.screen(true)}</Phone></div>
              </div>
            ))}
          </div>
          <div className="journey-sticky">
            <Phone caption={`Étape ${STEPS[active].n} sur 6 · dossier fictif`}>
              <div key={active} style={{ position: 'absolute', inset: 0 }}>{STEPS[active].screen(true)}</div>
            </Phone>
          </div>
        </div>
      </div>
    </section>
  )
}
