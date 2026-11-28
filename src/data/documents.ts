/*
 * Guide des papiers fonciers au Sénégal.
 * Synthèse pédagogique (droit écrit : lois 64-46, 76-66, 2011-07, décrets 72-1288 et 2020-1773, Code de l'urbanisme 2023).
 * À faire relire par un notaire partenaire avant toute mise en production réelle.
 */

export type Grade = 'A' | 'B' | 'C' | 'D' | 'E'
export type Right = { v: 'y' | 'n' | 'c'; t: string }

export const GRADES: Record<Grade, { label: string; tone: string; level: number; desc: string }> = {
  A: { label: 'Propriété', tone: 'ok', level: 5, desc: 'Preuve de propriété quasi absolue, inscrite au Livre foncier.' },
  B: { label: 'Droit solide, sous conditions', tone: 'ok', level: 4, desc: 'Droit réel sur une terre de l’État, limité dans le temps ou lié à une mise en valeur.' },
  C: { label: 'Révocable', tone: 'warn', level: 3, desc: 'Droit d’usage ou d’occupation légal, mais qui peut être retiré.' },
  D: { label: 'Preuve d’un achat', tone: 'risk', level: 2, desc: 'Prouve qu’une transaction a eu lieu, pas que le terrain est à vous.' },
  E: { label: 'Pas un titre', tone: 'none', level: 1, desc: 'Utile, parfois indispensable, mais ne prouve aucun droit sur le terrain.' },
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
  rights: { vendre: Right; hypothequer: Right; transmettre: Right; construire: Right }
  risks: string[]
  next: string
}

export const DOCS: Doc[] = [
  {
    id: 'tf', group: 'Titres', name: 'Titre foncier', aka: 'TF · inscrit au Livre foncier', grade: 'A',
    issuer: 'Conservateur de la propriété foncière (DGID)',
    proves: 'Que vous êtes propriétaire, au sens plein.',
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
    id: 'permis-habiter', group: 'Titres', name: 'Permis d’habiter', aka: 'Ancien titre urbain (Dakar, Pikine, Guédiawaye)', grade: 'C',
    issuer: 'L’État, autrefois',
    proves: 'Une occupation d’un terrain de l’État, souvent ancienne.',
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
    id: 'recu', group: 'Preuves d’un achat', name: 'Reçus et attestation de paiement', grade: 'D',
    issuer: 'Le vendeur ou l’intermédiaire',
    proves: 'Qu’une somme a été versée.',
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
    summary: 'Pas un titre, mais une pièce indispensable pour aller vers le bail et le titre foncier. Un croquis fait à la main n’en tient pas lieu.',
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
    id: 'nicad', group: 'Pièces utiles', name: 'NICAD', aka: 'Numéro d’identification cadastrale', grade: 'E',
    issuer: 'Cadastre (DGID), souvent via le programme PROCASEF',
    proves: 'Que la parcelle existe et où elle se trouve.',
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
  { id: 'permis-habiter', label: 'Permis d’habiter', docId: 'permis-habiter' },
  { id: 'quartier', label: 'Papier de quartier', docId: 'papier-quartier' },
  { id: 'recus', label: 'Reçus seulement', docId: 'recu' },
  { id: 'plusieurs', label: 'Plusieurs papiers' },
  { id: 'inconnu', label: 'Je ne sais pas' },
]

export const GOALS = ['Sécuriser', 'Construire', 'Vendre', 'Transmettre'] as const
