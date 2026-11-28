import { useEffect, useState, type FormEvent } from 'react'
import { DOCS, FORM_DOCS, GOALS, GRADES } from '../data/documents'

import { FORM_ENDPOINT as ENDPOINT } from '../config'

const GOAL_HINT: Record<string, string> = {
  Sécuriser: 'Les vérifications à faire en premier, et comment éviter une double attribution.',
  Construire: 'Ce qu’il faut avant de poser la première pierre : titre ou bail, bornage, autorisation de construire.',
  Vendre: 'Ce que vous avez le droit de vendre aujourd’hui, et ce qu’il faut régulariser pour vendre au bon prix.',
  Transmettre: 'Comment transmettre à vos enfants ou à vos héritiers sans les laisser avec un dossier bloqué.',
}

export function LeadForm({ prefill }: { prefill: string | null }) {
  const [via, setVia] = useState<'whatsapp' | 'email'>('whatsapp')
  const [contact, setContact] = useState('')
  const [doc, setDoc] = useState('')
  const [goal, setGoal] = useState('')
  const [consent, setConsent] = useState(false)
  const [err, setErr] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [trap, setTrap] = useState('')

  useEffect(() => { if (prefill) setDoc(prefill) }, [prefill])

  const valid = contact.trim().length > 5 && doc && goal && consent

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (via === 'email' && !/^\S+@\S+\.\S+$/.test(contact)) return setErr('Cette adresse email ne semble pas complète.')
    if (via === 'whatsapp' && contact.replace(/\D/g, '').length < 8) return setErr('Indiquez le numéro avec l’indicatif, par exemple +33 6 12 34 56 78.')
    if (!valid) return setErr('Il manque une réponse.')
    setErr('')
    if (trap) { setState('done'); return } // robot : on ne transmet rien
    setState('sending')
    if (ENDPOINT) {
      try {
        const r = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            _subject: `Kayit : nouveau dossier (${FORM_DOCS.find((f) => f.id === doc)?.label ?? doc}, ${goal})`,
            ...(via === 'email' ? { email: contact } : { whatsapp: contact }),
            canal: via === 'email' ? 'Email' : 'WhatsApp',
            document: FORM_DOCS.find((f) => f.id === doc)?.label ?? doc,
            objectif: goal,
            consentement: 'Oui, case cochée le ' + new Date().toLocaleString('fr-FR'),
            page: location.href,
          }),
        })
        if (!r.ok) throw new Error()
      } catch {
        setState('idle')
        return setErr('L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez.')
      }
    } else {
      await new Promise((r) => setTimeout(r, 700))
    }
    setState('done')
  }

  const formDoc = FORM_DOCS.find((f) => f.id === doc)
  const guideDoc = DOCS.find((d) => d.id === formDoc?.docId)

  return (
    <section className="section" id="analyse">
      <div className="wrap lead">
        <div className="lead-side">
          <p className="eyebrow reveal">Analyse gratuite</p>
          <h2 className="reveal" style={{ marginTop: 16 }}>Recevoir l’analyse <em>de mon dossier.</em></h2>
          <p className="muted reveal" style={{ marginTop: 18, fontSize: 17, maxWidth: '44ch' }}>
            Trois questions, trente secondes. Vos papiers, vous nous les enverrez ensuite en privé, jamais sur cette page.
          </p>
          <ol className="reveal">
            <li><span><b>Vous répondez à trois questions.</b>Contact, type de papier, objectif.</span></li>
            <li><span><b>Nous vous écrivons sous 24 h.</b>Par WhatsApp ou par email, pour recevoir vos papiers en privé.</span></li>
            <li><span><b>Vous recevez votre analyse sous 48 h.</b>Ce que vous détenez, ce qui manque, et la suite selon votre objectif.</span></li>
          </ol>
          <p className="tiny reveal" style={{ marginTop: 28 }}>Nous prenons 30 dossiers pour ce premier mois, afin de répondre à chacun en 24 h.</p>
        </div>

        <div className="form reveal">
          {state === 'done' ? (
            <div className="result" aria-live="polite">
              <p className="eyebrow" style={{ color: 'var(--ok)' }}>C’est reçu</p>
              <h3 style={{ marginTop: 10 }}>Merci. Nous vous écrivons sous 24 h{via === 'whatsapp' ? ' sur WhatsApp' : ' par email'}.</h3>
              <p className="muted" style={{ marginTop: 12 }}>
                Préparez des photos nettes de chaque papier, recto et verso, et de tout reçu. Pas besoin de les trier.
              </p>
              <div className="preview">
                <h5>Aperçu de ce que vous recevrez</h5>
                {guideDoc ? (
                  <div className={'tone-' + GRADES[guideDoc.grade].tone}>
                    <span className="chip">{guideDoc.name} · {GRADES[guideDoc.grade].label}</span>
                    <p style={{ marginTop: 10, fontSize: 14.5 }} className="muted">{guideDoc.summary}</p>
                  </div>
                ) : (
                  <p className="muted" style={{ fontSize: 14.5 }}>Nous identifierons d’abord le type de chaque document, puis le statut de chacun.</p>
                )}
                <ul>
                  <li>Le statut exact de chaque pièce de votre dossier</li>
                  <li>Ce qui manque, dans l’ordre où le faire</li>
                  <li>Objectif « {goal.toLowerCase()} » : {GOAL_HINT[goal]}</li>
                </ul>
              </div>
              {!ENDPOINT && (
                <p className="tiny" style={{ marginTop: 16 }}>Version de démonstration : aucune donnée n’a été envoyée ni enregistrée.</p>
              )}
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} />
              <fieldset>
                <legend>Comment vous joindre ?</legend>
                <div className="toggle" role="radiogroup">
                  {(['whatsapp', 'email'] as const).map((v) => (
                    <button type="button" key={v} role="radio" aria-checked={via === v} className={via === v ? 'on' : ''} onClick={() => { setVia(v); setContact('') }}>
                      {v === 'whatsapp' ? 'WhatsApp' : 'Email'}
                    </button>
                  ))}
                </div>
                <input
                  className="input"
                  aria-label={via === 'whatsapp' ? 'Numéro WhatsApp' : 'Adresse email'}
                  type={via === 'email' ? 'email' : 'tel'}
                  inputMode={via === 'email' ? 'email' : 'tel'}
                  autoComplete={via === 'email' ? 'email' : 'tel'}
                  placeholder={via === 'whatsapp' ? '+33 6 12 34 56 78' : 'vous@exemple.fr'}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </fieldset>

              <fieldset>
                <legend>Quel papier avez-vous ?</legend>
                <div className="opts">
                  {FORM_DOCS.map((d) => (
                    <label className="opt" key={d.id}>
                      <input type="radio" name="doc" value={d.id} checked={doc === d.id} onChange={() => setDoc(d.id)} />
                      <span>{d.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend>Quel est votre objectif ?</legend>
                <div className="opts">
                  {GOALS.map((g) => (
                    <label className="opt" key={g}>
                      <input type="radio" name="goal" value={g} checked={goal === g} onChange={() => setGoal(g)} />
                      <span>{g}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="consent">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>
                  J’accepte que Kayit utilise ces informations pour me contacter au sujet de mon dossier. Je peux demander leur suppression à tout moment. <a className="link" href="#confidentialite">Confidentialité</a>
                </span>
              </label>

              <button className="btn" type="submit" disabled={state === 'sending'}>
                {state === 'sending' ? 'Envoi…' : 'Recevoir l’analyse de mon dossier'}
              </button>
              {err && <p className="err" role="alert">{err}</p>}
              <p className="form-note">Gratuit, sans engagement. Pas d’envoi de documents ici.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
