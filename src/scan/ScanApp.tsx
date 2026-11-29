import { useEffect, useMemo, useRef, useState } from 'react'
import { DOCS, GRADES } from '../data/documents'
import { analysePages, checks, dist, dossierChecks, lookupLatLon, outliers, parseArea, polygonArea, suggestFix, type Check, type DocResult, type OcrLine } from './extract'
import { loadEngine, readImage } from './engine'
import { ScanDemo } from './ScanDemo'
import './scan.css'

type Page = { id: number; file: File; url: string; lines?: OcrLine[]; ms?: number; error?: string }
type Phase = 'idle' | 'engine' | 'reading' | 'done'

const TYPE_OPTIONS: [string, string][] = [
  ['inconnu', 'Type non reconnu'],
  ...DOCS.map((d) => [d.id, d.name] as [string, string]),
]

const ICON: Record<Check['level'], string> = { ok: '✓', warn: '!', risk: '×', info: 'i' }
const CONF_LABEL = { 'confirmé': 'confirmé', 'à vérifier': 'à vérifier', illisible: 'illisible', absent: 'non trouvé', 'corrigé': 'corrigé par vous' } as const

let nextId = 1

export default function ScanApp() {
  const [pages, setPages] = useState<Page[]>([])
  const [phase, setPhase] = useState<Phase>('idle')
  const [status, setStatus] = useState('')
  const [docs, setDocs] = useState<DocResult[]>([])
  const [owner, setOwner] = useState('')
  const [copied, setCopied] = useState(false)
  const camRef = useRef<HTMLInputElement>(null)
  const corrections = useRef(new Map<number, Partial<DocResult>>())
  const pickRef = useRef<HTMLInputElement>(null)

  // « Sur l'écran d'accueil » depuis cette page ouvre directement le scanner
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
    const title = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]')
    const prev = [link?.getAttribute('href'), title?.content, document.title] as const
    link?.setAttribute('href', './manifest-scan.webmanifest')
    if (title) title.content = 'Kayit Scan'
    document.title = 'Kayit Scan'
    return () => { if (prev[0]) link?.setAttribute('href', prev[0]); if (title && prev[1]) title.content = prev[1]; document.title = prev[2] }
  }, [])

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return
    const added = [...files].filter((f) => f.type.startsWith('image/')).map((file) => ({ id: nextId++, file, url: URL.createObjectURL(file) }))
    setPages((p) => [...p, ...added])
    setPhase((ph) => (ph === 'done' ? 'idle' : ph))
    // préchargement du moteur dès la première photo
    loadEngine().catch(() => {})
  }

  const move = (i: number, d: number) => setPages((p) => {
    const n = [...p]; const j = i + d
    if (j < 0 || j >= n.length) return p
    ;[n[i], n[j]] = [n[j], n[i]]; return n
  })
  const remove = (id: number) => setPages((p) => p.filter((x) => x.id !== id))

  async function run() {
    setDocs([])
    setPhase('engine')
    setStatus('Préparation du moteur de lecture. La première fois, il se télécharge (environ 40 Mo), ensuite il reste sur le téléphone.')
    try { await loadEngine() } catch {
      setPhase('idle'); setStatus('Le moteur de lecture n’a pas pu se charger. Vérifiez la connexion et réessayez.'); return
    }
    setPhase('reading')
    const out: Page[] = []
    for (let i = 0; i < pages.length; i++) {
      setStatus(`Lecture de la page ${i + 1} sur ${pages.length}…`)
      const p = pages[i]
      if (p.lines) { out.push(p); continue }
      try {
        const r = await readImage(p.file)
        out.push({ ...p, lines: r.lines, ms: r.ms })
      } catch (e) {
        out.push({ ...p, lines: [], error: String(e) })
      }
    }
    setPages(out)
    // Les corrections déjà faites sont réappliquées au document qui commence par la même page
    const fresh = analysePages(out.map((p) => p.lines ?? [])).map((d) => {
      const fix = corrections.current.get(out[d.pages[0]]?.id)
      if (!fix) return d
      const fields = fix.fields ? d.fields.map((f) => fix.fields!.find((g) => g.key === f.key && g.confidence === 'corrigé') ?? f) : d.fields
      return { ...d, ...(fix.typeId ? { typeId: fix.typeId, typeLabel: fix.typeLabel ?? d.typeLabel } : {}), ...(fix.points ? { points: fix.points } : {}), fields }
    })
    setDocs(fresh)
    setPhase('done')
    setStatus('')
  }

  const updateDoc = (i: number, patch: Partial<DocResult>) => setDocs((ds) => ds.map((d, j) => {
    if (j !== i) return d
    const key = pages[d.pages[0]]?.id
    if (key !== undefined) corrections.current.set(key, { ...corrections.current.get(key), ...patch })
    return { ...d, ...patch }
  }))
  const dossier = useMemo(() => (docs.length > 1 ? dossierChecks(structuredClone(docs)) : []), [docs])

  const report = useMemo(() => buildReport(docs, owner), [docs, owner])

  async function copy() {
    try { await navigator.clipboard.writeText(report); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* sélection manuelle possible */ }
  }

  const busy = phase === 'engine' || phase === 'reading'

  return (
    <div className="scan">
      <header className="scan-head">
        <div className="wrap scan-head-in">
          <a className="brand" href="#top">Kayit <small>Scan · bêta</small></a>
          <a className="tiny link" href="#top">Retour au site</a>
        </div>
      </header>

      <main className="wrap scan-main">
        <section className="scan-intro">
          <h1 className="serif">Lire un dossier</h1>
          <p className="muted">Photographiez chaque page, dans l’ordre. La lecture se fait sur ce téléphone : aucune image n’est envoyée ni conservée. Fermer la page efface tout.</p>
        </section>

        <section className="scan-block">
          <label className="lbl" htmlFor="owner">Nom du client <span className="tiny">(facultatif, pour vérifier à qui sont les papiers)</span></label>
          <input id="owner" className="input" placeholder="Ex. Moussa Diop" value={owner} onChange={(e) => setOwner(e.target.value)} />
        </section>

        <section className="scan-block">
          <div className="scan-actions">
            <button className="btn" onClick={() => camRef.current?.click()} disabled={busy}>Photographier une page</button>
            <button className="btn btn-ghost" onClick={() => pickRef.current?.click()} disabled={busy}>Choisir des photos</button>
            <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
            <input ref={pickRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
          </div>

          {pages.length > 0 && (
            <ol className="pages">
              {pages.map((p, i) => (
                <li key={p.id} className="page">
                  <img src={p.url} alt={`Page ${i + 1}`} />
                  <div className="page-bar">
                    <span>Page {i + 1}{p.ms ? ` · ${(p.ms / 1000).toFixed(1)} s` : ''}</span>
                    <span className="page-btns">
                      <button aria-label="Monter" onClick={() => move(i, -1)} disabled={busy || i === 0}>↑</button>
                      <button aria-label="Descendre" onClick={() => move(i, 1)} disabled={busy || i === pages.length - 1}>↓</button>
                      <button aria-label="Retirer" onClick={() => remove(p.id)} disabled={busy}>×</button>
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {pages.length > 0 && (
            <button className="btn scan-go" onClick={run} disabled={busy}>
              {busy ? 'Lecture en cours…' : phase === 'done' ? 'Relire le dossier' : `Lire le dossier (${pages.length} page${pages.length > 1 ? 's' : ''})`}
            </button>
          )}
          {status && <p className="scan-status" aria-live="polite">{busy && <span className="spin" />}{status}</p>}
        </section>

        {pages.length === 0 && <ScanDemo />}

        {phase === 'done' && docs.length === 0 && <p className="muted">Aucun texte lisible. Reprenez la photo plus près, à plat, avec plus de lumière.</p>}

        {dossier.length > 0 && (
          <section className="scan-doc dossier">
            <p className="eyebrow">Le dossier · {docs.length} documents comparés</p>
            <ul className="cks" style={{ marginTop: 12 }}>
              {dossier.map((c, i) => (
                <li key={i} className={'ck ' + c.level}>
                  <span className="ck-ic">{ICON[c.level]}</span>
                  <div><b>{c.title}</b>{c.detail && <span>{c.detail}</span>}<small className="ck-src">Documents {c.docs.map((d) => d + 1).join(', ')}</small></div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {docs.map((d, i) => <DocCard key={i} doc={d} index={i} owner={owner} onChange={(patch) => updateDoc(i, patch)} pages={pages} />)}

        {docs.length > 0 && (
          <section className="scan-block report">
            <h2 className="serif">Compte rendu</h2>
            <p className="tiny">Brouillon généré à partir de vos corrections. Relisez-le avant de l’envoyer.</p>
            <textarea className="input" rows={14} value={report} readOnly onFocus={(e) => e.target.select()} />
            <button className="btn" onClick={copy}>{copied ? 'Copié' : 'Copier le compte rendu'}</button>
          </section>
        )}
      </main>
    </div>
  )
}

function DocCard({ doc, index, owner, onChange, pages }: { doc: DocResult; index: number; owner: string; onChange: (p: Partial<DocResult>) => void; pages: Page[] }) {
  const guide = DOCS.find((g) => g.id === doc.typeId)
  const grade = guide ? GRADES[guide.grade] : null
  const cks = checks(doc, owner)
  const out = outliers(doc.points)
  const ll = lookupLatLon(doc)
  const stated = parseArea(doc.rows.map((r) => r.text).join('\n'))
  const fix = stated ? suggestFix(doc.points, stated.m2) : null
  const applyFix = () => fix && onChange({ points: doc.points.map((p) => (p.label === fix.label ? { ...p, [fix.axis]: fix.to } : p)) })

  const setField = (key: string, value: string) =>
    onChange({ fields: doc.fields.map((f) => (f.key === key ? { ...f, value, confidence: 'corrigé' } : f)) })
  const setPoint = (i: number, k: 'x' | 'y', v: string) =>
    onChange({ points: doc.points.map((p, j) => (j === i ? { ...p, [k]: parseFloat(v.replace(',', '.')) || 0 } : p)) })
  const addPoint = () => onChange({ points: [...doc.points, { label: `B${doc.points.length + 1}`, x: doc.points.at(-1)?.x ?? 0, y: doc.points.at(-1)?.y ?? 0 }] })
  const delPoint = (i: number) => onChange({ points: doc.points.filter((_, j) => j !== i) })

  const shown = doc.fields.filter((f) => f.value || f.confidence === 'illisible' || f.confidence === 'corrigé' || ['titulaire', 'commune', 'date'].includes(f.key))

  return (
    <article className={'scan-doc' + (grade ? ' tone-' + grade.tone : '')}>
      <div className="scan-doc-head">
        <div>
          <p className="eyebrow">Document {index + 1} · page{doc.pages.length > 1 ? 's' : ''} {doc.pages.map((p) => p + 1).join(', ')}</p>
          <select className="type-select serif" value={doc.typeId} onChange={(e) => {
            const id = e.target.value
            onChange({ typeId: id, typeLabel: TYPE_OPTIONS.find((t) => t[0] === id)?.[1] ?? id })
          }}>
            {TYPE_OPTIONS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
          </select>
          <p className="tiny">{doc.typeScore ? 'Type reconnu automatiquement, modifiable.' : 'Type à choisir.'}</p>
        </div>
        {grade && <span className="chip">{grade.label}</span>}
      </div>

      <div className="thumbs-row">
        {doc.pages.map((p) => pages[p] && <img key={p} src={pages[p].url} alt={`Page ${p + 1}`} />)}
      </div>

      <h3 className="scan-h">Ce qui a été lu</h3>
      <div className="fields-grid">
        {shown.map((f) => (
          <label key={f.key} className={'fld ' + f.confidence}>
            <span>{f.label}<em>{CONF_LABEL[f.confidence]}</em></span>
            <input className="input" value={f.value} placeholder={f.confidence === 'illisible' ? 'Illisible : à lire sur le papier' : '—'} onChange={(e) => setField(f.key, e.target.value)} />
          </label>
        ))}
      </div>

      {(doc.points.length > 0 || doc.typeId === 'bornage') && (
        <>
          <h3 className="scan-h">Bornes et coordonnées</h3>
          <div className="pts-wrap">
            <table className="pts">
              <thead><tr><th>Borne</th><th>X</th><th>Y</th><th>Côté suivant</th><th /></tr></thead>
              <tbody>
                {doc.points.map((p, i) => (
                  <tr key={i} className={out.includes(p.label) ? 'bad' : ''}>
                    <td>{p.label}</td>
                    <td><input value={p.x} inputMode="decimal" onChange={(e) => setPoint(i, 'x', e.target.value)} /></td>
                    <td><input value={p.y} inputMode="decimal" onChange={(e) => setPoint(i, 'y', e.target.value)} /></td>
                    <td className="num">{doc.points.length > 1 ? dist(p, doc.points[(i + 1) % doc.points.length]).toFixed(2) + ' m' : ''}</td>
                    <td><button aria-label={`Retirer ${p.label}`} onClick={() => delPoint(i)}>×</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pts-foot">
            {fix && <button className="btn" onClick={applyFix}>Corriger {fix.label} : {fix.axis.toUpperCase()} = {fix.to.toFixed(2)}</button>}
            <button className="btn btn-ghost" onClick={addPoint}>Ajouter une borne</button>
            {doc.points.length >= 3 && <span className="tiny">Surface calculée : <b>{Math.round(polygonArea(doc.points)).toLocaleString('fr-FR')} m²</b></span>}
            {ll && <a className="tiny link" href={`https://www.openstreetmap.org/?mlat=${ll.lat.toFixed(6)}&mlon=${ll.lon.toFixed(6)}#map=17/${ll.lat.toFixed(6)}/${ll.lon.toFixed(6)}`} target="_blank" rel="noopener noreferrer">Voir sur la carte</a>}
          </div>
        </>
      )}

      <h3 className="scan-h">Vérifications</h3>
      <ul className="cks">
        {cks.map((c, i) => (
          <li key={i} className={'ck ' + c.level}>
            <span className="ck-ic">{ICON[c.level]}</span>
            <div><b>{c.title}</b>{c.detail && <span>{c.detail}</span>}{c.source && <small className="ck-src">Source : {c.source}</small>}{c.why && <details className="why"><summary>Pourquoi ?</summary><ol>{c.why.map((w, k) => <li key={k}>{w}</li>)}</ol></details>}</div>
          </li>
        ))}
      </ul>

      {guide && (
        <div className="next"><b>Ce que vaut ce papier · </b>{guide.summary} <br /><b>Prochaine étape · </b>{guide.next}<small className="ck-src">Source : {guide.source}</small></div>
      )}

      <details className="raw">
        <summary>Texte brut lu ({doc.rows.length} lignes)</summary>
        <pre>{doc.rows.map((r) => r.text).join('\n')}</pre>
      </details>
    </article>
  )
}

function buildReport(docs: DocResult[], owner: string) {
  if (!docs.length) return ''
  const L: string[] = []
  L.push(`Kayit · analyse de dossier${owner ? ` · ${owner}` : ''}`)
  L.push(`${docs.length} document${docs.length > 1 ? 's' : ''} lu${docs.length > 1 ? 's' : ''}.`)
  const dc = docs.length > 1 ? dossierChecks(structuredClone(docs)).filter((c) => c.level !== 'ok') : []
  if (dc.length) {
    L.push('')
    L.push('Le dossier :')
    dc.forEach((c) => L.push(`- ${c.title}${c.detail ? ` : ${c.detail}` : ''}`))
  }
  docs.forEach((d, i) => {
    const g = DOCS.find((x) => x.id === d.typeId)
    L.push('')
    L.push(`${i + 1}. ${g?.name ?? d.typeLabel}${g ? ` · statut : ${GRADES[g.grade].label.toLowerCase()}` : ''}`)
    for (const f of d.fields) if (f.value && ['titulaire', 'commune', 'lieu', 'surface', 'date', 'tf', 'deliberation', 'requisition', 'nicad', 'montant'].includes(f.key)) L.push(`   ${f.label} : ${f.value}`)
    const cks = checks(d, owner).filter((c) => c.level !== 'info' || /Position/.test(c.title) === false)
    const alerts = cks.filter((c) => c.level === 'risk' || c.level === 'warn')
    if (alerts.length) {
      L.push('   Points d’attention :')
      alerts.forEach((c) => L.push(`   - ${c.title}${c.detail ? ` : ${c.detail}` : ''}`))
    }
    if (g) L.push(`   Ce que ça veut dire : ${g.summary}`)
    if (g) L.push(`   Prochaine étape : ${g.next}`)
  })
  L.push('')
  L.push('Analyse indicative, relue par Kayit. Elle ne remplace pas l’avis d’un notaire.')
  return L.join('\n')
}
