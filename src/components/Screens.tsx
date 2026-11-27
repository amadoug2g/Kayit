import { useSequence } from '../hooks'

/* Toutes les données affichées dans le téléphone sont fictives (dossier de démonstration « Moussa »). */

const SCAN_TIMING = [1700, 450, 450, 450, 450, 900, 4200]

const FIELDS: [string, string][] = [
  ['Type', 'Délibération municipale'],
  ['Numéro', 'N° 000 / SPÉCIMEN'],
  ['Bénéficiaire', 'Ibrahima N. (fictif)'],
  ['Surface', '300 m²'],
  ['Date', '12 mars 2019'],
]

export function SpecimenDoc({ hl = -1, compact = false }: { hl?: number; compact?: boolean }) {
  return (
    <div className="doc" style={compact ? { padding: '10px 10px 12px' } : undefined}>
      <div className="doc-head">Document de démonstration<br />Commune de ——— · Conseil municipal</div>
      <div className="doc-title">Délibération</div>
      <div className="doc-line" style={{ width: '90%' }} />
      <div className="doc-line" style={{ width: '70%' }} />
      {FIELDS.map(([k, v], i) => (
        <div key={k} className={'doc-row' + (hl >= i ? ' hl' : '')}>
          <span>{k} :</span> <b>{v}</b>
        </div>
      ))}
      <div className="doc-line" style={{ width: '80%' }} />
      <div className="doc-line" style={{ width: '55%' }} />
      <div className="doc-stamp">SPÉCIMEN<br />SANS<br />VALEUR</div>
      <div className="specimen">SPÉCIMEN</div>
    </div>
  )
}

export function Verdict({ tone, kicker, title, sub }: { tone: string; kicker: string; title: string; sub?: string }) {
  return (
    <div className={'verdict tone-' + tone}>
      <div className="v-k"><span className="dot" />{kicker}</div>
      <div className="v-t">{title}</div>
      {sub && <div className="v-s">{sub}</div>}
    </div>
  )
}

/** Le moment clé : scan, lecture des champs, verdict. */
export function ScanScreen({ active = true }: { active?: boolean }) {
  const { step, cycle } = useSequence(SCAN_TIMING, active)
  const shown = step - 1 // nombre de champs visibles - 1
  return (
    <div className="screen" key={cycle}>
      <div className="screen-label">{step === 0 ? 'Lecture du document…' : step < 6 ? 'Champs reconnus' : 'Analyse terminée'}</div>
      <div className="scan-frame" style={{ flex: 'none' }}>
        <div style={{ position: 'relative', transform: step >= 1 ? 'scale(.86)' : 'none', transformOrigin: 'top center', transition: 'transform .8s var(--ease)' }}>
          <SpecimenDoc hl={shown} />
          <div className="corners"><i /><i /><i /><i /></div>
          {step === 0 && <div className="scan-line" />}
        </div>
      </div>
      <div style={{ marginTop: step >= 1 ? -38 : 0, transition: 'margin .8s var(--ease)' }}>
        {step >= 6 ? (
          <>
            <Verdict tone="warn" kicker="Verdict" title="Protégée, mais révocable." sub="Voici ce qu'il manque pour aller vers le titre foncier :" />
            <div className="check scan-check" style={{ marginTop: 8 }}>
              {['Vérification en mairie', 'Délibération à votre nom', 'Bornage par un géomètre agréé'].map((t, i) => (
                <div className="check-item" key={t} style={{ animationDelay: 0.6 + i * 0.2 + 's', padding: '6px 10px' }}>
                  <span className="ic miss" />{t}
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="fields">
            {FIELDS.slice(0, Math.max(0, shown + 1)).slice(-3).map(([k, v]) => (
              <div className="field" key={k}><span>{k}</span><b>{v}</b></div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/** Étape 1 : l'envoi par WhatsApp. */
export function WhatsAppScreen() {
  return (
    <div className="screen screen-fade">
      <div className="wa-head">
        <div className="wa-av">K</div>
        <div>
          <div className="wa-name">Kayit · Awa</div>
          <div className="wa-sub">en ligne</div>
        </div>
      </div>
      <div className="bubbles">
        <div className="bubble me" style={{ animationDelay: '.1s' }}>
          Bonjour, voici tout ce que j'ai pour le terrain de Diamniadio.
          <time>21:12</time>
        </div>
        <div className="bubble me" style={{ animationDelay: '.5s', padding: 4 }}>
          <div className="thumbs">
            <div className="thumb" /><div className="thumb" /><div className="thumb" /><div className="thumb sketch" />
          </div>
          <time style={{ padding: '0 6px 2px' }}>21:13</time>
        </div>
        <div className="bubble them" style={{ animationDelay: '1.1s' }}>
          Merci Moussa, bien reçu : 1 délibération, 2 reçus, 1 croquis. Je relis tout et je vous envoie l’analyse sous 48 h.
          <time>21:20</time>
        </div>
        <div className="bubble them" style={{ animationDelay: '1.6s' }}>
          Une question : l'argent, vous l'avez envoyé à qui exactement ?
          <time>21:20</time>
        </div>
        <div className="bubble me" style={{ animationDelay: '2.1s' }}>
          À mon oncle. C'est lui qui a tout fait sur place.
          <time>21:24</time>
        </div>
      </div>
    </div>
  )
}

/** Étape 2 : le statut de chaque pièce. */
export function StatusScreen() {
  const rows: [string, string, string, string][] = [
    ['Délibération', 'au nom de l’oncle', 'warn', 'Révocable'],
    ['Reçu n° 1', '1 500 000 F', 'none', 'Paiement seulement'],
    ['Reçu n° 2', '2 000 000 F', 'none', 'Paiement seulement'],
    ['Croquis', 'fait à la main', 'none', 'Aucune valeur'],
  ]
  return (
    <div className="screen screen-fade">
      <div className="screen-title">Votre dossier · 4 pièces</div>
      <div className="fields" style={{ marginTop: 0 }}>
        {rows.map(([a, b, t, c], i) => (
          <div className="field" key={a} style={{ animationDelay: i * 0.25 + 's', alignItems: 'center' }}>
            <span style={{ color: 'var(--ink)' }}>{a}<br /><small style={{ color: 'var(--ink-3)', fontSize: 10 }}>{b}</small></span>
            <span className={'chip tone-' + t}>{c}</span>
          </div>
        ))}
      </div>
      <div style={{ animation: 'drop .7s var(--ease) 1.3s both' }}>
        <Verdict tone="warn" kicker="Ce que vous détenez" title="Un droit d’usage, pas une propriété." sub="Et ce droit est au nom de votre oncle. Sur ce papier, le droit n’est pas à votre nom." />
      </div>
    </div>
  )
}

/** Étape 3 : ce qu'il manque. */
export function MissingScreen() {
  const items: [boolean, string, string][] = [
    [true, 'Délibération', 'Copie lisible, numéro identifiable'],
    [true, 'Preuves de paiement', '2 reçus, 3 500 000 F'],
    [false, 'Vérifier la délibération en mairie', 'Au registre, approuvée, unique ?'],
    [false, 'Vérifier la zone', 'Hors du pôle urbain, terrain de l’État ?'],
    [false, 'Mettre le droit à votre nom', 'Désistement de l’oncle et nouvelle délibération'],
    [false, 'Bornage par un géomètre agréé', 'Remplace le croquis, fixe les limites'],
    [false, 'Demande de bail puis de titre', 'Le chemin vers la propriété pleine'],
  ]
  return (
    <div className="screen screen-fade">
      <div className="screen-title">Pour aller vers le titre foncier</div>
      <div className="check">
        {items.map(([ok, t, s], i) => (
          <div className="check-item" key={t} style={{ animationDelay: i * 0.18 + 's' }}>
            <span className={'ic ' + (ok ? 'have' : 'miss')}>{ok ? '✓' : ''}</span>
            <div>{t}<small>{s}</small></div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Étape 4 : le plan selon l'objectif. */
export function PlanScreen() {
  const steps: [string, string, string][] = [
    ['Ce mois-ci', 'Vérification en mairie + visite du terrain', 'ok'],
    ['Mois 1 à 2', 'Désistement de l’oncle, délibération à votre nom', 'warn'],
    ['Mois 2 à 3', 'Bornage, plan signé par un géomètre agréé', 'warn'],
    ['Ensuite', 'Demande de bail, puis de titre foncier', 'none'],
    ['Avant de construire', 'Autorisation de construire', 'none'],
  ]
  return (
    <div className="screen screen-fade">
      <div className="screen-title">Votre objectif : <span style={{ color: 'var(--clay)' }}>construire</span></div>
      <div style={{ display: 'grid', gap: 0, marginTop: 4 }}>
        {steps.map(([w, t, tone], i) => (
          <div key={w} className={'tone-' + tone} style={{ display: 'grid', gridTemplateColumns: '14px 1fr', gap: 10, animation: `fieldIn .5s var(--ease) ${i * 0.2}s both` }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span className="dot" style={{ marginTop: 5 }} />
              {i < steps.length - 1 && <span style={{ flex: 1, width: 1, background: 'var(--line-2)' }} />}
            </div>
            <div style={{ paddingBottom: 14 }}>
              <div style={{ fontSize: 10, color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: '.1em' }}>{w}</div>
              <div style={{ fontSize: 12.5, lineHeight: 1.35 }}>{t}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="tiny" style={{ fontSize: 10.5, marginTop: 'auto' }}>Délais indicatifs, variables selon la commune.</div>
    </div>
  )
}

/** Étape 5 : l'accompagnement. */
export function CareScreen() {
  return (
    <div className="screen screen-fade">
      <div className="screen-title">Proposition d’accompagnement</div>
      <div className="field" style={{ display: 'block', padding: 12 }}>
        <div style={{ fontSize: 10, color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: '.1em' }}>Dossier Moussa · fictif</div>
        <div style={{ fontFamily: 'var(--serif)', fontSize: 19, margin: '4px 0 8px', lineHeight: 1.15 }}>On vous accompagne jusqu’au titre foncier.</div>
        <div style={{ display: 'grid', gap: 5, fontSize: 11.5, color: 'var(--ink-2)' }}>
          <span>· Notaire partenaire : Me ———</span>
          <span>· Géomètre agréé : Cabinet ———</span>
          <span>· Un point d’étape par semaine</span>
        </div>
      </div>
      <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
        {[
          ['Vérification mairie', 'Fait', 'ok'],
          ['Désistement signé', 'En cours', 'warn'],
          ['Bornage', 'Planifié le 14', 'none'],
        ].map(([a, b, t], i) => (
          <div className="field" key={a} style={{ animationDelay: 0.3 + i * 0.2 + 's', alignItems: 'center' }}>
            <span style={{ color: 'var(--ink)' }}>{a}</span><span className={'chip tone-' + t}>{b}</span>
          </div>
        ))}
      </div>
      <div className="tiny" style={{ fontSize: 10.5, marginTop: 'auto', lineHeight: 1.4 }}>
        Devis fixe avant de commencer. Acompte remboursable si nous arrêtons avant le bornage.
      </div>
    </div>
  )
}
