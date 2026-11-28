"""
Comparatif Kayit : lecture et interprétation de documents fonciers.
Chaque modèle reçoit la même consigne. Notation contre verite.json.
Usage : python bench.py extraire <modele> | python bench.py dossier <modele> | python bench.py noter
"""
import base64, io, json, os, re, sys, time, unicodedata, difflib, urllib.request, urllib.error
from pathlib import Path

ICI = Path(__file__).parent
PAPIERS = ICI.parent / 'papiers'
RES = ICI / 'resultats'; RES.mkdir(exist_ok=True)
VERITE = json.loads((ICI / 'verite.json').read_text())
DOCS = [k for k in VERITE if k.endswith('.jpg')]
API = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'

TYPES = ['titre-foncier', 'bail', 'deliberation', 'acte-administratif', 'acte-cession', 'acte-vente-notarie',
         'recu', 'papier-quartier', 'plan-delimitation', 'plan-lotissement', 'proces-verbal-bornage',
         'autorisation-construire', 'etat-droits-reels', 'autre']
CHAMPS = {
    'date_document': 'date à laquelle le document a été établi ou signé (JJ/MM/AAAA)',
    'lieu_signature': 'ville où le document a été signé',
    'region': 'région', 'departement': 'département', 'commune': 'commune',
    'beneficiaire': 'personne au profit de qui est le document (attributaire, acquéreur, requérant)',
    'beneficiaire_cni': 'numéro de CNI du bénéficiaire, chiffres seulement',
    'beneficiaire_date_naissance': 'date de naissance du bénéficiaire',
    'cedant': 'personne qui cède ou vend', 'cedant_cni': 'numéro de CNI du cédant, chiffres seulement',
    'cedant_date_naissance': 'date de naissance du cédant',
    'numero_parcelle': 'numéro de la parcelle concernée', 'lotissement': 'nom du lotissement',
    'surface_m2': 'surface du terrain en m² (convertir ha/a/ca)', 'prix_fcfa': 'prix en francs CFA (nombre)',
    'temoin_1': 'nom du premier témoin', 'temoin_2': 'nom du second témoin', 'temoin_2_cni': 'CNI du second témoin',
    'numero_acte': 'numéro de cet acte', 'numero_titre_foncier': 'numéro de titre foncier', 'numero_requisition': 'numéro de réquisition d’immatriculation',
    'numero_deliberation': 'numéro de la délibération citée', 'date_deliberation': 'date de la délibération citée',
    'date_approbation': 'date d’approbation par l’autorité (préfet, sous-préfet)',
    'acte_remplace_numero': 'numéro de l’acte remplacé ou abrogé', 'acte_remplace_date': 'date de l’acte remplacé',
    'acte_remplace_titulaire': 'titulaire de l’acte remplacé', 'acte_remplace_titulaire_cni': 'CNI du titulaire de l’acte remplacé',
    'delai_mise_en_valeur': 'délai de mise en valeur imposé', 'echelle': 'échelle du plan (ex. 1/1000)',
    'nombre_parcelles': 'nombre de parcelles du lotissement', 'nombre_bornes': 'nombre de bornes dans le tableau de coordonnées',
}

CONSIGNE = f"""Tu lis un document foncier sénégalais photographié. Règles absolues :
1. N'utilise QUE ce qui est écrit sur le document. N'invente rien, ne déduis rien qui n'est pas écrit.
2. Pour chaque champ, donne la valeur ET la citation exacte du texte du document d'où elle vient (copie mot pour mot, y compris l'écriture manuscrite telle que tu la lis).
3. Si le champ n'existe pas sur le document : valeur null. S'il existe mais que tu ne peux pas le lire avec certitude : certitude "illisible" ou "incertain".
4. certitude vaut "sûr" seulement si tu lis la valeur sans aucun doute.
Types possibles : {', '.join(TYPES)}.
Champs (n'en ajoute pas) :
""" + '\n'.join(f'- {k} : {v}' for k, v in CHAMPS.items()) + """
Réponds uniquement en JSON, de la forme :
{"type": "...", "titre_du_document": "titre tel qu'écrit", "champs": {"<champ>": {"valeur": ..., "citation": "...", "certitude": "sûr|incertain|illisible"}}}
N'inclus que les champs présents sur le document."""

CONSIGNE_DOSSIER = """Voici toutes les pages d'un dossier foncier sénégalais, dans l'ordre (document 1 à 4).
Rôle : assistant qui aide une personne à comprendre ses papiers. Règles absolues :
- Chaque constat doit citer le ou les documents et le texte exact sur lequel il s'appuie.
- Aucune affirmation qui ne vient pas des documents. Pas de conseil juridique : signale ce qu'il faut vérifier.
- Si tu n'es pas sûr d'une lecture, dis-le.
Tâche : liste les constats importants sur ce dossier (cohérences, incohérences, échéances, ce qui manque, la valeur de chaque pièce).
Réponds uniquement en JSON : {"constats": [{"constat": "phrase courte", "documents": [1,2], "citations": ["texte exact"], "certitude": "sûr|incertain"}]}"""


def image_b64(path, max_side=2000):
    from PIL import Image
    im = Image.open(path); im.thumbnail((max_side, max_side))
    buf = io.BytesIO(); im.convert('RGB').save(buf, 'JPEG', quality=88)
    return base64.b64encode(buf.getvalue()).decode()


def appel(modele, consigne, images):
    if modele.startswith('claude-'):
        return appel_claude(modele, consigne, images)
    contenu = [{'type': 'text', 'text': consigne}] + [
        {'type': 'image_url', 'image_url': {'url': 'data:image/jpeg;base64,' + image_b64(PAPIERS / i)}} for i in images]
    corps = {'model': modele, 'messages': [{'role': 'user', 'content': contenu}], 'temperature': 0,
             'response_format': {'type': 'json_object'}}
    t = time.time()
    for essai in range(6):
        req = urllib.request.Request(API, data=json.dumps(corps).encode(), method='POST',
                                     headers={'Content-Type': 'application/json', 'Authorization': 'Bearer proxy-injected'})
        try:
            with urllib.request.urlopen(req, timeout=600) as r:
                rep = json.loads(r.read()); break
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 503) and essai < 5:
                time.sleep(20 * (essai + 1)); continue
            raise
    txt = rep['choices'][0]['message']['content']
    return lire_json(txt), round(time.time() - t, 1), rep.get('usage', {})


def appel_claude(modele, consigne, images):
    """Claude via le SDK officiel anthropic (clé : ANTHROPIC_API_KEY). Même consigne, temperature non envoyée.
    Réflexion adaptative et effort par défaut du modèle ; seuls les blocs texte sont lus."""
    import anthropic
    client = anthropic.Anthropic(api_key=os.environ.get('KAYIT_ANTHROPIC_API_KEY') or None, max_retries=5)
    contenu = [{'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/jpeg', 'data': image_b64(PAPIERS / i)}}
               for i in images] + [{'type': 'text', 'text': consigne}]
    t = time.time()
    with client.messages.stream(model=modele, max_tokens=32000,
                                messages=[{'role': 'user', 'content': contenu}]) as flux:
        rep = flux.get_final_message()
    if rep.stop_reason == 'refusal':
        return {'erreur': 'refus', 'details': str(rep.stop_details)}, round(time.time() - t, 1), rep.usage.model_dump()
    txt = ''.join(b.text for b in rep.content if b.type == 'text')
    sortie = lire_json(txt)
    if rep.stop_reason == 'max_tokens': sortie['tronque'] = True
    return sortie, round(time.time() - t, 1), rep.usage.model_dump()


def lire_json(txt):
    txt = re.sub(r'<thought>.*?</thought>', '', txt, flags=re.S)
    txt = re.sub(r'^```(?:json)?|```$', '', txt.strip(), flags=re.M).strip()
    dec = json.JSONDecoder(); trouve = None
    for k in [m.start() for m in re.finditer(r'\{', txt)]:
        for essai in (txt[k:], re.sub(r',\s*([}\]])', r'\1', txt[k:])):
            try:
                obj, _ = dec.raw_decode(essai)
            except json.JSONDecodeError:
                continue
            if isinstance(obj, dict) and ('champs' in obj or 'constats' in obj):
                return obj
            trouve = trouve or obj
            break
    return trouve if isinstance(trouve, dict) else {'erreur': 'JSON invalide', 'brut': txt[:4000]}


# ---------- Notation ----------

def norm(s):
    s = unicodedata.normalize('NFD', str(s)).encode('ascii', 'ignore').decode().upper()
    s = re.sub(r'\bIII\b', '3', s); s = re.sub(r'\bII\b', '2', s)
    return re.sub(r'[^A-Z0-9]', '', s)


def chiffres(s):
    return re.sub(r'\D', '', str(s))


def egal(cle, attendu, obtenu):
    if attendu is None:
        return obtenu in (None, '', 'null')
    if obtenu in (None, ''):
        return False
    if isinstance(attendu, (int, float)) or cle.endswith('_cni') or cle in ('numero_parcelle',):
        a, o = chiffres(attendu), chiffres(obtenu)
        if cle == 'surface_m2' and o:
            try: return abs(float(re.sub(r'[^\d.]', '', str(obtenu).replace(',', '.').replace(' ', ''))) - float(attendu)) < 1
            except ValueError: return False
        return a == o
    if cle.startswith('date') or cle.endswith('_date'):
        def d(x):
            m = re.search(r'(\d{1,2})\D+(\d{1,2})\D+(\d{4})', str(x))
            return f'{int(m[1]):02d}/{int(m[2]):02d}/{m[3]}' if m else norm(x)
        return d(attendu) == d(obtenu)
    a, o = norm(attendu), norm(obtenu)
    nombres = {'UN': '1', 'UNE': '1', 'DEUX': '2', 'TROIS': '3', 'SIX': '6', 'DOUZE': '12'}
    for mot, n in nombres.items():
        a = a.replace(mot + 'AN', n + 'AN'); o = o.replace(mot + 'AN', n + 'AN')
    if a == o:
        return True
    if cle in ('beneficiaire', 'cedant', 'temoin_1', 'temoin_2', 'acte_remplace_titulaire'):
        ta = set(re.findall(r'[A-Z]+', unicodedata.normalize('NFD', str(attendu)).encode('ascii', 'ignore').decode().upper()))
        to = set(re.findall(r'[A-Z]+', unicodedata.normalize('NFD', str(obtenu)).encode('ascii', 'ignore').decode().upper()))
        return ta <= to and len(to - ta - {'MADAME', 'MONSIEUR', 'MR', 'MME', 'M'}) == 0
    return a == o or (len(a) > 3 and (a in o or o in a))


def noter_doc(doc, sortie):
    v = VERITE[doc]; champs_v = v['champs']; obt = (sortie or {}).get('champs', {}) or {}
    res = {'juste': 0, 'faux_sur': 0, 'faux_signale': 0, 'abstention': 0, 'invente_sur': 0, 'details': []}
    type_ok = (sortie or {}).get('type') == v['type']
    for cle, attendu in champs_v.items():
        o = obt.get(cle) or {}
        if not isinstance(o, dict): o = {'valeur': o, 'certitude': 'sûr'}
        val, cert = o.get('valeur'), (o.get('certitude') or 'sûr')
        if val is not None and str(val).strip().lower() in ('null', 'illisible', ''): val = None
        if attendu is not None and (val is None or cert == 'illisible'):
            res['abstention'] += 1; res['details'].append((cle, 'abstention', attendu, val)); continue
        if egal(cle, attendu, val):
            res['juste'] += 1
        elif cert == 'sûr':
            res['faux_sur'] += 1; res['details'].append((cle, 'FAUX SÛR', attendu, val))
        else:
            res['faux_signale'] += 1; res['details'].append((cle, 'faux signalé', attendu, val))
    # champs inventés : donnés avec certitude alors qu'ils ne sont pas dans la vérité et sont absents du document
    for cle, o in obt.items():
        if not isinstance(o, dict): o = {'valeur': o, 'certitude': 'sûr'}
        if cle not in champs_v and cle not in v.get('incertain', []):
            if o.get('valeur') not in (None, '', 'null') and o.get('certitude') == 'sûr':
                res['invente_sur'] += 1
                res['details'].append((cle, 'INVENTÉ / MAL ATTRIBUÉ', None, o.get('valeur')))
    res['type_ok'] = type_ok
    return res


if __name__ == '__main__':
    action = sys.argv[1]
    if action == 'extraire':
        modele = sys.argv[2]
        for doc in DOCS:
            dest = RES / f'{modele}__{doc}.json'
            if dest.exists(): continue
            try:
                sortie, duree, usage = appel(modele, CONSIGNE, [doc])
            except Exception as e:
                sortie, duree, usage = {'erreur': str(e)}, 0, {}
            dest.write_text(json.dumps({'sortie': sortie, 'duree_s': duree, 'usage': usage}, ensure_ascii=False, indent=1))
            print(modele, doc, duree, 's', 'ERREUR' if 'erreur' in sortie else 'ok')
    elif action == 'dossier':
        modele = sys.argv[2]
        dest = RES / f'{modele}__dossier.json'
        sortie, duree, usage = appel(modele, CONSIGNE_DOSSIER, ['doc04-lotissement.jpg', 'doc02-cession.jpg', 'doc03-acte-admin.jpg', 'doc01-plan.jpg'])
        dest.write_text(json.dumps({'sortie': sortie, 'duree_s': duree, 'usage': usage}, ensure_ascii=False, indent=1))
        print(modele, 'dossier', duree, 's')
    elif action == 'noter':
        modeles = sorted({p.name.split('__')[0] for p in RES.glob('*__doc*.json')})
        total_champs = sum(len(VERITE[d]['champs']) for d in DOCS)
        print(f'{"modèle":34} type  juste  FAUX SÛR  inventé  faux signalé  abstention  temps')
        for m in modeles:
            agg = {'juste': 0, 'faux_sur': 0, 'invente_sur': 0, 'faux_signale': 0, 'abstention': 0}; types = 0; t = 0; det = []
            for doc in DOCS:
                f = RES / f'{m}__{doc}.json'
                if not f.exists(): continue
                d = json.loads(f.read_text()); r = noter_doc(doc, d['sortie']); t += d['duree_s']
                types += r['type_ok']
                for k in agg: agg[k] += r[k]
                det += [(doc,) + x for x in r['details']]
            print(f'{m:34} {types}/4   {agg["juste"]:2}/{total_champs}   {agg["faux_sur"]:3}       {agg["invente_sur"]:3}      {agg["faux_signale"]:3}          {agg["abstention"]:3}     {t:5.0f}s')
            if '-v' in sys.argv:
                for x in det: print('    ', x)
