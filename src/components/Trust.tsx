export function Pledges() {
  return (
    <section className="section">
      <div className="wrap">
        <p className="eyebrow reveal">Nos engagements</p>
        <h2 className="reveal" style={{ marginTop: 16, maxWidth: '20ch' }}>Ce que nous faisons. <em>Et ce que nous ne ferons jamais.</em></h2>
        <div className="pledges">
          <div className="pledge-col reveal">
            <h4>Ce que nous faisons</h4>
            <div className="pledge"><b>Vos papiers restent privés.</b><span>Ils ne sont ni publiés ni partagés. Vous pouvez demander leur suppression à tout moment, sans justification.</span></div>
            <div className="pledge"><b>Une vraie personne vérifie chaque dossier.</b><span>L’outil aide à lire. Le verdict est relu et signé par quelqu’un qui connaît le foncier sénégalais.</span></div>
            <div className="pledge"><b>Nous travaillons avec des notaires.</b><span>Toute question juridique est confiée à un notaire partenaire. Vous savez toujours qui intervient.</span></div>
            <div className="pledge"><b>Le prix est annoncé avant.</b><span>Devis fixe, acompte remboursable. Pas de frais qui apparaissent en cours de route.</span></div>
          </div>
          <div className="pledge-col dont reveal">
            <h4>Ce que nous ne ferons jamais</h4>
            <div className="pledge"><b>Promettre un titre foncier.</b><span>C’est l’administration qui le délivre. Nous vous accompagnons jusqu’à lui ; personne ne peut l’obtenir « pour vous ».</span></div>
            <div className="pledge"><b>Vous faire payer pour « accélérer ».</b><span>Aucun raccourci, aucun intermédiaire de couloir. Les frais officiels sont payés au tarif officiel, avec reçu.</span></div>
            <div className="pledge"><b>Vous donner un avis juridique sans notaire.</b><span>Nous expliquons vos documents. Un notaire tranche ce qui doit l’être.</span></div>
            <div className="pledge"><b>Revendre vos données.</b><span>Elles servent à traiter votre dossier, rien d’autre.</span></div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Founder() {
  return (
    <section className="section">
      <div className="wrap founder">
        <div className="reveal">
          <p className="eyebrow">Pourquoi Kayit</p>
          <blockquote style={{ marginTop: 18 }}>
            « Kayit, c’est “papier” en wolof. Celui qu’on garde dans un tiroir sans trop savoir ce qu’il vaut. »
          </blockquote>
          <p className="sig">L’équipe Kayit · un projet Djiam & Co</p>
        </div>
        <div className="founder-body reveal">
          <p>Nous travaillons dans l’immobilier au Sénégal. La même scène revient sans cesse : un proche de la diaspora montre fièrement une photo de papier tamponné, et personne autour de la table ne sait dire si le terrain est vraiment à lui.</p>
          <p>Le problème n’est pas le manque d’information : les lois existent, les procédures aussi. Le problème, c’est que personne ne prend une heure pour regarder votre dossier à vous et vous l’expliquer simplement.</p>
          <p>C’est ce que nous faisons. Nous commençons par 30 dossiers, analysés à la main, pour apprendre de chacun.</p>
        </div>
      </div>
    </section>
  )
}

const QA: [string, string][] = [
  ['Combien coûte l’analyse ?', 'Rien. Le niveau 1 est gratuit, sans engagement. Si votre dossier demande un accompagnement, vous recevez un devis fixe et vous restez libre de dire non.'],
  ['Pourquoi est-ce gratuit ?', 'Parce que nous lançons le service et que chaque dossier nous apprend quelque chose. Certains clients nous demanderont ensuite de les accompagner : c’est notre activité payante.'],
  ['Qui voit mes papiers ?', 'L’analyste en charge de votre dossier et, si vous choisissez l’accompagnement, le notaire ou le géomètre partenaire concerné. Personne d’autre. Vous pouvez demander la suppression de vos documents à tout moment.'],
  ['Mes papiers sont flous, manuscrits ou incomplets. Ça marche quand même ?', 'Oui. C’est même le cas le plus fréquent. Envoyez ce que vous avez ; si un document est illisible, on vous dit lequel et comment l’obtenir à nouveau.'],
  ['Je ne sais même pas quel type de papier j’ai.', 'Choisissez « Je ne sais pas » dans le formulaire. Identifier le document fait partie de l’analyse.'],
  ['Pouvez-vous me dire si mon papier est faux ?', 'Nous pouvons repérer des incohérences et vous dire quelles vérifications faire (mairie, Domaines, Conservation foncière). La confirmation officielle vient toujours de l’administration ou d’un notaire.'],
  ['Je suis en France. Faut-il venir au Sénégal ?', 'Pas pour l’analyse. Pour certaines démarches, une procuration notariée permet à quelqu’un d’agir pour vous ; nous vous expliquons comment.'],
  ['Est-ce que vous achetez ou vendez des terrains ?', 'Non. Kayit ne vend rien et ne touche aucune commission sur une vente. Nous n’avons aucun intérêt à ce que votre dossier soit bon ou mauvais.'],
]

export function Faq() {
  return (
    <section className="section" id="questions">
      <div className="wrap">
        <p className="eyebrow reveal">Questions fréquentes</p>
        <h2 className="reveal" style={{ marginTop: 16 }}>Avant de nous écrire.</h2>
        <div className="faq reveal">
          {QA.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </div>
    </section>
  )
}
