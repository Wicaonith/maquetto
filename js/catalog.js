/* Catalogue de meubles : outils de dessin 3D, rubriques, déclaration et lecture des modèles.
   Les formes sont dans formes-*.js, les symboles de plan dans symboles.js, les modèles dans cat-*.js. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, T = window.THREE;
  const C = (S3D.Catalog = {});

  // ---------------------------------------------------------------- matériaux
  const mats = new Map();
  /** Matière three.js, gardée en mémoire : la même pour la même couleur, la même rugosité, le même métal et les mêmes options. */
  const mat = (S3D.mat = function (color, rough, metal, extra) {
    rough = rough == null ? 0.8 : rough;
    metal = metal || 0;
    const k = color + '|' + rough + '|' + metal + '|' + (extra ? JSON.stringify(extra) : '');
    let m = mats.get(k);
    if (!m) {
      m = new T.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra || {}));
      mats.set(k, m);
    }
    return m;
  });
  const glass = (S3D.glassMat = () => mat('#cfe4ee', 0.05, 0, { transparent: true, opacity: 0.26, depthWrite: false }));
  const chrome = () => mat('#c3c7cc', 0.25, 0.9);
  const WHITE = '#f3f1ec', WOOD = '#c19a6b', DARK = '#33363b';

  // ---------------------------------------------------------------- primitives
  // origine d'un meuble : centre de l'emprise, au sol ; x = largeur, z = profondeur (dos en -z), y = haut
  function box(g, w, h, d, x, y, z, m, r) {
    w = Math.max(w, 0.004);
    h = Math.max(h, 0.004);
    d = Math.max(d, 0.004);
    const rr = r ? Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002) : 0;
    const geo = rr > 0.004 ? new T.RoundedBoxGeometry(w, h, d, 3, rr) : new T.BoxGeometry(w, h, d);
    const mesh = new T.Mesh(geo, m);
    mesh.position.set(x, y + h / 2, z);
    g.add(mesh);
    return mesh;
  }
  // cylindre ou cône posé à la hauteur y : rayon r1 en haut, r2 en bas
  function cyl(g, r1, r2, h, x, y, z, m, seg) {
    const mesh = new T.Mesh(new T.CylinderGeometry(Math.max(r1, 0.001), Math.max(r2, 0.001), Math.max(h, 0.002), seg || 28), m);
    mesh.position.set(x, y + h / 2, z);
    g.add(mesh);
    return mesh;
  }
  // boule de rayon r, centrée en (x, y, z)
  function ball(g, r, x, y, z, m) {
    const mesh = new T.Mesh(new T.IcosahedronGeometry(r, 1), m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  }
  function legs(g, w, d, h, m, inset, r) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, r || 0.02, (r || 0.02) * 0.8, h, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), m, 12);
  }
  // suite de nombres entre 0 et 1, toujours la même pour une graine
  function seeded(n) {
    let s = n | 0;
    return () => {
      s = (s * 1664525 + 1013904223) | 0;
      return ((s >>> 8) & 0xffff) / 0xffff;
    };
  }
  // barre conique entre deux points : rayon rA au point a, rB au point b
  function rod(g, a, b, rA, rB, m, seg) {
    const va = new T.Vector3(a[0], a[1], a[2]), vb = new T.Vector3(b[0], b[1], b[2]), len = Math.max(va.distanceTo(vb), 0.002);
    const mesh = new T.Mesh(new T.CylinderGeometry(Math.max(rB, 0.001), Math.max(rA, 0.001), len, seg || 18), m);
    mesh.position.copy(va).add(vb).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vb.sub(va).normalize());
    g.add(mesh);
    return mesh;
  }

  // tube entre deux points
  function tube(g, a, b, r, m) {
    const va = new T.Vector3(a[0], a[1], a[2]), vb = new T.Vector3(b[0], b[1], b[2]), dir = new T.Vector3().subVectors(vb, va), len = dir.length();
    const mesh = new T.Mesh(new T.CylinderGeometry(r, r, len, 12), m);
    mesh.position.copy(va).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    g.add(mesh);
    return mesh;
  }

  // ---------------------------------------------------------------- définitions
  const B = {}, SYM = {}; // constructeurs 3D et symboles de plan, remplis par formes-*.js et symboles.js
  C.cats = [
    { id: 'perso', name: 'Mes meubles' },
    { id: 'salon', name: 'Salon' },
    { id: 'chambre', name: 'Chambre' },
    { id: 'cuisine', name: 'Cuisine & repas' },
    { id: 'sdb', name: 'Salle de bain' },
    { id: 'deco', name: 'Déco & luminaires' },
    { id: 'info', name: 'Informatique & multimédia' },
    { id: 'sport', name: 'Sport & jeux' },
    { id: 'elec', name: 'Électricité' },
    { id: 'eau', name: 'Plomberie' },
    { id: 'structure', name: 'Formes, escaliers' },
    { id: 'kallax', name: 'IKEA · KALLAX', fold: true },
    { id: 'ik_rang', name: 'IKEA · Rangements', fold: true },
    { id: 'ik_salon', name: 'IKEA · Salon', fold: true },
    { id: 'ik_chambre', name: 'IKEA · Chambre', fold: true },
    { id: 'ik_bureau', name: 'IKEA · Bureau', fold: true },
    { id: 'ik_repas', name: 'IKEA · Cuisine & repas', fold: true },
    { id: 'ik_sdb', name: 'IKEA · Salle de bain & entrée', fold: true },
    { id: 'ik_deco', name: 'IKEA · Déco, enfants, balcon', fold: true },
    { id: 'cf_salon', name: 'Conforama · Salon & repas', fold: true },
    { id: 'cf_chambre', name: 'Conforama · Chambre', fold: true },
    { id: 'cf_rang', name: 'Conforama · Bureau, rangement, cuisine', fold: true },
    { id: 'bt_salon', name: 'BUT · Salon & repas', fold: true },
    { id: 'bt_chambre', name: 'BUT · Chambre', fold: true },
    { id: 'bt_rang', name: 'BUT · Bureau, rangement, entrée', fold: true },
    { id: 'lm_cuisine', name: 'Leroy Merlin · Cuisine', fold: true },
    { id: 'lm_sdb', name: 'Leroy Merlin · Salle de bain & chauffage', fold: true },
    { id: 'lm_rang', name: 'Leroy Merlin · Rangement', fold: true },
    { id: 'lm_jardin', name: 'Leroy Merlin · Jardin', fold: true },
    { id: 'ca_cuisine', name: 'Castorama · Cuisine', fold: true },
    { id: 'ca_sdb', name: 'Castorama · Salle de bain & chauffage', fold: true },
    { id: 'ca_rang', name: 'Castorama · Rangement & atelier', fold: true },
    { id: 'ca_jardin', name: 'Castorama · Jardin', fold: true },
  ];
  const RETIRE = 'retire'; // rubrique des modèles qui ne sont plus proposés (cat-retires.js)
  const defs = new Map();
  function def(id, name, cat, w, d, h, o) {
    if (defs.has(id)) throw new Error('Modèle déclaré deux fois : ' + id);
    defs.set(id, Object.assign({ id, name, cat, w, d, h, c1: '#b9b2a5', c2: DARK, labels: ['Couleur'], sym: 'rect', build: B.box }, o));
  }
  // noms des deux couleurs d'un meuble, communs à plusieurs modèles
  const LIBELLES = { tissu: ['Tissu', 'Pieds'], table: ['Plateau', 'Pieds'], cuisine: ['Façades', 'Plan de travail'] };

  // ce qu'il faut pour dessiner et déclarer des modèles dans un fichier à part ; symboles.js, formes-*.js et gammes.js le complètent
  C.atelier = { def, RETIRE, SYM, B, mat, glass, chrome, box, cyl, ball, rod, tube, legs, seeded, WHITE, WOOD, DARK, LIBELLES };

  // ---------------------------------------------------------------- lecture
  C.list = () => Array.from(defs.values()).filter((d) => d.cat !== RETIRE);
  C.retires = () => Array.from(defs.values()).filter((d) => d.cat === RETIRE);
  // modèle déclaré, proposé ou retiré ; C.get cherche aussi parmi les meubles sur mesure
  C.modele = (id) => defs.get(id) || null;
  // formes que Claude peut choisir pour l'import par photo : les modèles courants d'origine et, parmi les plus récents, un exemple de chaque silhouette
  // utile. Le relais (lib/claude-relais.js) refuse les listes de plus de 150 formes : horsPhoto laisse un modèle de côté.
  const PHOTO = new Set(('canape_panoramique canape_chesterfield meridienne fauteuil_a_oreilles fauteuil_scandinave_en_bois pouf_coffre_carre pouf_poire tables_gigognes table_basse_a_tablette '
    + 'table_basse_en_verre table_basse_ovale bout_de_canape meuble_tv_a_niches etagere_echelle vitrine cheminee poele_a_bois piano_droit lits_superposes_90_190 lit_cabane_90_190 lit_bebe_a_barreaux '
    + 'armoire_coulissante_a_miroir portant_a_vetements coiffeuse miroir_sur_pied bureau_d_angle bureau_a_deux_tiroirs meuble_bas_d_angle colonne_four_et_micro_ondes refrigerateur_americain '
    + 'desserte_a_roulettes vaisselier table_tulipe chaise_a_accoudoirs tabouret_de_bar_a_dossier banc_a_dossier lavabo_sur_colonne baignoire_ilot lampadaire_arc lampadaire_trepied '
    + 'lustre_a_bougies miroir_rond porte_manteau_sur_pied paravent arbre_a_chat').split(' ').map((n) => 'g_' + n));
  const PHOTO_CATS = new Set(['salon', 'chambre', 'cuisine', 'sdb', 'deco', 'structure', 'sport']);
  C.photoBases = () => C.list().filter((d) => !d.custom && !d.hole && !d.horsPhoto && PHOTO_CATS.has(d.cat) && (!d.id.startsWith('g_') || PHOTO.has(d.id)));
  C.basics = () => C.list().filter((d) => d.basic);
  // noms des couleurs réglables d'un meuble ; la seconde peut dépendre de ses réglages
  C.couleurs = (f, d) => {
    const l = d.labels || ['Couleur'];
    return d.bicolore && !d.bicolore(C.opt(f, d)) ? l.slice(0, 1) : l;
  };
  // modèles sur mesure : ceux de la bibliothèque personnelle et ceux du plan en cours (js/biblio.js)
  const customOf = (id) => (S3D.Model.state.custom || []).find((c) => c.id === id) || (S3D.Lib && S3D.Lib.get(id)) || (S3D.Groupes && S3D.Groupes.modele(id)) || null;
  C.customs = () => Array.from(new Set((S3D.Model.state.custom || []).concat(S3D.Lib ? S3D.Lib.list() : []).map((c) => c.id))).map((id) => C.get(id)).filter(Boolean);
  C.customModel = customOf;
  /** Fiche d'un modèle : celle du catalogue, ou celle d'un meuble sur mesure, bâtie sur son modèle de base. null s'il est inconnu. */
  C.get = function (type) {
    if (defs.has(type)) return defs.get(type);
    const cu = customOf(type);
    if (!cu) return null;
    const base = defs.get(cu.base) || defs.get('box'), pieces = S3D.Assemblage.lire(cu.pieces);
    // les réglages gardés avec le modèle deviennent ses réglages de départ
    const opt = C.lireOpt(base, cu.opt), cells = C.lireCases(base, cu.cells);
    return Object.assign({}, base, opt && { params: base.params.map((p) => (opt[p.k] != null ? Object.assign({}, p, { def: opt[p.k] }) : p)) }, cells && { cells }, pieces && Object.assign(S3D.Assemblage.definition(pieces), { wall: !!base.wall && cu.elev > 0 }), {
      id: cu.id, name: cu.name, cat: 'perso', custom: true, base: base.id, basic: false,
      w: cu.w, d: cu.d, h: cu.h, elev: cu.elev || 0, c1: cu.color || base.c1, c2: cu.color2 || base.c2,
    });
  };

  // réglages propres à un modèle (def.params) : ceux du meuble, complétés par les valeurs par défaut
  // Un réglage est une longueur en mètres, un nombre brut (type 'num'), une case ('check'), un choix dans une liste ('choix')
  // ou l'intérieur d'une armoire ('interieur', formes-pax.js).
  const reglage = (p, v) => {
    if (v == null) return null;
    if (p.type === 'check') return !!v;
    if (p.type === 'choix') return p.options.some(([x]) => x === v) ? v : null;
    if (p.lire) return p.lire(v);
    return Number.isFinite(v) ? v : null;
  };
  // ce qui est valable dans des réglages venus d'un fichier ; null s'il n'y a rien
  C.lireOpt = function (d, brut) {
    const o = {};
    if (brut && typeof brut === 'object') for (const p of (d && d.params) || []) if (p.k) {
      const v = reglage(p, brut[p.k]);
      if (v != null) o[p.k] = v;
    }
    return Object.keys(o).length ? o : null;
  };
  /** Réglages d'un meuble, un par réglage de son modèle : sa valeur quand elle est valable, celle du modèle sinon. */
  C.opt = function (f, d) {
    d = d || C.get(f.type);
    const o = {}, lu = C.lireOpt(d, f.opt) || {};
    for (const p of (d && d.params) || []) if (p.k) o[p.k] = lu[p.k] != null ? lu[p.k] : p.def;
    return o;
  };
  // contenu des cases d'un casier (KALLAX), d'après un fichier
  C.CASES = ['', 'door', 'drawers', 'box', 'shelf'];
  C.lireCases = (d, brut) => (d && d.grid && Array.isArray(brut) && brut.length ? brut.slice(0, d.grid[0] * d.grid[1]).map((c) => (C.CASES.includes(c) ? c : '')) : null);
  /** Groupe 3D d'un meuble (origine au sol, centre de l'emprise), avec les ombres de ses pièces réglées. */
  C.build = function (f, d) {
    d = d || C.get(f.type) || defs.get('box');
    const g = new T.Group();
    d.build(g, { w: Math.max(f.w, 0.02), d: Math.max(f.d, 0.02), h: Math.max(f.h, 0.004), c1: f.color || d.c1, c2: f.color2 || d.c2 || DARK, cells: f.cells || d.cells, opt: C.opt(f, d) });
    g.traverse((m) => {
      if (!m.isMesh) return;
      const tr = m.material.transparent;
      m.castShadow = !d.flat && !tr && !m.userData.noShadow;
      m.receiveShadow = !tr;
    });
    return g;
  };

  // symbole de plan, dessiné en mètres dans le repère local du meuble ; px = taille d'un pixel
  C.draw2d = function (ctx, f, px, d) {
    d = d || C.get(f.type) || defs.get('box');
    const col = f.color || d.c1;
    ctx.fillStyle = d.hole || d.outline ? 'rgba(0,0,0,0)' : U.mix(col, '#ffffff', 0.42);
    ctx.strokeStyle = d.hole ? '#7a808a' : U.mix(col, '#20242a', 0.62);
    ctx.lineWidth = 1.15 * px;
    ctx.lineJoin = 'round';
    (SYM[d.sym] || SYM.rect)(ctx, f, px, d);
  };
})();
