import { describe, expect, it } from 'vitest'
import fixture from './__fixtures__/plan-delimitation.ocr.json'
import {
  analysePages, checks, classify, extractFields, extractPoints, findDates, outliers, parseArea, polygonArea,
  explainFix, suggestFix, toRows, utmToLatLon, type OcrLine, type Point,
} from './extract'

// Plan de délimitation réel, anonymisé : nom remplacé, cachet retiré, coordonnées décalées
// (+1000 en X, -2000 en Y : la géométrie et l'erreur de saisie sur B1 sont conservées).
const lines = fixture as OcrLine[]

// Les 12 bornes telles qu'imprimées sur le plan (décalées de la même façon). B1 porte une faute de frappe en Y.
const PLAN: Point[] = [
  ['B1', 287324.35, 1596016.04], ['B2', 287380.94, 1596127.67], ['B3', 287388.99, 1596126.55], ['B4', 287410.59, 1596119.41],
  ['B5', 287419.04, 1596115.06], ['B6', 287430.29, 1596099.32], ['B7', 287432.82, 1596092.24], ['B8', 287426.2, 1596092.24],
  ['B9', 287348.04, 1596102.66], ['B10', 287323.46, 1596110.36], ['B11', 287314.45, 1596140.65], ['B12', 287315.23, 1596158.63],
].map(([label, x, y]) => ({ label, x, y }) as Point)

const line = (text: string, y: number, x = 0): OcrLine => ({ text, box: [[x, y], [x + 100, y], [x + 100, y + 20], [x, y + 20]] })

describe('lecture des surfaces', () => {
  it.each([
    ['Superficie = 38a 45ca', 3845],
    ['SUPERFICIE : 1ha 02a 10ca', 10210],
    ['Superficie 300 m2', 300],
    ['une parcelle de 450 m² à Keur Massar', 450],
  ])('%s → %d m²', (t, m2) => expect(parseArea(t)?.m2).toBe(m2))

  it('ignore les nombres qui suivent la surface', () => expect(parseArea('Superficie=38a 45ca 65.08')?.raw).toBe('38A 45CA'))
  it('renvoie null sans surface', () => expect(parseArea('REPUBLIQUE DU SENEGAL')).toBeNull())
})

describe('lecture des dates', () => {
  it('lit les dates en toutes lettres et en chiffres', () => {
    expect(findDates('Le 04 Mars 2016')).toEqual(['04/03/2016'])
    expect(findDates('fait le 1er février 2019')).toEqual(['01/02/2019'])
    expect(findDates('date : 12/3/2021')).toEqual(['12/03/2021'])
  })
})

describe('rangées et coordonnées', () => {
  it('regroupe les morceaux d’une même ligne de gauche à droite', () => {
    const rows = toRows([line('1596016.04', 100, 300), line('B1', 102, 10), line('287324.35', 99, 100)])
    expect(rows).toHaveLength(1)
    expect(rows[0].text).toBe('B1  287324.35  1596016.04')
  })
  it('récupère une étiquette mal lue (« 89 » pour « B9 »)', () => {
    const rows = toRows([line('B8 287426.20 1596092.24', 10), line('89 287348.04 1596102.66', 40), line('B10 287323.46 1596110.36', 70)])
    expect(extractPoints(rows).map((p) => p.label)).toEqual(['B8', 'B9', 'B10'])
  })
})

describe('type de document', () => {
  it.each([
    ['DELIBERATION N° 12 du conseil municipal portant affectation', 'deliberation'],
    ['TITRE FONCIER N° 1234/DK livre foncier', 'tf'],
    ['RECU DE PAIEMENT la somme de 1 500 000 F CFA', 'recu'],
    ['ACTE DE VENTE entre le vendeur et l’acquéreur', 'acte-ssp'],
    ['PAR DEVANT MAITRE X, NOTAIRE, ACTE DE VENTE', 'acte-notarie'],
    ['BAIL EMPHYTEOTIQUE consenti par l’Etat', 'bail-emph'],
    ['PROCES-VERBAL DE BORNAGE CONTRADICTOIRE', 'bornage'],
    ['Attestation du CHEF DE VILLAGE', 'papier-quartier'],
  ])('%s → %s', (t, id) => expect(classify(t, 0).id).toBe(id))

  it('un en-tête « TITRE N° » vide ne fait pas d’un plan un titre foncier', () =>
    expect(classify('TITRE N° Livre foncier de Mbour Réquisition d’immatriculation Délimitation terrain Echelle Superficie', 12).id).toBe('plan-delimitation'))
})

describe('plan de délimitation réel (anonymisé)', () => {
  const [doc] = analysePages([lines])
  const v = (k: string) => doc.fields.find((f) => f.key === k)?.value

  it('reconnaît un plan de délimitation', () => expect(doc.typeId).toBe('plan-delimitation'))
  it('lit les champs d’en-tête', () => {
    expect(v('region')).toBe('THIES')
    expect(v('departement')).toBe('MBOUR')
    expect(v('commune')).toBe('NGUEKOKH')
    expect(v('titulaire')).toBe('Awa EXEMPLE')
    expect(v('surface')).toMatch(/^3\s?845 m²/)
    expect(v('date')).toBe('04/03/2016')
  })
  it('lit au moins 11 bornes sur 12 et signale B1', () => {
    expect(doc.points.length).toBeGreaterThanOrEqual(11)
    expect(outliers(doc.points)).toContain('B1')
  })
  it('signale que le plan n’est pas au nom du client', () => {
    const c = checks(doc, 'Moussa Diop')
    expect(c.some((x) => x.level === 'risk' && /Pas au nom du client/.test(x.title))).toBe(true)
  })
  it('signale l’absence de titre foncier et de demande d’immatriculation', () => {
    const titles = checks(doc, '').map((x) => x.title).join(' | ')
    expect(titles).toMatch(/Aucun titre foncier/)
    expect(titles).toMatch(/Aucune demande d’immatriculation/)
  })
  it('ne trouve aucun champ inventé', () => {
    expect(extractFields(toRows(lines), '', 'plan-delimitation').find((f) => f.key === 'tf')?.value).toBe('')
  })
})

describe('géométrie et correction', () => {
  it('détecte B1 comme seule borne aberrante', () => expect(outliers(PLAN)).toEqual(['B1']))

  it('propose la valeur de Y qui redonne exactement la surface annoncée', () => {
    const fix = suggestFix(PLAN, 3845)!
    expect(fix.label).toBe('B1')
    expect(fix.axis).toBe('y')
    expect(fix.to).toBeCloseTo(1596159.8, 1)
    expect(fix.area).toBeCloseTo(3845, 0)
    // les côtés voisins retombent sur les cotes imprimées sur le plan (9,19 m et 65,08 m)
    expect(fix.sides[0]).toBeCloseTo(9.19, 1)
    expect(fix.sides[1]).toBeCloseTo(65.08, 1)
  })

  it('explique la correction et la confirme par les cotes écrites sur le plan', () => {
    const fix = suggestFix(PLAN, 3845)!
    const withCotes = explainFix(PLAN, fix, 3845, 'Superficie = 38a 45ca  9,19  65,08  78,86')
    expect(withCotes.confirmed).toBe(true)
    expect(withCotes.steps.join(' ')).toMatch(/Seuls les deux côtés qui touchent B1/)
    expect(withCotes.steps.join(' ')).toMatch(/deux preuves indépendantes/)
    const without = explainFix(PLAN, fix, 3845, 'Superficie = 38a 45ca')
    expect(without.confirmed).toBe(false)
    expect(without.steps.at(-1)).toMatch(/vérifiez d’abord la valeur sur le papier/)
  })

  it('ne propose rien quand le plan est cohérent', () => {
    const ok = PLAN.map((p) => (p.label === 'B1' ? { ...p, y: 1596159.8 } : p))
    expect(outliers(ok)).toEqual([])
    expect(polygonArea(ok)).toBeCloseTo(3845, 0)
    expect(suggestFix(ok, 3845)).toBeNull()
  })

  it('situe le terrain au Sénégal (UTM 28N)', () => {
    const { lat, lon } = utmToLatLon(286324.35, 1598159.8)
    expect(lat).toBeGreaterThan(12); expect(lat).toBeLessThan(17)
    expect(lon).toBeGreaterThan(-18); expect(lon).toBeLessThan(-11)
  })
})
