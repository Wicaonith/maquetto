/* Maquetto — modèles de base : « Meubles Alex », puis les meubles sans marque et les formes simples */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog;
  const { def, B, WOOD, DARK, LIBELLES, litterTray } = C.atelier;

  // Meubles Alex : meubles de l'appartement modélisés d'après photos (cotes estimées, à corriger au mètre ruban)
  def('m_cubby', 'Meuble à cases chêne', 'maison', 1.47, 0.39, 0.59, { c1: '#d8bd92', c2: '#f4f2ee', labels: ['Structure', 'Portes & panier'], sym: 'cab', build: (g, o) => B.cubby(g, o, { top: 2, fronts: ['open', 'door', 'door', 'basket'] }) });
  def('m_tv', 'Meuble TV blanc 2 portes', 'maison', 1.4, 0.355, 0.405, { c1: '#f4f3ef', c2: '#a3a6aa', labels: ['Corps', 'Pieds & poignées'], sym: 'cab', build: B.tvUnit });
  def('m_desk', 'Bureau pieds inclinés', 'maison', 1.2, 0.6, 0.72, { c1: '#f1efea', c2: '#9aa0a6', labels: ['Plateau', 'Piètement'], sym: 'table', build: B.deskA });
  def('m_red', 'Meuble rouge tiroir + portes', 'maison', 0.6, 0.45, 0.7, { c1: '#c8141b', c2: '#e9e7e2', labels: ['Façades', 'Corps & poignées'], sym: 'cab', build: B.trayCab });
  def('m_billy', 'Bibliothèque Billy (IKEA)', 'maison', 0.8, 0.28, 2.02, { c1: '#f4f3ef', labels: ['Structure'], sym: 'cab', build: (g, o) => B.shelves(g, o, { books: true }) });
  def('m_tablette', 'Tablette de muret', 'maison', 0.22, 1.02, 0.04, { c1: '#f4f1ea', labels: ['Peinture'], elev: 1.05, sym: 'rect', arch: true, build: B.box });
  def('m_poteau', 'Poteau du muret', 'maison', 0.12, 0.12, 1.41, { c1: '#f4f1ea', labels: ['Peinture'], elev: 1.09, sym: 'rect', arch: true, build: B.box });
  def('m_niche', 'Caisson bois 2 niches', 'maison', 0.35, 0.46, 0.66, { c1: '#ad7a48', labels: ['Bois'], sym: 'cab', build: B.nicheBox });
  // cuisine (d'après photos : largeurs à vérifier au mètre ruban)
  const KM = ['Façades', 'Plan de travail'], BEECH = '#d59a5a', TOPG = '#b5b7b8', INOX = '#b9bec3';
  def('m_piano', 'Piano de cuisson inox 90', 'maison', 0.9, 0.6, 0.9, { c1: INOX, c2: '#1d1e20', labels: ['Inox', 'Manettes'], sym: 'hob5', build: B.piano });
  def('m_hotte', 'Hotte inox', 'maison', 0.9, 0.5, 1.0, { c1: INOX, labels: ['Inox'], elev: 1.5, wall: true, sym: 'rect', outline: true, build: B.hotte });
  def('m_lv', 'Lave-vaisselle inox', 'maison', 0.6, 0.6, 0.85, { c1: INOX, labels: ['Inox'], sym: 'cab', build: B.laveVaisselle });
  def('m_chaudiere', 'Chaudière murale', 'maison', 0.45, 0.36, 0.8, { c1: '#f4f4f2', labels: ['Capot'], elev: 1.45, wall: true, sym: 'rect', outline: true, build: B.chaudiere });
  def('m_kbas', 'Meuble bas hêtre sur pieds', 'maison', 0.8, 0.62, 0.9, { c1: BEECH, c2: TOPG, labels: KM, sym: 'cab', build: (g, o) => B.kpieds(g, o) });
  def('m_kevier', 'Évier hêtre sur pieds', 'maison', 0.92, 0.62, 0.9, { c1: BEECH, c2: TOPG, labels: KM, sym: 'sink', build: B.kevier });
  def('m_kangle', 'Angle de plan de travail', 'maison', 0.81, 0.62, 0.9, { c1: '#f1efea', c2: TOPG, labels: ['Façade', 'Plan de travail'], sym: 'rect', build: (g, o) => B.kpieds(g, o, { cols: 1, handle: false }) });
  def('m_kvitre', 'Meuble haut vitré alu', 'maison', 0.8, 0.35, 0.7, { c1: '#b7bcc0', labels: ['Cadre'], elev: 1.45, wall: true, sym: 'cab', build: B.khautVitre });
  def('m_khaut', 'Meuble haut hêtre', 'maison', 0.45, 0.35, 0.92, { c1: BEECH, labels: ['Façade'], elev: 1.38, wall: true, sym: 'cab', build: (g, o) => B.cabinet(g, o, { cols: 1, handleAt: 'bottom', knob: true }) });
  def('m_khautangle', "Meuble haut d'angle hêtre (pan coupé)", 'maison', 0.65, 0.65, 0.92, { c1: BEECH, c2: '#f1efea', labels: ['Porte', 'Caisson'], elev: 1.38, wall: true, sym: 'khautangle', build: B.khautAngle });
  def('m_credence', 'Crédence', 'maison', 1.0, 0.02, 0.55, { c1: '#2c2d30', labels: ['Couleur'], elev: 0.9, wall: true, sym: 'wall', build: B.panel });
  def('m_micro', 'Micro-ondes', 'maison', 0.5, 0.38, 0.3, { c1: '#1b1c1e', c2: INOX, labels: ['Caisson', 'Façade'], elev: 0.9, sym: 'rect', build: B.microondes });
  def('m_poubelle', 'Poubelle inox à pédale', 'maison', 0.48, 0.26, 0.61, { c1: INOX, c2: '#1d1e20', labels: ['Inox', 'Couvercle'], sym: 'rect', build: B.poubelle });
  // salle de bains
  def('m_douche', "Douche à l'italienne, paroi noire", 'maison', 1.78, 0.9, 2.0, { c1: '#f3f2ee', c2: '#17181a', labels: ['Receveur', 'Profilés'], sym: 'shower', build: B.doucheItal });
  def('m_vasque', 'Meuble vasque suspendu, vasque noire', 'maison', 0.72, 0.46, 0.9, { c1: '#c79a6a', c2: '#17181a', labels: ['Meuble', 'Vasque'], sym: 'vanity', build: B.vasqueSusp });
  def('m_seche', 'Sèche-serviettes', 'maison', 0.5, 0.08, 1.2, { c1: '#f4f4f2', labels: ['Couleur'], elev: 0.6, wall: true, sym: 'wall', build: B.secheServiettes });
  // chambre, séjour
  def('m_armoire', 'Armoire chêne 4 portes à miroirs', 'maison', 1.59, 0.53, 1.96, { c1: '#cf9a5e', c2: '#f4f3ef', labels: ['Chêne', 'Blanc'], sym: 'cab', build: B.armoireMiroir });
  def('m_billyv', 'Billy brune à portes vitrées', 'maison', 0.79, 0.3, 2.01, { c1: '#5a3a26', labels: ['Structure'], sym: 'cab', build: B.billyVitre });
  def('m_bureau', 'Bureau noir à 3 écrans', 'maison', 1.7, 0.7, 0.75, { c1: '#1b1c1f', c2: '#c0202a', labels: ['Plateau', 'Liseré'], sym: 'table', build: B.bureauGamer });
  def('m_arbrechat', 'Arbre à chat', 'maison', 0.75, 0.55, 1.15, { c1: '#e6dcc6', c2: '#c9b48e', labels: ['Peluche', 'Corde'], sym: 'rect', build: B.arbreChat });
  def('m_caisson', 'Caisson blanc à roulettes', 'maison', 0.45, 0.6, 0.6, { c1: '#f1efea', c2: '#6f747a', labels: ['Caisson', 'Poignées'], sym: 'cab', build: B.caissonRoulettes });
  def('m_blocniche', 'Mur avancé avec niche (chambre 1)', 'maison', 1.5, 0.95, 1.92, { c1: '#f4f1ea', labels: ['Peinture'], sym: 'blocniche', arch: true, params: [{ k: 'nd', label: 'Niche : profondeur', def: 1.5, min: 10, max: 500 }], build: B.blocNiche });
  def('m_chaussures', 'Meuble à chaussures blanc', 'maison', 0.6, 0.27, 0.85, { c1: '#f4f3ef', c2: '#b9bcc0', labels: ['Corps', 'Poignées'], sym: 'cab', build: (g, o) => B.cabinet(g, o, { plinth: 0.05, rows: 2, cols: 1 }) });
  def('m_patere', 'Patère murale en bois', 'maison', 0.6, 0.07, 0.09, { c1: '#c79a62', c2: '#8a8f94', labels: ['Planche', 'Crochets'], elev: 1.6, wall: true, sym: 'wall', build: B.patere });
  def('m_malm', 'Lit coffre MALM 160×200 (IKEA)', 'maison', 1.76, 2.09, 1.0, { c1: '#b98a55', c2: '#f2f0ea', labels: ['Structure', 'Matelas'], sym: 'bed', build: B.malmCoffre });
  def('m_caissonfer', 'Caisson métal noir 3 tiroirs', 'maison', 0.4, 0.4, 0.565, { c1: '#2a2b2e', c2: '#101011', labels: ['Tôle', 'Poignées'], sym: 'cab', build: B.caissonMetal });
  def('m_dressing', "Meuble d'entrée sur mesure (penderie, banc, chaussures)", 'maison', 1.0, 0.45, 2.4, { c1: '#f4f3ef', c2: '#c9955c', labels: ['Caisson', 'Banc'], sym: 'dressing', params: [{ k: 'bw', label: 'Biseau : longueur sur la façade', def: 0.5, min: 0, max: 200 }, { k: 'bd', label: 'Biseau : retrait au bout', def: 0.3, min: 0, max: 150 }, { label: 'Biseau : angle', unit: '°', min: 5, max: 89, get: (o) => U.deg(Math.atan2(o.bw, o.bd)), set: (o, v) => ({ bd: U.r3(o.bw / Math.tan(U.rad(v))) }) }, { k: 'left', label: 'Biseau à gauche', type: 'check', def: false }], build: B.dressing });
  def('m_biblpente', "Bibliothèque d'angle sous pente (chambre 1)", 'maison', 1.66, 0.95, 1.82, { c1: '#d9bd8f', labels: ['Bois'], elev: 0.09, sym: 'biblpente', params: [{ k: 'hb', label: 'Hauteur au fond (côté bas de la pente)', def: 1.1, min: 20, max: 300 }, { k: 'pr', label: 'Profondeur des étagères', def: 0.3, min: 12, max: 80 }, { k: 'step', label: 'Hauteur des cases (environ)', def: 0.34, min: 15, max: 150 }, { k: 'right', label: 'Retour à droite', type: 'check', def: true }, { k: 'left', label: 'Retour à gauche', type: 'check', def: false }], build: B.biblPente });
  def('m_baclitiere', 'Bac à litière', 'maison', 0.5, 0.35, 0.15, { c1: '#b9bcbf', c2: '#d8cfbd', labels: ['Bac', 'Litière'], sym: 'rect', build: (g, o) => litterTray(g, o.w, o.d, o.h, 0, 0, 0, o.c1, o.c2) });
  def('m_cachelitiere', 'Meuble cache-litière (entrée sur le côté, sas à tapis)', 'maison', 0.84, 0.44, 0.55, { c1: '#f4f3ef', c2: '#c9a271', labels: ['Caisson', 'Dessus'], sym: 'cachelitiere', params: [{ k: 'left', label: 'Entrée à gauche', type: 'check', def: false }, { k: 'front', label: 'Entrée en façade', type: 'check', def: false }, { k: 'show', label: "Montrer l'intérieur (sans les portes)", type: 'check', def: false }], build: B.cacheLitiere });
  def('m_ivarlitiere', 'IVAR 80 × 50 × 83 (IKEA, pin) en cache-litière', 'maison', 0.8, 0.5, 0.83, { c1: '#dcc08f', c2: '#dcc08f', labels: ['Caisson', 'Dessus'], sym: 'cachelitiere', params: [{ k: 'left', label: 'Entrée à gauche', type: 'check', def: false }, { k: 'front', label: 'Entrée en façade', type: 'check', def: false }, { k: 'show', label: "Montrer l'intérieur (sans les portes)", type: 'check', def: false }], build: B.cacheLitiere });
  def('m_etagangle', "Étagère d'angle avec livres (planche en L)", 'maison', 0.8, 0.95, 0.28, { c1: '#d9bd8f', labels: ['Bois'], elev: 0.44, wall: true, sym: 'etagangle', params: [{ k: 'pr', label: 'Profondeur de la planche', def: 0.25, min: 8, max: 80 }, { k: 'books', label: 'Avec des livres', type: 'check', def: true }, { k: 'left', label: 'Angle à gauche', type: 'check', def: false }], build: B.etagAngle });
  def('m_matelas', 'Matelas 140 × 190 à plat', 'maison', 1.4, 1.9, 0.2, { c1: '#f2f0ea', labels: ['Tissu'], sym: 'rect', build: (g, o) => B.matelas(g, o) });
  def('m_matelas_l', 'Matelas 140 × 190 debout sur le grand côté', 'maison', 1.9, 0.2, 1.4, { c1: '#f2f0ea', labels: ['Tissu'], sym: 'rect', build: (g, o) => B.matelas(g, o, { up: true }) });
  def('m_matelas_h', 'Matelas 140 × 190 debout sur le petit côté', 'maison', 1.4, 0.2, 1.9, { c1: '#f2f0ea', labels: ['Tissu'], sym: 'rect', build: (g, o) => B.matelas(g, o, { up: true }) });
  def('m_espalier', 'Espalier K-Sport : traction, dips et banc', 'sport', 1.0, 1.265, 2.2, { c1: '#1b1c1e', c2: '#d3151c', labels: ['Acier', 'Coussins'], sym: 'espalier', build: (g, o) => B.espalier(g, o, { bench: true }) });
  def('m_espalier0', 'Espalier K-Sport sans le banc', 'sport', 1.0, 0.72, 2.2, { c1: '#1b1c1e', c2: '#d3151c', labels: ['Acier', 'Coussins'], sym: 'espalier', build: (g, o) => B.espalier(g, o) });

  def('sofa2', 'Canapé 2 places', 'salon', 1.6, 0.9, 0.8, { c1: '#8d969c', c2: '#3b2f27', labels: LIBELLES.tissu, sym: 'sofa', build: (g, o) => B.sofa(g, o, 2) });
  def('sofa3', 'Canapé 3 places', 'salon', 2.2, 0.95, 0.8, { c1: '#8d969c', c2: '#3b2f27', labels: LIBELLES.tissu, sym: 'sofa', build: (g, o) => B.sofa(g, o, 3) });
  def('sofaL', "Canapé d'angle", 'salon', 2.6, 1.65, 0.8, { c1: '#8d969c', c2: '#3b2f27', labels: LIBELLES.tissu, sym: 'sofaL', build: B.sofaL });
  def('sofaLg', "Canapé d'angle (méridienne à gauche)", 'salon', 2.6, 1.65, 0.8, { c1: '#8d969c', c2: '#3b2f27', labels: LIBELLES.tissu, sym: 'sofaLg', build: B.sofaLg });
  def('armchair', 'Fauteuil', 'salon', 0.85, 0.85, 0.8, { c1: '#c9a063', c2: '#3b2f27', labels: LIBELLES.tissu, sym: 'sofa', build: (g, o) => B.sofa(g, o, 1) });
  def('pouf', 'Pouf', 'salon', 0.5, 0.5, 0.4, { c1: '#d8a7a0', sym: 'round', build: B.pouf });
  def('coffee', 'Table basse', 'salon', 1.1, 0.6, 0.4, { c1: WOOD, c2: DARK, labels: LIBELLES.table, sym: 'table', build: B.table });
  def('coffeeRound', 'Table basse ronde', 'salon', 0.8, 0.8, 0.4, { c1: WOOD, c2: DARK, labels: LIBELLES.table, sym: 'round', build: B.tableRound });
  def('tvstand', 'Meuble TV', 'salon', 1.6, 0.42, 0.48, { c1: '#ece9e3', c2: WOOD, labels: ['Corps', 'Pieds'], sym: 'cab', build: (g, o) => B.cabinet(g, o, { legs: 0.12, handle: false }) });
  def('tv', 'Télévision', 'salon', 1.25, 0.08, 0.74, { c1: '#16171a', elev: 0.48, wall: true, sym: 'wall', build: B.tv });
  def('bookshelf', 'Bibliothèque', 'salon', 0.8, 0.3, 2.0, { c1: WOOD, sym: 'cab', build: (g, o) => B.shelves(g, o, { books: true }) });
  def('sideboard', 'Buffet', 'salon', 1.6, 0.45, 0.8, { c1: '#ece9e3', c2: WOOD, labels: ['Corps', 'Pieds'], sym: 'cab', build: (g, o) => B.cabinet(g, o, { legs: 0.14, colW: 0.53, handleAt: 'top' }) });
  def('console', 'Console', 'salon', 1.1, 0.32, 0.8, { c1: WOOD, c2: DARK, labels: LIBELLES.table, sym: 'table', build: B.table });
  def('shelfwall', 'Étagère murale', 'salon', 0.8, 0.22, 0.035, { c1: WOOD, elev: 1.4, wall: true, sym: 'wall', build: B.shelfWall });

  def('bed160', 'Lit double 160×200', 'chambre', 1.7, 2.1, 1.0, { c1: '#b8c4ca', c2: WOOD, labels: ['Couette', 'Cadre'], sym: 'bed', build: (g, o) => B.bed(g, o) });
  def('bed140', 'Lit double 140×190', 'chambre', 1.5, 2.0, 1.0, { c1: '#b8c4ca', c2: WOOD, labels: ['Couette', 'Cadre'], sym: 'bed', build: (g, o) => B.bed(g, o) });
  def('bed90', 'Lit simple 90×190', 'chambre', 1.0, 2.0, 0.9, { c1: '#d9c7a8', c2: WOOD, labels: ['Couette', 'Cadre'], sym: 'bed', build: (g, o) => B.bed(g, o) });
  def('nightstand', 'Table de chevet', 'chambre', 0.45, 0.4, 0.5, { c1: WOOD, c2: DARK, labels: ['Corps', 'Pieds'], sym: 'cab', build: (g, o) => B.cabinet(g, o, { legs: 0.12, rows: 2, cols: 1 }) });
  def('wardrobe', 'Armoire', 'chambre', 1.5, 0.6, 2.1, { c1: '#ece9e3', sym: 'cab', basic: 'Rangement à portes', build: (g, o) => B.cabinet(g, o, { plinth: 0.06, colW: 0.5, handleAt: 'mid' }) });
  def('dresser', 'Commode', 'chambre', 1.0, 0.45, 0.85, { c1: WOOD, c2: DARK, labels: ['Corps', 'Pieds'], sym: 'cab', basic: 'Rangement à tiroirs', build: (g, o) => B.cabinet(g, o, { legs: 0.1, rows: Math.max(1, Math.round((o.h - 0.1) / 0.2)), cols: Math.max(1, Math.round(o.w / 1.0)) }) });
  def('desk', 'Bureau', 'chambre', 1.4, 0.65, 0.75, { c1: WOOD, c2: '#ece9e3', labels: ['Plateau', 'Caisson'], sym: 'table', build: B.desk });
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
  def('vanity', 'Meuble vasque', 'sdb', 0.8, 0.48, 0.85, { c1: WOOD, c2: DARK, labels: ['Corps', 'Pieds'], sym: 'vanity', build: B.vanity });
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
  def('shelves', 'Étagère ouverte', 'structure', 0.8, 0.3, 1.8, { c1: WOOD, sym: 'cab', basic: 'Étagère ouverte', build: (g, o) => B.shelves(g, o) });
  def('stairs', 'Escalier droit', 'structure', 0.9, 3.0, 2.7, { c1: WOOD, c2: '#ece9e3', labels: ['Marches', 'Limons'], sym: 'stairs', fitLevel: true, arch: true, build: B.stairs });
  def('stairsOpen', 'Escalier ajouré', 'structure', 0.9, 3.0, 2.7, { c1: '#8a4b2a', c2: '#7a4024', labels: ['Marches', 'Limons'], sym: 'stairs', fitLevel: true, arch: true, build: (g, o) => B.stairs(g, o, true) });
  def('tremie', 'Trémie (trou au sol)', 'structure', 0.9, 3.0, 0.01, { c1: '#888888', labels: [], sym: 'tremie', hole: true, flat: true, arch: true, build: B.none });
  def('railing', 'Garde-corps', 'structure', 1.5, 0.05, 1.0, { c1: '#3b3e42', sym: 'wall', arch: true, build: B.railing });
  def('rampant', 'Sous-pente (rampant)', 'structure', 3.0, 1.72, 1.3, { c1: '#f6f5f2', labels: ['Peinture'], elev: 1.2, sym: 'rampant', outline: true, edgeHit: true, arch: true, build: B.rampant });
  def('velux', 'Fenêtre de toit', 'structure', 0.78, 0.78, 0.59, { c1: '#a9c9df', c2: '#c8935a', labels: ['Vitrage', 'Cadre'], elev: 1.43, sym: 'velux', outline: true, arch: true, build: B.velux });
})();
