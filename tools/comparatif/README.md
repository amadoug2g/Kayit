# Comparatif des modèles de lecture

Banc d'essai : chaque modèle reçoit la même consigne (lire seulement ce qui est écrit, citer le texte exact, dire « illisible » plutôt que deviner), puis est noté contre une vérité de référence établie à la main.

- `bench.py extraire <modèle>` : extraction document par document. Gemini via l’API compatible OpenAI (clé injectée par l’environnement) ; modèles `claude-*` via le SDK `anthropic` (clé `KAYIT_ANTHROPIC_API_KEY`, à défaut `ANTHROPIC_API_KEY`).
- `bench.py dossier <modèle>` : constats à l'échelle du dossier.
- `bench.py noter [-v]` : tableau des scores.
- `local_vlm.py <id Hugging Face>` : petit modèle ouvert exécuté sur le processeur.

Les documents, la vérité de référence (`verite.json`) et les résultats contiennent des données personnelles : ils ne sont **jamais** versionnés. Placer les photos dans `../papiers/` et `verite.json` à côté de `bench.py`.
Résultats et conclusions : `docs/comparatif-modeles.md`.
