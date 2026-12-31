/* Filtres du catalogue : par mots, par pièce et par enseigne */
(function () {
  'use strict';
  const S3D = window.S3D, C = S3D.Catalog, sansAccent = S3D.U.sansAccent;

  const PIECES = [
    ['salon', 'Salon'], ['cuisine', 'Cuisine & repas'], ['chambre', 'Chambre'], ['sdb', 'Salle de bain'], ['bureau', 'Bureau'], ['entree', 'Entrée'], ['rangement', 'Rangement'],
    ['deco', 'Déco & luminaires'], ['enfant', 'Enfant'], ['jardin', 'Jardin & garage'], ['sport', 'Sport & jeux'], ['elec', 'Électricité'], ['eau', 'Plomberie'], ['structure', 'Formes, escaliers'],
  ];
  // Pièce d'une rubrique, à défaut d'indice dans le nom du meuble. Rubriques d'enseigne : la fin de l'identifiant (ik_salon, ca_sdb…).
  const RUBRIQUES = { kallax: 'rangement', rang: 'rangement', repas: 'cuisine', info: 'bureau', retire: 'rangement' };
  // Le nom précise la rubrique : ces pièces la remplacent, la première règle qui convient l'emporte. Noms sans accents, en minuscules.
  const REGLES = [
    [/console de jeux|fauteuil de jeu|projection|videoprojecteur|caisson de basses/, ['salon']],
    [/jardin|balcon|applaro|lacko|naterial|garage|etabli|armoire (haute|basse) resine/, ['jardin']],
    [/plante|litiere|arbre a chat/, ['deco']],
    [/muret|mur avance/, ['structure']],
    [/tableau (blanc|en liege)/, ['bureau']],
    [/chevet|bout de lit/, ['chambre']],
    [/toilette|salle de bain|vilto/, ['sdb']],
    [/table enfant|chaise enfant|smastad|trofast/, ['enfant']],
    [/lit (cabane|bebe|mezzanine)|lits superposes|table a langer|jouets/, ['enfant', 'chambre']],
    [/chaise haute de bebe/, ['enfant', 'cuisine']],
    [/chaise de bureau|bureau|caisson (9 tiroirs|a tiroirs|blanc a roulettes|metal)/, ['bureau']],
    [/chaussures|vestiaire|entree|porte-?manteau|patere/, ['entree']],
    [/table (basse|d.appoint)|tables gigognes|meuble tv|television/, ['salon']],
    [/buffet|vaisselier/, ['cuisine', 'salon']],
    [/cuisine|cuisson|\bevier|hotte|vaisselle|micro-ondes|poubelle|credence|epices|chaudiere|plan de travail|meuble (haut|bas)/, ['cuisine']],
    [/douche|vasque|serviettes/, ['sdb']],
    [/^(table|chaise|tabouret|banc)\b|table (extensible|ronde|a manger|ouverte)|tabouret de bar/, ['cuisine']],
    [/matelas|\blit\b/, ['chambre']],
    [/dressing|penderie|armoire/, ['chambre', 'rangement']],
    [/miroir/, ['deco']],
    [/biblioth|vitrine|billy|etagere/, ['rangement', 'salon']],
    [/radiateur/, ['deco']],
  ];
  // dans ces rubriques, la pièce est sûre : le nom ne peut qu'en ajouter une
  const SURES = new Set(['salon', 'chambre', 'cuisine', 'sdb', 'deco', 'info', 'sport', 'structure', 'jardin']);
  // marques reconnues au nom du modèle, dans les rubriques sans enseigne
  const MARQUES = [[/DOMYOS|CORENGTH|PONGORI|OUTSHOCK|TARMAK|VAN RYSEL/, 'Decathlon'], [/Quersus/, 'Quersus']];

  const rubrique = (cat) => {
    const fin = cat.replace(/^[a-z]{2}_/, '');
    return RUBRIQUES[fin] || fin;
  };
  // pièces où un modèle a sa place ; un meuble sur mesure suit la forme dont il part, et va partout s'il part d'une forme neutre
  function pieces(d) {
    if (d.custom) {
      const base = C.get(d.base);
      return base && base.cat !== 'structure' ? pieces(base) : PIECES.map((p) => p[0]);
    }
    const r = rubrique(d.cat), nom = sansAccent(d.name), regle = REGLES.find(([motif]) => motif.test(nom));
    if (!regle || r === 'sport' || r === 'structure' || r === 'elec' || r === 'eau') return [r];
    return SURES.has(d.cat) ? [...new Set([r, ...regle[1]])] : regle[1];
  }
  function enseigne(d) {
    if (d.custom) return 'Mes meubles';
    const nom = C.cats.find((c) => c.id === d.cat).name;
    if (nom.includes(' · ')) return nom.split(' · ')[0];
    const marque = MARQUES.find(([motif]) => motif.test(d.name));
    return marque ? marque[1] : 'Sans marque';
  }
  // Un modèle convient si chaque mot cherché est dans son nom ou celui de son enseigne (« canapé but »), et s'il passe les deux filtres.
  function convient(d, f) {
    const texte = sansAccent(enseigne(d) + ' ' + d.name);
    return sansAccent(f.mots || '').trim().split(/\s+/).every((m) => texte.includes(m)) && (!f.enseigne || enseigne(d) === f.enseigne) && (!f.piece || pieces(d).includes(f.piece));
  }
  // choix d'un filtre avec le nombre de modèles restants, compte tenu de la recherche et de l'autre filtre
  function choix(liste, f, champ) {
    const compte = new Map(), autres = Object.assign({}, f, { [champ]: '' });
    for (const d of liste) if (convient(d, autres)) for (const v of champ === 'piece' ? pieces(d) : [enseigne(d)]) compte.set(v, (compte.get(v) || 0) + 1);
    const tous = champ === 'piece' ? PIECES : [...new Set(liste.map(enseigne))].map((e) => [e, e]);
    return tous.map(([id, nom]) => ({ id, nom, n: compte.get(id) || 0 }));
  }
  S3D.Filtres = { PIECES, pieces, enseigne, convient, choix };
})();
