/* Maquetto — rubriques Salon et Chambre : modèles courants, sans marque, aux dimensions habituelles */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, T = window.THREE;
  const { gamme, FORMES, bureauRegle, B, mat, chrome, box, cyl, tube, legs, couche, boule, lumiere, decale, miroir, cale, forme, TEINTES } = S3D.Catalog.atelier;
  const { BLANC, CHENE, CHENE_FONCE, NOYER, PIN, NOIR, GRIS, FONCE, BEIGE, GRAPHITE, TAUPE, SAUGE, DORE } = TEINTES;
  const cotes = [-1, 1], tissu = (c, k) => mat(k ? U.shade(c, k) : c, 0.95), bois = (c) => mat(c, 0.6), acier = () => mat('#26282b', 0.45, 0.5);

  // ================================================================ salon
  // canapé convertible déplié : le dossier et les accoudoirs au mur, le couchage jusqu'à l'avant
  const convertible = (g, o) => {
    const { w, d, h } = o, m = tissu(o.c1), bras = 0.14, corps = Math.min(0.9, d * 0.45);
    box(g, w, h - 0.06, 0.2, 0, 0.06, -d / 2 + 0.1, m, 0.04);
    for (const x of cotes) box(g, bras, h * 0.68, corps, x * (w / 2 - bras / 2), 0, -d / 2 + corps / 2, m, 0.04);
    box(g, w - 2 * bras - 0.02, 0.14, d - 0.22, 0, 0.14, 0.1, mat('#4b4f55', 0.6, 0.3), 0.01);
    box(g, w - 2 * bras - 0.02, 0.15, d - 0.21, 0, 0.27, 0.105, tissu('#f3f1ec'), 0.05);
    box(g, w - 2 * bras, 0.06, d * 0.55, 0, 0.4, d * 0.2, tissu(o.c2), 0.03);
    for (const x of cotes) box(g, w * 0.33, 0.12, 0.38, x * w * 0.19, 0.41, -d / 2 + 0.43, tissu('#f7f6f3'), 0.05);
    for (const x of cotes) box(g, 0.04, 0.15, 0.04, x * (w / 2 - bras - 0.06), 0, d / 2 - 0.1, acier());
  };
  // méridienne : assise longue, dossier au bout et accoudoir sur un seul côté
  const meridienne = (g, o) => {
    const { w, d, h } = o, m = tissu(o.c1), clair = tissu(o.c1, 0.07), dos = 0.2;
    legs(g, w, d, 0.1, bois(o.c2), 0.07);
    box(g, w, 0.18, d, 0, 0.1, 0, m, 0.03);
    box(g, w - 0.02, 0.15, d - dos - 0.01, 0.005, 0.28, dos / 2, clair, 0.05);
    box(g, w, h - 0.1, dos, 0, 0.1, -d / 2 + dos / 2, m, 0.06);
    box(g, 0.15, h * 0.74 - 0.1, d * 0.52, -w / 2 + 0.075, 0.1, -d / 2 + d * 0.26, m, 0.05);
    couche(g, 0.09, w - 0.2, 0.07, 0.52, -d / 2 + dos + 0.1, clair);
  };
  // canapé Chesterfield : dossier et accoudoirs roulés à la même hauteur, capitonnés
  const chesterfield = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.55), clair = mat(U.shade(o.c1, 0.05), 0.5), r = 0.1, bras = 0.17, n = Math.max(1, Math.round((w - 2 * bras) / 0.62)), l = (w - 2 * bras) / n;
    legs(g, w, d, 0.09, bois(o.c2), 0.09, 0.03);
    box(g, w - 0.04, 0.24, d - 0.04, 0, 0.09, 0, m, 0.02);
    box(g, w - 0.06, h - r - 0.09, 0.17, 0, 0.09, -d / 2 + 0.11, m, 0.02);
    couche(g, r, w, 0, h - r, -d / 2 + r, m);
    for (const x of cotes) {
      box(g, bras - 0.03, h - r - 0.09, d - 0.05, x * (w / 2 - bras / 2 - 0.01), 0.09, 0, m, 0.02);
      couche(g, r, d, x * (w / 2 - r), h - r, 0, m, 'z');
    }
    for (let i = 0; i < n; i++) box(g, l - 0.01, 0.15, d - 0.24, -w / 2 + bras + (i + 0.5) * l, 0.33, 0.09, clair, 0.05);
    const k = Math.round((w - 2 * bras) / 0.17);
    for (let j = 0; j < 2; j++) for (let i = 0; i < k - j; i++) boule(g, 0.022, 0.022, 0.012, -w / 2 + bras + ((i + 0.5 + j / 2) * (w - 2 * bras)) / k, 0.53 + j * 0.09, -d / 2 + 0.2, mat(U.shade(o.c1, -0.25), 0.5));
  };
  // fauteuil à oreilles
  const bergere = (g, o) => {
    const { w, d, h } = o, m = tissu(o.c1), clair = tissu(o.c1, 0.06), bras = 0.13;
    legs(g, w, d, 0.17, bois(o.c2), 0.07);
    box(g, w, 0.16, d, 0, 0.17, 0, m, 0.03);
    box(g, w - 2 * bras, 0.14, d - 0.18, 0, 0.33, 0.08, clair, 0.05);
    box(g, w - 0.04, h - 0.2, 0.16, 0, 0.2, -d / 2 + 0.08, m, 0.06);
    for (const x of cotes) {
      box(g, bras, 0.36, d - 0.03, x * (w / 2 - bras / 2), 0.28, 0, m, 0.05);
      box(g, 0.08, h * 0.42, d * 0.34, x * (w / 2 - 0.05), h * 0.54, -d / 2 + d * 0.2, m, 0.04);
    }
  };
  // assise et dossier en coussins sur un cadre de bois à accoudoirs ; p.bascule : posé sur deux patins courbes
  const fauteuilBois = (g, o, p) => {
    const { w, d, h } = o, m = bois(o.c2), c = tissu(o.c1), bas = p && p.bascule ? 0.07 : 0, s = 0.36, t = 0.035;
    for (const x of cotes) {
      const px = x * (w / 2 - t / 2);
      box(g, t, 0.56 - bas, t, px, bas, d / 2 - 0.04, m);
      tube(g, [px, bas + 0.01, -d * 0.3], [px, h - 0.012, -d / 2 + 0.03], t / 2, m);
      box(g, 0.06, 0.025, d * 0.78, x * (w / 2 - 0.03), 0.56, 0.02, m, 0.008);
      box(g, t, 0.05, d * 0.76, px, s - 0.08, 0, m);
      if (!bas) continue;
      const pas = 8, arc = (i) => { const k = (i / pas) * 2 - 1; return [px, 0.018 + k * k * 0.09, (k * (d - 0.04)) / 2]; };
      for (let i = 0; i < pas; i++) tube(g, arc(i), arc(i + 1), 0.018, m);
    }
    for (const z of [-0.28, 0.36]) box(g, w - 2 * t, 0.04, t, 0, s - 0.07, z * d, m);
    box(g, w - 0.14, 0.12, d * 0.72, 0, s - 0.03, 0.03, c, 0.05);
    const dos = box(g, w - 0.14, h - s - 0.09, 0.12, 0, 0, 0, c, 0.05);
    dos.position.set(0, (h + s) / 2 - 0.01, -d * 0.36);
    dos.rotation.x = -0.16;
    for (const y of [h - 0.09, h * 0.62]) box(g, w - 2 * t, 0.05, 0.022, 0, y, -d / 2 + 0.05 + (h - y) * 0.12, m);
  };
  // fauteuil de relaxation ouvert : repose-pieds sorti
  const relax = (g, o) => {
    const { w, d, h } = o, corps = d * 0.6;
    decale(g, 0, 0, -d / 2 + corps / 2, (s) => B.sofa(s, { w, d: corps, h, c1: o.c1, c2: o.c2 }, 1));
    box(g, w * 0.66, 0.12, d - corps - 0.05, 0, 0.36, d / 2 - (d - corps - 0.05) / 2, tissu(o.c1, 0.05), 0.05);
    for (const x of cotes) tube(g, [x * w * 0.26, 0.2, -d / 2 + corps - 0.04], [x * w * 0.26, 0.38, d / 2 - 0.2], 0.012, acier());
  };
  const poufCoffre = (g, o) => {
    box(g, o.w - 0.01, o.h - 0.09, o.d - 0.01, 0, 0, 0, tissu(o.c1, -0.04), 0.01);
    box(g, o.w, 0.09, o.d, 0, o.h - 0.09, 0, tissu(o.c1), 0.03);
  };
  const poire = (g, o) => {
    // silhouette de goutte, tassée au sol, dont le haut penche vers l'arrière
    const profil = [[0.001, 0], [0.36, 0], [0.47, 0.08], [0.5, 0.2], [0.47, 0.36], [0.36, 0.56], [0.24, 0.74], [0.17, 0.88], [0.1, 0.97], [0.001, 1]].map(([r, y]) => new T.Vector2(r, y));
    const s = new T.Mesh(new T.LatheGeometry(new T.SplineCurve(profil).getPoints(40), 40), tissu(o.c1)), p = s.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.22 * p.getY(i) ** 2);
    s.geometry.computeVertexNormals();
    s.scale.set(o.w, o.h, o.d);
    g.add(s);
  };
  const gigognes = (g, o) => {
    const { w, d, h } = o, t = (x, z, l, p, ht) => decale(g, x, 0, z, (s) => B.table(s, { w: l, d: p, h: ht, c1: o.c1, c2: o.c2 }));
    t(0, -d * 0.09, w, d * 0.82, h);
    t(w * 0.05, d * 0.12, w * 0.78, d * 0.7, h * 0.86);
    t(w * 0.1, d * 0.23, w * 0.56, d * 0.54, h * 0.72);
  };
  const basseTablette = (g, o) => {
    B.table(g, o);
    box(g, o.w - 0.08, 0.022, o.d - 0.08, 0, o.h * 0.32, 0, mat(o.c1, 0.5));
  };
  const basseVerre = (g, o) => {
    const { w, d, h } = o, m = mat(o.c2, 0.35, 0.7), r = 0.022;
    for (const x of cotes) for (const z of cotes) box(g, r, h - 0.012, r, x * (w / 2 - r / 2), 0, z * (d / 2 - r / 2), m);
    for (const y of [h * 0.28, h - 0.012 - r]) {
      for (const z of cotes) box(g, w, r, r, 0, y, z * (d / 2 - r / 2), m);
      for (const x of cotes) box(g, r, r, d, x * (w / 2 - r / 2), y, 0, m);
      const v = box(g, w - 0.004, 0.01, d - 0.004, 0, y + r, 0, S3D.glassMat());
      v.userData.noShadow = true;
    }
  };
  // table ovale sur quatre pieds inclinés
  const ovale = (g, o) => {
    const { w, d, h } = o, p = cyl(g, 0.5, 0.49, 0.03, 0, h - 0.03, 0, mat(o.c1, 0.5), 56);
    p.scale.set(w, 1, d);
    for (const x of cotes) for (const z of cotes) tube(g, [x * w * 0.24, h - 0.03, z * d * 0.22], [x * w * 0.33, 0.004, z * d * 0.31], 0.018, bois(o.c2));
  };
  const boutC = (g, o) => {
    const { w, d, h } = o, m = mat(o.c2, 0.45, 0.5);
    box(g, w, 0.022, d, 0, h - 0.022, 0, mat(o.c1, 0.5));
    for (const z of cotes) box(g, 0.022, h - 0.022, 0.022, -w / 2 + 0.011, 0, z * (d / 2 - 0.03), m);
    for (const z of cotes) box(g, w, 0.022, 0.022, 0, 0, z * (d / 2 - 0.03), m);
    box(g, 0.022, 0.022, d - 0.06, w / 2 - 0.011, 0, 0, m);
  };
  // meuble TV : une porte de chaque côté, niches ouvertes au milieu
  const tvNiches = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1), e = 0.02, pied = 0.12, hc = h - pied, l = w * 0.28;
    legs(g, w, d, pied, bois(o.c2), 0.08);
    for (const y of [pied, h - e]) box(g, w, e, d, 0, y, 0, m);
    box(g, w, hc, 0.01, 0, pied, -d / 2 + 0.005, mat(U.shade(o.c1, -0.15), 0.8));
    for (const x of cotes) {
      box(g, e, hc, d, x * (w / 2 - e / 2), pied, 0, m);
      box(g, e, hc, d - 0.02, x * (w / 2 - l), pied, 0, m);
      box(g, l - 0.01, hc - 2 * e - 0.006, 0.018, x * (w / 2 - l / 2), pied + e + 0.003, d / 2 - 0.012, mat(U.shade(o.c1, 0.12), 0.6));
      box(g, 0.012, 0.1, 0.02, x * (w / 2 - l + 0.05), pied + hc / 2 - 0.05, d / 2 + 0.004, acier());
    }
    box(g, w - 2 * l, e, d - 0.03, 0, pied + hc / 2, 0, m);
    box(g, 0.34, 0.05, 0.22, 0, pied + e, 0.02, mat('#17181a', 0.3));
  };
  // composition murale : bas à portes, deux colonnes, une tablette haute et la télévision au centre
  const murTV = (g, o) => {
    const { w, d, h } = o, bas = 0.42, l = Math.min(0.42, w * 0.17), p = d * 0.8;
    B.cabinet(g, { w, d, h: bas, c1: o.c1, c2: o.c1 }, { plinth: 0.05, colW: 0.6, handle: false });
    for (const x of cotes) decale(g, x * (w / 2 - l / 2), bas, -(d - p) / 2, (s) => B.cabinet(s, { w: l, d: p, h: h - bas, c1: o.c2, c2: o.c2 }, { rows: 2, cols: 1, handle: false }));
    box(g, w - 2 * l, 0.03, p * 0.7, 0, h - 0.32, -d / 2 + p * 0.35, bois(o.c1));
    box(g, w - 2 * l, h - bas, 0.012, 0, bas, -d / 2 + 0.006, mat(U.shade(o.c1, -0.06), 0.7));
    const e = Math.min(1.45, w - 2 * l - 0.16);
    box(g, e, e * 0.57, 0.04, 0, bas + 0.1, -d / 2 + 0.05, mat('#0c0d10', 0.12, 0.3), 0.006);
  };
  // étagère échelle : montants inclinés, tablettes de moins en moins profondes
  const echelle = (g, o) => {
    const { w, d, h } = o, m = bois(o.c2), e = 0.03, n = Math.max(3, Math.round(h / 0.4));
    for (const x of cotes) {
      tube(g, [x * (w / 2 - e / 2), 0.012, d / 2 - e / 2], [x * (w / 2 - e / 2), h - 0.012, -d / 2 + 0.06], e / 2, m);
      box(g, e, h, e, x * (w / 2 - e / 2), 0, -d / 2 + e / 2, m);
    }
    for (let i = 0; i < n; i++) {
      const y = 0.12 + (i * (h - 0.2)) / n, p = Math.max(0.12, d - 0.02 - (y / h) * (d - 0.1));
      box(g, w - 2 * e, 0.022, p, 0, y, -d / 2 + p / 2, bois(o.c1));
    }
  };
  const FEU = () => lumiere('#ff9a3c', 1.4);
  const flammes = (g, l, y, z) => {
    for (const x of [-0.3, 0.05, 0.3]) boule(g, l * 0.28, l * (0.5 - Math.abs(x)) + 0.05, 0.05, x * l, y + 0.05 + l * (0.25 - Math.abs(x) / 2), z, FEU());
    for (const k of [-0.03, 0.03]) couche(g, 0.032, l, 0, y + 0.03, z + k, mat('#5a4030', 1));
  };
  const cheminee = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.6), jambe = w * 0.2, haut = h * 0.3, foyer = h - haut, p = d - 0.05;
    for (const x of cotes) box(g, jambe, foyer, p, x * (w / 2 - jambe / 2 - 0.02), 0, -0.025, m, 0.006);
    box(g, w - 0.04, haut - 0.06, p, 0, foyer, -0.025, m, 0.006);
    box(g, w, 0.06, d, 0, h - 0.06, 0, m, 0.012);
    box(g, w - 2 * jambe, foyer, 0.02, 0, 0, -d / 2 + 0.01, mat('#1a1614', 1));
    box(g, w - 2 * jambe, 0.03, p, 0, 0, -0.025, mat(o.c2, 0.9));
    flammes(g, (w - 2 * jambe) * 0.6, 0.03, 0);
  };
  // poêle : corps vitré, sur pieds pour le bois (avec son conduit si p.conduit), posé au sol pour les granulés
  const poele = (g, o, p) => {
    const q = p || {}, { w, d, h } = o, hc = q.conduit ? Math.min(1.05, h * 0.45) : h, m = mat(o.c1, 0.5, 0.4), bas = q.granules ? 0.03 : 0.16, vh = (hc - bas) * 0.48, vy = bas + (hc - bas) * 0.34;
    if (bas > 0.1) for (const x of cotes) for (const z of cotes) box(g, 0.04, bas, 0.04, x * (w / 2 - 0.04), 0, z * (d / 2 - 0.05), m);
    else box(g, w - 0.06, bas, d - 0.06, 0, 0, 0, mat('#17181a', 0.6));
    box(g, w - 0.02, hc - bas - 0.03, d - 0.03, 0, bas, -0.01, m, 0.02);
    box(g, w, 0.03, d, 0, hc - 0.03, 0, m, 0.008);
    box(g, w * 0.76, vh, 0.012, 0, vy, d / 2 - 0.02, mat('#120d0b', 0.15, 0.2));
    flammes(g, w * 0.5, vy + 0.02, d / 2 - 0.03);
    box(g, 0.02, 0.14, 0.03, w * 0.42, vy + vh / 2 - 0.07, d / 2 - 0.012, chrome());
    if (q.conduit) cyl(g, 0.075, 0.075, h - hc, 0, hc, -d * 0.12, m, 24);
  };
  const enceinte = (g, o) => {
    const { w, d, h } = o, n = Math.max(2, Math.round(h / 0.33));
    box(g, w, 0.02, d, 0, 0, 0, mat('#17181a', 0.5));
    box(g, w - 0.01, h - 0.02, d - 0.01, 0, 0.02, 0, mat(o.c1, 0.45), 0.008);
    for (let i = 0; i < n; i++) couche(g, (w / 2) * (i === n - 1 ? 0.4 : 0.76), 0.012, 0, h - 0.12 - i * w * 0.95, d / 2 - 0.004, mat(o.c2, 0.7), 'z');
  };
  const pianoDroit = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.18, 0.1), corps = d * 0.58, y = h * 0.56, zc = -d / 2 + corps + (d - corps) / 2, n = 52;
    box(g, w, h - 0.03, corps, 0, 0, -d / 2 + corps / 2, m, 0.006);
    box(g, w, 0.03, corps + 0.02, 0, h - 0.03, -d / 2 + corps / 2 + 0.01, m, 0.006);
    box(g, w, 0.07, d - corps, 0, y, zc, m);
    for (const x of cotes) {
      box(g, 0.05, 0.13, d - corps, x * (w / 2 - 0.025), y + 0.07, zc, m, 0.01);
      box(g, 0.05, y, 0.06, x * (w / 2 - 0.025), 0, d / 2 - 0.05, m);
      box(g, 0.05, 0.05, d - corps, x * (w / 2 - 0.025), 0, zc, m);
    }
    const l = (w - 0.12) / n;
    for (let i = 0; i < n; i++) {
      box(g, l - 0.0015, 0.02, 0.145, -w / 2 + 0.06 + (i + 0.5) * l, y + 0.07, d / 2 - 0.1, mat('#f7f5ee', 0.25));
      if (![2, 6].includes(i % 7)) box(g, l * 0.55, 0.014, 0.09, -w / 2 + 0.06 + (i + 1) * l, y + 0.09, d / 2 - 0.125, mat('#121214', 0.3));
    }
    box(g, w * 0.5, 0.2, 0.015, 0, y + 0.18, -d / 2 + corps + 0.012, m);
    for (const x of [-0.08, 0, 0.08]) box(g, 0.03, 0.014, 0.09, x, 0.05, -d / 2 + corps + 0.045, mat(DORE, 0.3, 0.8));
  };
  const barreSon = (g, o) => {
    box(g, o.w, o.h, o.d, 0, 0, 0, mat(o.c1, 0.8), 0.012);
    box(g, o.w - 0.03, o.h - 0.02, 0.004, 0, 0.01, o.d / 2, mat(U.shade(o.c1, 0.06), 1));
  };

  // ================================================================ chambre
  const baldaquin = (g, o) => {
    const { w, d, h } = o, m = bois(o.c2), t = 0.06, voile = mat('#f6f4ee', 1, 0, { transparent: true, opacity: 0.55 });
    B.bed(g, Object.assign({}, o, { h: Math.min(1, h * 0.5), w: w - 0.04, d: d - 0.04 }));
    for (const x of cotes) for (const z of cotes) {
      box(g, t, h, t, x * (w / 2 - t / 2), 0, z * (d / 2 - t / 2), m);
      for (let i = 0; i < 4; i++) cyl(g, 0.028, 0.034, h - 0.12, x * (w / 2 - 0.05), 0.05, z * (d / 2 - 0.12 - i * 0.05), voile, 10);
    }
    for (const x of cotes) box(g, t, t, d, x * (w / 2 - t / 2), h - t, 0, m);
    for (const z of cotes) box(g, w, t, t, 0, h - t, z * (d / 2 - t / 2), m);
  };
  // lit bas à barrière coiffé d'une charpente de maison
  const cabane = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1), r = 0.028, mur = h * 0.68, x = w / 2 - r, z = d / 2 - r;
    for (const a of cotes) {
      for (const c of cotes) {
        tube(g, [a * x, 0, c * z], [a * x, mur, c * z], r, m);
        tube(g, [a * x, mur, c * z], [0, h - r, c * z], r * 0.9, m);
      }
      tube(g, [a * x, mur, -z], [a * x, mur, z], r * 0.9, m);
      box(g, 0.022, 0.13, d - 0.06, a * x, 0.1, 0, m);
      tube(g, [-x, 0.42, a * z], [x, 0.42, a * z], r * 0.7, m);
    }
    tube(g, [0, h - r, -z], [0, h - r, z], r * 0.9, m);
    tube(g, [-x, 0.42, -z], [-x, 0.42, z], r * 0.7, m);
    box(g, w - 0.09, 0.15, d - 0.09, 0, 0.14, 0, tissu('#f6f5f1'), 0.04);
    box(g, w - 0.08, 0.05, d * 0.6, 0, 0.275, d * 0.16, tissu(o.c2), 0.02);
    box(g, w - 0.24, 0.08, 0.32, 0, 0.28, -d / 2 + 0.26, tissu('#ffffff'), 0.04);
  };
  const litBebe = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1), t = 0.035, barreaux = (l, fixe) => {
      const n = Math.round(l / 0.09);
      for (let i = 1; i < n; i++) fixe(-l / 2 + (i * l) / n);
    };
    for (const x of cotes) {
      for (const z of cotes) box(g, t, h, t, x * (w / 2 - t / 2), 0, z * (d / 2 - t / 2), m);
      for (const y of [0.24, h - 0.05]) {
        box(g, 0.022, 0.05, d - 2 * t, x * (w / 2 - t / 2), y, 0, m);
        box(g, w - 2 * t, 0.05, 0.022, 0, y, x * (d / 2 - t / 2), m);
      }
      barreaux(d - 2 * t, (z) => cyl(g, 0.007, 0.007, h - 0.3, x * (w / 2 - t / 2), 0.28, z, m, 8));
      barreaux(w - 2 * t, (z) => cyl(g, 0.007, 0.007, h - 0.3, z, 0.28, x * (d / 2 - t / 2), m, 8));
    }
    box(g, w - 0.06, 0.02, d - 0.06, 0, 0.27, 0, m);
    box(g, w - 0.08, 0.11, d - 0.08, 0, 0.29, 0, tissu('#f8f7f3'), 0.03);
    box(g, w - 0.09, 0.04, d * 0.5, 0, 0.39, d * 0.2, tissu(o.c2), 0.018);
  };
  // lit en hauteur, avec un bureau et une étagère dessous
  const mezzBureau = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1), l = Math.min(0.58, w * 0.6), p = d * 0.6;
    FORMES.litHaut().build(g, o);
    box(g, l, 0.025, p, -w / 2 + 0.05 + l / 2, 0.72, -d / 2 + 0.06 + p / 2, m);
    for (const z of [0.07, p + 0.04]) box(g, l - 0.04, 0.72, 0.022, -w / 2 + 0.05 + l / 2, 0, -d / 2 + z, m);
    for (const y of [1.0, 1.25]) if (y < h - 0.6) box(g, 0.2, 0.02, p, -w / 2 + 0.15, y, -d / 2 + 0.06 + p / 2, m);
  };
  // banquette-lit d'une personne : dossier sur le long côté gauche, tiroirs sous l'assise à droite
  const litTiroirs = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1), b = 0.36, n = 3, l = (d - 0.06) / n;
    box(g, w - 0.02, b, d - 0.05, -0.01, 0, 0, m);
    box(g, 0.03, h, d, -w / 2 + 0.015, 0, 0, m, 0.008);
    for (const z of cotes) box(g, w, h * 0.82, 0.03, 0, 0, z * (d / 2 - 0.015), m, 0.008);
    for (let i = 0; i < n; i++) {
      const z = -d / 2 + 0.03 + (i + 0.5) * l;
      box(g, 0.018, b - 0.09, l - 0.01, w / 2 - 0.011, 0.05, z, mat(U.shade(o.c1, -0.04), 0.6));
      box(g, 0.02, 0.012, 0.12, w / 2 + 0.004, b - 0.1, z, chrome());
    }
    box(g, w - 0.06, 0.16, d - 0.08, 0.005, b, 0, tissu('#f6f5f1'), 0.05);
    box(g, w - 0.05, 0.05, d * 0.62, 0.005, b + 0.14, d * 0.15, tissu(o.c2), 0.02);
    for (const z of [-0.36, 0, 0.36]) box(g, 0.13, 0.3, d * 0.27, -w / 2 + 0.12, b + 0.16, z * d * 0.86, tissu(o.c2, 0.1), 0.05);
  };
  const langer = (g, o) => {
    const { w, d, h } = o, bas = h - 0.12, m = bois(o.c1);
    B.cabinet(g, { w, d, h: bas, c1: o.c1, c2: o.c1 }, { rows: 3, cols: 1, plinth: 0.05 });
    box(g, w, 0.12, 0.02, 0, bas, -d / 2 + 0.01, m);
    for (const x of cotes) box(g, 0.02, 0.12, d, x * (w / 2 - 0.01), bas, 0, m);
    box(g, w - 0.06, 0.06, d - 0.05, 0, bas, 0, tissu(o.c2), 0.025);
  };
  // armoire à portes coulissantes, avec un panneau de miroir sur la porte du milieu (ou celle de droite)
  const coulMiroir = (g, o) => {
    const { w, d, h } = o, n = w > 1.9 ? 3 : 2, l = w / n, m = bois(o.c1);
    box(g, w, h, d - 0.05, 0, 0, -0.025, m);
    for (const y of [0, h - 0.05]) box(g, w, 0.05, 0.05, 0, y, d / 2 - 0.025, mat(o.c2, 0.4, 0.6));
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * l, z = d / 2 - (i % 2 ? 0.014 : 0.034), glace = i === 1;
      box(g, l, h - 0.1, 0.018, x, 0.05, z, glace ? miroir() : mat(U.shade(o.c1, 0.04), 0.5));
      for (const s of cotes) box(g, 0.018, h - 0.1, 0.022, x + s * (l / 2 - 0.009), 0.05, z, mat(o.c2, 0.4, 0.6));
    }
  };
  const portant = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.4, 0.5), r = 0.013, y0 = 0.1, x = w / 2 - r, teintes = ['#5c6b7a', '#b7a58c', '#8a4b45', '#e7e3da', '#3f4d44', '#c7b9a5'];
    for (const s of cotes) {
      tube(g, [s * x, y0, 0], [s * x, h - r, 0], r, m);
      tube(g, [s * x, y0, -d / 2 + r], [s * x, y0, d / 2 - r], r, m);
      for (const z of cotes) boule(g, 0.03, 0.09, 0.09, s * (x - 0.004), 0.045, z * (d / 2 - 0.045), mat('#202225', 0.6));
    }
    tube(g, [-x, h - r, 0], [x, h - r, 0], r, m);
    box(g, w - 0.03, 0.02, d - 0.06, 0, y0, 0, bois(o.c2));
    const n = Math.max(4, Math.round((w * 0.8) / 0.075));
    for (let i = 0; i < n; i++) {
      const l = 0.62 + ((i * 7) % 4) * 0.11;
      box(g, 0.035, l, d * 0.84, -w * 0.4 + ((i + 0.5) * w * 0.8) / n, h - 0.12 - l, 0, tissu(teintes[(i * 5) % 6]), 0.012);
      tube(g, [-w * 0.4 + ((i + 0.5) * w * 0.8) / n, h - 0.13, 0], [-w * 0.4 + ((i + 0.5) * w * 0.8) / n, h - 0.02, 0], 0.003, chrome());
    }
  };
  const coiffeuse = (g, o) => {
    const { w, d, h } = o, y = Math.min(0.76, h * 0.56), r = Math.min(w * 0.3, (h - y) / 2);
    FORMES.bureau({ plats: 2 }).build(g, { w, d, h: y, c1: o.c1, c2: o.c2 });
    couche(g, r, 0.025, 0, h - r, -d / 2 + 0.03, mat(o.c2, 0.4, 0.3), 'z');
    couche(g, r - 0.015, 0.006, 0, h - r, -d / 2 + 0.044, miroir(), 'z');
    for (const x of cotes) decale(g, x * (w / 2 - 0.11), y, -d / 2 + 0.11, (s) => B.cabinet(s, { w: 0.2, d: 0.2, h: 0.13, c1: o.c1, c2: o.c1 }, { rows: 1, cols: 1, handle: false }));
    cyl(g, 0.02, 0.024, 0.09, w * 0.2, y, 0, mat('#c9a3a3', 0.2), 16);
  };
  // miroir sur pied, incliné entre deux montants
  const psyche = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1), r = 0.016, x = w / 2 - r;
    for (const s of cotes) {
      tube(g, [s * x, 0.03, 0], [s * x, h * 0.72, 0], r, m);
      box(g, 2 * r, 0.03, d, s * x, 0, 0, m, 0.01);
    }
    tube(g, [-x, 0.14, 0], [x, 0.14, 0], r * 0.8, m);
    const cadre = decale(g, 0, h * 0.55, 0, (s) => {
      const l = w - 4 * r - 0.01, ht = h * 0.88;
      box(s, l, ht, 0.022, 0, -ht / 2, 0, m, 0.006);
      box(s, l - 0.06, ht - 0.06, 0.004, 0, -ht / 2 + 0.03, 0.012, miroir());
    });
    cadre.rotation.x = -0.1;
  };
  const bancBout = (g, o) => {
    const { w, d, h } = o, m = tissu(o.c1), n = Math.max(3, Math.round(w / 0.2));
    legs(g, w, d, h - 0.13, bois(o.c2), 0.08, 0.02);
    box(g, w, 0.14, d, 0, h - 0.14, 0, m, 0.05);
    for (let i = 0; i < n; i++) for (const z of cotes) boule(g, 0.022, 0.01, 0.022, -w / 2 + ((i + 0.5) * w) / n, h, z * d * 0.18, tissu(o.c1, -0.25));
  };
  const coffre = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1);
    box(g, w - 0.02, h - 0.05, d - 0.02, 0, 0, 0, m, 0.006);
    box(g, w, 0.045, d, 0, h - 0.045, 0, bois(o.c2), 0.01);
    for (const x of cotes) box(g, 0.02, 0.025, 0.12, x * (w / 2 - 0.004), h * 0.55, 0, acier(), 0.008);
  };
  // bureau à hauteur réglable : deux colonnes à patins
  const bureauDebout = (g, o) => {
    const { w, d, h } = o, m = mat(o.c2, 0.45, 0.4), x = w / 2 - 0.2;
    box(g, w, 0.028, d, 0, h - 0.028, 0, mat(o.c1, 0.5), 0.006);
    for (const s of cotes) {
      box(g, 0.09, h * 0.55, 0.06, s * x, 0.03, 0, m);
      box(g, 0.065, h * 0.45 - 0.05, 0.04, s * x, 0.02 + h * 0.55, 0, m);
      box(g, 0.08, 0.03, d - 0.04, s * x, 0, 0, m, 0.01);
      box(g, 0.05, 0.03, d - 0.12, s * x, h - 0.058, 0, m);
    }
    box(g, 2 * x, 0.05, 0.04, 0, h - 0.08, 0, m);
    box(g, 0.12, 0.02, 0.05, w / 2 - 0.12, h - 0.048, d / 2 - 0.03, mat('#17181a', 0.4));
  };
  const teteLit = (g, o) => {
    const { w, d, h } = o, n = Math.max(3, Math.round(w / 0.16)), l = w / n;
    box(g, w - 0.01, h - 0.01, d * 0.4, 0, 0, -d * 0.3, bois('#4a3a2e'));
    for (let i = 0; i < n; i++) box(g, l - 0.004, h, d * 0.62, -w / 2 + (i + 0.5) * l, 0, d * 0.19, tissu(o.c1), 0.025);
  };

  const FAB = ['Tissu', 'Pieds'];
  Object.assign(FORMES, {
    convertible: forme('bed', ['Tissu', 'Couette'], convertible, { c2: '#b8c4ca' }),
    meridienne: forme('sofa', FAB, meridienne, { c2: '#3b2f27' }),
    chesterfield: forme('sofa', ['Cuir', 'Pieds'], chesterfield, { c2: '#3b2f27' }),
    bergere: forme('sofa', FAB, bergere, { c2: '#3b2f27' }),
    fauteuilBois: forme('chair', ['Coussins', 'Bois'], fauteuilBois, { c2: CHENE }),
    relax: forme('sofa', FAB, relax, { c2: '#3b2f27' }),
    poufCoffre: forme('table', ['Tissu'], poufCoffre),
    poire: forme('round', ['Tissu'], cale(poire)),
    gigognes: forme('table', ['Plateau', 'Pieds'], gigognes),
    basseTablette: forme('table', ['Plateau', 'Pieds'], basseTablette),
    basseVerre: forme('table', ['—', 'Structure'], basseVerre),
    ovale: forme('round', ['Plateau', 'Pieds'], ovale),
    boutC: forme('table', ['Plateau', 'Structure'], boutC),
    tvNiches: forme('cab', ['Corps', 'Pieds'], tvNiches),
    murTV: forme('cab', ['Bas et fond', 'Colonnes'], murTV),
    echelle: forme('cab', ['Tablettes', 'Montants'], echelle),
    cheminee: forme('cab', ['Manteau', 'Âtre'], cheminee, { c2: '#5a5552' }),
    poele: forme('rect', ['Corps'], poele),
    enceinte: forme('rect', ['Corps', 'Membranes'], enceinte, { c2: '#17181a' }),
    barreSon: forme('rect', ['Corps'], barreSon),
    teleGrande: forme('wall', ['Écran'], B.tv, { elev: 0.52, wall: true }),
    pianoDroit: forme('cab', ['Corps'], pianoDroit),
    baldaquin: forme('bed', ['Couette', 'Cadre'], baldaquin),
    cabane: forme('bed', ['Bois', 'Couette'], cabane, { c2: '#b9c9bd' }),
    litBebe: forme('bed', ['Bois', 'Couverture'], litBebe, { c2: '#d9c7a8' }),
    mezzBureau: forme('litHaut', ['Bois', 'Couette'], mezzBureau, { c2: '#e9e6df' }),
    litTiroirs: forme('bed', ['Bois', 'Tissu'], litTiroirs, { c2: '#9fb0b8' }),
    langer: forme('cab', ['Corps', 'Matelas'], langer, { c2: '#dfe6e2' }),
    coulMiroir: forme('cab', ['Corps', 'Profilés'], coulMiroir, { c2: '#8b8f93' }),
    portant: forme('table', ['Métal', 'Tablette'], portant, { c2: CHENE }),
    coiffeuse: forme('table', ['Plateau', 'Pieds'], coiffeuse),
    psyche: forme('table', ['Cadre'], psyche),
    bancBout: forme('table', FAB, bancBout, { c2: CHENE_FONCE }),
    coffre: forme('table', ['Coffre', 'Couvercle'], coffre),
    bureauDebout: () => bureauRegle({ pieds: 't' }, bureauDebout, 'table'),
    teteLit: forme('wall', ['Tissu'], teteLit, { wall: true }),
  });

  // Dimensions courantes en cm : largeur, profondeur, hauteur
  gamme('g_', 'salon', [
    // canapés composés d'avance, à régler dans le panneau du meuble : voir formes-canape.js
    ["Canapé d'angle à retour 260 × 220", 260, 220, 80, 'canape', TAUPE, { gauche: 'acc', droite: 'ang', deco: 3 }], ['Canapé scandinave 3 places', 200, 85, 80, 'canape', '#a9b3ad', { n: 3, bras: 'fins', pieds: 'hauts', deco: 2, ton: 'vert' }],
    ['Canapé en U à deux retours 320 × 220', 320, 220, 80, 'canape', GRIS, { gauche: 'ang', droite: 'ang', deco: 4, ton: 'froid' }], ['Canapé sans accoudoirs 200', 200, 95, 72, 'canape', BEIGE, { n: 2, gauche: 'sans', droite: 'sans', pieds: 'sol' }],
    ['Canapé 4 places', 260, 95, 80, 'sofa', TAUPE, { n: 4 }], ['Canapé panoramique', 320, 210, 80, 'sofaU', BEIGE], ['Canapé convertible déplié', 160, 215, 82, 'convertible', GRIS], ['Canapé Chesterfield', 215, 92, 75, 'chesterfield', '#6b3a26'], ['Fauteuil Chesterfield', 108, 90, 75, 'chesterfield', '#6b3a26'], ['Méridienne', 85, 165, 82, 'meridienne', SAUGE],
    ['Fauteuil à oreilles', 78, 82, 106, 'bergere', '#5f7a86'], ['Fauteuil scandinave en bois', 68, 78, 82, 'fauteuilBois', BEIGE], ['Fauteuil à bascule', 64, 92, 98, 'fauteuilBois', '#dcd6ca', { bascule: true }, { c2: NOYER }], ['Fauteuil relax ouvert', 82, 162, 102, 'relax', FONCE],
    ['Pouf coffre carré', 45, 45, 43, 'poufCoffre', '#b9a48d'], ['Banquette coffre', 110, 42, 43, 'poufCoffre', GRAPHITE], ['Pouf poire', 82, 82, 85, 'poire', '#c98a4b'],
    ['Tables gigognes', 60, 50, 50, 'gigognes', CHENE, null, { c2: NOIR }], ['Table basse à tablette', 110, 60, 42, 'basseTablette', CHENE], ['Table basse en verre', 100, 60, 42, 'basseVerre', '#cfe4ee', null, { c2: NOIR }], ['Table basse ovale', 120, 65, 38, 'ovale', NOYER], ['Bout de canapé', 45, 32, 62, 'boutC', CHENE, null, { c2: NOIR }],
    ['Meuble TV à niches', 180, 40, 52, 'tvNiches', CHENE], ['Meuble TV suspendu', 180, 36, 34, 'tv', BLANC, { plinth: 0 }, { elev: 0.3, wall: true }], ['Mur TV à colonnes', 280, 45, 195, 'murTV', BLANC, null, { c2: CHENE }], ['Télévision 65 pouces', 145, 16, 84, 'teleGrande', '#16171a'], ['Barre de son', 95, 9, 7, 'barreSon', '#26282b', null, { elev: 0.5 }], ['Enceinte colonne', 22, 30, 100, 'enceinte', '#3a2f28'],
    ['Bibliothèque basse', 120, 32, 85, 'books', CHENE], ['Bibliothèque large', 160, 32, 210, 'books', BLANC], ['Étagère échelle', 62, 40, 180, 'echelle', CHENE, null, { c2: NOIR }], ['Vitrine', 90, 40, 190, 'vitrine', CHENE_FONCE],
    ['Cheminée', 135, 42, 112, 'cheminee', '#ece8df'], ['Poêle à bois', 52, 46, 100, 'poele', '#2a2b2e'], ['Poêle à bois avec conduit', 52, 46, 250, 'poele', '#2a2b2e', { conduit: true }], ['Poêle à granulés', 50, 54, 108, 'poele', '#7c2a26', { granules: true }], ['Piano droit', 150, 60, 122, 'pianoDroit', '#141416'],
  ]);
  gamme('g_', 'chambre', [
    // lits composés d'avance, à régler dans le panneau du meuble : voir formes-lit.js
    ['Lit coffre capitonné 160×200', 170, 212, 115, 'bed', TAUPE, { neuf: true, tete: 'capitonne', sous: 'coffre', deco: 3 }, { c1: '#dfe3e0' }], ['Lit à tiroirs 140×190', 148, 222, 105, 'bed', BLANC, { neuf: true, tete: 'niches', sous: 'tiroirs', plaid: 'vert' }, { c1: '#c9d3cc' }],
    ['Lit 160×200 et ses chevets', 260, 212, 110, 'bed', CHENE, { neuf: true, tete: 'tissu', ctete: 'vert', chevets: 'mur', linge: 'rabat' }, { c1: '#b9886a' }], ['Lit gigogne 90×190', 98, 202, 85, 'bed', PIN, { neuf: true, tete: 'barreaux', sous: 'gigogne', pied: 'bas', haut: 0.55 }, { c1: '#8fa9b5' }],
    ['Lit double 180×200', 192, 212, 105, 'bed', NOYER], ['Lit à baldaquin 160×200', 172, 212, 215, 'baldaquin', '#b8c4ca', null, { c2: NOYER }], ['Banquette-lit à tiroirs 90×200', 98, 206, 85, 'litTiroirs', BLANC], ['Lits superposés 90×190', 98, 200, 160, 'litHaut', PIN, { n: 2 }], ['Lit mezzanine avec bureau', 100, 206, 185, 'mezzBureau', BLANC],
    ['Lit cabane 90×190', 98, 200, 165, 'cabane', PIN], ['Lit bébé à barreaux', 66, 126, 88, 'litBebe', BLANC], ['Table à langer', 80, 54, 98, 'langer', BLANC], ['Tête de lit capitonnée', 165, 9, 115, 'teteLit', TAUPE],
    ['Armoire coulissante à miroir', 220, 65, 215, 'coulMiroir', CHENE], ['Armoire coulissante à miroir 150', 150, 65, 215, 'coulMiroir', BLANC], ['Dressing ouvert', 180, 55, 220, 'dressing', CHENE], ['Portant à vêtements', 105, 45, 162, 'portant', NOIR], ['Chiffonnier 6 tiroirs', 48, 40, 122, 'drawers', CHENE, { rows: 6, cols: 1 }],
    ['Commode à langer 3 tiroirs', 90, 55, 88, 'commode', BLANC, { cols: 1, rangs: 3, pose: 'fuseles', hp: 0.15, poignees: 'cuir', dessus: 'langer' }, { c2: PIN }], ['Commode vert sauge 6 tiroirs', 140, 45, 82, 'commode', SAUGE, { cols: 2, rangs: 3, pose: 'fuseles', hp: 0.16, poignees: 'laiton', cplateau: 'chene', hauteurs: 'haut' }, { c2: CHENE }],
    ['Commode tiroirs et portes', 150, 45, 80, 'commode', NOYER, { cols: 3, rangs: 3, mots: ['tpp', 'ttt', 'tpp'], pose: 'cadre', hp: 0.15, poignees: 'noire' }, { c2: NOIR }],
    ['Coiffeuse', 100, 45, 138, 'coiffeuse', BLANC, null, { c2: CHENE }], ['Miroir sur pied', 52, 46, 165, 'psyche', CHENE], ['Banc de bout de lit', 130, 42, 46, 'bancBout', TAUPE], ['Coffre à jouets', 80, 42, 46, 'coffre', BLANC, null, { c2: PIN }],
    ["Bureau d'angle", 150, 140, 75, 'bureauAngle', CHENE], ['Bureau à deux tiroirs', 120, 60, 75, 'bureau', NOYER, { plats: 2 }], ['Bureau assis-debout', 140, 70, 110, 'bureauDebout', CHENE, null, { c2: NOIR }],
    ['Bureau sur tréteaux', 150, 70, 74, 'bureauRegle', PIN, { pieds: 'treteaux' }], ['Bureau à étagères et caisson', 120, 60, 75, 'bureauRegle', CHENE, { pieds: 'cadre', cd: 'tiroirs', haut: 'etageres' }, { c2: BLANC }],
    ["Bureau d'angle à deux écrans", 160, 140, 75, 'bureauRegle', NOYER, { forme: 'd', pieds: 'cadre', cg: 'tiroirs', ecrans: '2', lampe: true }, { c2: NOIR }],
  ]);
})();
