# Comparatif des modèles · 28 novembre 2026

4 documents réels (plan de délimitation, acte de cession manuscrit, acte administratif, plan de lotissement), 54 champs notés contre une vérité de référence établie à la main. Mesure clé : **faux sûr** (valeur fausse donnée sans doute).

| Modèle | Type juste | Champs justes | Faux sûrs | Inventés ou mal attribués | Temps (4 docs) |
|---|---|---|---|---|---|
| Application actuelle (OCR + règles) | 2/4 | 18/54 | 3 | 0 | 12 s |
| Gemini Flash (API) | 4/4 | **54/54** | **0** | 0 | 258 s |
| Claude Sonnet (assistant Claude Code, test à l'aveugle) | 4/4 | 52/54 | **0** (ses 2 erreurs sont signalées « incertain ») | 0 | ~50 s |
| Claude Haiku (assistant Claude Code, test à l'aveugle) | 4/4 | 51/54 | 1 | 0 | ~50 s |
| Gemma 4 31B (ouvert, via API) | 4/4 | 52/54 | 2 | 2 | 489 s |
| Gemma 4 26B-A4B (ouvert, via API) | 4/4 | 47/54 | 5 | 0 | 575 s |
| Qwen2.5-VL 3B (ouvert, local, taille téléphone) | 3/4 | 23/54 | 19 | 3 | 301 s |

Gemini Pro : non testé (quota nul sur l'offre gratuite).

## Constats

1. **Extraction** : Gemini Flash lit parfaitement les 4 documents, y compris l'acte de cession manuscrit. Gemma 4 31B, modèle ouvert, est proche ; ses erreurs sont sur l'écriture manuscrite.
2. **Petit modèle embarqué** : inutilisable aujourd'hui (inverse vendeur et acheteur, invente des noms).
3. **Double lecture** : quand Gemini Flash et Gemma 4 31B donnent la même valeur (52 champs), elle est juste à 100 %. Quand ils divergent (2 champs), il y a une erreur dans 100 % des cas. Combinés, **zéro faux sûr**.
4. **Vérification par l'OCR** : 25 des 36 citations de texte imprimé sont retrouvées par l'OCR ; 0 sur 14 pour l'écriture manuscrite. L'OCR contrôle l'imprimé ; le manuscrit a besoin de la double lecture ou d'une confirmation sur la vignette.
5. **Interprétation libre du dossier** : les deux modèles affirment avec certitude des choses fausses : dates « dans le futur » (ils ignorent la date du jour), « incohérence de surface » entre deux parcelles différentes, « transfert de propriété » (juridiquement faux). Aucun n'a vu le numéro d'acte réutilisé ni la CNI qui diffère d'un chiffre.

## Interprétation du dossier : les 8 constats attendus

| Constat attendu | Gemini Flash | Gemma 4 31B | Claude Haiku | Claude Sonnet |
|---|---|---|---|---|
| Cédant ≠ titulaire en vigueur | oui | non | oui | oui |
| Numéro d'acte réutilisé | non | non | non | oui |
| CNI qui diffère d'un chiffre | non | non | oui | oui |
| Délai de mise en valeur | oui | non | oui | oui |
| Surface de 237 m² non confirmée | non | non | non | oui |
| CNI de la bénéficiaire concordante | non | non | oui | oui |
| Parcelle 58 concordante | non | oui | oui | oui |
| Les plans ne prouvent aucun droit | oui | partiel | partiel | oui |
| **Affirmations fausses données comme sûres** | 2 (dates « futures », surfaces de deux terrains différents) | 3 | 1 (surfaces de deux terrains différents) | **0** |

Claude Sonnet trouve les 8 constats, ne dit rien de faux et marque « incertain » ce qu'il ne peut pas lire avec certitude. Réserve : Claude a été testé comme assistant dans Claude Code (sans clé API), pas par l'API ; à confirmer par l'API et sur plus de documents.

## Conséquence pour l'architecture

- Le modèle **lit** (extraction avec citations), deux lectures indépendantes doivent concorder.
- Le **code raisonne** : comparaisons entre documents, dates par rapport à aujourd'hui, échéances, géométrie.
- Le modèle **formule** seulement à partir des faits vérifiés et de la bibliothèque de référence sourcée.

Limite : 4 documents seulement. À refaire sur le jeu de référence (100 documents) et un jeu à l'aveugle avant toute décision définitive.
