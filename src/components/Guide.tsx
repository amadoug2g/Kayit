import { useState } from 'react'
import { DOCS, FORM_DOCS, GRADES, type Grade, type Right } from '../data/documents'

const RIGHT_LABEL = { vendre: 'Vendre', hypothequer: 'Hypothéquer', transmettre: 'Transmettre', construire: 'Construire' } as const
const MARK = { y: 'Oui', n: 'Non', c: 'Sous conditions' }

const CIRCUIT: [string, string, string][] = [
  ['Délibération approuvée', 'La commune affecte la parcelle, le sous-préfet approuve. Un papier de quartier ne suffit pas.', 'Mairie, sous-préfet'],
  ['Bornage et NICAD', 'Un géomètre agréé fixe les limites ; le Cadastre attribue un numéro unique.', 'Géomètre, Cadastre'],
  ['Immatriculation au nom de l’État', 'La terre sort du domaine national et reçoit un titre au nom de l’État, après publicité et délai d’opposition.', 'DGID, Conservation foncière'],
  ['Bail de l’État', 'L’État vous consent un bail, ordinaire ou emphytéotique, inscrit au Livre foncier.', 'Domaines'],
  ['Mise en valeur', 'Vous construisez selon le cahier des charges ; la construction est constatée.', 'Vous, urbanisme'],
  ['Cession définitive', 'Le bail est transformé en titre foncier à votre nom, contre le prix de cession.', 'DGID, comité ad hoc'],
  ['Titre foncier', 'Toute vente ou donation ultérieure passe par un notaire et une inscription.', 'Notaire, Conservation'],
]

const STATS: { n: string; l: string; s: string; href: string }[] = [
  { n: '≈ 5 %', l: 'des terres du Sénégal sont couvertes par un titre foncier. Le reste relève surtout du domaine national.', s: 'Africa Check, fiche « À qui appartient la terre au Sénégal ». D’autres sources donnent 10 à 15 %.', href: 'https://africacheck.org/fr/fact-checks/fiches-dinformation/fiche-dinfo-qui-appartient-la-terre-au-senegal' },
  { n: '≈ 60 %', l: 'des contentieux en justice seraient liés à la terre, selon le président de la Commission nationale de réforme foncière.', s: 'Déclaration de 2017, via Land Portal.', href: 'https://data.landportal.info/node/43286' },
  { n: '2 211 Mds', l: 'de francs CFA envoyés par la diaspora en 2024, environ 12 % du PIB. Une partie sert à acheter des terrains et à bâtir.', s: 'BCEAO, repris par Le Soleil et la Banque de France.', href: 'https://www.banque-france.fr/system/files/2025-11/CMAF_UEMOA_Senegal2024.pdf' },
  { n: '560 000', l: 'délibérations délivrées par le programme PROCASEF, et plus de 830 000 parcelles cartographiées. Autant de papiers à comprendre.', s: 'Chiffres de juin 2026, presse (AllAfrica).', href: 'https://fr.allafrica.com/stories/202606090568.html' },
  { n: '57,8 %', l: 'des ménages interrogés citent l’acte de vente comme le document qui sécurise leur terrain. Il ne fait pourtant pas d’eux des propriétaires.', s: 'Étude IPAR, 2024 (annexes).', href: 'https://ipar.sn/wp-content/uploads/2024/09/ipar-_uemoa_-_annexes_-_volume_ii.pdf' },
  { n: '1 644 ha', l: 'immatriculés au nom de l’État à Diamniadio pour le pôle urbain. Sur ces terres, une délibération municipale n’a pas de base.', s: 'Décret 2014-968, via SenePlus.', href: 'https://www.seneplus.com/node/210383' },
]

function RightCell({ k, r }: { k: keyof typeof RIGHT_LABEL; r: Right }) {
  return (
    <div className={'right ' + r.v}>
      <b>{RIGHT_LABEL[k]} · {MARK[r.v]}</b>
      <span>{r.t}</span>
    </div>
  )
}

export function Guide({ onAsk }: { onAsk: (formDocId: string) => void }) {
  const [sel, setSel] = useState('deliberation')
  const doc = DOCS.find((d) => d.id === sel)!
  const g = GRADES[doc.grade]
  const groups = [...new Set(DOCS.map((d) => d.group))]
  const formId = FORM_DOCS.find((f) => f.docId === doc.id)?.id ?? 'inconnu'

  return (
    <section className="section" id="guide">
      <div className="wrap">
        <div className="guide-intro">
          <div>
            <p className="eyebrow reveal">Le guide des papiers fonciers</p>
            <h2 className="reveal" style={{ marginTop: 16 }}>Ce que vaut <em>chaque papier.</em></h2>
          </div>
          <p className="muted reveal" style={{ fontSize: 17 }}>
            Au Sénégal, un même terrain peut être accompagné d’une dizaine de documents différents. Un seul prouve la propriété. Voici les autres, classés du plus solide au plus fragile, avec ce qu’ils permettent vraiment.
          </p>
        </div>

        <div className="scale reveal">
          {(Object.keys(GRADES) as Grade[]).map((k) => (
            <div key={k} className={'tone-' + GRADES[k].tone} style={{ opacity: k === 'B' ? 0.85 : 1 }}>
              <div className="bar" style={{ width: GRADES[k].level * 20 + '%' }} />
              <h4>{GRADES[k].label}</h4>
              <p>{GRADES[k].desc}</p>
            </div>
          ))}
        </div>

        <div className="doc-explorer reveal">
          <div className="doc-list" role="tablist" aria-label="Types de documents">
            {groups.map((grp) => (
              <div key={grp} style={{ display: 'contents' }}>
                <div className="grp">{grp}</div>
                {DOCS.filter((d) => d.group === grp).map((d) => (
                  <button key={d.id} role="tab" aria-selected={sel === d.id} className={sel === d.id ? 'on' : ''} onClick={() => setSel(d.id)}>
                    {d.name}
                    <span className={'tone-' + GRADES[d.grade].tone} title={GRADES[d.grade].label}><span className="dot" /></span>
                  </button>
                ))}
              </div>
            ))}
          </div>

          <article className={'doc-card tone-' + g.tone} key={doc.id} role="tabpanel">
            <div className="doc-card-head">
              <div>
                <h3>{doc.name}</h3>
                {doc.aka && <div className="aka">{doc.aka}</div>}
              </div>
              <span className="chip">{g.label}</span>
            </div>
            <div className="meter" aria-label={`Solidité ${g.level} sur 5`}>
              {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= g.level ? 'f' : ''} />)}
            </div>
            <p className="summary">{doc.summary}</p>
            <dl className="facts">
              <div><dt>Qui le délivre</dt><dd>{doc.issuer}</dd></div>
              <div><dt>Ce qu’il prouve</dt><dd>{doc.proves}</dd></div>
            </dl>
            <div className="rights">
              {(Object.keys(RIGHT_LABEL) as (keyof typeof RIGHT_LABEL)[]).map((k) => <RightCell key={k} k={k} r={doc.rights[k]} />)}
            </div>
            <div className="block">
              <h5>Les risques à connaître</h5>
              <ul>{doc.risks.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
            <div className="next"><b>Prochaine étape · </b>{doc.next}</div>
            <p className="tiny" style={{ marginTop: 14 }}>Source : {doc.source}</p>
            <div style={{ marginTop: 22, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="btn" onClick={() => onAsk(formId)}>J’ai ce papier : analyser mon dossier <span className="arrow">→</span></button>
              <span className="tiny">Information générale, pas un avis juridique.</span>
            </div>
          </article>
        </div>

        <div className="circuit">
          <h3 className="reveal" style={{ fontSize: 'clamp(28px, 3vw, 40px)' }}>Le chemin habituel, de la délibération au titre foncier</h3>
          <p className="muted reveal" style={{ marginTop: 12, maxWidth: '64ch' }}>
            Une terre du domaine national ne devient une propriété privée qu’en passant par l’État. Sept étapes. Les délais vont de quelques mois à plusieurs années selon la commune.
            <span className="tiny" style={{ display: 'block', marginTop: 6 }}>Sources : loi n° 64-46 (domaine national), loi n° 76-66 (domaine de l’État), loi n° 2011-07 (propriété foncière).</span>
          </p>
          <div className="circuit-track reveal">
            {CIRCUIT.map(([t, p, who], i) => (
              <div className="c-step" key={t}>
                <div className="node"><b>{i + 1}</b><i /></div>
                <h4>{t}</h4>
                <p>{p}</p>
                <div className="who">{who}</div>
              </div>
            ))}
          </div>
          <div className="callout reveal">
            <b>À savoir en 2026.</b> En avril 2024, l’État a suspendu de nombreuses procédures foncières à Dakar, Thiès, Mbour et Saint-Louis pour auditer les attributions. Les levées se font par étapes (janvier 2025, juillet 2026), et certains lotissements ont été annulés. Un dossier « en règle » en apparence peut donc être bloqué.
            <span className="tiny" style={{ display: 'block', marginTop: 8 }}>Sources : note de service n° 818 MFB/DGID du 29 avril 2024 (Dakaractu) ; communiqués de levée, janvier 2025 et juillet 2026 (AllAfrica, APA).</span>
          </div>
        </div>

        <div className="stats">
          {STATS.map((s) => (
            <div className="stat reveal" key={s.n}>
              <div className="n">{s.n}</div>
              <div className="l">{s.l}</div>
              <div className="s"><a href={s.href} target="_blank" rel="noopener noreferrer">Source</a> · {s.s}</div>
            </div>
          ))}
        </div>
        <p className="tiny reveal" style={{ marginTop: 14 }}>Chiffres arrondis, issus de sources publiques et de la presse. Il n’existe pas de statistique officielle sur les doubles attributions ni sur les arnaques visant la diaspora.</p>
      </div>
    </section>
  )
}
