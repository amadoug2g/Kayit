const OFFERS = [
  {
    lvl: 'Niveau 1',
    name: 'Comprendre',
    price: 'Gratuit',
    note: 'Contre un email ou un numéro WhatsApp',
    items: [
      'Ce que vous détenez vraiment, pièce par pièce',
      'Le statut de chaque document, sur une échelle de cinq niveaux, de « propriété » à « pas un titre »',
      'Ce qui manque à votre dossier',
      'Premier message sous 24 h, analyse écrite sous 48 h après réception',
    ],
    cta: 'Commencer ici',
    main: true,
  },
  {
    lvl: 'Niveau 2',
    name: 'Savoir quoi faire',
    price: 'Gratuit pendant le lancement',
    note: 'Puis un petit forfait, annoncé à l’avance',
    items: [
      'Les étapes selon votre objectif : sécuriser, construire, vendre ou transmettre',
      'Qui contacter : mairie, Domaines, cadastre, notaire, géomètre',
      'Délais et coûts habituels',
      'Un échange de 20 minutes pour vos questions',
    ],
    cta: 'Demander mon plan',
  },
  {
    lvl: 'Niveau 3',
    name: 'On s’en occupe',
    price: 'Sur devis',
    note: 'Acompte remboursable, devis fixe avant de commencer',
    items: [
      'On vous accompagne jusqu’au titre foncier',
      'Notaire et géomètre agréé partenaires',
      'Démarches suivies sur place, point chaque semaine',
      'Frais officiels payés au tarif officiel, avec reçu',
    ],
    cta: 'Être accompagné',
  },
]

export function Offers() {
  return (
    <section className="section" id="offres">
      <div className="wrap">
        <p className="eyebrow reveal">Trois niveaux, vous choisissez où vous arrêter</p>
        <h2 className="reveal" style={{ marginTop: 16, maxWidth: '18ch' }}>Tout commence par <em>comprendre.</em></h2>
        <p className="muted reveal" style={{ marginTop: 18, maxWidth: '58ch', fontSize: 17 }}>
          La plupart des dossiers n’ont besoin que du premier niveau. Si le vôtre demande plus, on vous le dit, avec le prix, avant de faire quoi que ce soit.
        </p>
        <div className="offers">
          {OFFERS.map((o) => (
            <div key={o.name} className={'offer reveal' + (o.main ? ' main' : '')}>
              {o.main && <span className="tag">Par ici pour commencer</span>}
              <span className="lvl">{o.lvl}</span>
              <h3>{o.name}</h3>
              <div className="price">{o.price}<small>{o.note}</small></div>
              <ul>{o.items.map((i) => <li key={i}>{i}</li>)}</ul>
              <a className={'btn' + (o.main ? '' : ' btn-ghost')} href="#analyse">{o.cta} <span className="arrow">→</span></a>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
