/*
 * Kayit Scan : du texte lu (OCR) aux champs, puis aux vérifications.
 * Fonctions pures, sans dépendance au navigateur : testables à part et indépendantes du moteur de lecture.
 */

export type OcrLine = { text: string; box: number[][]; score?: number }
export type Row = { text: string; y: number }
export type Point = { label: string; x: number; y: number }

export type Confidence = 'confirmé' | 'à vérifier' | 'illisible' | 'absent' | 'corrigé'
export type Field = { key: string; label: string; value: string; confidence: Confidence }
export type Check = { level: 'ok' | 'warn' | 'risk' | 'info'; title: string; detail?: string; source?: string; why?: string[] }

export type DocResult = {
  pages: number[]
  typeId: string
  typeLabel: string
  typeScore: number
  fields: Field[]
  points: Point[]
  rows: Row[]
}

/* ---------- Normalisation ---------- */

export const strip = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toUpperCase()

const num = (s: string) => parseFloat(s.replace(/\s/g, '').replace(',', '.'))

/**
 * Regroupe les lignes OCR en rangées de lecture (même hauteur sur la page), de gauche à droite.
 * La hauteur de référence d'une rangée est celle de son premier élément : elle ne dérive pas au fil des ajouts
 * (sinon une page entière peut finir en une seule rangée). Les textes verticaux ou démesurés (routes, cachets)
 * restent seuls dans leur rangée.
 */
export function toRows(lines: OcrLine[]): Row[] {
  const items = lines
    .filter((l) => l.text.trim())
    .map((l) => {
      const ys = l.box.map((p) => p[1])
      const xs = l.box.map((p) => p[0])
      const top = Math.min(...ys), bottom = Math.max(...ys)
      return { text: l.text.trim(), x: Math.min(...xs), top, bottom, cy: (top + bottom) / 2, h: Math.max(bottom - top, 1) }
    })
    .sort((a, b) => a.cy - b.cy)
  const hs = items.map((i) => i.h).sort((a, b) => a - b)
  const medH = hs[Math.floor(hs.length / 2)] ?? 1
  const rows: { items: typeof items; cy: number; h: number; alone: boolean }[] = []
  for (const it of items) {
    const alone = it.h > medH * 3
    const r = alone ? undefined : rows.find((r) => !r.alone && Math.abs(r.cy - it.cy) < Math.min(r.h, it.h) * 0.5)
    if (r) r.items.push(it)
    else rows.push({ items: [it], cy: it.cy, h: it.h, alone })
  }
  return rows
    .sort((a, b) => a.cy - b.cy)
    .map((r) => ({ text: r.items.sort((a, b) => a.x - b.x).map((i) => i.text).join('  '), y: Math.round(r.cy) }))
}

/* ---------- Types de documents ---------- */

/** Le moteur confond O et 0 dans les mots : « SITUATI0N ». */
const forClass = (s: string) => strip(s).replace(/(?<=[A-Z])0|0(?=[A-Z])/g, 'O')

type Rule = { id: string; label: string; title?: RegExp[]; any?: RegExp[]; boost?: RegExp[]; minus?: RegExp[] }

const RULES: Rule[] = [
  { id: 'etat-droits', label: 'État des droits réels', title: [/ETAT\s*DES\s*DROITS\s*REELS/] },
  { id: 'tf', label: 'Titre foncier', title: [/^\W*TITRE\s*FONCIER/m, /CERTIFICAT\s*D'?INSCRIPTION/], any: [/TITRE\s*FONCIER\s*N\s*[°O]\s*\d/, /\bT\.?F\.?\s*N\s*[°O]\s*\d+/, /CONSERVATION\s*(DE\s*LA\s*)?PROPRIETE/], boost: [/CONSERVATEUR/] },
  { id: 'acte-administratif', label: 'Acte administratif d’attribution', title: [/ACTE\s*ADMINISTRATIF/], any: [/PORTANT\s*MUTATION/, /EST\s*ATTRIBUTAIRE/, /COMMISSION\s*D'?ATTRIBUTION/], boost: [/DOMAINE\s*NATIONAL/] },
  { id: 'deliberation', label: 'Délibération municipale', title: [/^\W*DELIBERATION/m, /EXTRAIT\s*DU\s*REGISTRE\s*DES\s*DELIBERATIONS/], any: [/CONSEIL\s*(MUNICIPAL|RURAL)/, /AFFECTATION/], boost: [/SOUS[-\s]?PREFET/], minus: [/ACTE\s*ADMINISTRATIF/] },
  { id: 'acte-cession', label: 'Acte de cession', title: [/ACTE\s*DE\s*CESSION/], any: [/CEDE\s*LES\s*PEINES/, /\bCEDANT\b/], minus: [/NOTAIRE/] },
  { id: 'bail-emph', label: 'Bail emphytéotique', title: [/BAIL\s*EMPHYTEOTIQUE/], any: [/EMPHYTEOTIQUE/] },
  { id: 'bail-ord', label: 'Bail', title: [/^\W*(CONTRAT\s*DE\s*)?BAIL\b/m], any: [/\bBAIL\b/], boost: [/DOMAINES/, /REDEVANCE/], minus: [/EMPHYTEOTIQUE/] },
  { id: 'acte-notarie', label: 'Acte notarié', any: [/NOTAIRE/, /ETUDE\s*DE\s*(ME|MAITRE)/, /ACTE\s*AUTHENTIQUE/, /PAR\s*DEVANT/], boost: [/VENTE/] },
  { id: 'acte-ssp', label: 'Acte de vente sous seing privé', title: [/ACTE\s*DE\s*VENTE/, /CONTRAT\s*DE\s*VENTE/], any: [/\bVENDEUR\b/, /\bACQUEREUR\b/], minus: [/NOTAIRE/, /PAR\s*DEVANT/, /CESSION/] },
  { id: 'recu', label: 'Reçu de paiement', title: [/^\W*RECU\b/m, /QUITTANCE/], any: [/LA\s*SOMME\s*DE/, /VERSEMENT/], boost: [/F\s?CFA/, /FRANCS/], minus: [/CESSION/, /\bACTE\b/] },
  { id: 'papier-quartier', label: 'Papier de quartier', any: [/CHEF\s*DE\s*VILLAGE/, /DELEGUE\s*DE\s*QUARTIER/, /ATTESTATION\s*DE\s*(VENTE|PROPRIETE)/] },
  { id: 'bornage', label: 'Procès-verbal de bornage', title: [/PROCES[-\s]?VERBAL\s*DE\s*BORNAGE/], any: [/\bBORNAGE\s*CONTRADICTOIRE/], boost: [/RIVERAINS?/] },
  { id: 'plan-lotissement', label: 'Plan de lotissement', title: [/(PROJET|PLAN)\s*DE\s*LOTISSEMENT\s*SIS/, /NOMBRE\s*DE\s*PARCELLES/], any: [/NOMBRE\s*DE\s*PARCELLES/, /LOTISSEMENT\s*SIS/], boost: [/ECHELLE/, /\bT\.?N\.?I\b/] },
  { id: 'plan-delimitation', label: 'Plan de délimitation', title: [/DELIMITATION/], any: [/DELIMITATION/, /\bLEVE\b/, /COORDONNEES/, /PLAN\s*DE\s*SITUATION/], boost: [/ECHELLE/, /SUPERFICIE/, /\bT\.?N\.?I\.?\b/, /NORD/], minus: [/LOTISSEMENT/, /NOMBRE\s*DE\s*PARCELLES/] },
  { id: 'autorisation-construire', label: 'Autorisation de construire', title: [/AUTORISATION\s*DE\s*CONSTRUIRE/, /PERMIS\s*DE\s*CONSTRUIRE/] },
  { id: 'permis-habiter', label: 'Permis d’habiter', any: [/PERMIS\s*D'?HABITER/] },
  { id: 'permis-occuper', label: 'Permis d’occuper', any: [/PERMIS\s*D'?OCCUPER/, /AUTORISATION\s*D'?OCCUPER/] },
]

/**
 * Le type se décide d'abord sur le TITRE (les premières lignes), puis sur le corps.
 * Un document qui CITE une délibération n'est pas une délibération.
 */
export function classify(text: string, points: number) {
  const T = forClass(text)
  const head = T.split('\n').slice(0, 10).join('\n')
  let best = { id: 'inconnu', label: 'Type non reconnu', score: 0 }
  for (const r of RULES) {
    let s = (r.title ?? []).filter((re) => re.test(head)).length * 6
    s += (r.any ?? []).filter((re) => re.test(T)).length * 2
    if (!s) continue
    s += (r.boost ?? []).filter((re) => re.test(T)).length
    s -= (r.minus ?? []).filter((re) => re.test(T)).length * 3
    if ((r.id === 'plan-delimitation' || r.id === 'plan-lotissement') && points >= 3) s += 4
    if (s > best.score) best = { id: r.id, label: r.label, score: s }
  }
  return best
}

/* ---------- Champs ---------- */

const MONTHS = ['JANVIER', 'FEVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUILLET', 'AOUT', 'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DECEMBRE']
const MONTHS_SHORT = ['JANV?', 'FEVR?', 'MARS?', 'AVR', 'MAI', 'JUIN', 'JUIL', 'AOUT?', 'SEPT?', 'OCT', 'NOV', 'DEC']

/** Date au format JJ/MM/AAAA à partir d'un texte (toutes lettres, abrégé ou chiffres). */
function dateIn(S: string): string[] {
  const out: string[] = []
  const re1 = new RegExp(`(\\d{1,2})\\s*(?:ER)?\\s*(${MONTHS.join('|')})\\s*(\\d{4})`, 'g')
  for (const m of S.matchAll(re1)) out.push(`${m[1].padStart(2, '0')}/${String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0')}/${m[3]}`)
  const re2 = new RegExp(`(\\d{1,2})\\s*(${MONTHS_SHORT.join('|')})\\.?\\s*(\\d{4})`, 'g')
  for (const m of S.matchAll(re2)) {
    const k = MONTHS_SHORT.findIndex((x) => new RegExp(`^${x}$`).test(m[2]))
    if (k >= 0) out.push(`${m[1].padStart(2, '0')}/${String(k + 1).padStart(2, '0')}/${m[3]}`)
  }
  for (const m of S.matchAll(/(?<!\d)(\d{1,2})[/.-](\d{1,2})[/.-]((?:19|20)\d{2})(?!\d)/g)) out.push(`${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[3]}`)
  return [...new Set(out)]
}

export function findDates(text: string): string[] {
  return dateIn(strip(text))
}

/** Surface en m² à partir de « 38a 45ca », « 1ha 02a », « 300 m² », « Superficie : 01 58 52 » (ha a ca)… */
export function parseArea(text: string): { m2: number; raw: string } | null {
  const T = strip(text).replace(/\s+/g, ' ')
  // « Superficie : 01 58 52 » avec les unités ha / a / ca écrites au-dessus des chiffres
  const triple = T.match(/SUPERFICIE\s*:?\s*(\d{1,3})\s+(\d{1,2})\s+(\d{1,2})(?!\d)/)
  if (triple && (/\bHA\b/.test(T) || /\bCA\b/.test(T))) {
    const m2 = +triple[1] * 10000 + +triple[2] * 100 + +triple[3]
    return { m2, raw: `${triple[1]}ha ${triple[2]}a ${triple[3]}ca` }
  }
  const m = T.match(/SUPERFICIE\s*[=:]?\s*((?:\d+(?:[.,]\d+)?\s*(?:HA|CA|A|M2|M²)(?![A-Z])\s*)+)/)
  const src = m ? m[1] : (T.match(/(\d[\d.,\s]*\s*(?:HA|M2|M²)(?![A-Z0-9])(?:\s*\d+\s*A(?![A-Z]))?(?:\s*\d+\s*CA(?![A-Z]))?)/)?.[1] ?? '')
  if (!src) return null
  let total = 0, found = false
  const ha = src.match(/(\d+(?:[.,]\d+)?)\s*HA/); if (ha) { total += num(ha[1]) * 10000; found = true }
  const a = src.match(/(\d+(?:[.,]\d+)?)\s*A(?!\w)/); if (a) { total += num(a[1]) * 100; found = true }
  const ca = src.match(/(\d+(?:[.,]\d+)?)\s*CA/); if (ca) { total += num(ca[1]); found = true }
  const m2 = src.match(/(\d[\d\s]*(?:[.,]\d+)?)\s*M[2²]/); if (!found && m2) { total = num(m2[1]); found = true }
  return found ? { m2: Math.round(total * 100) / 100, raw: src.trim() } : null
}

// Mots qui ouvrent un autre champ : la valeur lue s'arrête avant eux (deux colonnes fusionnées sur une ligne).
const STOP = /(?:REQUISITION|SITUATION|DELIMITATION|TITRE|N\s*°|LIVRE|COMMUNE|REGION|DEPARTEMENT|REQUERANT|SUPERFICIE|ECHELLE|LA\s*SOMME|POUR\s|LE\s*\d|DATE|NE\s*LE|DEMEURANT|DOMICILIE|AUTORISE|ARRONDISSEMENT|EST\s*ATTRIBUTAIRE|\sDN\b|\sN\s*°|PROJET\s*DE)/

/** Valeur qui ne veut rien dire : pointillés, trop peu de lettres, fragments de phrase. */
export function illegible(v: string) {
  const t = v.trim()
  if (!t) return false
  if (/\.{2,}|_{2,}/.test(t)) return true
  if (/\d/.test(t)) return false
  const letters = (t.match(/[A-Za-zÀ-ÿ]/g) ?? []).length
  return letters / t.replace(/\s/g, '').length < 0.6
}

const NOT_A_VALUE = /^(DE\s*LA|DE\s*L'|DU|DES|LA|LE|LES)\b/

function after(rows: Row[], re: RegExp, max = 60): string {
  for (const r of rows) {
    const S = strip(r.text)
    const m = re.exec(S)
    if (m) {
      // on reprend le texte original (accents) à la même position
      const start = m.index + m[0].length
      let v = r.text.slice(start).replace(/^[\s:=.\-,]+/, '').split(/\s{2,}/)[0].trim()
      const stop = STOP.exec(strip(v).slice(1))
      if (stop) v = v.slice(0, stop.index + 1).trim()
      v = v.replace(/[\s,.;:]+$/, '')
      if (v && !/^N\s*°?$/i.test(v) && !NOT_A_VALUE.test(strip(v))) return v.slice(0, max)
    }
  }
  return ''
}

/** « CoumbaTOURE » → « Coumba TOURE » (le moteur perd parfois les espaces). */
const spaceName = (s: string) =>
  s.replace(/([A-Za-zÀ-ÿ])(\d)/g, '$1 $2').replace(/([a-zà-ÿ]{2})([A-ZÀ-Þ]{2})/g, '$1 $2').replace(/([a-zà-ÿ])([A-ZÀ-Þ][a-zà-ÿ])/g, '$1 $2').replace(/\s+/g, ' ').trim()
    .split(' ').map((w) => (w.replace(/[^A-ZÀ-Þ]/g, '').length >= 3 && w.replace(/[^a-zß-ÿ]/g, '').length <= 1 ? w.toUpperCase() : w)).join(' ')

const cleanPlace = (s: string) => s.replace(/[^A-Za-zÀ-ÿ' -]/g, '').trim().replace(/\s+/g, ' ')
const cleanName = (s: string) => spaceName(s.replace(/[^A-Za-zÀ-ÿ' .-]/g, ' ').replace(/\s+/g, ' ').trim())

export function extractPoints(rows: Row[]): Point[] {
  const pts: Point[] = []
  for (const r of rows) {
    const t = r.text
      .replace(/(\d)\s*,\s*(\d{2})\b/g, '$1.$2')
      // X et Y collés sans espace : « 277744.591608987.31 »
      .replace(/(\d{6}\.\d{2})(\d{7}\.\d{2})/g, '$1 $2')
    const xs = [...t.matchAll(/(?<![\d.])(\d{6}\.\d{1,3})(?![\d])/g)].map((m) => +m[1])
    const ys = [...t.matchAll(/(?<![\d.])(\d{7}\.\d{1,3})(?![\d])/g)].map((m) => +m[1])
    if (xs.length === 1 && ys.length === 1) {
      const lab = t.match(/\b([BPSK]\s?\d{1,3})\b/i)?.[1]?.replace(/\s/g, '').toUpperCase()
      pts.push({ label: lab ?? `P${pts.length + 1}`, x: xs[0], y: ys[0] })
    }
  }
  // Étiquettes mal lues (« 89 » ou « BS » pour « B9 » / « B5 ») : on suit la numérotation des voisins
  const bLike = pts.filter((p) => /^B\d+$/.test(p.label)).length
  if (bLike >= pts.length / 2) {
    pts.forEach((p, i) => {
      if (/^B\d+$/.test(p.label) && !pts.some((q, j) => j < i && q.label === p.label)) return
      const prev = pts[i - 1]?.label.match(/^B(\d+)$/)
      const guess = prev ? `B${+prev[1] + 1}` : `B${i + 1}`
      if (!pts.some((q) => q.label === guess)) p.label = guess
    })
  }
  // numérotation de secours si l'OCR a perdu les étiquettes
  const labels = new Set(pts.map((p) => p.label))
  if (labels.size !== pts.length) pts.forEach((p, i) => (p.label = `B${i + 1}`))
  return pts
}

const NUMBER_WORDS: Record<string, number> = { UN: 1, UNE: 1, DEUX: 2, TROIS: 3, QUATRE: 4, CINQ: 5, SIX: 6, DOUZE: 12 }

export function extractFields(rows: Row[], text: string, typeId: string): Field[] {
  const T = strip(text)
  const flat = T.replace(/\s*\n\s*/g, ' ') // phrases coupées sur deux lignes
  const head = T.split('\n').slice(0, 8).join('\n')
  const f: Field[] = []
  const add = (key: string, label: string, value: string) => {
    const v = value.trim()
    f.push({ key, label, value: illegible(v) ? '' : v, confidence: !v ? 'absent' : illegible(v) ? 'illisible' : 'à vérifier' })
  }
  const grab = (re: RegExp, src = flat) => src.match(re)?.[1]?.trim() ?? ''
  const digits = (s: string) => s.replace(/\D/g, '')

  // Identification de l'acte
  add('numero_acte', 'N° de l’acte', (() => { const m = head.match(/N\s*[°O]\s*\.*\s*(\d{1,6})\s*\.*\s*\/\s*\.?\s*([A-Z]{2,6})\b/); return m ? `${m[1]}/${m[2]}` : '' })())
  add('tf', 'N° de titre foncier', grab(/(?:TITRE\s*FONCIER|\bT\.?F\.?)\s*N\s*[°O]\s*(\d[\d\s/-]*\d)/))
  add('requisition', 'N° de réquisition', grab(/REQUISITION[^\n]{0,30}?N\s*[°O]?\s*(\d[\d\s/-]*\d)/, T))
  add('nicad', 'NICAD', digits(grab(/NICAD\s*:?\s*N?\s*[°O]?\s*([\d\s]{8,})/)))

  // Lieu
  add('region', 'Région', cleanPlace(after(rows, /REGION\s*D[E']\s*/)))
  add('departement', 'Département', cleanPlace(after(rows, /DEPARTEMENT\s*D[E']\s*/)))
  add('commune', 'Commune', cleanPlace(after(rows, /COMMUNE\s*(?:DE|D')\s*/)))
  add('lieu', 'Lieu', cleanPlace(after(rows, /(?:SITUATION|LIEU[-\s]?DIT|SIS\s*A|SITUE\s*A)\s*:?\s*/)))
  add('lotissement', 'Lotissement', after(rows, /LOTISSEMENT\s*(?:DE|SIS\s*A)\s*/).replace(/[^A-Za-zÀ-ÿ0-9' -]/g, '').replace(/([A-Za-zÀ-ÿ])(\d)/g, '$1 $2').replace(/\s+/g, ' ').trim())
  add('numero_parcelle', 'N° de parcelle', grab(/PARCELLE\s*(?:N\s*[°O]|NO\.?|NUMERO)\s*\.*\s*(\d{1,5})\b/))

  // Personnes, selon le rôle
  const holderRe = /^(?:MADAME|MONSIEUR|MME|M\.)\s*:\s*|(?:REQUERANT\s*\(?E?\)?|BENEFICIAIRE|ATTRIBUTAIRE)\s*:\s*|AU\s*PROFIT\s*D[E'U]\s*(?:M\.|MME|MONSIEUR|MADAME)?\s*|RECU\s*DE\s*(?:M\.|MME\.?|MONSIEUR|MADAME)\s*/
  const holderLabel = typeId === 'plan-lotissement' ? 'Lotisseur' : typeId === 'plan-delimitation' || typeId === 'bornage' ? 'Requérant' : typeId === 'recu' ? 'Payé par' : typeId === 'acte-cession' ? 'Acquéreur' : 'Bénéficiaire'
  let holder = after(rows, holderRe)
  if (typeId === 'acte-cession') {
    const k = rows.findIndex((r) => /CEDE\s*LES\s*PEINES|CEDE.*PARCELLE\s*A\s*$/.test(strip(r.text)))
    holder = k >= 0 ? after(rows.slice(k + 1, k + 3), /MR\s*\/?\s*MME|MONSIEUR|MADAME/) : ''
    add('cedant', 'Cédant', cleanName(after(rows, /JE\s*SOUSSIGNE\s*\(?E?\)?\s*,?\s*(?:MR\s*\/?\s*MME|MONSIEUR|MADAME|M\.)?/)) || after(rows, /JE\s*SOUSSIGNE\s*\(?E?\)?\s*,?\s*(?:MR\s*\/?\s*MME)?/))
  }
  add('titulaire', holderLabel, holder && !illegible(holder) ? cleanName(holder) : holder)
  add('cni', 'N° de CNI', (() => { const d = digits(grab(/N\s*[°O]?\s*C\.?\s*N\.?\s*I\.?\s*:?\s*([\d\s]{13,20})/)); return d.length >= 13 ? d.slice(0, 13) : '' })())
  add('vendeur', 'Vendeur', after(rows, /VENDEUR\s*:\s*/))

  // Acte administratif : ce qu'il remplace, la délibération, l'approbation, la condition
  const remp = flat.match(/ABROGE\s*ET\s*REMPLACE\s*L'?\s*ACTE[^N]{0,20}N\s*[°O]\s*(\d{1,6}\s*\/\s*[A-Z]{2,6})\s*DU\s*(\d{1,2}\/\d{1,2}\/\d{4})/)
  add('acte_remplace', 'Acte remplacé', remp ? `${remp[1].replace(/\s/g, '')} du ${remp[2]}` : '')
  const rempNom = flat.match(/ETABLI\s*AU\s*NOM\s*DE\s*(?:MONSIEUR|MADAME|M\.|MME)?\s*([A-Z][A-Z' -]{2,40}?)\s*,?\s*N\s*[°O]?\s*C\.?N\.?I/)
  add('acte_remplace_titulaire', 'Ancien titulaire', rempNom ? rempNom[1].trim() : '')
  const rempCni = flat.match(/ETABLI\s*AU\s*NOM\s*DE[^,]{0,50},?\s*N\s*[°O]?\s*C\.?N\.?I\.?\s*:?\s*([\d\s]{13,20})/)
  add('acte_remplace_cni', 'CNI de l’ancien titulaire', rempCni ? digits(rempCni[1]).slice(0, 13) : '')
  const delib = flat.match(/DELIBERATION[^.]{0,60}?N\s*[°O]\s*([\w/]+)\s*(?:EN\s*DATE\s*)?DU\s*(\d{1,2}\/\d{1,2}\/\d{4})/)
  add('deliberation', 'Délibération citée', delib ? `n° ${delib[1]} du ${delib[2]}` : grab(/DELIBERATION\s*N\s*[°O]\s*([\w/-]+)/))
  const approRow = rows.map((r) => strip(r.text)).find((r) => /(SOUS[-\s]?PREFET|PREFET|APPROBATION)/.test(r) && !/ARRETE|DELIBERATION|APPROUVEE\s*PAR/.test(r) && dateIn(r).length)
  add('date_approbation', 'Date d’approbation', approRow ? dateIn(approRow)[0] : '')
  const delai = flat.match(/MISE\s*EN\s*VALEUR[^.]{0,80}?DELAI\s*D'?\s*(UNE?|DEUX|TROIS|QUATRE|CINQ|SIX|DOUZE|\d+)\s*(ANS?|MOIS)/)
  add('delai_mise_en_valeur', 'Délai de mise en valeur', delai ? `${NUMBER_WORDS[delai[1]] ?? delai[1]} ${delai[2].startsWith('AN') ? (+(NUMBER_WORDS[delai[1]] ?? delai[1]) > 1 ? 'ans' : 'an') : 'mois'}` : '')

  // Plans
  const area = parseArea(text)
  add('surface', 'Surface', area ? `${area.m2.toLocaleString('fr-FR')} m²  (${area.raw.toLowerCase()})` : '')
  add('nombre_parcelles', 'Nombre de parcelles', grab(/NOMBRE\s*DE\s*PARCELLES\s*:?\s*(\d+)/))
  const scale = [...T.matchAll(/ECHELLE\s*[=:]?\s*1\s*\/\s*([\d\s.]{3,9})/g)].map((m) => '1/' + m[1].replace(/[\s.]/g, ''))
  add('echelle', 'Échelle', [...new Set(scale)].join(' · '))

  // Date du document : celle de la signature (« Fait à …, le … », « Ville, le … »), jamais une date de naissance
  const sign = T.split('\n').map((r) => r.trim()).filter((r) => /(FAIT\s*A|[A-Z]{3,}\s*[.,]\s*[L1I]\s*[E1]\s*\d|\bLE\s*\d)/.test(r) && dateIn(r).length && !/NE\s*\(?E?\)?\s*LE|CNI|DELIVRE|ARRETE|DELIBERATION/.test(r))
  add('date', 'Date du document', sign.length ? dateIn(sign.at(-1)!)[0] : '')

  // Paiement
  const T0 = flat.replace(/(\d)[O]+/g, (m, d) => d + '0'.repeat(m.length - 1))
  const somme = T0.match(/LA\s*SOMME\s*DE\s*\.*\s*([\d][\d.\s,]*\d)\s*\.*\s*(?:F\s?CFA|FCFA|FRANCS|F\b)/)
  const brut = somme?.[1] ?? T0.match(/(\d{1,3}(?:[\s.]\d{3})+|\d{4,})\s*(?:F\s?CFA|FCFA|FRANCS)/)?.[1] ?? ''
  const propre = /^\d{1,3}([.\s]\d{3})*$|^\d+$/.test(brut.trim())
  add('montant', 'Montant', brut ? (propre ? (+brut.replace(/[\s.]/g, '')).toLocaleString('fr-FR') + ' F CFA' : '..') : '')

  // Signataire, téléphone seulement s'il est annoncé comme tel
  const phone = T.match(/(?:TEL|TELEPHONE|CONTACT)\s*[.:]?\s*(?:\+?221\s?)?(7[05678])\s?(\d{3})\s?(\d{2})\s?(\d{2})\b/)
  add('telephone', 'Téléphone', phone ? `${phone[1]} ${phone[2]} ${phone[3]} ${phone[4]}` : '')
  if (/\bT\.?\s?N\.?\s?I\b/.test(T)) add('voisinage', 'Terrains voisins', 'T.N.I. (non immatriculés)')
  return f
}

/* ---------- Géométrie ---------- */

export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function polygonArea(pts: Point[]) {
  let s = 0
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length]
    s += a.x * b.y - b.x * a.y
  }
  return Math.abs(s) / 2
}

/** Points dont les deux côtés sont anormalement longs : probable erreur de saisie ou de lecture. */
export function outliers(pts: Point[]): string[] {
  if (pts.length < 4) return []
  const sides = pts.map((p, i) => dist(p, pts[(i + 1) % pts.length]))
  const sorted = [...sides].sort((a, b) => a - b)
  const med = sorted[Math.floor(sorted.length / 2)]
  return pts.filter((_, i) => {
    const prev = sides[(i - 1 + pts.length) % pts.length], next = sides[i]
    return prev > med * 4 && next > med * 4
  }).map((p) => p.label)
}

const signedArea = (pts: Point[]) => {
  let s = 0
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a.x * b.y - b.x * a.y }
  return s / 2
}

export type Fix = { label: string; axis: 'x' | 'y'; from: number; to: number; area: number; sides: [number, number] }

/**
 * Pour une borne suspecte, cherche la valeur unique de X ou de Y qui redonne exactement la surface annoncée
 * (la surface varie linéairement avec une seule coordonnée). Retient la correction qui fait disparaître
 * l'anomalie et qui ressemble le plus à une faute de frappe (le moins de chiffres modifiés).
 */
export function suggestFix(pts: Point[], statedM2: number): Fix | null {
  const bad = outliers(pts)
  if (bad.length !== 1 || !statedM2) return null
  const i = pts.findIndex((p) => p.label === bad[0])
  const n = pts.length, prev = pts[(i - 1 + n) % n], next = pts[(i + 1) % n]
  const S = signedArea(pts)
  const cands: Fix[] = []
  for (const axis of ['x', 'y'] as const) {
    const slope = axis === 'y' ? (prev.x - next.x) / 2 : (next.y - prev.y) / 2
    if (Math.abs(slope) < 1e-6) continue
    for (const target of [statedM2, -statedM2]) {
      const to = Math.round((pts[i][axis] + (target - S) / slope) * 100) / 100
      const moved = pts.map((p, j) => (j === i ? { ...p, [axis]: to } : p))
      if (outliers(moved).length) continue
      cands.push({ label: pts[i].label, axis, from: pts[i][axis], to, area: polygonArea(moved), sides: [dist(prev, moved[i]), dist(moved[i], next)] })
    }
  }
  const digitsChanged = (a: number, b: number) => {
    const A = a.toFixed(2), B = b.toFixed(2)
    return A.length !== B.length ? 99 : [...A].filter((c, k) => c !== B[k]).length
  }
  cands.sort((a, b) => digitsChanged(a.from, a.to) - digitsChanged(b.from, b.to))
  return cands[0] ?? null
}

const fr = (n: number, d = 2) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d })

/** Les cotes (longueurs écrites sur le plan) retrouvées dans le texte lu : « 9,19 », « 9.19 » ou « 919 ». */
function coteOnPlan(text: string, len: number) {
  const want = len.toFixed(2)
  const variants = [want, want.replace('.', ','), want.replace('.', '')]
  return variants.some((v) => new RegExp(`(?<![\\d.,])${v.replace('.', '\\.')}(?![\\d])`).test(text))
}

/**
 * Raisonnement lisible derrière une correction : ce qui cloche, ce qui reste cohérent, la valeur qui répare,
 * et une confirmation indépendante (les cotes imprimées sur le plan).
 */
export function explainFix(pts: Point[], fix: Fix, statedM2: number, text: string) {
  const i = pts.findIndex((p) => p.label === fix.label)
  const n = pts.length, prev = pts[(i - 1 + n) % n], next = pts[(i + 1) % n]
  const sides = pts.map((p, k) => dist(p, pts[(k + 1) % n]))
  const others = sides.filter((_, k) => k !== i && k !== (i - 1 + n) % n)
  const maxOther = Math.max(...others)
  const before = [dist(prev, pts[i]), dist(pts[i], next)]
  const axis = fix.axis.toUpperCase(), other = fix.axis === 'x' ? 'Y' : 'X'
  const cote = [coteOnPlan(text, fix.sides[0]), coteOnPlan(text, fix.sides[1])]
  const confirmed = cote[0] && cote[1]
  const steps = [
    `Avec les coordonnées lues, la surface fait ${fr(polygonArea(pts), 0)} m², alors que le plan annonce ${fr(statedM2, 0)} m².`,
    `${others.length} côtés sur ${n} sont normaux (${fr(maxOther, 1)} m au plus). Seuls les deux côtés qui touchent ${fix.label} sont aberrants : ${fr(before[0], 1)} m (${prev.label}–${fix.label}) et ${fr(before[1], 1)} m (${fix.label}–${next.label}). L’erreur est donc sur ${fix.label}.`,
    `Le ${other} de ${fix.label} reste cohérent avec ses voisins. Il existe une seule valeur de ${axis} qui redonne exactement ${fr(statedM2, 0)} m² : ${fix.to.toFixed(2)} au lieu de ${fix.from.toFixed(2)}.`,
    `Avec cette valeur, ${prev.label}–${fix.label} mesure ${fr(fix.sides[0])} m et ${fix.label}–${next.label} ${fr(fix.sides[1])} m.` +
      (confirmed
        ? ' Ce sont exactement les longueurs écrites sur le plan : deux preuves indépendantes (la surface et les cotes) donnent la même valeur.'
        : cote[0] || cote[1]
          ? ' Une de ces longueurs figure sur le plan, ce qui va dans le même sens.'
          : ' Comparez ces longueurs à celles écrites sur le plan pour confirmer.'),
    confirmed
      ? `Conclusion : si le papier porte bien ${fix.from.toFixed(2)}, c’est une faute de frappe sur le document. À faire corriger par le géomètre avant toute démarche (immatriculation, vente) : un plan faux peut faire rejeter le dossier.`
      : `Conclusion : vérifiez d’abord la valeur sur le papier (erreur de lecture possible). Si le papier porte bien ${fix.from.toFixed(2)}, demandez au géomètre de corriger le plan.`,
  ]
  return { steps, confirmed }
}

/** UTM fuseau 28N (WGS84) vers latitude/longitude. Le fuseau 28 couvre l'essentiel du Sénégal. */
export function utmToLatLon(E: number, N: number, zone = 28) {
  const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2)
  const x = E - 500000, m = N / k0
  const mu = m / (a * (1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256))
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2))
  const p = mu + ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) + ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) + ((151 * e1 ** 3) / 96) * Math.sin(6 * mu)
  const C = ep2 * Math.cos(p) ** 2, T = Math.tan(p) ** 2
  const Nn = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2), R = (a * (1 - e2)) / (1 - e2 * Math.sin(p) ** 2) ** 1.5, D = x / (Nn * k0)
  const lat = p - ((Nn * Math.tan(p)) / R) * (D ** 2 / 2 - ((5 + 3 * T + 10 * C - 4 * C ** 2 - 9 * ep2) * D ** 4) / 24)
  const lon = (D - ((1 + 2 * T + C) * D ** 3) / 6) / Math.cos(p)
  return { lat: (lat * 180) / Math.PI, lon: (zone - 1) * 6 - 180 + 3 + (lon * 180) / Math.PI }
}

/* ---------- Vérifications ---------- */

const words = (s: string) => strip(s).split(/[^A-Z]+/).filter((w) => w.length > 2)
const LOI_TF = 'Loi n° 2011-07 du 30 mars 2011 (propriété foncière)'
const LOI_DN = 'Loi n° 64-46 du 17 juin 1964 (domaine national)'

const parseDate = (d: string) => { const m = d.match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])) : null }
const fmt = (d: Date) => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`
const addPeriod = (d: Date, n: number, unit: string) => { const r = new Date(d); if (unit.startsWith('an')) r.setUTCFullYear(r.getUTCFullYear() + n); else r.setUTCMonth(r.getUTCMonth() + n); return r }

/** Compare un nom attendu (client) et un nom lu. */
function nameMatch(expected: string, read: string): 'same' | 'partial' | 'different' {
  const a = words(expected), b = words(read)
  const common = a.filter((w) => b.includes(w))
  if (a.length && common.length === a.length) return 'same'
  return common.length ? 'partial' : 'different'
}

export function checks(doc: DocResult, ownerName: string, today: Date = new Date()): Check[] {
  const c: Check[] = []
  const v = (k: string) => doc.fields.find((f) => f.key === k)?.value ?? ''
  const T = strip(doc.rows.map((r) => r.text).join('\n'))

  // Nom du client et nom inscrit
  const holder = doc.typeId === 'plan-lotissement' ? '' : v('titulaire') // le lotisseur n'est pas le propriétaire
  if (doc.typeId === 'plan-lotissement') { /* rien à comparer */ } else if (ownerName.trim() && holder) {
    const m = nameMatch(ownerName, holder)
    if (m === 'same') c.push({ level: 'ok', title: 'Au nom du client', detail: holder })
    else if (m === 'partial') c.push({ level: 'warn', title: 'Nom en partie différent', detail: `Nom inscrit : ${holder}. Nom d’épouse ou de jeune fille ? À confirmer.` })
    else c.push({ level: 'risk', title: 'Pas au nom du client', detail: `Nom inscrit : ${holder}.` })
  } else if (!holder && doc.typeId !== 'inconnu' && doc.typeId !== 'plan-lotissement') c.push({ level: 'warn', title: 'Nom non lu', detail: 'À lire sur le document.' })

  if (doc.typeId === 'bornage' || doc.typeId === 'plan-delimitation' || doc.typeId === 'plan-lotissement') {
    c.push({ level: 'info', title: 'Ce plan ne prouve aucun droit', detail: 'Il montre des limites. Le droit vient d’un autre papier : acte d’attribution, délibération, bail ou titre foncier.', source: LOI_TF })
    if (/TITRE\s*(MERE\s*)?N\s*[°O]?\s*(\.+\s*)?(DN\b|LIVRE|$|\n|REQUISITION)/.test(T) && !v('tf')) c.push({ level: 'warn', title: 'Aucun titre foncier', detail: 'Case « Titre » vide ou « DN » (domaine national).' })
    if (/REQUISITION/.test(T) && !v('requisition')) c.push({ level: 'warn', title: 'Aucune demande d’immatriculation', detail: 'Case « Réquisition » vide.' })
    if (/\bT\.?\s?N\.?\s?I\b/.test(T)) c.push({ level: 'info', title: 'Voisins non immatriculés (T.N.I.)', detail: 'Zone du domaine national : c’est la commune qui attribue les terrains.', source: LOI_DN })
    if (doc.typeId === 'plan-lotissement' && /PROJET\s*DE\s*LOTISSEMENT/.test(T)) c.push({ level: 'warn', title: 'Plan marqué « projet »', detail: 'Vérifier en mairie que le lotissement a été approuvé.' })
    if (doc.typeId !== 'plan-lotissement') {
      if (!/GEOMETRE|AGREE/.test(T)) c.push({ level: 'warn', title: 'Géomètre agréé non mentionné', detail: 'Vérifier l’agrément de celui qui a signé.' })
      if (!/CADASTRE|VISA/.test(T)) c.push({ level: 'warn', title: 'Pas de visa du Cadastre' })
    }
  }
  if (doc.typeId === 'acte-administratif') {
    if (v('date_approbation')) c.push({ level: 'ok', title: 'Approuvé par l’autorité', detail: `Date d’approbation lue : ${v('date_approbation')}.` })
    else if (/SOUS[-\s]?PREFET|APPROBATION/.test(T)) c.push({ level: 'warn', title: 'Approbation à vérifier', detail: 'Une mention d’approbation existe, mais sa date n’a pas été lue.' })
    else c.push({ level: 'risk', title: 'Pas d’approbation visible', detail: 'Sans l’approbation du sous-préfet, l’acte ne s’applique pas.', source: 'Décret n° 72-1288 du 27 octobre 1972, modifié en 2020' })
    if (v('acte_remplace')) {
      c.push({ level: 'info', title: 'Remplace un acte précédent', detail: `Acte ${v('acte_remplace')}${v('acte_remplace_titulaire') ? `, au nom de ${v('acte_remplace_titulaire')}` : ''}.` })
      if (v('numero_acte') && v('acte_remplace').startsWith(v('numero_acte'))) c.push({ level: 'warn', title: 'Même numéro que l’acte remplacé', detail: `N° ${v('numero_acte')}. Vérifier l’enregistrement au registre de la mairie.` })
    }
    c.push({ level: 'info', title: 'Droit révocable', detail: 'Le terrain reste au domaine national ; la commune peut retirer le droit si les conditions ne sont pas remplies.', source: LOI_DN })
  }
  if (doc.typeId === 'deliberation') {
    if (/APPROUV|SOUS[-\s]?PREFET|PREFET/.test(T)) c.push({ level: 'ok', title: 'Approbation administrative mentionnée' })
    else c.push({ level: 'risk', title: 'Pas d’approbation du préfet ou du sous-préfet', detail: 'Sans elle, la délibération ne s’applique pas.', source: 'Décret n° 72-1288 du 27 octobre 1972, modifié en 2020' })
    c.push({ level: 'info', title: 'À vérifier en mairie', detail: 'Inscrite au registre, et attribuée à personne d’autre.' })
  }
  if (doc.typeId === 'acte-cession') {
    c.push({ level: 'risk', title: 'Ne transfère pas le droit à lui seul', detail: 'Sur le domaine national, c’est la commune qui attribue la parcelle. L’acte prouve l’accord et le paiement.', source: LOI_DN })
    if (doc.fields.some((f) => f.confidence === 'illisible') || !v('cedant')) c.push({ level: 'warn', title: 'Écriture manuscrite', detail: 'Plusieurs champs n’ont pas pu être lus avec certitude : à confirmer sur le papier.' })
  }
  if (doc.typeId === 'tf') {
    c.push({ level: v('tf') ? 'ok' : 'warn', title: v('tf') ? `Titre foncier n° ${v('tf')}` : 'Numéro de titre illisible' })
    c.push({ level: 'info', title: 'Demander un état des droits réels', detail: 'À la Conservation foncière : propriétaire inscrit, hypothèques.', source: LOI_TF })
  }
  if (doc.typeId === 'acte-ssp') c.push({ level: 'risk', title: 'Ne prouve pas la propriété', detail: 'Seule l’inscription au Livre foncier le fait.', source: LOI_TF })
  if (doc.typeId === 'recu') c.push({ level: 'info', title: 'Preuve de paiement', detail: v('montant') ? `Montant : ${v('montant')}.` : 'Montant non lu.' })

  // Délai de mise en valeur, calculé par rapport à aujourd'hui
  const delai = v('delai_mise_en_valeur').match(/^(\d+)\s*(an|ans|mois)$/)
  if (delai) {
    const starts: [string, string][] = [['la date de l’acte', v('date')], ['l’approbation', v('date_approbation')]].filter(([, d]) => parseDate(d)) as [string, string][]
    if (starts.length) {
      const ends = starts.map(([lab, d]) => ({ lab, end: addPeriod(parseDate(d)!, +delai[1], delai[2]) }))
      const first = ends.reduce((a, b) => (a.end < b.end ? a : b))
      const days = Math.round((first.end.getTime() - today.getTime()) / 86400000)
      const list = ends.map((e) => `${fmt(e.end)} (à compter de ${e.lab})`).join(' ou ')
      c.push({
        level: days < 90 ? 'risk' : 'warn',
        title: days < 0 ? 'Délai de mise en valeur peut-être dépassé' : `Mise en valeur : ${days} jours restants`,
        detail: `L’acte prévoit le retrait si rien n’est fait sous ${v('delai_mise_en_valeur')}. Échéance : ${list}. Faire confirmer par écrit la date retenue par la mairie.`,
        source: 'Texte de l’acte',
      })
    }
  }

  // Géométrie
  if (doc.points.length >= 3) {
    const stated = parseArea(doc.rows.map((r) => r.text).join('\n'))
    const out = outliers(doc.points)
    const good = doc.points.filter((p) => !out.includes(p.label))
    const A = polygonArea(doc.points)
    const fix = stated ? suggestFix(doc.points, stated.m2) : null
    const m2 = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} m²`
    if (out.length) c.push({ level: 'risk', title: `Borne ${out.join(', ')} suspecte`, detail: 'Ses deux côtés sont anormalement longs.' })
    if (fix && stated) {
      const why = explainFix(doc.points, fix, stated.m2, doc.rows.map((r) => r.text).join('\n'))
      c.push({
        level: 'warn',
        title: `Correction proposée : ${fix.label} ${fix.axis.toUpperCase()} = ${fix.to.toFixed(2)}`,
        detail: why.confirmed
          ? `Au lieu de ${fix.from.toFixed(2)}. Confirmé par les cotes du plan : probable faute de frappe sur le document.`
          : `Au lieu de ${fix.from.toFixed(2)}. Surface retrouvée : ${m2(fix.area)}. À confirmer avec le géomètre.`,
        why: why.steps,
      })
    }
    if (stated) {
      const ecart = (A - stated.m2) / stated.m2
      if (Math.abs(ecart) <= 0.02) c.push({ level: 'ok', title: 'Surface cohérente avec les bornes', detail: `Calculée : ${m2(A)}. Annoncée : ${m2(stated.m2)}.` })
      else c.push({ level: 'risk', title: 'Surface incohérente avec les bornes', detail: `Calculée : ${m2(A)} avec ${doc.points.length} bornes lues. Annoncée : ${m2(stated.m2)}.` })
    }
    if (good.length >= 3 && good[0].x > 150000 && good[0].x < 850000) {
      const cx = good.reduce((s, p) => s + p.x, 0) / good.length, cy = good.reduce((s, p) => s + p.y, 0) / good.length
      const { lat, lon } = utmToLatLon(cx, cy)
      c.push({ level: 'info', title: 'Position', detail: `${lat.toFixed(5)}, ${lon.toFixed(5)}` })
    }
  }
  return c
}

/** Deux lectures indépendantes qui concordent : la surface annoncée et celle calculée avec les bornes. */
function confirmWithinDoc(doc: DocResult) {
  if (doc.points.length < 3) return
  const stated = parseArea(doc.rows.map((r) => r.text).join('\n'))
  if (stated && Math.abs(polygonArea(doc.points) - stated.m2) / stated.m2 <= 0.02) {
    const f = doc.fields.find((x) => x.key === 'surface')
    if (f && f.value) f.confidence = 'confirmé'
  }
}

/* ---------- Vérifications à l'échelle du dossier ---------- */

export type DossierCheck = Check & { docs: number[] }

/**
 * Compare les documents entre eux. Quand deux documents donnent la même valeur, elle passe à « confirmé »
 * sur chacun. Les écarts sont signalés, jamais tranchés.
 */
export function dossierChecks(docs: DocResult[]): DossierCheck[] {
  const out: DossierCheck[] = []
  const val = (d: DocResult, k: string) => d.fields.find((f) => f.key === k)
  const label = (i: number) => `document ${i + 1}`

  // Même parcelle, même CNI : confirmation croisée ou écart
  for (const key of ['numero_parcelle', 'cni', 'lotissement'] as const) {
    const seen = docs.map((d, i) => ({ i, f: val(d, key) })).filter((x) => x.f?.value)
    const groups = new Map<string, number[]>()
    for (const { i, f } of seen) {
      const k = key === 'lotissement' ? strip(f!.value).replace(/\bIII\b/, '3').replace(/[^A-Z0-9]/g, '') : f!.value.replace(/\D/g, '') || f!.value
      groups.set(k, [...(groups.get(k) ?? []), i])
    }
    for (const [, idx] of groups) if (idx.length >= 2) idx.forEach((i) => { const f = val(docs[i], key); if (f) f.confidence = 'confirmé' })
    if (groups.size > 1 && key === 'numero_parcelle') out.push({ level: 'risk', title: 'Numéros de parcelle différents', detail: [...groups].map(([v, idx]) => `${v} (${idx.map(label).join(', ')})`).join(' ; '), docs: seen.map((x) => x.i) })
    if (groups.size === 1 && seen.length >= 2) out.push({ level: 'ok', title: `${key === 'cni' ? 'Même n° de CNI' : key === 'lotissement' ? 'Même lotissement' : 'Même parcelle'} sur ${seen.length} documents`, detail: seen[0].f!.value, docs: seen.map((x) => x.i) })
  }

  // Ancien titulaire (acte administratif) et cédant (acte de cession)
  const admin = docs.findIndex((d) => d.typeId === 'acte-administratif' && val(d, 'acte_remplace_titulaire')?.value)
  const cession = docs.findIndex((d) => d.typeId === 'acte-cession')
  if (admin >= 0 && cession >= 0) {
    const ancien = val(docs[admin], 'acte_remplace_titulaire')!.value
    const cedant = val(docs[cession], 'cedant')
    if (cedant?.value && cedant.confidence !== 'illisible') {
      if (nameMatch(ancien, cedant.value) !== 'same') out.push({ level: 'risk', title: 'Le cédant n’est pas l’ancien titulaire', detail: `Cédant : ${cedant.value}. Titulaire de l’acte remplacé : ${ancien}. Vérifier le lien entre eux.`, docs: [cession, admin] })
    } else out.push({ level: 'warn', title: 'Cédant à comparer à l’ancien titulaire', detail: `L’acte remplacé était au nom de ${ancien}. Le nom du cédant n’a pas pu être lu : à comparer sur le papier.`, docs: [cession, admin] })
  }

  // Communes différentes : probablement un autre terrain, pas une incohérence
  const key = (c: string) => strip(c).replace(/[^A-Z]/g, '')
  const communes = docs.map((d, i) => ({ i, c: val(d, 'commune')?.value ?? '' })).filter((x) => x.c)
  const counts = new Map<string, number[]>()
  communes.forEach((x) => counts.set(key(x.c), [...(counts.get(key(x.c)) ?? []), x.i]))
  if (counts.size > 1) {
    const [major, majorIdx] = [...counts].sort((a, b) => b[1].length - a[1].length)[0]
    if (majorIdx.length >= 2) {
      for (const [k, idx] of counts) if (k !== major) {
        out.push({ level: 'info', title: idx.length > 1 ? 'Des documents concernent une autre commune' : 'Un document concerne une autre commune', detail: `${idx.map(label).join(', ')} : commune de ${communes.find((x) => key(x.c) === k)!.c}. Sans doute un autre terrain : non comparé aux autres.`, docs: idx })
      }
    } else out.push({ level: 'warn', title: 'Documents de communes différentes', detail: communes.map((x) => `${label(x.i)} : ${x.c}`).join(' ; ') + '. Vérifier qu’ils concernent bien le même terrain.', docs: communes.map((x) => x.i) })
  }
  return out
}

/* ---------- Assemblage du dossier ---------- */

export function analysePages(pages: OcrLine[][]): DocResult[] {
  const docs: DocResult[] = []
  pages.forEach((lines, i) => {
    const rows = toRows(lines)
    const text = rows.map((r) => r.text).join('\n')
    const points = extractPoints(rows)
    const cls = classify(text, points.length)
    const prev = docs.at(-1)
    // Une page sans titre ni signal clair est la suite du document précédent
    if (prev && cls.score < 2) {
      prev.pages.push(i)
      prev.rows.push(...rows)
      prev.points.push(...points)
      const all = prev.rows.map((r) => r.text).join('\n')
      prev.fields = extractFields(prev.rows, all, prev.typeId)
      confirmWithinDoc(prev)
      return
    }
    const doc: DocResult = { pages: [i], typeId: cls.id, typeLabel: cls.label, typeScore: cls.score, fields: extractFields(rows, text, cls.id), points, rows }
    confirmWithinDoc(doc)
    docs.push(doc)
  })
  dossierChecks(docs) // promotion « confirmé » quand deux documents concordent
  return docs
}

export function lookupLatLon(doc: DocResult) {
  const out = outliers(doc.points)
  const good = doc.points.filter((p) => !out.includes(p.label))
  if (good.length < 3 || good[0].x < 150000 || good[0].x > 850000) return null
  const cx = good.reduce((s, p) => s + p.x, 0) / good.length, cy = good.reduce((s, p) => s + p.y, 0) / good.length
  return utmToLatLon(cx, cy)
}
