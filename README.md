# Kayit · page d'atterrissage (V1, démonstration)

Vos papiers fonciers, enfin clairs. Page de test de la demande pour les propriétaires de la diaspora (voir le brief).

- Stack : Vite 7, React 19, TypeScript, Inter et Instrument Serif (auto-hébergées), installable sur iPhone.
- Déploiement : chaque push sur `main` ou sur la branche de travail construit le site et le publie sur la branche `gh-pages` (`.github/workflows/deploy.yml`).
- Formulaire : en démonstration tant que `VITE_FORM_ENDPOINT` n'est pas défini. Pour passer en réel, créer un formulaire Formspree (ou un webhook), puis ajouter la variable de dépôt `VITE_FORM_ENDPOINT` (Settings › Secrets and variables › Actions › Variables). L'URL n'est pas un secret.
- Contenu du guide : `src/data/documents.ts`. À faire relire par un notaire partenaire.

```bash
npm install
npm run dev
```
