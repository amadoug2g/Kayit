# Reprise du comparatif dans une nouvelle session

But : ajouter Claude (Haiku 5.5, Sonnet 5.5) au comparatif de `docs/comparatif-modeles.md`, avec exactement le même protocole.

## Prérequis
- Environnement **Kayit**, variable `ANTHROPIC_API_KEY` définie (clé dédiée, plafond de dépense).
- Le kit de test : les 4 photos (`doc01-plan.jpg`, `doc02-cession.jpg`, `doc03-acte-admin.jpg`, `doc04-lotissement.jpg`) et `verite.json`. Ils contiennent des données personnelles : jamais dans le dépôt. Ils sont fournis par le propriétaire (envoi dans la conversation ou dossier privé).

## Étapes
1. Placer les photos dans `<scratchpad>/papiers/` et `verite.json` + `tools/comparatif/*.py` dans `<scratchpad>/bench/`.
2. `python -m venv` + `pip install pillow anthropic`.
3. Ajouter à `bench.py` un appel Claude via le SDK officiel `anthropic` (même consigne `CONSIGNE`, image en base64, `temperature` non envoyé, sortie JSON), modèles `claude-haiku-5-5` et `claude-sonnet-5-5`.
4. `bench.py extraire <modèle>` pour chaque modèle, puis `bench.py dossier <modèle>`, puis `bench.py noter -v`.
5. Mettre à jour `docs/comparatif-modeles.md` (tableau + double lecture Claude/Gemini).

Coût attendu : moins de 1 $ pour l'ensemble.
