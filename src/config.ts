/*
 * Réception des demandes du formulaire : base Supabase (table « demandes », voir supabase/schema.sql).
 * L'URL du projet et la clé « anon » sont publiques par conception : la sécurité vient des règles
 * de la base (RLS), qui n'autorisent qu'à AJOUTER une demande, jamais à lire celles des autres.
 * Vides = mode démonstration (rien n'est envoyé). Les variables VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY ont priorité.
 */
export const SUPABASE_URL: string = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || ''
export const SUPABASE_ANON_KEY: string = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || ''

export const IS_LIVE = SUPABASE_URL !== '' && SUPABASE_ANON_KEY !== ''
