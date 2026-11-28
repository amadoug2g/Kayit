/*
 * Formulaire : identifiant du formulaire Formspree (la partie après /f/ dans https://formspree.io/f/xxxxxxxx).
 * Il n'est pas secret : il apparaît dans la page de toute façon.
 * Vide = mode démonstration (rien n'est envoyé). La variable VITE_FORM_ENDPOINT, si elle est définie, a priorité.
 */
export const FORMSPREE_ID = ''

export const FORM_ENDPOINT: string =
  (import.meta.env.VITE_FORM_ENDPOINT as string | undefined) || (FORMSPREE_ID ? `https://formspree.io/f/${FORMSPREE_ID}` : '')

export const IS_LIVE = FORM_ENDPOINT !== ''
