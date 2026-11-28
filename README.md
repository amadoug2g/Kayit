# Kayit · page d'atterrissage (V1, démonstration)

Vos papiers fonciers, enfin clairs. Page de test de la demande pour les propriétaires de la diaspora (voir le brief).

- Stack : Vite 7, React 19, TypeScript, Inter et Instrument Serif (auto-hébergées), installable sur iPhone.
- Déploiement : chaque push sur `main` ou sur la branche de travail construit le site et le publie sur la branche `gh-pages` (`.github/workflows/deploy.yml`).
- Formulaire : en démonstration tant que Supabase n'est pas branché. Pour passer en réel : créer un projet Supabase (région UE), exécuter `supabase/schema.sql` dans le SQL Editor, puis ajouter les variables de dépôt `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (Settings › Secrets and variables › Actions › Variables). Les demandes se lisent dans Table Editor › demandes.
- Scanner : `#scan`. Lecture PaddleOCR (PP-OCRv4) dans le navigateur, extraction et vérifications dans `src/scan/extract.ts`, tests dans `src/scan/extract.test.ts` (`npm test`, exécutés avant chaque déploiement).
- Contenu du guide : `src/data/documents.ts`. À faire relire par un notaire partenaire.

```bash
npm install
npm run dev
```
