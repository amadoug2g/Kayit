import { describe, expect, it } from 'vitest'
import admin from './__fixtures__/acte-administratif.ocr.json'
import lotissement from './__fixtures__/plan-lotissement.ocr.json'
import cession from './__fixtures__/acte-cession.ocr.json'
import plan from './__fixtures__/plan-delimitation.ocr.json'
import { analysePages, checks, dossierChecks, illegible, type DocResult, type OcrLine } from './extract'

/*
 * Dossier réel anonymisé (Sorokhassap Sini 3) : acte administratif, plan de lotissement, acte de cession manuscrit,
 * plus un plan de délimitation d'une autre commune. Chaque test correspond à une erreur constatée sur la version précédente.
 */
const docs = analysePages([admin, lotissement, cession, plan] as OcrLine[][])
const [acte, lot, ces, delim] = docs
const v = (d: DocResult, k: string) => d.fields.find((f) => f.key === k)
const TODAY = new Date(Date.UTC(2026, 10, 29))

describe('les 12 erreurs constatées ne se reproduisent pas', () => {
  it('1. un acte administratif qui CITE une délibération reste un acte administratif', () => expect(acte.typeId).toBe('acte-administratif'))
  it('2. le plan de lotissement est reconnu et n’est pas fusionné avec le document précédent', () => {
    expect(docs).toHaveLength(4)
    expect(lot.typeId).toBe('plan-lotissement')
    expect(lot.pages).toEqual([1])
  })
  it('3. un acte de cession n’est pas pris pour un reçu', () => expect(ces.typeId).toBe('acte-cession'))
  it('4. « Madame : … » donne le bénéficiaire', () => expect(v(acte, 'titulaire')?.value).toBe('Awa EXEMPLE'))
  it('5. aucun fragment de phrase comme nom (« de la parcelle »)', () => {
    for (const d of docs) for (const f of d.fields) expect(f.value).not.toMatch(/^(de la|du|des)\b/i)
  })
  it('6. les coordonnées collées (X et Y sans espace) sont lues : 14 bornes', () => expect(lot.points).toHaveLength(14))
  it('7. aucun téléphone inventé à partir des coordonnées', () => {
    for (const d of docs) expect(v(d, 'telephone')?.value ?? '').toBe('')
  })
  it('8. la date du document est la date de signature, pas une date citée', () => {
    expect(v(acte, 'date')?.value).toBe('29/12/2025')
    expect(v(lot, 'date')?.value).toBe('05/06/2023')
  })
  it('9. l’écriture manuscrite illisible n’est jamais présentée comme une valeur', () => {
    expect(v(ces, 'cedant')?.value).toBe('')
    expect(['illisible', 'absent']).toContain(v(ces, 'cedant')?.confidence)
    expect(illegible('Aolo.u.. secl')).toBe(true)
  })
  it('10. les documents sont comparés entre eux', () => {
    const dc = dossierChecks(docs)
    expect(dc.some((c) => /Même lotissement/.test(c.title))).toBe(true)
    expect(dc.some((c) => /Cédant à comparer à l’ancien titulaire/.test(c.title) && /IBOU DEMO/i.test(c.detail ?? ''))).toBe(true)
    expect(dc.some((c) => /autre commune/.test(c.title) && c.docs.includes(3))).toBe(true)
  })
  it('11. rien n’est « confirmé » sans deux sources qui concordent', () => {
    expect(v(acte, 'titulaire')?.confidence).toBe('à vérifier')
    expect(v(lot, 'surface')?.confidence).toBe('confirmé') // surface annoncée = surface calculée avec les bornes
    expect(v(acte, 'lotissement')?.confidence).toBe('confirmé') // même lotissement sur deux documents
  })
  it('12. le lotisseur n’est pas comparé au nom du client', () => {
    expect(checks(lot, 'Moussa Diop', TODAY).some((c) => /client/.test(c.title))).toBe(false)
  })
})

describe('acte administratif : ce qu’il dit vraiment', () => {
  it('lit la parcelle, la CNI, la délibération, l’approbation et l’acte remplacé', () => {
    expect(v(acte, 'numero_parcelle')?.value).toBe('58')
    expect(v(acte, 'cni')?.value).toBe('2111200000111')
    expect(v(acte, 'deliberation')?.value).toMatch(/02\/CMS du 26\/12\/2014/)
    expect(v(acte, 'date_approbation')?.value).toBe('16/02/2026')
    expect(v(acte, 'acte_remplace_titulaire')?.value).toMatch(/IBOU\s*DEMO/i)
    expect(v(acte, 'delai_mise_en_valeur')?.value).toBe('1 an')
  })
  it('calcule l’échéance de mise en valeur par rapport à aujourd’hui', () => {
    const c = checks(acte, '', TODAY).find((x) => /Mise en valeur/.test(x.title))!
    expect(c.level).toBe('risk')
    expect(c.title).toMatch(/30 jours restants/)
    expect(c.detail).toMatch(/29\/12\/2026.*16\/02\/2027/)
  })
  it('un nom en partie identique (nom d’épouse ?) est signalé, pas déclaré faux', () => {
    const c = checks(acte, 'Awa Diop', TODAY).find((x) => /Nom/.test(x.title))!
    expect(c.level).toBe('warn')
  })
})

describe('robustesse de lecture', () => {
  const row = (text: string, y: number) => ({ text, box: [[0, y], [500, y], [500, y + 20], [0, y + 20]] })
  it('« MBOUR.1e 05/06/2023 » (l lu comme 1) donne la date', () => {
    const [d] = analysePages([[row('Projet de lotissement sis a Exemple 2', 10), row('NOMBRE DE PARCELLES : 12', 40), row('MBOUR.1e 05/06/2023', 900)]])
    expect(d.fields.find((f) => f.key === 'date')?.value).toBe('05/06/2023')
  })
  it('« Commune de SINDIA  DN » : la colonne voisine ne déborde pas dans la valeur', () => {
    const [d] = analysePages([[row('ACTE ADMINISTRATIF', 10), row('Commune de SINDIA DN', 40)]])
    expect(d.fields.find((f) => f.key === 'commune')?.value).toBe('SINDIA')
  })
  it('une seule alerte par commune différente, jamais pour la commune majoritaire', () => {
    const dc = dossierChecks(docs).filter((c) => /commune/.test(c.title))
    expect(dc).toHaveLength(1)
    expect(dc[0].docs).toEqual([3])
  })
})

describe('plans', () => {
  it('la surface du lotissement en « ha a ca » est lue et confirmée par les bornes', () => {
    expect(v(lot, 'surface')?.value).toMatch(/^15\s?852 m²/)
    expect(checks(lot, '', TODAY).some((c) => c.level === 'ok' && /Surface cohérente/.test(c.title))).toBe(true)
  })
  it('un plan marqué « projet » est signalé', () => expect(checks(lot, '', TODAY).some((c) => /projet/.test(c.title))).toBe(true))
  it('le plan de délimitation d’une autre commune garde son type et sa date', () => {
    expect(delim.typeId).toBe('plan-delimitation')
    expect(v(delim, 'date')?.value).toBe('04/03/2016')
  })
})
