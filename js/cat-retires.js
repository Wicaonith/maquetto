/* Maquetto — modèles retirés du catalogue. Ils n'y sont plus proposés, mais leur dessin reste nécessaire aux plans et aux
   meubles de « Mes meubles » qui s'en servent : ne pas supprimer un modèle d'ici, ni changer son identifiant. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog;
  const { def, RETIRE, B, litterTray } = C.atelier;

  def('m_cubby', 'Meuble à cases chêne', RETIRE, 1.47, 0.39, 0.59, { c1: '#d8bd92', c2: '#f4f2ee', labels: ['Structure', 'Portes & panier'], sym: 'cab', build: (g, o) => B.cubby(g, o, { top: 2, fronts: ['open', 'door', 'door', 'basket'] }) });
  def('m_tv', 'Meuble TV blanc 2 portes', RETIRE, 1.4, 0.355, 0.405, { c1: '#f4f3ef', c2: '#a3a6aa', labels: ['Corps', 'Pieds & poignées'], sym: 'cab', build: B.tvUnit });
  def('m_desk', 'Bureau pieds inclinés', RETIRE, 1.2, 0.6, 0.72, { c1: '#f1efea', c2: '#9aa0a6', labels: ['Plateau', 'Piètement'], sym: 'table', build: B.deskA });
  def('m_red', 'Meuble rouge tiroir + portes', RETIRE, 0.6, 0.45, 0.7, { c1: '#c8141b', c2: '#e9e7e2', labels: ['Façades', 'Corps & poignées'], sym: 'cab', build: B.trayCab });
  def('m_billy', 'Bibliothèque Billy (IKEA)', RETIRE, 0.8, 0.28, 2.02, { c1: '#f4f3ef', labels: ['Structure'], sym: 'cab', build: (g, o) => B.shelves(g, o, { books: true }) });
  def('m_tablette', 'Tablette de muret', RETIRE, 0.22, 1.02, 0.04, { c1: '#f4f1ea', labels: ['Peinture'], elev: 1.05, sym: 'rect', arch: true, build: B.box });
  def('m_poteau', 'Poteau du muret', RETIRE, 0.12, 0.12, 1.41, { c1: '#f4f1ea', labels: ['Peinture'], elev: 1.09, sym: 'rect', arch: true, build: B.box });
  def('m_niche', 'Caisson bois 2 niches', RETIRE, 0.35, 0.46, 0.66, { c1: '#ad7a48', labels: ['Bois'], sym: 'cab', build: B.nicheBox });
  // cuisine (d'après photos : largeurs à vérifier au mètre ruban)
  const KM = ['Façades', 'Plan de travail'], BEECH = '#d59a5a', TOPG = '#b5b7b8', INOX = '#b9bec3';
  def('m_piano', 'Piano de cuisson inox 90', RETIRE, 0.9, 0.6, 0.9, { c1: INOX, c2: '#1d1e20', labels: ['Inox', 'Manettes'], sym: 'hob5', build: B.piano });
  def('m_hotte', 'Hotte inox', RETIRE, 0.9, 0.5, 1.0, { c1: INOX, labels: ['Inox'], elev: 1.5, wall: true, sym: 'rect', outline: true, build: B.hotte });
  def('m_lv', 'Lave-vaisselle inox', RETIRE, 0.6, 0.6, 0.85, { c1: INOX, labels: ['Inox'], sym: 'cab', build: B.laveVaisselle });
  def('m_chaudiere', 'Chaudière murale', RETIRE, 0.45, 0.36, 0.8, { c1: '#f4f4f2', labels: ['Capot'], elev: 1.45, wall: true, sym: 'rect', outline: true, build: B.chaudiere });
  def('m_kbas', 'Meuble bas hêtre sur pieds', RETIRE, 0.8, 0.62, 0.9, { c1: BEECH, c2: TOPG, labels: KM, sym: 'cab', build: (g, o) => B.kpieds(g, o) });
  def('m_kevier', 'Évier hêtre sur pieds', RETIRE, 0.92, 0.62, 0.9, { c1: BEECH, c2: TOPG, labels: KM, sym: 'sink', build: B.kevier });
  def('m_kangle', 'Angle de plan de travail', RETIRE, 0.81, 0.62, 0.9, { c1: '#f1efea', c2: TOPG, labels: ['Façade', 'Plan de travail'], sym: 'rect', build: (g, o) => B.kpieds(g, o, { cols: 1, handle: false }) });
  def('m_kvitre', 'Meuble haut vitré alu', RETIRE, 0.8, 0.35, 0.7, { c1: '#b7bcc0', labels: ['Cadre'], elev: 1.45, wall: true, sym: 'cab', build: B.khautVitre });
  def('m_khaut', 'Meuble haut hêtre', RETIRE, 0.45, 0.35, 0.92, { c1: BEECH, labels: ['Façade'], elev: 1.38, wall: true, sym: 'cab', build: (g, o) => B.cabinet(g, o, { cols: 1, handleAt: 'bottom', knob: true }) });
  def('m_khautangle', "Meuble haut d'angle hêtre (pan coupé)", RETIRE, 0.65, 0.65, 0.92, { c1: BEECH, c2: '#f1efea', labels: ['Porte', 'Caisson'], elev: 1.38, wall: true, sym: 'khautangle', build: B.khautAngle });
  def('m_credence', 'Crédence', RETIRE, 1.0, 0.02, 0.55, { c1: '#2c2d30', labels: ['Couleur'], elev: 0.9, wall: true, sym: 'wall', build: B.panel });
  def('m_micro', 'Micro-ondes', RETIRE, 0.5, 0.38, 0.3, { c1: '#1b1c1e', c2: INOX, labels: ['Caisson', 'Façade'], elev: 0.9, sym: 'rect', build: B.microondes });
  def('m_poubelle', 'Poubelle inox à pédale', RETIRE, 0.48, 0.26, 0.61, { c1: INOX, c2: '#1d1e20', labels: ['Inox', 'Couvercle'], sym: 'rect', build: B.poubelle });
  // salle de bains
  def('m_douche', "Douche à l'italienne, paroi noire", RETIRE, 1.78, 0.9, 2.0, { c1: '#f3f2ee', c2: '#17181a', labels: ['Receveur', 'Profilés'], sym: 'shower', build: B.doucheItal });
  def('m_vasque', 'Meuble vasque suspendu, vasque noire', RETIRE, 0.72, 0.46, 0.9, { c1: '#c79a6a', c2: '#17181a', labels: ['Meuble', 'Vasque'], sym: 'vanity', build: B.vasqueSusp });
  def('m_seche', 'Sèche-serviettes', RETIRE, 0.5, 0.08, 1.2, { c1: '#f4f4f2', labels: ['Couleur'], elev: 0.6, wall: true, sym: 'wall', build: B.secheServiettes });
  // chambre, séjour
  def('m_armoire', 'Armoire chêne 4 portes à miroirs', RETIRE, 1.59, 0.53, 1.96, { c1: '#cf9a5e', c2: '#f4f3ef', labels: ['Chêne', 'Blanc'], sym: 'cab', build: B.armoireMiroir });
  def('m_billyv', 'Billy brune à portes vitrées', RETIRE, 0.79, 0.3, 2.01, { c1: '#5a3a26', labels: ['Structure'], sym: 'cab', build: B.billyVitre });
  def('m_bureau', 'Bureau noir à 3 écrans', RETIRE, 1.7, 0.7, 0.75, { c1: '#1b1c1f', c2: '#c0202a', labels: ['Plateau', 'Liseré'], sym: 'table', build: B.bureauGamer });
  def('m_arbrechat', 'Arbre à chat', RETIRE, 0.75, 0.55, 1.15, { c1: '#e6dcc6', c2: '#c9b48e', labels: ['Peluche', 'Corde'], sym: 'rect', build: B.arbreChat });
  def('m_caisson', 'Caisson blanc à roulettes', RETIRE, 0.45, 0.6, 0.6, { c1: '#f1efea', c2: '#6f747a', labels: ['Caisson', 'Poignées'], sym: 'cab', build: B.caissonRoulettes });
  def('m_blocniche', 'Mur avancé avec niche', RETIRE, 1.5, 0.95, 1.92, { c1: '#f4f1ea', labels: ['Peinture'], sym: 'blocniche', arch: true, params: [{ k: 'nd', label: 'Niche : profondeur', def: 1.5, min: 10, max: 500 }], build: B.blocNiche });
  def('m_chaussures', 'Meuble à chaussures blanc', RETIRE, 0.6, 0.27, 0.85, { c1: '#f4f3ef', c2: '#b9bcc0', labels: ['Corps', 'Poignées'], sym: 'cab', build: (g, o) => B.cabinet(g, o, { plinth: 0.05, rows: 2, cols: 1 }) });
  def('m_patere', 'Patère murale en bois', RETIRE, 0.6, 0.07, 0.09, { c1: '#c79a62', c2: '#8a8f94', labels: ['Planche', 'Crochets'], elev: 1.6, wall: true, sym: 'wall', build: B.patere });
  def('m_malm', 'Lit coffre MALM 160×200 (IKEA)', RETIRE, 1.76, 2.09, 1.0, { c1: '#b98a55', c2: '#f2f0ea', labels: ['Structure', 'Matelas'], sym: 'bed', build: B.malmCoffre });
  def('m_caissonfer', 'Caisson métal noir 3 tiroirs', RETIRE, 0.4, 0.4, 0.565, { c1: '#2a2b2e', c2: '#101011', labels: ['Tôle', 'Poignées'], sym: 'cab', build: B.caissonMetal });
  def('m_dressing', "Meuble d'entrée sur mesure (penderie, banc, chaussures)", RETIRE, 1.0, 0.45, 2.4, { c1: '#f4f3ef', c2: '#c9955c', labels: ['Caisson', 'Banc'], sym: 'dressing', params: [{ k: 'bw', label: 'Biseau : longueur sur la façade', def: 0.5, min: 0, max: 200 }, { k: 'bd', label: 'Biseau : retrait au bout', def: 0.3, min: 0, max: 150 }, { label: 'Biseau : angle', unit: '°', min: 5, max: 89, get: (o) => U.deg(Math.atan2(o.bw, o.bd)), set: (o, v) => ({ bd: U.r3(o.bw / Math.tan(U.rad(v))) }) }, { k: 'left', label: 'Biseau à gauche', type: 'check', def: false }], build: B.dressing });
  def('m_biblpente', "Bibliothèque d'angle sous pente", RETIRE, 1.66, 0.95, 1.82, { c1: '#d9bd8f', labels: ['Bois'], elev: 0.09, sym: 'biblpente', params: [{ k: 'hb', label: 'Hauteur au fond (côté bas de la pente)', def: 1.1, min: 20, max: 300 }, { k: 'pr', label: 'Profondeur des étagères', def: 0.3, min: 12, max: 80 }, { k: 'step', label: 'Hauteur des cases (environ)', def: 0.34, min: 15, max: 150 }, { k: 'right', label: 'Retour à droite', type: 'check', def: true }, { k: 'left', label: 'Retour à gauche', type: 'check', def: false }], build: B.biblPente });
  def('m_baclitiere', 'Bac à litière', RETIRE, 0.5, 0.35, 0.15, { c1: '#b9bcbf', c2: '#d8cfbd', labels: ['Bac', 'Litière'], sym: 'rect', build: (g, o) => litterTray(g, o.w, o.d, o.h, 0, 0, 0, o.c1, o.c2) });
  def('m_cachelitiere', 'Meuble cache-litière (entrée sur le côté, sas à tapis)', RETIRE, 0.84, 0.44, 0.55, { c1: '#f4f3ef', c2: '#c9a271', labels: ['Caisson', 'Dessus'], sym: 'cachelitiere', params: [{ k: 'left', label: 'Entrée à gauche', type: 'check', def: false }, { k: 'front', label: 'Entrée en façade', type: 'check', def: false }, { k: 'show', label: "Montrer l'intérieur (sans les portes)", type: 'check', def: false }], build: B.cacheLitiere });
  def('m_ivarlitiere', 'IVAR 80 × 50 × 83 (IKEA, pin) en cache-litière', RETIRE, 0.8, 0.5, 0.83, { c1: '#dcc08f', c2: '#dcc08f', labels: ['Caisson', 'Dessus'], sym: 'cachelitiere', params: [{ k: 'left', label: 'Entrée à gauche', type: 'check', def: false }, { k: 'front', label: 'Entrée en façade', type: 'check', def: false }, { k: 'show', label: "Montrer l'intérieur (sans les portes)", type: 'check', def: false }], build: B.cacheLitiere });
  def('m_etagangle', "Étagère d'angle avec livres (planche en L)", RETIRE, 0.8, 0.95, 0.28, { c1: '#d9bd8f', labels: ['Bois'], elev: 0.44, wall: true, sym: 'etagangle', params: [{ k: 'pr', label: 'Profondeur de la planche', def: 0.25, min: 8, max: 80 }, { k: 'books', label: 'Avec des livres', type: 'check', def: true }, { k: 'left', label: 'Angle à gauche', type: 'check', def: false }], build: B.etagAngle });
  def('m_matelas', 'Matelas 140 × 190 à plat', RETIRE, 1.4, 1.9, 0.2, { c1: '#f2f0ea', labels: ['Tissu'], sym: 'rect', build: (g, o) => B.matelas(g, o) });
  def('m_matelas_l', 'Matelas 140 × 190 debout sur le grand côté', RETIRE, 1.9, 0.2, 1.4, { c1: '#f2f0ea', labels: ['Tissu'], sym: 'rect', build: (g, o) => B.matelas(g, o, { up: true }) });
  def('m_matelas_h', 'Matelas 140 × 190 debout sur le petit côté', RETIRE, 1.4, 0.2, 1.9, { c1: '#f2f0ea', labels: ['Tissu'], sym: 'rect', build: (g, o) => B.matelas(g, o, { up: true }) });
})();
