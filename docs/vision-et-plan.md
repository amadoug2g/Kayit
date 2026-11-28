# Kayit · vision et plan de fiabilité

Document de travail. Dernière mise à jour : 28 novembre 2026.

## 1. La direction

Kayit devient **l'assistant qui organise et explique les dossiers fonciers** d'une personne : ce qu'elle détient, ce qui manque, ce qu'il faut faire ensuite.
Il ne remplace ni le notaire, ni la mairie, ni les Domaines. Il structure, vérifie et explique, en citant toujours ses preuves.

Pour qui : le propriétaire de la diaspora, l'héritier qui reprend un dossier, l'acheteur qui veut comprendre, la personne âgée qui n'a jamais numérisé ses papiers.

## 2. Le principe non négociable

> Kayit ne dit jamais rien de faux avec assurance. Chaque information affichée renvoie à sa preuve. Quand il ne sait pas, il le dit.

Deux sources de vérité, et deux seulement :

1. **Les documents de l'utilisateur.** Chaque valeur extraite cite son emplacement (page, zone de l'image, citation exacte).
2. **Une bibliothèque de référence fermée** : textes de loi, fiches du guide, pratiques locales, chacun daté, sourcé et relu par un notaire partenaire. Les explications sont tirées de cette bibliothèque (méthode RAG), avec la référence.

Le modèle sert à **lire** et à **formuler**. Il n'a pas le droit d'affirmer un fait qui ne vient ni des documents ni de la bibliothèque. C'est vérifié par le code :

- toute phrase sans citation est rejetée ;
- toute citation doit exister réellement dans le document (contrôlée par une seconde lecture indépendante) ;
- les calculs (surfaces, coordonnées, délais) sont faits par le code, jamais par le modèle.

Trois états visibles pour chaque valeur : **confirmé** (deux lectures indépendantes concordent), **à vérifier**, **illisible**.

## 3. Le gestionnaire de dossiers (idée à développer)

- **Compte personnel** sécurisé.
- **Dossiers** : un dossier = une parcelle (ou une succession, un achat). Je scanne 15 documents, Kayit propose de les répartir en 3 dossiers ; je confirme.
- **Rattachement intelligent** : une nouvelle page qui mentionne la parcelle n° 58 ou le même acte → « Ajouter au dossier Sorokhassap Sini 3, parcelle 58 ? ». L'utilisateur décide.
- **Avancement de 0 à 100 %** : calculé à partir d'une liste de pièces et d'étapes **explicite** pour le type de terrain et l'objectif (construire, vendre, transmettre). Toujours affiché avec le détail : « 3 pièces sur 5, il manque le plan de bornage et l'autorisation de construire ». Jamais un chiffre opaque.
- **Liste de tâches par dossier** : prochaine étape en premier, avec échéances calculées (ex. « mise en valeur avant le 29/12/2026 »).
- **Vue d'ensemble** : tous mes dossiers, leur statut (propriété prouvée, droit révocable…), les alertes urgentes.
- **Chaîne de propriété** : frise chronologique des actes d'un dossier (qui détenait quoi, quand), avec les ruptures signalées.

## 4. Principes d'interface

- **Le résumé d'abord** : une carte par dossier, en trois lignes (statut, alerte la plus urgente, prochaine étape). Le détail est derrière un geste.
- **Peu de texte, phrases courtes**, vocabulaire défini une fois et identique partout.
- Chaque valeur avec sa **vignette de preuve** ; un appui pour corriger ; les corrections ne sont jamais perdues.
- Lisible par une personne âgée : grande taille de texte, contrastes forts, un bouton principal par écran.
- Piste : **explication audio en wolof** et en français.

## 5. Ce qu'on a appris des premiers documents

Plan de délimitation (Nguékokh), acte de cession manuscrit, acte administratif portant mutation, plan de lotissement (Sorokhassap Sini 3).

- La lecture du texte **imprimé** par l'OCR est bonne ; l'**écriture manuscrite** est illisible pour lui.
- Les règles actuelles se trompent de type (un acte qui *cite* une délibération est pris pour une délibération), de champ (« de la parcelle » comme nom), de date (date du plan au lieu de celle de l'acte), inventent un téléphone à partir de coordonnées, et ratent les coordonnées collées (X et Y sans espace).
- La valeur est **à l'échelle du dossier** : cédant ≠ titulaire, numéro d'acte réutilisé, numéro de CNI qui diffère d'un chiffre, délai de mise en valeur d'un an qui arrive à échéance. Aucune de ces vérifications n'existe encore.

## 6. Plan de fiabilité

| Phase | Contenu | Terminé quand |
|---|---|---|
| 0. Arrêter les dégâts | « À vérifier » par défaut ; aucune valeur inventée ; corrections conservées ; types acte administratif, plan de lotissement, acte de cession ; coordonnées collées ; champs à rôle ; les 12 erreurs observées deviennent des tests | Aucune valeur fausse affichée comme confirmée sur les documents connus |
| 1. Jeu de référence | 100 documents et 30 dossiers complets annotés (avec consentement, anonymisés) + un **jeu à l'aveugle** de 50 documents jamais utilisés pendant le développement | Mesure de départ établie |
| 2. Chaîne de preuves | Lecture par modèle d'image + citations vérifiées + bibliothèque de référence (RAG) + vérifications champ, document, dossier + relecture humaine | Barrières de mise en production atteintes |
| 3. Gestionnaire de dossiers | Comptes, dossiers, rattachement, avancement, tâches, chaîne de propriété | Testé avec de vrais utilisateurs, dont des personnes âgées |
| 4. Pilote | Les 30 dossiers du brief, chaque rapport relu | Aucune erreur arrivée chez un client |
| 5. Hors connexion | Petit modèle ajusté sur les données corrigées, embarqué | Mêmes barrières, sans réseau |

**Barrières de mise en production** : zéro champ critique confirmé à tort sur le jeu de référence et le jeu à l'aveugle ; 100 % des affirmations reliées à une preuve ou une source ; aucune régression.

**Avant toute démonstration en public** : jeu à l'aveugle réussi sur le téléphone de démo ; dossiers de démonstration (fictifs ou avec accord écrit) rejoués 20 fois sans écart ; fonctionnement hors réseau ; mode présentation qui masque les données personnelles ; capture d'écran vidéo de secours.

## 7. Le choix du modèle (contrainte : gratuit au départ)

- Aucun modèle **ouvert, gratuit, fiable sur l'écriture manuscrite française et exécutable dans un téléphone** n'est disponible clé en main aujourd'hui. Il faut choisir sur mesures, pas sur promesses.
- **Étape 1, gratuite** : comparer plusieurs modèles ouverts récents de lecture de documents (familles Qwen-VL, Gemma, PaddleOCR-VL, olmOCR…) sur nos documents, avec un GPU de notebook gratuit (Colab, Kaggle). Résultat : un tableau de scores, champ par champ.
- **Pendant le pilote** (« do things that don't scale ») : l'application capture et organise ; l'analyse est faite par l'équipe avec l'aide de l'IA, puis relue. Coût d'API nul, fiabilité maximale, et chaque dossier enrichit le jeu de référence.
- **Ensuite** : héberger le modèle ouvert retenu (petit serveur GPU, coût à chiffrer) ou l'embarquer dans l'application quand les mesures le permettent.
- **L'OCR reste utile** comme seconde lecture indépendante pour vérifier les citations du modèle : c'est le garde-fou contre l'invention.
