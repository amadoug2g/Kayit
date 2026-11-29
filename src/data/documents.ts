/*
 * Guide des papiers fonciers au Sénégal.
 * Synthèse pédagogique (droit écrit : lois 64-46, 76-66, 2011-07, décrets 72-1288 et 2020-1773, Code de l'urbanisme 2023).
 * À faire relire par un notaire partenaire avant toute mise en production réelle.
 */

export type Grade = 'A' | 'B' | 'C' | 'D' | 'E'
export type Right = { v: 'y' | 'n' | 'c'; t: string }

export const GRADES: Record<Grade, { label: string; tone: string; level: number; desc: string }> = {
  A: { label: 'Propriété prouvée', tone: 'ok', level: 5, desc: 'Le terrain est à vous : c’est inscrit au Livre foncier.' },
  B: { label: 'Droit solide', tone: 'ok', level: 4, desc: 'Droit fort sur un terrain de l’État, pour une durée ou sous conditions.' },
  C: { label: 'Droit révocable', tone: 'warn', level: 3, desc: 'Droit légal, mais qui peut vous être retiré.' },
  D: { label: 'Preuve d’achat seulement', tone: 'risk', level: 2, desc: 'Prouve un paiement ou une vente, pas que le terrain est à vous.' },
  E: { label: 'Ne prouve aucun droit', tone: 'none', level: 1, desc: 'Pièce utile, mais qui ne prouve aucun droit sur le terrain.' },
}

export type Doc = {
  id: string
  group: 'Titres' | 'Preuves d’un achat' | 'Pièces utiles'
  name: string
  aka?: string
  grade: Grade
  issuer: string
  proves: string
  summary: string
  source: string
  rights: { vendre: Right; hypothequer: Right; transmettre: Right; construire: Right }
  risks: string[]
  next: string
}

export const DOCS: Doc[] = [
  {
    id: 'tf', group: 'Titres', name: 'Titre foncier', aka: 'TF · inscrit au Livre foncier', grade: 'A',
    issuer: 'Conservateur de la propriété foncière (DGID)',
    proves: 'Que vous êtes propriétaire, au sens plein.',
    source: 'Loi n° 2011-07 du 30 mars 2011 portant régime de la propriété foncière',
    summary: 'C’est la seule preuve de propriété privée au Sénégal. Une fois établi, le titre foncier est en principe définitif : une personne lésée ne peut plus reprendre le terrain, seulement demander des dommages et intérêts.',
    rights: {
      vendre: { v: 'y', t: 'Devant notaire' },
      hypothequer: { v: 'y', t: 'Pour un prêt bancaire' },
      transmettre: { v: 'y', t: 'Succession, donation' },
      construire: { v: 'y', t: 'Avec autorisation de construire' },
    },
    risks: ['Faux titre ou titre « morcelé » dont la parcelle n’existe pas', 'Le vendeur n’est pas le propriétaire inscrit', 'Hypothèque non signalée'],
    next: 'Demandez un état des droits réels récent à la Conservation foncière : il dit qui est inscrit et ce qui pèse sur le terrain.',
  },
  {
    id: 'bail-emph', group: 'Titres', name: 'Bail emphytéotique', aka: 'Bail de l’État, 18 à 99 ans', grade: 'B',
    issuer: 'L’État (DGID, Domaines)',
    proves: 'Un droit réel de longue durée sur un terrain de l’État.',
    source: 'Loi n° 76-66 du 2 juillet 1976, Code du domaine de l’État',
    summary: 'Le terrain reste à l’État, mais votre droit est inscrit au Livre foncier, peut être hypothéqué et transmis. Une fois le terrain mis en valeur, le bail peut être transformé en titre foncier.',
    rights: {
      vendre: { v: 'c', t: 'Cession avec formalités' },
      hypothequer: { v: 'y', t: 'Oui' },
      transmettre: { v: 'y', t: 'Oui' },
      construire: { v: 'y', t: 'Selon le cahier des charges' },
    },
    risks: ['Perte du bail si les clauses ne sont pas respectées', 'Redevance non payée'],
    next: 'Construisez selon le cahier des charges, puis demandez la transformation du bail en titre foncier (cession définitive).',
  },
  {
    id: 'bail-ord', group: 'Titres', name: 'Bail ordinaire', aka: 'Bail de l’État, 18 ans au plus', grade: 'B',
    issuer: 'L’État (DGID, Domaines)',
    proves: 'Un droit de jouissance sur un terrain de l’État.',
    source: 'Loi n° 76-66 du 2 juillet 1976, Code du domaine de l’État',
    summary: 'Plus court et plus fragile que le bail emphytéotique. Il peut être résilié si la redevance n’est pas payée ou si le terrain n’est pas mis en valeur.',
    rights: {
      vendre: { v: 'c', t: 'Avec autorisation' },
      hypothequer: { v: 'c', t: 'Limité' },
      transmettre: { v: 'y', t: 'Possible' },
      construire: { v: 'c', t: 'Selon le cahier des charges' },
    },
    risks: ['Résiliation pour non-paiement', 'Résiliation pour non-mise en valeur'],
    next: 'Vérifiez la durée restante et l’état des paiements, puis voyez s’il peut être converti en bail emphytéotique ou en titre.',
  },
  {
    id: 'deliberation', group: 'Titres', name: 'Délibération municipale', aka: 'Affectation d’une terre du domaine national', grade: 'C',
    issuer: 'Conseil municipal, approuvé par le sous-préfet ou le préfet',
    proves: 'Un droit d’usage personnel sur une parcelle du domaine national.',
    source: 'Loi n° 64-46 du 17 juin 1964 (domaine national) ; décret n° 72-1288 du 27 octobre 1972, modifié par le décret n° 2020-1773',
    summary: 'C’est le papier le plus répandu, et le plus mal compris. Il est légal, mais ce n’est pas une propriété : la terre reste au domaine national, le droit est personnel et la commune peut le retirer, notamment si le terrain n’est pas mis en valeur.',
    rights: {
      vendre: { v: 'n', t: 'Pas en droit : le droit est personnel' },
      hypothequer: { v: 'n', t: 'Non' },
      transmettre: { v: 'c', t: 'Réaffectation aux héritiers' },
      construire: { v: 'c', t: 'Souvent insuffisant pour un permis' },
    },
    risks: ['Retrait pour défaut de mise en valeur', 'Double attribution de la même parcelle', 'Délibération jamais approuvée par le sous-préfet', 'Terrain déjà immatriculé au nom de l’État (pôle urbain de Diamniadio, par exemple) : la délibération n’a alors pas de base'],
    next: 'Vérifiez qu’elle figure au registre de la mairie et qu’elle a été approuvée. Puis bornage, et demande de bail : c’est le chemin vers le titre.',
  },
  {
    id: 'acte-administratif', group: 'Titres', name: 'Acte administratif d’attribution', aka: 'Acte portant mutation ou attribution d’un terrain du domaine national', grade: 'C',
    issuer: 'Le maire (commission d’attribution), approuvé par le sous-préfet',
    proves: 'Que la commune attribue la parcelle à une personne, sur un terrain du domaine national.',
    source: 'Loi n° 64-46 du 17 juin 1964 (domaine national) ; décret n° 72-1288 du 27 octobre 1972, modifié par le décret n° 2020-1773',
    summary: 'C’est la pièce qui donne le droit d’usage sur une parcelle de lotissement communal. Le droit est légal mais révocable : l’acte fixe souvent un délai de mise en valeur, après lequel la commune peut reprendre la parcelle.',
    rights: {
      vendre: { v: 'c', t: 'Par un nouvel acte de la commune' },
      hypothequer: { v: 'n', t: 'Non' },
      transmettre: { v: 'c', t: 'Réattribution aux héritiers' },
      construire: { v: 'c', t: 'Avec autorisation du maire' },
    },
    risks: ['Retrait si la mise en valeur n’est pas faite dans le délai', 'Acte non approuvé par le sous-préfet', 'Attribution de la même parcelle à une autre personne'],
    next: 'Respectez le délai de mise en valeur, demandez l’autorisation de construire, puis le bornage et le bail : c’est le chemin vers le titre.',
  },
  {
    id: 'permis-habiter', group: 'Titres', name: 'Permis d’habiter', aka: 'Ancien titre urbain (Dakar, Pikine, Guédiawaye)', grade: 'C',
    issuer: 'L’État, autrefois',
    proves: 'Une occupation d’un terrain de l’État, souvent ancienne.',
    source: 'Loi n° 2011-06 du 30 mars 2011 ; loi n° 2017-31 (cession définitive gratuite)',
    summary: 'Hérité des parents ou des grands-parents, il concerne surtout d’anciens quartiers de Dakar et de sa banlieue. La loi prévoit sa conversion gratuite en titre foncier, mais peu de familles l’ont demandée.',
    rights: {
      vendre: { v: 'c', t: 'Pas directement' },
      hypothequer: { v: 'n', t: 'Non' },
      transmettre: { v: 'c', t: 'Souvent bloqué par l’indivision' },
      construire: { v: 'c', t: 'Selon la situation' },
    },
    risks: ['Titre jamais converti', 'Nombreux héritiers en désaccord'],
    next: 'Demandez la conversion en titre foncier (cession définitive gratuite prévue par la loi) avant toute vente ou partage.',
  },
  {
    id: 'permis-occuper', group: 'Titres', name: 'Permis ou autorisation d’occuper', grade: 'C',
    issuer: 'L’État (Domaines) ou l’autorité qui gère le terrain',
    proves: 'Une occupation précaire du domaine de l’État.',
    source: 'Loi n° 76-66 du 2 juillet 1976, Code du domaine de l’État',
    summary: 'Précaire et révocable, souvent sans indemnité. Il permet d’occuper, pas de posséder.',
    rights: {
      vendre: { v: 'n', t: 'Non' },
      hypothequer: { v: 'n', t: 'Non' },
      transmettre: { v: 'n', t: 'En principe non' },
      construire: { v: 'c', t: 'Construction légère' },
    },
    risks: ['Retrait sans indemnité', 'Déguerpissement'],
    next: 'Ne construisez pas en dur avant d’avoir obtenu un bail.',
  },
  {
    id: 'acte-notarie', group: 'Preuves d’un achat', name: 'Acte de vente notarié', aka: 'Acte authentique · vaut ce que vaut le droit vendu', grade: 'B',
    issuer: 'Un notaire',
    proves: 'Le transfert d’un droit d’une personne à une autre.',
    source: 'Loi n° 2011-07 du 30 mars 2011 (inscription au Livre foncier)',
    summary: 'Sur un titre foncier, c’est la seule façon de vendre, et il permet d’inscrire le nouveau propriétaire au Livre foncier. Mais il ne vaut que ce que vaut le droit vendu : un acte notarié sur une délibération ne la transforme pas en propriété.',
    rights: {
      vendre: { v: 'y', t: 'Si le droit vendu le permet' },
      hypothequer: { v: 'c', t: 'Si porte sur un TF ou un bail' },
      transmettre: { v: 'y', t: 'Oui' },
      construire: { v: 'c', t: 'Selon le droit vendu' },
    },
    risks: ['Inscription au Livre foncier jamais faite : vis-à-vis des autres, vous n’êtes pas propriétaire', 'Acte portant sur un droit fragile'],
    next: 'Vérifiez que l’inscription à la Conservation foncière a bien été faite à votre nom.',
  },
  {
    id: 'acte-ssp', group: 'Preuves d’un achat', name: 'Acte de vente sous seing privé', aka: 'Contrat signé entre les parties, parfois légalisé en mairie', grade: 'D',
    issuer: 'Le vendeur et l’acheteur',
    proves: 'Qu’une vente a été conclue entre deux personnes.',
    source: 'Loi n° 2011-07 du 30 mars 2011 ; étude IPAR 2024 sur les pratiques des ménages',
    summary: 'C’est le document que les ménages citent le plus souvent pour « sécuriser » leur terrain. Pourtant, il ne fait pas de vous le propriétaire : la légalisation en mairie certifie seulement les signatures.',
    rights: {
      vendre: { v: 'n', t: 'Rien à inscrire' },
      hypothequer: { v: 'n', t: 'Non' },
      transmettre: { v: 'n', t: 'Fragile' },
      construire: { v: 'n', t: 'Non' },
    },
    risks: ['Le même terrain vendu à plusieurs personnes', 'Vendeur qui n’avait aucun droit', 'Preuve fragile devant un juge'],
    next: 'Identifiez le droit réel derrière la vente (délibération, bail, titre) et régularisez à votre nom.',
  },
  {
    id: 'acte-cession', group: 'Preuves d’un achat', name: 'Acte de cession', aka: 'Cession des « peines » ou des impenses, entre particuliers', grade: 'D',
    issuer: 'Le cédant et l’acquéreur, devant témoins',
    proves: 'Qu’une personne a cédé ce qu’elle avait investi sur une parcelle, contre paiement.',
    source: 'Loi n° 64-46 du 17 juin 1964 : sur le domaine national, seule la commune attribue le droit',
    summary: 'Sur un terrain du domaine national, le droit lui-même ne se vend pas : on cède « les peines », c’est-à-dire le travail et les investissements. L’acte prouve l’accord et le paiement ; c’est la commune qui doit ensuite attribuer la parcelle à l’acquéreur.',
    rights: {
      vendre: { v: 'n', t: 'Ne transfère pas le droit' },
      hypothequer: { v: 'n', t: 'Non' },
      transmettre: { v: 'n', t: 'Non' },
      construire: { v: 'n', t: 'Non' },
    },
    risks: ['Le cédant n’est pas le titulaire inscrit', 'Même parcelle cédée plusieurs fois', 'Écriture manuscrite difficile à vérifier'],
    next: 'Obtenez de la mairie l’acte d’attribution à votre nom, et vérifiez que le cédant était bien le titulaire.',
  },
  {
    id: 'recu', group: 'Preuves d’un achat', name: 'Reçus et attestation de paiement', grade: 'D',
    issuer: 'Le vendeur ou l’intermédiaire',
    proves: 'Qu’une somme a été versée.',
    source: 'Pratique courante ; valeur de preuve en cas de litige',
    summary: 'Gardez-les précieusement : en cas de problème, ce sont vos preuves. Mais ils ne donnent aucun droit sur le terrain.',
    rights: {
      vendre: { v: 'n', t: 'Non' },
      hypothequer: { v: 'n', t: 'Non' },
      transmettre: { v: 'n', t: 'Non' },
      construire: { v: 'n', t: 'Non' },
    },
    risks: ['Reçu sans nom, sans date ou sans désignation du terrain'],
    next: 'Rassemblez-les avec les preuves de virement : ils serviront si un litige survient.',
  },
  {
    id: 'papier-quartier', group: 'Preuves d’un achat', name: 'Papier de quartier', aka: 'Attestation du chef de village ou du délégué de quartier', grade: 'E',
    issuer: 'Chef de village ou délégué de quartier',
    proves: 'Au mieux, que des voisins reconnaissent une occupation.',
    source: 'Loi n° 64-46 du 17 juin 1964 : l’attribution relève de la commune',
    summary: 'Depuis 1964, un chef de village n’a pas le pouvoir d’attribuer une terre : c’est la commune qui affecte. Ce papier peut aider à reconstituer l’historique, rien de plus.',
    rights: {
      vendre: { v: 'n', t: 'Non' },
      hypothequer: { v: 'n', t: 'Non' },
      transmettre: { v: 'n', t: 'Non' },
      construire: { v: 'n', t: 'Non' },
    },
    risks: ['Ventes multiples', 'Contestation par la famille ou la communauté'],
    next: 'Demandez une délibération à la commune, si la terre relève encore du domaine national et n’est attribuée à personne.',
  },
  {
    id: 'bornage', group: 'Pièces utiles', name: 'Plan et procès-verbal de bornage', grade: 'E',
    issuer: 'Géomètre expert agréé, validé par le Cadastre',
    proves: 'Les limites exactes et la surface, constatées avec les voisins.',
    source: 'Loi n° 2011-07 du 30 mars 2011 (procédure d’immatriculation)',
    summary: 'Ne prouve aucun droit, mais indispensable pour aller vers le bail et le titre foncier. Un croquis fait à la main ne le remplace pas.',
    rights: {
      vendre: { v: 'n', t: 'Pas seul' },
      hypothequer: { v: 'n', t: 'Pas seul' },
      transmettre: { v: 'n', t: 'Pas seul' },
      construire: { v: 'c', t: 'Exigé dans le dossier' },
    },
    risks: ['Plan signé par une personne non agréée'],
    next: 'Vérifiez que le géomètre est agréé et que le plan a été déposé au Cadastre.',
  },
  {
    id: 'plan-delimitation', group: 'Pièces utiles', name: 'Plan de délimitation', aka: 'Levé topographique, plan de situation', grade: 'E',
    issuer: 'Un géomètre ou un prestataire en topographie, à la demande du requérant',
    proves: 'La forme, la surface et la position d’un terrain à une date donnée.',
    source: 'Loi n° 2011-07 du 30 mars 2011 (procédure d’immatriculation)',
    summary: 'Un relevé des limites, avec les coordonnées des bornes. Il est souvent fait sur le modèle du Cadastre (cases « Titre N° », « Réquisition ») pour préparer une délibération ou une immatriculation. Tant que ces cases sont vides, il ne prouve aucun droit sur le terrain.',
    rights: {
      vendre: { v: 'n', t: 'Pas seul' },
      hypothequer: { v: 'n', t: 'Pas seul' },
      transmettre: { v: 'n', t: 'Pas seul' },
      construire: { v: 'c', t: 'Pièce du dossier' },
    },
    risks: ['Erreur de coordonnées ou de surface', 'Prestataire non agréé : plan refusé pour l’immatriculation', 'Plan qui ne correspond pas à la délibération'],
    next: 'Retrouvez le document qui attribue le terrain (délibération, bail ou titre) et vérifiez que surface et limites concordent.',
  },
  {
    id: 'plan-lotissement', group: 'Pièces utiles', name: 'Plan de lotissement', aka: 'Projet ou plan d’un lotissement communal', grade: 'E',
    issuer: 'Un géomètre, à la demande du lotisseur ou de la commune',
    proves: 'Le découpage d’un terrain en parcelles numérotées.',
    source: 'Code de l’urbanisme (loi n° 2023-20) ; audits de lotissements 2024-2026 (DGID)',
    summary: 'Il montre où se trouve votre parcelle et sa forme. Il ne prouve aucun droit. Un plan marqué « projet » doit avoir été approuvé, et certains lotissements ont été suspendus ou annulés lors des audits récents.',
    rights: {
      vendre: { v: 'n', t: 'Pas seul' },
      hypothequer: { v: 'n', t: 'Pas seul' },
      transmettre: { v: 'n', t: 'Pas seul' },
      construire: { v: 'c', t: 'Pièce du dossier' },
    },
    risks: ['Lotissement non approuvé ou annulé', 'Numéro de parcelle différent entre le plan et l’acte'],
    next: 'Vérifiez à la mairie que le lotissement est approuvé et que votre numéro de parcelle correspond à l’acte d’attribution.',
  },
  {
    id: 'nicad', group: 'Pièces utiles', name: 'NICAD', aka: 'Numéro d’identification cadastrale', grade: 'E',
    issuer: 'Cadastre (DGID), souvent via le programme PROCASEF',
    proves: 'Que la parcelle existe et où elle se trouve.',
    source: 'Décret n° 2012-396 du 27 mars 2012',
    summary: 'Chaque parcelle, titrée ou non, doit avoir un numéro unique. Très utile pour éviter les doubles attributions, mais il n’ouvre aucun droit.',
    rights: {
      vendre: { v: 'n', t: 'Pas seul' },
      hypothequer: { v: 'n', t: 'Pas seul' },
      transmettre: { v: 'n', t: 'Pas seul' },
      construire: { v: 'n', t: 'Pas seul' },
    },
    risks: ['Confondre numéro cadastral et titre'],
    next: 'Notez-le sur tous vos documents : il relie votre papier à une parcelle précise.',
  },
  {
    id: 'etat-droits', group: 'Pièces utiles', name: 'État des droits réels', grade: 'E',
    issuer: 'Conservation foncière, sur demande',
    proves: 'À une date donnée : qui est propriétaire inscrit et ce qui pèse sur le titre.',
    source: 'Loi n° 2011-07 du 30 mars 2011 (publicité foncière)',
    summary: 'L’outil de vérification numéro un, avant tout achat sur un titre foncier. Il coûte peu et se demande en quelques jours.',
    rights: {
      vendre: { v: 'n', t: 'Vérification' },
      hypothequer: { v: 'n', t: 'Vérification' },
      transmettre: { v: 'n', t: 'Vérification' },
      construire: { v: 'n', t: 'Vérification' },
    },
    risks: ['Document ancien : demandez-en un de moins d’un mois'],
    next: 'Exigez-le avant de verser le moindre franc pour un terrain titré.',
  },
  {
    id: 'croquis', group: 'Pièces utiles', name: 'Croquis ou plan de lotissement privé', grade: 'E',
    issuer: 'Intermédiaire ou lotisseur',
    proves: 'Rien de juridique, sauf lotissement approuvé.',
    source: 'Audits fonciers et suspensions de lotissements, 2024-2025 (DGID)',
    summary: 'Utile pour repérer le terrain, rien de plus. Plusieurs lotissements ont été suspendus ou annulés lors des audits de 2024 et 2025.',
    rights: {
      vendre: { v: 'n', t: 'Non' },
      hypothequer: { v: 'n', t: 'Non' },
      transmettre: { v: 'n', t: 'Non' },
      construire: { v: 'n', t: 'Non' },
    },
    risks: ['Lotissement irrégulier', 'Lotissement annulé après audit'],
    next: 'Faites borner par un géomètre agréé et vérifiez que le lotissement est approuvé.',
  },
  {
    id: 'autorisation-construire', group: 'Pièces utiles', name: 'Autorisation de construire', aka: 'Permis de construire', grade: 'E',
    issuer: 'Le maire, après instruction par l’urbanisme',
    proves: 'Le droit de bâtir une construction précise.',
    source: 'Loi n° 2023-20, Code de l’urbanisme',
    summary: 'Elle suppose un titre sur le terrain (titre foncier, bail ou titre d’occupation reconnu), mais ne prouve pas la propriété.',
    rights: {
      vendre: { v: 'n', t: 'Non' },
      hypothequer: { v: 'n', t: 'Non' },
      transmettre: { v: 'n', t: 'Non' },
      construire: { v: 'y', t: 'C’est son objet' },
    },
    risks: ['Penser qu’un permis vaut propriété'],
    next: 'Conservez-la avec le certificat de conformité : utile pour vendre ou louer le bâti.',
  },
]

/** Correspondance entre le choix du formulaire et la fiche du guide. */
export const FORM_DOCS: { id: string; label: string; docId?: string }[] = [
  { id: 'tf', label: 'Titre foncier', docId: 'tf' },
  { id: 'deliberation', label: 'Délibération', docId: 'deliberation' },
  { id: 'bail', label: 'Bail', docId: 'bail-emph' },
  { id: 'acte', label: 'Acte de vente', docId: 'acte-ssp' },
  { id: 'acte-admin', label: 'Acte administratif', docId: 'acte-administratif' },
  { id: 'permis-habiter', label: 'Permis d’habiter', docId: 'permis-habiter' },
  { id: 'quartier', label: 'Papier de quartier', docId: 'papier-quartier' },
  { id: 'recus', label: 'Reçus seulement', docId: 'recu' },
  { id: 'plusieurs', label: 'Plusieurs papiers' },
  { id: 'inconnu', label: 'Je ne sais pas' },
]

export const GOALS = ['Sécuriser', 'Construire', 'Vendre', 'Transmettre'] as const
