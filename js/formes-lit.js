/* Lit réglable : matelas, tête et pied de lit, chevets, dessous (pieds, tiroirs, coffre, lit gigogne) et linge de lit.
   La largeur et la profondeur du meuble comprennent la tête, le cadre et les chevets ; changer de matelas les ajuste, la tête reste contre son mur.
   Gauche et droite s'entendent vues du pied du lit. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { SYM, EP, mat, box, cyl, ball, legs, ln, rr, rectangle, pointilles, tiroir, NUANCES, nuances, listeDeChoix, reglable, symboleRegle, changerProfondeur } = C.atelier;

  const LARGEURS = [0.6, 0.7, 0.8, 0.9, 1.2, 1.4, 1.6, 1.8, 2], LONGUEURS = [1.2, 1.4, 1.6, 1.9, 2];
  const tailles = (l) => [[0, 'Selon la taille du lit'], ...l.map((x) => [x, Math.round(x * 100) + ' cm'])];
  const TETES = [['panneau', 'Panneau'], ['tissu', 'Rembourrée'], ['capitonne', 'Capitonnée'], ['barreaux', 'À barreaux'], ['niches', 'Avec rangements'], ['sans', 'Sans']];
  const DESSOUS = [['pieds', 'Sur pieds'], ['sol', 'Cadre jusqu’au sol'], ['tiroirs', 'Tiroirs'], ['coffre', 'Coffre relevable'], ['gigogne', 'Lit gigogne']];
  const COTES = [['d', 'À droite'], ['g', 'À gauche'], ['2', 'Des deux côtés'], ['p', 'Au pied']];
  const LINGE = [['plat', 'Couette à plat'], ['rabat', 'Couette rabattue'], ['defait', 'Lit défait'], ['nu', 'Matelas nu']];
  const PLAIDS = Object.assign({}, NUANCES, { ocre: '#c98a4b', vert: '#5c7a5f' });
  const COUSSINS = ['#c9b79a', NUANCES.gris, '#e8e2d6'], TIROIR = 0.45, CHEVET = 0.4;

  // épaisseurs de la tête et du pied, prises sur la longueur du lit
  const epTete = (q) => (q.tete === 'sans' ? 0 : q.tete === 'niches' ? 0.25 : 0.07), epPied = (q) => (q.pied === 'sans' ? 0 : 0.04);
  // la plus grande taille courante qui tient dans la place donnée, si elle la remplit à peu près
  const courante = (l, place) => {
    const t = l.filter((x) => x <= place + 0.0001).pop();
    return t && place - t < 0.2 ? t : Math.max(0.05, place - 0.06);
  };
  const vers = (q, c) => q.cote === c || q.cote === '2'; // les tiroirs sortent-ils de ce côté ?

  // les mesures du lit d'après ses réglages : chevets (lc), cadre (cw), matelas (mw sur md), tête (et), dessous du matelas (yb), début et fin du couchage (z0, z1)
  function mesures(q, f, reg) {
    const { w, d } = f, auto = reg.chevet ? reg.chevet(w) : Math.min(0.45, w * 0.24);
    const lc = q.chevets === 'sans' ? 0 : q.larg ? U.clamp((w - q.larg - 0.1) / 2, 0.1, w * 0.4) : auto, cw = w - 2 * lc;
    // une tête mince cède un peu d'épaisseur pour que le matelas entre : 206 cm hors tout suffisent à un lit de 200
    const reste = d - epPied(q), place = Math.max(0.05, reste - (q.tete === 'niches' ? epTete(q) : q.tete === 'sans' ? 0 : 0.03)), mw = Math.min(q.larg || courante(LARGEURS, cw), cw), md = Math.min(q.long || courante(LONGUEURS, place), place), et = Math.min(epTete(q), Math.max(0.01, reste - md));
    const yb = Math.max(0.03, q.haut - q.ep), n = mw > 1.15 ? 2 : 1, z0 = -d / 2 + et;
    return { et, lc, cw, mw, md, yb, n, z0, z1: d / 2 - epPied(q), gw: Math.min(0.9, mw), ouvert: q.ouvert && ['tiroirs', 'coffre', 'gigogne'].includes(q.sous) };
  }

  /* Rend un lit réglable. `reg` : la valeur de départ des réglages du même nom, chevet(w) (largeur d'origine des chevets), inverse (la première couleur
     est celle du cadre, et non celle de la couette). */
  function lit(reg, ancien, symAncien) {
    const M = (q, f) => mesures(q, f, reg), choix = listeDeChoix(reg);
    // ce réglage change l'encombrement : le meuble s'ajuste, sa tête ne bouge pas
    const ajuste = (k) => (f, v, avant) => {
      const q = C.opt(f), q0 = Object.assign({}, q, { [k]: avant }), m0 = M(q0, f);
      let l = f.w, p = f.d + epTete(q) + epPied(q) - epTete(q0) - epPied(q0);
      if (k === 'larg' && q.larg) l += q.larg - m0.mw;
      if (k === 'long' && q.long) p += q.long - m0.md;
      if (k === 'chevets') l += q.chevets === 'sans' ? -2 * m0.lc : avant === 'sans' ? 0.9 : 0;
      if (k === 'tete' && q.tete === 'sans') f.h = U.r3(q.haut + 0.12);
      if (k === 'tete' && avant === 'sans') f.h = U.r3(Math.max(f.h, q.haut + 0.5));
      f.w = U.r3(Math.max(0.4, l));
      changerProfondeur(f, Math.max(0.6, p));
    };
    const avecCouette = (q) => q.linge !== 'nu';
    const params = [
      choix('larg', 'Largeur du matelas', tailles(LARGEURS), 0, { effet: ajuste('larg') }),
      choix('long', 'Longueur du matelas', tailles(LONGUEURS), 0, { effet: ajuste('long') }),
      { k: 'haut', label: 'Hauteur du couchage', min: 15, max: 120, def: reg.haut || 0.5 },
      { k: 'ep', label: 'Épaisseur du matelas', min: 5, max: 40, def: 0.2 },
      choix('tete', 'Tête de lit', TETES, 'panneau', { effet: ajuste('tete') }),
      choix('ctete', 'Couleur de la tête', [['cadre', 'Comme le cadre'], ['couette', 'Comme la couette'], ...nuances('beige', 'gris', 'vert', 'bleu', 'rose', 'chene', 'noyer', 'noir')], 'cadre', { si: (q) => q.tete !== 'sans' }),
      choix('pied', 'Pied de lit', [['sans', 'Sans'], ['bas', 'Bas'], ['haut', 'Haut']], 'sans', { effet: ajuste('pied') }),
      choix('chevets', 'Chevets', [['sans', 'Sans'], ['sol', 'Posés au sol'], ['mur', 'Accrochés à la tête']], 'sans', { effet: ajuste('chevets') }),
      choix('sous', 'Dessous', DESSOUS, 'pieds'),
      choix('cote', 'Tiroirs', COTES, 'd', { si: (q) => q.sous === 'tiroirs' }),
      { k: 'nt', label: 'Tiroirs par côté', type: 'num', unit: ' ', min: 1, max: 4, def: 2, si: (q) => q.sous === 'tiroirs' },
      choix('sens', 'Le lit gigogne sort', COTES.slice(0, 2), 'd', { si: (q) => q.sous === 'gigogne' }),
      { k: 'ouvert', label: 'Ouvert', type: 'check', def: false, si: (q) => q.sous === 'tiroirs' || q.sous === 'coffre' || q.sous === 'gigogne' },
      choix('barriere', 'Barrière', [['sans', 'Sans'], ...COTES.slice(0, 3)], 'sans'),
      choix('linge', 'Linge de lit', LINGE, 'plat'),
      { k: 'oreillers', label: 'Oreillers par personne', type: 'num', unit: ' ', min: 0, max: 2, def: 1 },
      { k: 'deco', label: 'Petits coussins', type: 'num', unit: ' ', min: 0, max: 5, def: reg.deco || 0 },
      choix('plaid', 'Plaid', [['sans', 'Sans'], ...nuances('gris'), ['ocre', 'Ocre'], ...nuances('vert', 'bleu', 'rose')], 'sans', { si: avecCouette }),
    ];
    return Object.assign(reglable(params, ancien, (g, o, q) => dessiner(g, o, q, M(q, o), reg.inverse ? [o.c1, o.c2] : [o.c2, o.c1])), {
      sym: 'lit', labels: reg.inverse ? ['Cadre', 'Couette'] : ['Couette', 'Cadre'], symAncien, mesures: M,
      // à côté du lit, devant un chevet, il n'y a rien : un clic passe au travers
      creux: (f, x, y, d) => {
        const m = M(C.opt(f, d), f);
        return m.lc > 0 && Math.abs(x) > m.cw / 2 && y > m.z0 + CHEVET;
      },
    });
  }

  // ---------------------------------------------------------------- 3D
  // sous-groupe de g, posé en (x, y, z) et tourné autour de la verticale
  function sousGroupe(g, x, y, z, tourne) {
    const s = new T.Group();
    s.position.set(x, y, z);
    s.rotation.y = tourne || 0;
    g.add(s);
    return s;
  }
  // le lit en 3D : tête, pied, dessous, couchage, chevets et barrières
  function dessiner(g, o, q, m, [cCadre, cCouette]) {
    const { w, d, h } = o, cadre = mat(cCadre, 0.6), cTete = q.ctete === 'couette' ? cCouette : NUANCES[q.ctete] || cCadre, haut = Math.max(h, q.haut + 0.05);
    const groupe = (x, y, z, tourne) => sousGroupe(g, x, y, z, tourne);
    tete(g, q, m, { w: q.chevets === 'mur' ? w : m.cw, h: haut, d, c: cTete });
    if (q.pied !== 'sans') box(g, m.cw, q.pied === 'haut' ? q.haut + 0.25 : m.yb + q.ep * 0.6, 0.04, 0, 0, d / 2 - 0.02, cadre, 0.01);
    dessous(g, q, m, cadre, cCadre, groupe);
    couchage(groupe(0, m.yb, m.z0), q, m, cCouette);
    if (m.lc) chevets(q, m, w, cadre, cCadre, groupe);
    if (q.barriere !== 'sans') barrieres(g, q, m, cadre);
  }
  // matelas et linge, d'un bloc : ils se lèvent avec le sommier du coffre
  function couchage(s, q, m, cCouette) {
    if (m.ouvert && q.sous === 'coffre') {
      s.rotation.x = -0.45;
      box(s, m.mw, 0.03, m.md, 0, -0.03, m.md / 2, mat('#d9d4c8', 0.9));
    }
    box(s, m.mw, q.ep, m.md, 0, 0, m.md / 2, mat('#f3f1ec', 0.95), Math.min(0.05, q.ep * 0.3));
    linge(s, q, m, cCouette);
  }
  // un chevet de chaque côté : posé au sol, deux tiroirs ; accroché à la tête, un seul
  function chevets(q, m, w, cadre, cCadre, groupe) {
    const mur = q.chevets === 'mur', l = m.lc - 0.03, hc = mur ? 0.2 : Math.max(0.2, Math.min(q.haut, 0.6)), y = mur ? Math.max(0.05, q.haut - 0.2) : 0, n = mur ? 1 : 2;
    for (const c of [-1, 1]) {
      const p = groupe(c * (w / 2 - m.lc / 2), 0, m.z0 + CHEVET / 2);
      box(p, l, hc, CHEVET - EP, 0, y, -EP / 2, cadre, 0.004);
      for (let i = 0; i < n; i++) tiroir(p, l - 0.006, hc / n - 0.006, 0, y + 0.003 + (i * hc) / n, CHEVET / 2 - EP / 2, { c2: U.shade(cCadre, -0.035) }, 'bouton');
    }
  }
  // barrière : la moitié du lit, côté tête
  function barrieres(g, q, m, cadre) {
    for (const [c, k] of [[-1, 'g'], [1, 'd']]) if (q.barriere === k || q.barriere === '2') {
      const x = c * (m.cw / 2 - 0.015), l = m.md * 0.55, yh = q.haut + 0.28;
      for (const z of [0.02, l]) box(g, 0.03, yh - m.yb + 0.1, 0.04, x, m.yb - 0.1, m.z0 + z, cadre, 0.006);
      for (const y of [yh - 0.05, q.haut + 0.08]) box(g, 0.022, 0.05, l, x, y, m.z0 + l / 2 + 0.01, cadre, 0.006);
    }
  }

  /* Tête de lit, un dessin par genre. t : largeur w, hauteur h, profondeur du meuble d, couleur c, épaisseur e, position z, matières bois et tissu. */
  const DESSIN_TETE = { panneau: (g, q, m, t) => box(g, t.w, t.h, t.e, 0, 0, t.z, t.bois, 0.02), tissu: rembourree, capitonne: rembourree, barreaux, niches };
  function tete(g, q, m, { w, h, d, c }) {
    const e = m.et, t = { w, h, d, c, e, z: -d / 2 + e / 2, bois: mat(c, 0.6), tissu: mat(c, 0.95) };
    if (Object.hasOwn(DESSIN_TETE, q.tete)) DESSIN_TETE[q.tete](g, q, m, t);
  }
  // rembourrée : un coussin tous les 80 cm ; capitonnée : un seul, piqué de boutons
  function rembourree(g, q, m, t) {
    const { w, h, d, c, e, z } = t, n = q.tete === 'tissu' ? Math.max(1, Math.round(w / 0.8)) : 1, l = w / n;
    box(g, w, h - 0.01, e * 0.4, 0, 0, z - e * 0.3, mat('#4a3a2e', 0.7));
    for (let i = 0; i < n; i++) box(g, l - 0.004, h, e * 0.7, -w / 2 + (i + 0.5) * l, 0, z + e * 0.15, t.tissu, 0.025);
    if (q.tete !== 'capitonne') return;
    const nl = Math.max(2, Math.round(w / 0.2)), y0 = q.haut + 0.08;
    for (let r = 0; r < 4; r++) for (let i = 0; i < nl; i++) {
      const y = y0 + r * 0.14;
      if (y < h - 0.05) ball(g, 0.012, -w / 2 + ((i + (r % 2 ? 0.75 : 0.25)) * w) / nl, y, -d / 2 + e, mat(U.shade(c, -0.25), 0.8));
    }
  }
  // une tête de lit à barreaux : deux montants, deux traverses et un barreau tous les 12 cm environ
  function barreaux(g, q, m, t) {
    const { w, h, z, bois } = t, n = Math.max(2, Math.round(w / 0.12));
    for (const s of [-1, 1]) box(g, 0.05, h, 0.05, s * (w / 2 - 0.025), 0, z, bois, 0.008);
    for (const y of [h - 0.09, Math.max(0.05, m.yb)]) box(g, w - 0.1, 0.06, 0.035, 0, y, z, bois, 0.008);
    for (let i = 1; i < n; i++) cyl(g, 0.011, 0.011, Math.max(0.02, h - 0.09 - m.yb), -w / 2 + (i * w) / n, m.yb, z, bois, 10);
  }
  // tête avec rangements : un socle, puis des niches garnies de livres
  function niches(g, q, m, t) {
    const { w, h, d, c, e, z, bois } = t, n = Math.max(1, Math.round(w / 0.55)), l = (w - 0.02) / n, yn = Math.min(q.haut + 0.12, h - 0.1), dedans = ['#d9d4c9', '#a56a55', '#2f4858', '#5c7a5f'];
    box(g, w, yn, e, 0, 0, z, bois);
    box(g, w, h - yn, 0.012, 0, yn, -d / 2 + 0.006, mat(U.shade(c, -0.08), 0.8));
    box(g, w, 0.02, e, 0, h - 0.02, z, bois);
    for (let i = 0; i <= n; i++) box(g, 0.02, h - yn, e, -w / 2 + 0.01 + i * l, yn, z, bois);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) box(g, 0.03, Math.min(0.2, h - yn - 0.05) * (1 - k * 0.12), 0.14, -w / 2 + 0.06 + i * l + k * 0.034, yn, z, mat(dedans[(i + k) % 4], 0.8));
  }

  /* Dessous du lit, un dessin par genre. k : g, q, m (les mesures), cadre (sa matière), groupe (fabrique de sous-groupes), l et zc (longueur et milieu du cadre),
     front (couleur des façades). */
  const DESSIN_DESSOUS = { pieds: surPieds, sol: plein, coffre: (k) => (k.m.ouvert ? coffreOuvert(k) : plein(k)), tiroirs: aTiroirs, gigogne };
  function dessous(g, q, m, cadre, cCadre, groupe) {
    const k = { g, q, m, cadre, groupe, l: m.z1 - m.z0, zc: (m.z0 + m.z1) / 2, front: { c2: U.shade(cCadre, -0.035) } };
    if (Object.hasOwn(DESSIN_DESSOUS, q.sous)) DESSIN_DESSOUS[q.sous](k);
  }
  function surPieds({ g, m, cadre, groupe, l, zc }) {
    const y = Math.max(0.02, m.yb - 0.2);
    box(g, m.cw, m.yb - y, l, 0, y, zc, cadre, 0.012);
    legs(groupe(0, 0, zc), m.cw, l, y, cadre, 0.06, 0.03);
  }
  // cadre plein, jusqu'au sol
  function plein({ g, m, cadre, l, zc }) {
    box(g, m.cw, m.yb, l, 0, 0, zc, cadre, 0.008);
  }
  // coffre ouvert : quatre côtés, un fond, et du linge rangé
  function coffreOuvert({ g, m, cadre, l, zc }) {
    const { cw, yb, z1 } = m, t = 0.03;
    for (const s of [-1, 1]) {
      box(g, t, yb, l, s * (cw / 2 - t / 2), 0, zc, cadre);
      box(g, cw - 2 * t, yb, t, 0, 0, zc + s * (l / 2 - t / 2), cadre);
    }
    box(g, cw - 2 * t, 0.02, l - 2 * t, 0, 0.01, zc, mat('#d9d4c8', 0.9));
    for (let i = 0; i < 3; i++) box(g, Math.min(0.5, cw * 0.3), Math.max(0.03, yb * 0.5), Math.min(0.4, l * 0.2), (i - 1) * cw * 0.31, 0.03, z1 - t - l * 0.18, mat(COUSSINS[i], 0.95), 0.04);
  }
  // tiroirs sur un ou deux côtés, ou au pied
  function aTiroirs({ g, q, m, cadre, groupe, l, zc, front }) {
    const { cw, yb, z1 } = m, n = U.clamp(Math.round(q.nt), 1, 4), r = EP + 0.002, g0 = vers(q, 'g') ? r : 0, d0 = vers(q, 'd') ? r : 0, p0 = q.cote === 'p' ? r : 0;
    box(g, cw - g0 - d0, yb, l - p0, (g0 - d0) / 2, 0, zc - p0 / 2, cadre);
    const cotes = [];
    if (g0) cotes.push([groupe(-cw / 2 + r, 0, zc, -Math.PI / 2), l]);
    if (d0) cotes.push([groupe(cw / 2 - r, 0, zc, Math.PI / 2), l]);
    if (p0) cotes.push([groupe(0, 0, z1 - r), cw]);
    for (const [s, long] of cotes) for (let i = 0, lt = long / n; i < n; i++) tiroirDeLit(s, -long / 2 + (i + 0.5) * lt, lt, m, cadre, front);
  }
  // un tiroir de large lt, dans le repère de son côté ; ouvert, on voit son bac
  function tiroirDeLit(s, x, lt, m, cadre, front) {
    const sortie = m.ouvert ? TIROIR : 0, ht = Math.max(0.03, m.yb - 0.05);
    box(s, lt, 0.04, EP, x, 0, EP / 2, cadre);
    tiroir(s, lt - 0.006, ht - 0.006, x, 0.044, sortie + EP / 2, front, 'barre');
    if (sortie) for (const c of [-1, 0, 1]) box(s, c ? 0.012 : lt - 0.05, c ? ht * 0.65 : 0.01, sortie, x + c * (lt / 2 - 0.03), 0.06, sortie / 2, mat('#e9e6df', 0.7));
  }
  // second lit sur roulettes, qui sort d'un côté
  function gigogne({ g, q, m, cadre, l, zc, front }) {
    const { cw, yb, z0, z1 } = m, c = q.sens === 'g' ? -1 : 1, hg = Math.max(0.03, yb - 0.09), hm = hg * 0.5, x = (m.ouvert ? c * (cw / 2 + m.gw / 2 + 0.02) : c * (cw / 2 - m.gw / 2 - 0.02)), lg = l - 0.1;
    box(g, cw, 0.06, l, 0, yb - 0.06, zc, cadre, 0.008);
    for (const z of [z0 + 0.025, z1 - 0.025]) box(g, cw, yb, 0.05, 0, 0, z, cadre, 0.008);
    box(g, 0.03, yb, l, -c * (cw / 2 - 0.015), 0, zc, cadre);
    box(g, m.gw, hg - hm, lg, x, 0.02, zc, cadre);
    box(g, m.gw - 0.04, hm, lg - 0.04, x, 0.02 + hg - hm, zc, mat('#f3f1ec', 0.95), Math.min(0.03, hm * 0.3));
    box(g, 0.02, hg - 0.005, lg, x + c * (m.gw / 2 + 0.01), 0.02, zc, mat(front.c2, 0.6), 0.004);
  }

  // linge, dans le repère du sommier : y = 0 sous le matelas, z = 0 à la tête
  function linge(s, q, m, cCouette) {
    const { mw, md, n } = m, y = q.ep, couette = mat(cCouette, 0.98), clair = mat(U.shade(cCouette, 0.1), 0.98), blanc = mat('#f6f5f1', 0.95), lp = Math.min(0.42, md * 0.24);
    const pli = Math.min(0.12, q.ep * 0.7), z0 = md * 0.32;
    // la couette retombe un peu sur les côtés
    const couvre = (za, zb) => box(s, mw + 0.05, pli + 0.045, zb - za, 0, y - pli, (za + zb) / 2, couette, 0.04);
    if (q.linge === 'plat') couvre(z0, md + 0.015);
    else if (q.linge === 'rabat') {
      couvre(md * 0.5, md + 0.015);
      box(s, mw + 0.055, pli + 0.085, md * 0.16, 0, y - pli, md * 0.5 + md * 0.07, clair, 0.045);
    } else if (q.linge === 'defait') {
      couvre(md * 0.62, md + 0.015);
      for (const [x, z, l, p, e, a] of [[-0.12, 0.6, 0.72, 0.3, 0.1, 0.22], [0.1, 0.55, 0.6, 0.2, 0.15, -0.3], [-0.05, 0.74, 0.8, 0.16, 0.09, 0.12]]) box(s, mw * l, e, md * p, x * mw, y - 0.01, md * z, e > 0.12 ? clair : couette, 0.045).rotation.y = a;
    }
    const no = U.clamp(Math.round(q.oreillers), 0, 2), pas = mw / n;
    for (let i = 0; i < n; i++) for (let k = 0; k < no; k++) {
      const b = box(s, pas - 0.08, 0.12, lp, 0, 0, 0, blanc, 0.05);
      b.position.set(-mw / 2 + (i + 0.5) * pas, y + 0.06 + k * 0.1, 0.05 + lp / 2 + k * 0.03);
      b.rotation.set(k * 0.12, q.linge === 'defait' ? (i ? -0.12 : 0.16) : 0, 0);
    }
    const nc = U.clamp(Math.round(q.deco), 0, 5), lc = Math.min(0.4, mw * 0.3);
    for (let i = 0; i < nc; i++) {
      const b = box(s, lc, lc, 0.12, 0, 0, 0, mat(COUSSINS[i % 3], 0.95), 0.05), x = nc > 1 ? (i / (nc - 1) - 0.5) * Math.min(mw - lc, (nc - 1) * lc * 0.8) : 0;
      b.position.set(x, y + lc * 0.42, 0.1 + lp + (i % 2) * 0.09);
      b.rotation.set(-0.45, 0, (i % 2 ? 1 : -1) * 0.06);
    }
    if (q.plaid !== 'sans' && q.linge !== 'nu') box(s, mw + 0.065, pli + 0.06, Math.min(0.5, md * 0.25), 0, y - pli, md * 0.8, mat(PLAIDS[q.plaid], 1), 0.04);
  }

  // ---------------------------------------------------------------- plan
  // la place prise par ce qui s'ouvre : tiroirs sortis, lit gigogne tiré
  function ouverturePlan(q, m, f, rect) {
    const x = m.cw / 2, n = U.clamp(Math.round(q.nt), 1, 4), l = (m.z1 - m.z0) / n;
    for (const [c, s] of [['g', -1], ['d', 1]]) {
      if (q.sous === 'tiroirs' && vers(q, c)) for (let i = 0; i < n; i++) rect(s < 0 ? -x - TIROIR : x, s < 0 ? -x : x + TIROIR, m.z0 + i * l, m.z0 + (i + 1) * l);
      if (q.sous === 'gigogne' && q.sens === c) rect(s < 0 ? -x - m.gw - 0.04 : x, s < 0 ? -x : x + m.gw + 0.04, m.z0 + 0.05, m.z1 - 0.05);
    }
    if (q.sous === 'tiroirs' && q.cote === 'p') for (let i = 0; i < n; i++) rect(-x + (i * m.cw) / n, -x + ((i + 1) * m.cw) / n, f.d / 2, f.d / 2 + TIROIR);
  }
  // les oreillers, en blanc
  function oreillersPlan(ctx, m) {
    const pas = m.mw / m.n, fond = ctx.fillStyle;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < m.n; i++) {
      rr(ctx, -m.mw / 2 + i * pas + 0.04, m.z0 + 0.05, pas - 0.08, Math.min(0.42, m.md * 0.24), 0.06);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = fond;
  }
  SYM.lit = symboleRegle((ctx, f, px, q, m) => {
    const x = m.cw / 2, y0 = -f.d / 2, rect = (xa, xb, a, b) => rectangle(ctx, xa, a, xb, b);
    if (m.ouvert) pointilles(ctx, px, () => ouverturePlan(q, m, f, rect));
    if (m.lc) {
      rect(-f.w / 2, -x, m.z0, m.z0 + CHEVET);
      rect(x, f.w / 2, m.z0, m.z0 + CHEVET);
    }
    rect(-x, x, y0, f.d / 2);
    if (q.tete !== 'sans') {
      const t = q.chevets === 'mur' ? f.w / 2 : x;
      rect(-t, t, y0, m.z0);
    }
    if (q.pied !== 'sans') ln(ctx, -x, m.z1, x, m.z1);
    if (q.oreillers >= 1) oreillersPlan(ctx, m);
    // le bord de la couette
    if (q.linge !== 'nu') {
      const z = m.z0 + m.md * (q.linge === 'plat' ? 0.32 : 0.5);
      ln(ctx, -x, z, x, z);
    }
    if (q.barriere !== 'sans') for (const [c, s] of [['g', -1], ['d', 1]]) if (q.barriere === c || q.barriere === '2') ln(ctx, s * (x - 0.03), m.z0, s * (x - 0.03), m.z0 + m.md * 0.55);
  });

  C.atelier.lit = lit;
})();
