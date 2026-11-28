/*
 * Kayit Scan : du texte lu (OCR) aux champs, puis aux vérifications.
 * Fonctions pures, sans dépendance au navigateur : testables à part et indépendantes du moteur de lecture.
 */

export type OcrLine = { text: string; box: number[][]; score?: number }
export type Row = { text: string; y: number }
export type Point = { label: string; x: number; y: number }

export type Field = { key: string; label: string; value: string; confidence: 'lu' | 'déduit' | 'absent' }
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

/** Regroupe les lignes OCR en rangées de lecture (même hauteur sur la page), de gauche à droite. */
export function toRows(lines: OcrLine[]): Row[] {
  const items = lines
    .filter((l) => l.text.trim())
    .map((l) => {
      const ys = l.box.map((p) => p[1])
      const xs = l.box.map((p) => p[0])
      const top = Math.min(...ys), bottom = Math.max(...ys)
      return { text: l.text.trim(), x: Math.min(...xs), cy: (top + bottom) / 2, h: Math.max(bottom - top, 1) }
    })
    .sort((a, b) => a.cy - b.cy)
  const rows: { items: typeof items; cy: number; h: number }[] = []
  for (const it of items) {
    const r = rows.find((r) => Math.abs(r.cy - it.cy) < Math.min(r.h, it.h) * 0.55)
    if (r) { r.items.push(it); r.cy = (r.cy + it.cy) / 2 }
    else rows.push({ items: [it], cy: it.cy, h: it.h })
  }
  return rows
    .sort((a, b) => a.cy - b.cy)
    .map((r) => ({ text: r.items.sort((a, b) => a.x - b.x).map((i) => i.text).join('  '), y: Math.round(r.cy) }))
}

/* ---------- Types de documents ---------- */

type Rule = { id: string; label: string; any: RegExp[]; boost?: RegExp[]; minus?: RegExp[] }

const RULES: Rule[] = [
  { id: 'etat-droits', label: 'État des droits réels', any: [/ETAT\s*DES\s*DROITS\s*REELS/] },
  { id: 'tf', label: 'Titre foncier', any: [/TITRE\s*FONCIER/, /\bT\.?F\.?\s*N\s*[°O]\s*\d+/, /CERTIFICAT\s*D'?INSCRIPTION/, /CONSERVATION\s*(DE\s*LA\s*)?PROPRIETE/], boost: [/LIVRE\s*FONCIER/, /CONSERVATEUR/] },
  { id: 'deliberation', label: 'Délibération municipale', any: [/DELIBERATION/, /CONSEIL\s*(MUNICIPAL|RURAL)/, /AFFECTATION/], boost: [/MAIRE/, /SOUS[-\s]?PREFET/, /DOMAINE\s*NATIONAL/] },
  { id: 'bail-emph', label: 'Bail emphytéotique', any: [/EMPHYTEOTIQUE/] },
  { id: 'bail-ord', label: 'Bail', any: [/\bBAIL\b/], boost: [/DOMAINES/, /REDEVANCE/], minus: [/EMPHYTEOTIQUE/] },
  { id: 'acte-notarie', label: 'Acte notarié', any: [/NOTAIRE/, /ETUDE\s*DE\s*(ME|MAITRE)/, /ACTE\s*AUTHENTIQUE/], boost: [/VENTE/, /PAR\s*DEVANT/] },
  { id: 'acte-ssp', label: 'Acte de vente sous seing privé', any: [/ACTE\s*DE\s*VENTE/, /CONTRAT\s*DE\s*VENTE/, /\bVENDEUR\b/, /\bACQUEREUR\b/, /CESSION/], minus: [/NOTAIRE/, /PAR\s*DEVANT/] },
  { id: 'recu', label: 'Reçu de paiement', any: [/\bRECU\b/, /QUITTANCE/, /LA\s*SOMME\s*DE/, /VERSEMENT/], boost: [/F\s?CFA/, /FRANCS/] },
  { id: 'papier-quartier', label: 'Papier de quartier', any: [/CHEF\s*DE\s*VILLAGE/, /DELEGUE\s*DE\s*QUARTIER/, /ATTESTATION\s*DE\s*(VENTE|PROPRIETE|CESSION)/] },
  { id: 'bornage', label: 'Procès-verbal de bornage', any: [/PROCES[-\s]?VERBAL\s*DE\s*BORNAGE/, /\bBORNAGE\s*CONTRADICTOIRE/], boost: [/COORDONNEES/, /RIVERAINS?/] },
  { id: 'plan-delimitation', label: 'Plan de délimitation', any: [/DELIMITATION/, /\bLEVE\b/, /COORDONNEES/, /PLAN\s*DE\s*SITUATION/, /BORNAGE/], boost: [/ECHELLE/, /SUPERFICIE/, /\bT\.?N\.?I\.?\b/, /NORD/] },
  { id: 'autorisation-construire', label: 'Autorisation de construire', any: [/AUTORISATION\s*DE\s*CONSTRUIRE/, /PERMIS\s*DE\s*CONSTRUIRE/] },
  { id: 'permis-habiter', label: 'Permis d’habiter', any: [/PERMIS\s*D'?HABITER/] },
  { id: 'permis-occuper', label: 'Permis d’occuper', any: [/PERMIS\s*D'?OCCUPER/, /AUTORISATION\s*D'?OCCUPER/] },
]

export function classify(text: string, points: number) {
  const T = strip(text)
  let best = { id: 'inconnu', label: 'Type non reconnu', score: 0 }
  for (const r of RULES) {
    let s = r.any.filter((re) => re.test(T)).length * 2
    if (!s) continue
    s += (r.boost ?? []).filter((re) => re.test(T)).length
    s -= (r.minus ?? []).filter((re) => re.test(T)).length * 3
    if (r.id === 'plan-delimitation' && points >= 3) s += 4
    if (r.id === 'tf' && !/TITRE\s*FONCIER|T\.?F\.?\s*N\s*[°O]\s*\d/.test(T)) s -= 2 // simple en-tête « TITRE N° » vide
    if (s > best.score) best = { id: r.id, label: r.label, score: s }
  }
  return best
}

/* ---------- Champs ---------- */

const MONTHS = ['JANVIER', 'FEVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUILLET', 'AOUT', 'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DECEMBRE']

export function findDates(text: string): string[] {
  const T = strip(text)
  const out: string[] = []
  const re1 = new RegExp(`(\\d{1,2})\\s*(?:ER)?\\s*(${MONTHS.join('|')})\\s*(\\d{4})`, 'g')
  for (const m of T.matchAll(re1)) out.push(`${m[1].padStart(2, '0')}/${String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0')}/${m[3]}`)
  for (const m of T.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-]((?:19|20)\d{2})\b/g)) out.push(`${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[3]}`)
  return [...new Set(out)]
}

/** Surface en m² à partir de « 38a 45ca », « 1ha 02a », « 300 m² »… */
export function parseArea(text: string): { m2: number; raw: string } | null {
  const T = strip(text).replace(/\s+/g, ' ')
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

// Mots qui ouvrent un autre champ : la valeur lue s'arrête avant eux (deux colonnes fusionnées sur une ligne).
const STOP = /(?:REQUISITION|SITUATION|DELIMITATION|TITRE|N\s*°|LIVRE|COMMUNE|REGION|DEPARTEMENT|REQUERANT|SUPERFICIE|ECHELLE|LA\s*SOMME|POUR\s|LE\s*\d|DATE|NE\s*LE|DEMEURANT|DOMICILIE)/

function after(rows: Row[], re: RegExp, max = 60): string {
  for (const r of rows) {
    const S = strip(r.text)
    const m = re.exec(S)
    if (m) {
      // on reprend le texte original (accents) à la même position
      const start = m.index + m[0].length
      let v = r.text.slice(start).replace(/^[\s:=.\-]+/, '').split(/\s{2,}/)[0].trim()
      const stop = STOP.exec(strip(v).slice(1))
      if (stop) v = v.slice(0, stop.index + 1).trim()
      if (v && !/^N\s*°?$/i.test(v)) return v.slice(0, max)
    }
  }
  return ''
}

/** « CoumbaTOURE » → « Coumba TOURE » (le moteur perd parfois les espaces). */
const spaceName = (s: string) =>
  s.replace(/([a-zà-ÿ]{2})([A-ZÀ-Þ]{2})/g, '$1 $2').replace(/([a-zà-ÿ])([A-ZÀ-Þ][a-zà-ÿ])/g, '$1 $2').replace(/\s+/g, ' ').trim()
    .split(' ').map((w) => (w.replace(/[^A-ZÀ-Þ]/g, '').length >= 3 && w.replace(/[^a-zß-ÿ]/g, '').length <= 1 ? w.toUpperCase() : w)).join(' ')

const cleanPlace = (s: string) => s.replace(/[^A-Za-zÀ-ÿ' -]/g, '').trim().replace(/\s+/g, ' ')

export function extractPoints(rows: Row[]): Point[] {
  const pts: Point[] = []
  for (const r of rows) {
    const t = r.text.replace(/(\d)\s*,\s*(\d{2})\b/g, '$1.$2')
    const xs = [...t.matchAll(/(?<![\d.])(\d{6}\.\d{1,3})(?![\d])/g)].map((m) => +m[1])
    const ys = [...t.matchAll(/(?<![\d.])(\d{7}\.\d{1,3})(?![\d])/g)].map((m) => +m[1])
    if (xs.length === 1 && ys.length === 1) {
      const lab = t.match(/\b([BPSK]\s?\d{1,3})\b/i)?.[1]?.replace(/\s/g, '').toUpperCase()
      pts.push({ label: lab ?? `P${pts.length + 1}`, x: xs[0], y: ys[0] })
    }
  }
  // Étiquettes mal lues (« 89 » pour « B9 ») : on suit la numérotation des voisins
  const bLike = pts.filter((p) => /^B\d+$/.test(p.label)).length
  if (bLike >= pts.length / 2) {
    pts.forEach((p, i) => {
      if (/^B\d+$/.test(p.label)) return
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

export function extractFields(rows: Row[], text: string, typeId: string): Field[] {
  const T = strip(text)
  const f: Field[] = []
  const add = (key: string, label: string, value: string, confidence: Field['confidence'] = 'lu') =>
    f.push({ key, label, value, confidence: value ? confidence : 'absent' })

  const num1 = (re: RegExp) => T.match(re)?.[1]?.trim() ?? ''
  add('tf', 'N° de titre foncier', num1(/(?:TITRE\s*FONCIER|\bT\.?F\.?)\s*N\s*[°O]?\s*([\d\s/-]{2,})/))
  add('requisition', 'N° de réquisition', num1(/REQUISITION[^\n]{0,30}?N\s*[°O]\s*([\d][\d\s/-]*)/))
  add('deliberation', 'N° de délibération', num1(/DELIBERATION\s*N\s*[°O]\s*([\w/-]+)/))
  add('nicad', 'NICAD', num1(/NICAD\s*:?\s*N?\s*[°O]?\s*([\d\s]{8,})/).replace(/\s/g, ''))
  add('region', 'Région', cleanPlace(after(rows, /REGION\s*D[E']\s*/)))
  add('departement', 'Département', cleanPlace(after(rows, /DEPARTEMENT\s*D[E']\s*/)))
  add('commune', 'Commune', cleanPlace(after(rows, /COMMUNE\s*(?:DE|D')\s*/)))
  add('lieu', 'Lieu / situation', cleanPlace(after(rows, /(?:SITUATION|LIEU[-\s]?DIT|SIS\s*A|VILLAGE\s*DE)\s*:?\s*/)))
  const who = after(rows, /(?:RECU\s*DE\s*(?:M\.|MME\.?|MONSIEUR|MADAME)|REQUERANT\s*\(?E?\)?|BENEFICIAIRE|ATTRIBUTAIRE|TITULAIRE|PROPRIETAIRE|AU\s*PROFIT\s*D[E'U]\s*(?:M\.|MME|MONSIEUR|MADAME)?)\s*:?\s*/)
  add('titulaire', typeId === 'bornage' || typeId === 'plan-delimitation' ? 'Requérant' : typeId === 'recu' ? 'Payé par' : 'Bénéficiaire / titulaire', spaceName(who.replace(/[^A-Za-zÀ-ÿ' .-]/g, '').trim()))
  add('vendeur', 'Vendeur', after(rows, /VENDEUR\s*:?\s*/))
  add('acquereur', 'Acquéreur', after(rows, /ACQUEREUR\s*:?\s*/))
  const area = parseArea(text)
  add('surface', 'Surface', area ? `${area.m2.toLocaleString('fr-FR')} m²  (${area.raw.toLowerCase()})` : '')
  const scale = [...T.matchAll(/ECHELLE\s*[=:]?\s*1\s*\/\s*([\d\s.]{3,9})/g)].map((m) => '1/' + m[1].replace(/[\s.]/g, ''))
  add('echelle', 'Échelle', [...new Set(scale)].join(' · '))
  const dates = findDates(text)
  add('date', 'Date', dates.at(-1) ?? '')
  // « 15000oo » : le moteur confond parfois 0 et o
  const T0 = T.replace(/(\d)[O]+/g, (m, d) => d + '0'.repeat(m.length - 1))
  const amount = T0.match(/(\d{1,3}(?:[\s.]\d{3})+|\d{4,})\s*(?:F\s?CFA|FCFA|FRANCS|F\b)/)
  add('montant', 'Montant', amount ? (+amount[1].replace(/[\s.]/g, '')).toLocaleString('fr-FR') + ' F CFA' : '')
  const auth = rows.map((r) => r.text).filter((t) => /GEOMETRE|TOPO|CABINET|NOTAIRE|CADASTRE|SOUS[-\s]?PREFET|PREFET|LE\s*MAIRE|CONSERVATEUR|PRESTATION|SERVICE/i.test(strip(t)))
  add('auteur', 'Signataire / cachet', auth.slice(0, 2).join(' · ').slice(0, 90), 'déduit')
  const phone = T.match(/(?:\+?221\s?)?\b(7[05678])\s?(\d{3})\s?(\d{2})\s?(\d{2})\b/)
  add('telephone', 'Téléphone sur le document', phone ? `${phone[1]} ${phone[2]} ${phone[3]} ${phone[4]}` : '')
  if (/\bT\.?\s?N\.?\s?I\b/.test(T)) add('voisinage', 'Terrains voisins', 'T.N.I. (terrain non immatriculé)', 'déduit')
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

export function checks(doc: DocResult, ownerName: string): Check[] {
  const c: Check[] = []
  const v = (k: string) => doc.fields.find((f) => f.key === k)?.value ?? ''
  const T = strip(doc.rows.map((r) => r.text).join('\n'))
  const LOI_TF = 'Loi n° 2011-07 du 30 mars 2011 (propriété foncière)'
  const LOI_DN = 'Loi n° 64-46 du 17 juin 1964 (domaine national)'

  // Nom du client et nom inscrit
  const holder = v('titulaire') || v('acquereur')
  if (ownerName.trim() && holder) {
    const a = words(ownerName), b = words(holder)
    const common = a.filter((w) => b.includes(w))
    if (common.length >= Math.min(2, a.length)) c.push({ level: 'ok', title: 'Au nom du client', detail: holder })
    else c.push({ level: 'risk', title: 'Pas au nom du client', detail: `Nom inscrit : ${holder}.` })
  } else if (!holder) c.push({ level: 'warn', title: 'Nom illisible', detail: 'À lire sur le document.' })

  if (doc.typeId === 'bornage' || doc.typeId === 'plan-delimitation') {
    c.push({ level: 'info', title: 'Ce plan ne prouve aucun droit', detail: 'Il montre les limites du terrain. Il faut aussi le papier qui l’attribue : délibération, bail ou titre foncier.', source: LOI_TF })
    if (/TITRE\s*N\s*[°O]?\s*(LIVRE|$|\n|REQUISITION)/.test(T) && !v('tf')) c.push({ level: 'warn', title: 'Aucun titre foncier', detail: 'Case « Titre N° » vide : terrain non immatriculé à la date du plan.' })
    if (/REQUISITION/.test(T) && !v('requisition')) c.push({ level: 'warn', title: 'Aucune demande d’immatriculation', detail: 'Case « Réquisition » vide.' })
    if (/\bT\.?\s?N\.?\s?I\b/.test(T)) c.push({ level: 'info', title: 'Voisins non immatriculés (T.N.I.)', detail: 'Zone du domaine national : c’est la commune qui attribue les terrains.', source: LOI_DN })
    if (!/GEOMETRE|AGREE/.test(T)) c.push({ level: 'warn', title: 'Géomètre agréé non mentionné', detail: 'Vérifier l’agrément de celui qui a signé.' })
    if (!/CADASTRE|VISA/.test(T)) c.push({ level: 'warn', title: 'Pas de visa du Cadastre' })
  }
  if (doc.typeId === 'deliberation') {
    if (/APPROUV|SOUS[-\s]?PREFET|PREFET/.test(T)) c.push({ level: 'ok', title: 'Approbation administrative mentionnée' })
    else c.push({ level: 'risk', title: 'Pas d’approbation du préfet ou du sous-préfet', detail: 'Sans elle, la délibération ne s’applique pas.', source: 'Décret n° 72-1288 du 27 octobre 1972, modifié en 2020' })
    c.push({ level: 'info', title: 'À vérifier en mairie', detail: 'Inscrite au registre, et attribuée à personne d’autre.' })
  }
  if (doc.typeId === 'tf') {
    c.push({ level: v('tf') ? 'ok' : 'warn', title: v('tf') ? `Titre foncier n° ${v('tf')}` : 'Numéro de titre illisible' })
    c.push({ level: 'info', title: 'Demander un état des droits réels', detail: 'À la Conservation foncière : propriétaire inscrit, hypothèques.', source: LOI_TF })
  }
  if (doc.typeId === 'acte-ssp') c.push({ level: 'risk', title: 'Ne prouve pas la propriété', detail: 'Seule l’inscription au Livre foncier le fait.', source: LOI_TF })
  if (doc.typeId === 'recu') c.push({ level: 'info', title: 'Preuve de paiement', detail: v('montant') ? `Montant : ${v('montant')}.` : 'Montant illisible.' })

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
        title: `Correction proposée : ${fix.label} ${fix.axis.toUpperCase()} = ${fix.to.toFixed(2)}`,
        detail: why.confirmed
          ? `Au lieu de ${fix.from.toFixed(2)}. Confirmé par les cotes du plan : probable faute de frappe sur le document.`
          : `Au lieu de ${fix.from.toFixed(2)}. Surface retrouvée : ${m2(fix.area)}. À confirmer avec le géomètre.`,
        why: why.steps,
      })
    }
    if (stated) {
      const ecart = (A - stated.m2) / stated.m2
      if (Math.abs(ecart) <= 0.02) c.push({ level: 'ok', title: 'Surface cohérente', detail: `Calculée : ${m2(A)}. Annoncée : ${m2(stated.m2)}.` })
      else c.push({ level: 'risk', title: 'Surface incohérente', detail: `Calculée : ${m2(A)}. Annoncée : ${m2(stated.m2)}.` })
    }
    if (good.length >= 3 && good[0].x > 150000 && good[0].x < 850000) {
      const cx = good.reduce((s, p) => s + p.x, 0) / good.length, cy = good.reduce((s, p) => s + p.y, 0) / good.length
      const { lat, lon } = utmToLatLon(cx, cy)
      c.push({ level: 'info', title: 'Position', detail: `${lat.toFixed(5)}, ${lon.toFixed(5)}` })
    }
  }
  return c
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
    // Page sans signal clair : suite du document précédent
    if (prev && (cls.score < 2 || cls.id === prev.typeId)) {
      prev.pages.push(i)
      prev.rows.push(...rows)
      prev.points.push(...points)
      const all = prev.rows.map((r) => r.text).join('\n')
      prev.fields = extractFields(prev.rows, all, prev.typeId)
      return
    }
    docs.push({ pages: [i], typeId: cls.id, typeLabel: cls.label, typeScore: cls.score, fields: extractFields(rows, text, cls.id), points, rows })
  })
  return docs
}

export function lookupLatLon(doc: DocResult) {
  const out = outliers(doc.points)
  const good = doc.points.filter((p) => !out.includes(p.label))
  if (good.length < 3 || good[0].x < 150000 || good[0].x > 850000) return null
  const cx = good.reduce((s, p) => s + p.x, 0) / good.length, cy = good.reduce((s, p) => s + p.y, 0) / good.length
  return utmToLatLon(cx, cy)
}
