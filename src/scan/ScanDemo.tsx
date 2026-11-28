import { useSequence } from '../hooks'
import { Phone } from '../components/Phone'

/* Démonstration animée du scanner, sur un plan fictif (mention SPÉCIMEN). */

const STEPS = [
  { t: 'Photographiez chaque page', d: 'Plusieurs pages, dans l’ordre. Même pliées ou de travers.' },
  { t: 'Le téléphone lit le document', d: 'Sans connexion vers un serveur : rien n’est envoyé.' },
  { t: 'Les champs sont extraits', d: 'Type, commune, titulaire, surface, date, bornes.' },
  { t: 'Kayit vérifie et explique', d: 'Statut du papier, incohérences, correction proposée.' },
]
const TIMING = [2600, 2600, 3000, 4800]

function PlanSpecimen({ scanning }: { scanning: boolean }) {
  return (
    <div className="doc demo-plan">
      <div className="doc-head">Document de démonstration · Commune de ———</div>
      <div className="doc-title" style={{ fontSize: 14, margin: '6px 0' }}>Plan de délimitation</div>
      <svg viewBox="0 0 200 120" aria-hidden="true">
        <polygon points="40,20 120,48 170,60 176,96 60,92 34,70" fill="#d9784a18" stroke="#2b2620" strokeWidth="1.4" />
        <line x1="34" y1="70" x2="40" y2="20" stroke="#c0392b" strokeWidth="1.4" strokeDasharray="3 2" />
        {[[40, 20, 'B1'], [120, 48, 'B2'], [170, 60, 'B3'], [176, 96, 'B4'], [60, 92, 'B5'], [34, 70, 'B6']].map(([x, y, l]) => (
          <g key={l as string}><circle cx={x as number} cy={y as number} r="2.2" fill="#2b2620" /><text x={(x as number) + 4} y={(y as number) - 3} fontSize="8" fill="#2b2620">{l}</text></g>
        ))}
        <text x="96" y="78" fontSize="9" fill="#2b2620" textAnchor="middle">Superficie = 12a 40ca</text>
      </svg>
      <div className="doc-line" style={{ width: '60%' }} />
      <div className="specimen small">SPÉCIMEN</div>
      {scanning && <div className="scan-line" />}
    </div>
  )
}

export function ScanDemo() {
  const { step, cycle } = useSequence(TIMING, true)
  return (
    <section className="scan-demo" aria-label="Démonstration du scanner">
      <div className="scan-demo-phone">
        <Phone>
          <div className="screen" key={cycle + '-' + step}>
            {step === 0 && (
              <div className="screen-fade demo-cam">
                <div className="screen-label">Page 1 sur 2</div>
                <div className="demo-viewfinder"><PlanSpecimen scanning={false} /><div className="corners"><i /><i /><i /><i /></div></div>
                <div className="demo-shutter" />
              </div>
            )}
            {step === 1 && (
              <div className="screen-fade">
                <div className="screen-label">Lecture sur le téléphone…</div>
                <PlanSpecimen scanning />
              </div>
            )}
            {step === 2 && (
              <div className="screen-fade">
                <div className="screen-title">Ce qui a été lu</div>
                <div className="fields">
                  {[['Type', 'Plan de délimitation'], ['Commune', '———'], ['Requérant', 'A. EXEMPLE'], ['Surface', '1 240 m²'], ['Date', '04/03/2016'], ['Bornes', '6 coordonnées']].map(([k, v], i) => (
                    <div className="field" key={k} style={{ animationDelay: i * 0.25 + 's' }}><span>{k}</span><b>{v}</b></div>
                  ))}
                </div>
              </div>
            )}
            {step === 3 && (
              <div className="screen-fade">
                <div className="screen-title">Vérifications</div>
                <div className="check">
                  {[
                    ['none', 'Ne prouve aucun droit', 'C’est un plan, pas un titre de propriété.'],
                    ['risk', 'Borne B1 suspecte', 'Ses deux côtés sont anormalement longs.'],
                    ['warn', 'Correction proposée', 'B1 Y = …159,80. Surface retrouvée : 1 240 m².'],
                    ['risk', 'Pas au nom du client', 'Nom inscrit : A. EXEMPLE.'],
                  ].map(([tone, t, d], i) => (
                    <div className={'check-item tone-' + tone} key={t} style={{ animationDelay: i * 0.35 + 's' }}>
                      <span className="dot" style={{ marginTop: 5 }} />
                      <div>{t}<small>{d}</small></div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Phone>
      </div>
      <ol className="scan-demo-steps">
        {STEPS.map((s, i) => (
          <li key={s.t} className={i === step ? 'on' : ''}>
            <b>{s.t}</b>
            <span>{s.d}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
