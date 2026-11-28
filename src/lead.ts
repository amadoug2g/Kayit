import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config'

export type Lead = { canal: 'whatsapp' | 'email'; contact: string; document: string; objectif: string }

/** Enregistre une demande dans la table « demandes ». Lève une erreur si l'envoi échoue. */
export async function sendLead(lead: Lead): Promise<void> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/demandes`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ ...lead, consentement: true, page: location.href.slice(0, 300) }),
  })
  if (!r.ok) throw new Error(`Envoi refusé (${r.status})`)
}
