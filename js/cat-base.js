/* Modèles de base : meubles sans marque et formes simples */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog;
  const { def, B, WOOD, DARK, LIBELLES, casier, CASIERS, canape, escalier, tremie, meubleVasque, lit, commode, bureauRegle, planche, cremaillere, ronde, equerreSeule } = C.atelier;
  const cabinet = (p) => (g, o) => B.cabinet(g, o, p), SUR_PIEDS = { legs: 0.12, handle: false, colW: 0.55 }, BUFFET = { legs: 0.14, colW: 0.53, handleAt: 'top' };

  const PENTE = {
    // bande de sol, côté mur bas, où il reste moins de `haut`
    bas: (f, haut) => {
      const l = U.clamp((haut - f.elev) / f.h, 0, 1) * f.d, x = f.w / 2, y = f.d / 2;
      return l > 0 ? [[{ x: -x, y: -y }, { x, y: -y }, { x, y: l - y }, { x: -x, y: l - y }]] : [];
    },
    // hauteur sous la pente au point q
    dessous: (f, q) => f.elev + f.h * U.clamp(q.y / f.d + 0.5, 0, 1),
  };
  def('m_espalier', 'Espalier K-Sport : traction, dips et banc', 'sport', 1.0, 1.265, 2.2, { c1: '#1b1c1e', c2: '#d3151c', labels: ['Acier', 'Coussins'], sym: 'espalier', build: (g, o) => B.espalier(g, o, { bench: true }) });
  def('m_espalier0', 'Espalier K-Sport sans le banc', 'sport', 1.0, 0.72, 2.2, { c1: '#1b1c1e', c2: '#d3151c', labels: ['Acier', 'Coussins'], sym: 'espalier', build: (g, o) => B.espalier(g, o) });

  def('sofa2', 'Canapé 2 places', 'salon', 1.6, 0.9, 0.8, Object.assign({ c1: '#8d969c' }, canape({ n: 2 }, (g, o) => B.sofa(g, o, 2), 'sofa')));
  def('sofa3', 'Canapé 3 places', 'salon', 2.2, 0.95, 0.8, Object.assign({ c1: '#8d969c' }, canape({ n: 3 }, (g, o) => B.sofa(g, o, 3), 'sofa')));
  def('sofaL', "Canapé d'angle", 'salon', 2.6, 1.65, 0.8, Object.assign({ c1: '#8d969c' }, canape({ droite: 'mer' }, B.sofaL, 'sofaL')));
  def('sofaLg', "Canapé d'angle (méridienne à gauche)", 'salon', 2.6, 1.65, 0.8, Object.assign({ c1: '#8d969c' }, canape({ gauche: 'mer' }, B.sofaLg, 'sofaLg')));
  def('armchair', 'Fauteuil', 'salon', 0.85, 0.85, 0.8, Object.assign({ c1: '#c9a063' }, canape({ n: 1 }, (g, o) => B.sofa(g, o, 1), 'sofa')));
  def('pouf', 'Pouf', 'salon', 0.5, 0.5, 0.4, { c1: '#d8a7a0', sym: 'round', build: B.pouf });
  def('coffee', 'Table basse', 'salon', 1.1, 0.6, 0.4, { c1: WOOD, c2: DARK, labels: LIBELLES.table, sym: 'table', build: B.table });
  def('coffeeRound', 'Table basse ronde', 'salon', 0.8, 0.8, 0.4, { c1: WOOD, c2: DARK, labels: LIBELLES.table, sym: 'round', build: B.tableRound });
  def('tvstand', 'Meuble TV', 'salon', 1.6, 0.42, 0.48, Object.assign({ c1: '#ece9e3', c2: WOOD }, casier(CASIERS.portes(SUR_PIEDS), cabinet(SUR_PIEDS))));
  def('tv', 'Télévision', 'salon', 1.25, 0.08, 0.74, { c1: '#16171a', elev: 0.48, wall: true, sym: 'wall', build: B.tv });
  def('bookshelf', 'Bibliothèque', 'salon', 0.8, 0.3, 2.0, Object.assign({ c1: WOOD }, casier(CASIERS.livres, (g, o) => B.shelves(g, o, { books: true }))));
  def('sideboard', 'Buffet', 'salon', 1.6, 0.45, 0.8, Object.assign({ c1: '#ece9e3', c2: WOOD }, casier(CASIERS.portes(BUFFET), cabinet(BUFFET))));
  def('console', 'Console', 'salon', 1.1, 0.32, 0.8, { c1: WOOD, c2: DARK, labels: LIBELLES.table, sym: 'table', build: B.table });
  def('shelfwall', 'Étagère murale', 'salon', 0.8, 0.22, 0.035, Object.assign({ c1: WOOD }, planche()));
  def('cremaillere', 'Étagère à crémaillère', 'salon', 1.2, 0.3, 1.8, Object.assign({ c1: WOOD }, cremaillere()));
  def('etagere_ronde', 'Étagère d’angle ronde', 'salon', 0.3, 0.3, 0.025, Object.assign({ c1: WOOD }, ronde()));
  def('etagere_ronde3', 'Étagère d’angle ronde, 3 tablettes', 'salon', 0.3, 0.3, 0.65, Object.assign({ c1: WOOD }, ronde(), { elev: 1.0 }));
  def('equerre', 'Équerre d’étagère', 'salon', 0.025, 0.2, 0.18, Object.assign({ c1: DARK }, equerreSeule()));

  def('bed160', 'Lit double 160×200', 'chambre', 1.7, 2.1, 1.0, Object.assign({ c1: '#b8c4ca', c2: WOOD }, lit({}, (g, o) => B.bed(g, o), 'bed')));
  def('bed140', 'Lit double 140×190', 'chambre', 1.5, 2.0, 1.0, Object.assign({ c1: '#b8c4ca', c2: WOOD }, lit({}, (g, o) => B.bed(g, o), 'bed')));
  def('bed90', 'Lit simple 90×190', 'chambre', 1.0, 2.0, 0.9, Object.assign({ c1: '#d9c7a8', c2: WOOD }, lit({}, (g, o) => B.bed(g, o), 'bed')));
  def('nightstand', 'Table de chevet', 'chambre', 0.45, 0.4, 0.5, Object.assign({ c1: WOOD, c2: DARK }, commode({ rangs: 2, cols: 1, pose: 'pieds' }, cabinet({ legs: 0.12, rows: 2, cols: 1 }))));
  def('wardrobe', 'Armoire', 'chambre', 1.5, 0.6, 2.1, { c1: '#ece9e3', sym: 'cab', basic: 'Rangement à portes', build: (g, o) => B.cabinet(g, o, { plinth: 0.06, colW: 0.5, handleAt: 'mid' }) });
  def('dresser', 'Commode', 'chambre', 1.0, 0.45, 0.85, Object.assign({ c1: WOOD, c2: DARK, basic: 'Rangement à tiroirs' }, commode({ rangs: (h) => (h - 0.1) / 0.2, cols: (w) => w, pose: 'pieds', hp: 0.1 }, (g, o) => B.cabinet(g, o, { legs: 0.1, rows: Math.max(1, Math.round((o.h - 0.1) / 0.2)), cols: Math.max(1, Math.round(o.w)) }))));
  def('desk', 'Bureau', 'chambre', 1.4, 0.65, 0.75, Object.assign({ c1: WOOD, c2: '#ece9e3' }, bureauRegle({ pieds: 'panneaux', cd: 'tiroirs' }, B.desk, 'table', { labels: ['Plateau', 'Caisson'] })));
  def('officechair', 'Chaise de bureau', 'chambre', 0.6, 0.6, 0.95, { c1: '#3d4046', c2: '#1f2023', labels: ['Assise', 'Structure'], sym: 'chair', build: B.officeChair });

  def('kbase', 'Meuble bas', 'cuisine', 0.6, 0.62, 0.9, { c1: '#f0eee9', c2: '#3b3e42', labels: LIBELLES.cuisine, sym: 'cab', basic: 'Meuble bas + plan de travail', build: (g, o) => B.kbase(g, o) });
  def('kdrawers', 'Meuble bas à tiroirs', 'cuisine', 0.6, 0.62, 0.9, { c1: '#f0eee9', c2: '#3b3e42', labels: LIBELLES.cuisine, sym: 'cab', build: (g, o) => B.kbase(g, o, 3) });
  def('khigh', 'Meuble haut', 'cuisine', 0.6, 0.35, 0.7, { c1: '#f0eee9', elev: 1.45, wall: true, sym: 'cab', build: (g, o) => B.cabinet(g, o, { colW: 0.6, handleAt: 'bottom' }) });
  def('ksink', 'Évier', 'cuisine', 0.8, 0.62, 0.9, { c1: '#f0eee9', c2: '#3b3e42', labels: LIBELLES.cuisine, sym: 'sink', build: B.ksink });
  def('khob', 'Plaque + four', 'cuisine', 0.6, 0.62, 0.9, { c1: '#f0eee9', c2: '#3b3e42', labels: LIBELLES.cuisine, sym: 'hob', build: B.khob });
  def('fridge', 'Réfrigérateur', 'cuisine', 0.6, 0.65, 1.85, { c1: '#c9cdd1', sym: 'cab', build: B.fridge });
  def('island', 'Îlot central', 'cuisine', 1.8, 0.9, 0.9, { c1: '#f0eee9', c2: WOOD, labels: LIBELLES.cuisine, sym: 'table', build: (g, o) => B.cabinet(g, o, { plinth: 0.1, top: 0.04, colW: 0.6, over: 0.02, handleAt: 'top' }) });
  def('table4', 'Table à manger', 'cuisine', 1.6, 0.9, 0.75, { c1: WOOD, c2: DARK, labels: LIBELLES.table, sym: 'table', basic: 'Table (plateau + 4 pieds)', build: B.table });
  def('tableRound', 'Table ronde', 'cuisine', 1.1, 1.1, 0.75, { c1: WOOD, c2: DARK, labels: LIBELLES.table, sym: 'round', build: B.tableRound });
  def('chair', 'Chaise', 'cuisine', 0.45, 0.5, 0.88, { c1: '#e8e2d6', c2: WOOD, labels: ['Assise', 'Structure'], sym: 'chair', build: B.chair });
  def('stool', 'Tabouret de bar', 'cuisine', 0.4, 0.4, 0.75, { c1: WOOD, c2: DARK, labels: ['Assise', 'Pieds'], sym: 'round', build: B.stool });
  def('bench', 'Banc', 'cuisine', 1.2, 0.38, 0.46, { c1: WOOD, c2: DARK, labels: LIBELLES.table, sym: 'table', build: B.table });

  def('bathtub', 'Baignoire', 'sdb', 1.7, 0.75, 0.58, { c1: '#f6f6f4', sym: 'bath', build: B.bathtub });
  def('shower', 'Douche', 'sdb', 0.9, 0.9, 2.0, { c1: '#f6f6f4', labels: ['Receveur'], sym: 'shower', build: B.shower });
  def('vanity', 'Meuble vasque', 'sdb', 0.8, 0.48, 0.85, Object.assign({ c1: WOOD, c2: DARK }, meubleVasque({ cols: (l) => l / 0.45, mot: 'p', pose: 'pieds', pieds: true, labels: ['Corps', 'Pieds'] }, B.vanity, 'vanity')));
  def('toilet', 'WC', 'sdb', 0.38, 0.68, 0.8, { c1: '#f6f6f4', sym: 'toilet', build: B.toilet });
  def('washer', 'Lave-linge', 'sdb', 0.6, 0.6, 0.85, { c1: '#f6f6f4', sym: 'washer', build: B.washer });
  def('mirror', 'Miroir', 'sdb', 0.6, 0.03, 0.9, { c1: '#e6eef2', c2: DARK, labels: ['—', 'Cadre'], elev: 1.0, wall: true, sym: 'wall', build: B.mirror });

  def('rug', 'Tapis', 'deco', 2.0, 1.4, 0.012, { c1: '#b9ada0', c2: '#8e8478', labels: ['Centre', 'Bordure'], sym: 'rug', flat: true, build: B.rug });
  def('rugRound', 'Tapis rond', 'deco', 1.6, 1.6, 0.012, { c1: '#b9ada0', c2: '#8e8478', labels: ['Centre', 'Bordure'], sym: 'rugRound', flat: true, build: B.rugRound });
  def('plant', 'Plante verte', 'deco', 0.55, 0.55, 1.3, { c1: '#4f7d4a', c2: '#b8623c', labels: ['Feuillage', 'Pot'], sym: 'plant', build: B.plant });
  def('floorlamp', 'Lampadaire', 'deco', 0.4, 0.4, 1.65, { c1: '#efe6d2', c2: DARK, labels: ['Abat-jour', 'Pied'], sym: 'lamp', build: B.floorlamp });
  def('tablelamp', 'Lampe à poser', 'deco', 0.25, 0.25, 0.42, { c1: '#efe6d2', c2: '#b8623c', labels: ['Abat-jour', 'Pied'], elev: 0.5, sym: 'lamp', build: B.tablelamp });
  def('pendant', 'Suspension', 'deco', 0.45, 0.45, 0.8, { c1: '#33363b', elev: 1.7, sym: 'lamp', build: B.pendant });
  def('painting', 'Tableau', 'deco', 0.8, 0.03, 0.6, { c1: '#486d8a', c2: '#2b2d30', labels: ['Œuvre', 'Cadre'], elev: 1.35, wall: true, sym: 'wall', build: B.painting });
  def('curtain', 'Rideau', 'deco', 1.4, 0.1, 2.3, { c1: '#e3ddd0', c2: DARK, labels: ['Tissu', 'Tringle'], elev: 0.05, wall: true, sym: 'wall', build: B.curtain });
  def('radiator', 'Radiateur', 'deco', 1.0, 0.1, 0.6, { c1: '#f3f1ec', elev: 0.15, wall: true, sym: 'wall', build: B.radiator });

  def('box', 'Bloc / pavé', 'structure', 1.0, 1.0, 1.0, { c1: '#b9b2a5', sym: 'rect', basic: 'Bloc / pavé', arch: true, build: B.box });
  def('cylinder', 'Cylindre / poteau', 'structure', 0.3, 0.3, 2.5, { c1: '#b9b2a5', sym: 'round', basic: 'Cylindre', arch: true, build: B.cylinder });
  def('panel', 'Panneau / cloison', 'structure', 1.0, 0.03, 1.0, { c1: '#e3ddd0', sym: 'wall', basic: 'Panneau', build: B.panel });
  def('shelves', 'Étagère ouverte', 'structure', 0.8, 0.3, 1.8, Object.assign({ c1: WOOD, basic: 'Étagère ouverte' }, casier(CASIERS.ouvert, (g, o) => B.shelves(g, o))));
  // escaliers réglables : voir formes-escalier.js
  const marches = { labels: ['Marches', 'Limons'], fitLevel: true, arch: true };
  def('stairs', 'Escalier droit', 'structure', 0.9, 3.0, 2.7, Object.assign({ c1: WOOD, c2: '#ece9e3' }, marches, escalier({}, B.stairs)));
  def('stairsOpen', 'Escalier ajouré', 'structure', 0.9, 3.0, 2.7, Object.assign({ c1: '#8a4b2a', c2: '#7a4024' }, marches, escalier({ ajoure: true }, (g, o) => B.stairs(g, o, true))));
  def('stairsL', 'Escalier quart tournant (en L)', 'structure', 2.44, 2.44, 2.7, Object.assign({ c1: WOOD, c2: '#ece9e3' }, marches, escalier({ forme: 'L' })));
  def('stairsU', 'Escalier demi-tournant (en U)', 'structure', 1.9, 2.44, 2.7, Object.assign({ c1: WOOD, c2: '#ece9e3' }, marches, escalier({ forme: 'U', tournant: 'marches' })));
  def('stairsSpiral', 'Escalier en colimaçon', 'structure', 1.6, 1.6, 2.7, Object.assign({ c1: '#3b3e42', c2: '#2a2b2e' }, marches, escalier({ forme: 'colimacon', ajoure: true })));
  def('tremie', 'Trémie (trou au sol)', 'structure', 0.9, 3.0, 0.01, Object.assign({ c1: '#888888', labels: [], hole: true, flat: true, arch: true, build: B.none }, tremie()));
  def('railing', 'Garde-corps', 'structure', 1.5, 0.05, 1.0, { c1: '#3b3e42', sym: 'wall', arch: true, build: B.railing });
  def('rampant', 'Sous-pente (rampant)', 'structure', 3.0, 1.72, 1.3, Object.assign({ c1: '#f6f5f2', labels: ['Peinture'], elev: 1.2, sym: 'rampant', outline: true, edgeHit: true, arch: true, build: B.rampant }, PENTE));
  def('velux', 'Fenêtre de toit', 'structure', 0.78, 0.78, 0.59, { c1: '#a9c9df', c2: '#c8935a', labels: ['Vitrage', 'Cadre'], elev: 1.43, sym: 'velux', outline: true, arch: true, toiture: true, build: B.velux });
})();
