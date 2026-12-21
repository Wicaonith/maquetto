/* Maquetto — rubriques Cuisine & repas et Salle de bain : modèles courants, sans marque, aux dimensions habituelles */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, T = window.THREE;
  const { gamme, FORMES, SYM, B, mat, chrome, box, cyl, tube, legs, body, ln, ell, couche, boule, lumiere, decale, miroir, forme, facadeFour, meubleVasque, TEINTES } = S3D.Catalog.atelier;
  const { BLANC, CHENE, CHENE_FONCE, NOYER, PIN, NOIR, BEIGE, GRAPHITE, TAUPE, SAUGE, CERAMIQUE } = TEINTES;
  const suspendu = { elev: 0.33, wall: true }, cotes = [-1, 1], INOX = '#c9cdd1', PLAN = '#3b3e42';
  const bois = (c) => mat(c, 0.6), tissu = (c, k) => mat(k ? U.shade(c, k) : c, 0.95), noir = () => mat('#141517', 0.2, 0.3), inox = (c) => mat(c || INOX, 0.35, 0.7), email = (c) => mat(c, 0.15);
  const verre = (m) => {
    m.material = S3D.glassMat();
    m.userData.noShadow = true;
    return m;
  };
  const mitigeur = (g, x, y, z, ht, l) => {
    cyl(g, 0.012, 0.015, ht, x, y, z, chrome(), 14);
    box(g, 0.02, 0.016, l, x, y + ht - 0.016, z + l / 2, chrome(), 0.006);
  };

  // ================================================================ cuisine
  // meuble bas d'angle en L : le retour part vers l'avant, à gauche
  const angleBas = (g, o) => {
    const { w, d, h } = o, p = Math.min(0.62, w * 0.68, d * 0.68), m = mat(o.c1, 0.55), plan = mat(o.c2, 0.4), y = 0.1, ht = h - 0.04 - y;
    box(g, w - 0.02, y, p - 0.07, 0, 0, -d / 2 + (p - 0.07) / 2, mat('#2b2d30', 0.8));
    box(g, p - 0.07, y, d - 0.02, -w / 2 + (p - 0.07) / 2, 0, 0, mat('#2b2d30', 0.8));
    box(g, w, ht, p - 0.02, 0, y, -d / 2 + (p - 0.02) / 2, m);
    box(g, p - 0.02, ht, d, -w / 2 + (p - 0.02) / 2, y, 0, m);
    box(g, w, 0.04, p, 0, h - 0.04, -d / 2 + p / 2, plan);
    box(g, p, 0.04, d - p, -w / 2 + p / 2, h - 0.04, p / 2, plan);
    const f = mat(U.shade(o.c1, 0.03), 0.5);
    box(g, w - p - 0.006, ht - 0.01, 0.018, p / 2, y + 0.005, -d / 2 + p - 0.012, f);
    box(g, 0.018, ht - 0.01, d - p - 0.006, -w / 2 + p - 0.012, y + 0.005, p / 2, f);
    box(g, 0.012, 0.14, 0.02, w / 2 - 0.05, h - 0.24, -d / 2 + p + 0.004, chrome());
  };
  // contour en L, de profondeur p, l'angle au fond à gauche
  const enL = (ctx, f, p) => {
    const w = f.w / 2, d = f.d / 2;
    ctx.beginPath();
    [[-w, -d], [w, -d], [w, p - d], [p - w, p - d], [p - w, d], [-w, d]].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  SYM.angleBas = (ctx, f) => enL(ctx, f, Math.min(0.62, f.w * 0.68, f.d * 0.68));
  // évier à deux cuves et égouttoir
  const evier2 = (g, o) => {
    const { w, d, h } = o, st = inox();
    B.kbase(g, o);
    box(g, w - 0.06, 0.008, d - 0.14, 0, h, 0.02, st, 0.003);
    for (const x of [-0.32, -0.02]) box(g, w * 0.27, 0.006, d - 0.24, x * w, h + 0.006, 0.03, mat('#767c82', 0.4, 0.6), 0.02);
    for (let i = 0; i < 6; i++) box(g, w * 0.2, 0.005, 0.008, w * 0.32, h + 0.008, -d * 0.2 + i * d * 0.09, mat('#9aa0a5', 0.4, 0.6));
    mitigeur(g, -w * 0.17, h, -d / 2 + 0.06, 0.3, 0.18);
  };
  SYM.evier2 = (ctx, f) => {
    SYM.cab(ctx, f);
    for (const x of [-0.32, -0.02]) ctx.strokeRect((x - 0.135) * f.w, -f.d * 0.27, 0.27 * f.w, f.d * 0.6);
    for (let i = 0; i < 5; i++) ln(ctx, f.w * 0.2, -f.d * 0.2 + i * f.d * 0.11, f.w * 0.42, -f.d * 0.2 + i * f.d * 0.11);
  };
  const cuisiniere = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.35, 0.2);
    box(g, w - 0.02, 0.06, d - 0.06, 0, 0, -0.02, noir());
    box(g, w, h - 0.08, d - 0.04, 0, 0.06, -0.02, m, 0.006);
    box(g, w, 0.02, d - 0.02, 0, h - 0.02, -0.01, noir(), 0.004);
    facadeFour(g, w - 0.03, h * 0.72, 0.17, d / 2 - 0.038);
    for (const x of cotes) for (const z of cotes) {
      const a = new T.Mesh(new T.TorusGeometry(0.07, 0.008, 8, 28), mat('#2b2d30', 0.6, 0.3));
      a.rotation.x = Math.PI / 2;
      a.position.set(x * w * 0.23, h + 0.004, z * d * 0.2 - 0.01);
      g.add(a);
    }
  };
  // colonne de cuisine : four et micro-ondes encastrés, portes en haut et en bas
  const colonneFours = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.55), z = d / 2 - 0.012, porte = (y, ht) => {
      box(g, w - 0.006, ht - 0.006, 0.02, 0, y + 0.003, z, mat(U.shade(o.c1, 0.03), 0.5));
      box(g, 0.012, 0.14, 0.02, w / 2 - 0.05, y + ht / 2 - 0.07, d / 2 + 0.006, chrome());
    };
    box(g, w - 0.02, 0.1, d - 0.08, 0, 0, -0.03, mat('#2b2d30', 0.8));
    box(g, w, h - 0.1, d - 0.02, 0, 0.1, -0.01, m);
    porte(0.1, 0.6);
    facadeFour(g, w - 0.01, 0.59, 0.71, z);
    decale(g, 0, 1.32, z - 0.19, (s) => B.microondes(s, { w: w - 0.01, d: 0.4, h: 0.38, c1: '#1b1c1e', c2: INOX }));
    if (h > 1.8) porte(1.71, h - 1.71);
  };
  // réfrigérateur : n portes côte à côte, distributeur d'eau sur celle de gauche si elles sont deux
  const frigo2 = (g, o) => {
    const { w, d, h } = o, st = inox(o.c1), z = d / 2 - 0.03;
    box(g, w, h - 0.03, d - 0.07, 0, 0.03, -0.035, mat(U.shade(o.c1, -0.12), 0.5, 0.3));
    box(g, w - 0.04, 0.03, d - 0.1, 0, 0, -0.03, noir());
    for (const x of cotes) {
      box(g, w / 2 - 0.004, h - 0.036, 0.055, (x * w) / 4, 0.034, z, st, 0.01);
      box(g, 0.022, h * 0.55, 0.03, x * 0.045, h * 0.25, d / 2 + 0.01, chrome(), 0.01);
    }
    box(g, w * 0.24, 0.36, 0.006, -w * 0.26, h * 0.52, d / 2 - 0.001, noir(), 0.002);
  };
  const petitFrigo = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.35, 0.1);
    box(g, w - 0.04, 0.03, d - 0.06, 0, 0, -0.02, noir());
    box(g, w, h - 0.03, d - 0.05, 0, 0.03, -0.025, m, 0.015);
    box(g, w, h - 0.07, 0.045, 0, 0.035, d / 2 - 0.023, m, 0.018);
    box(g, 0.018, h * 0.3, 0.025, -w / 2 + 0.05, h * 0.55, d / 2 + 0.008, chrome(), 0.008);
  };
  const congeCoffre = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.35);
    box(g, w - 0.01, h - 0.07, d - 0.02, 0, 0, -0.01, m, 0.012);
    box(g, w, 0.065, d, 0, h - 0.065, 0, m, 0.02);
    box(g, w * 0.3, 0.022, 0.02, 0, h - 0.06, d / 2 + 0.006, mat('#9aa0a5', 0.4), 0.006);
    box(g, 0.16, 0.08, 0.004, w * 0.36, 0.05, d / 2 - 0.019, mat('#6d7176', 0.7));
  };
  const caveVin = (g, o) => {
    const { w, d, h } = o, n = Math.max(3, Math.round((h - 0.2) / 0.16)), k = Math.max(3, Math.round(w / 0.1));
    box(g, w, h, 0.02, 0, 0, -d / 2 + 0.01, noir());
    for (const x of cotes) box(g, 0.025, h, d - 0.03, x * (w / 2 - 0.0125), 0, -0.015, noir());
    for (const y of [0, h - 0.07]) box(g, w, 0.07, d - 0.03, 0, y, -0.015, noir());
    for (let i = 0; i < n; i++) {
      const y = 0.09 + (i * (h - 0.18)) / n;
      box(g, w - 0.05, 0.014, d - 0.1, 0, y, -0.02, bois(CHENE));
      for (let j = 0; j < k; j++) couche(g, 0.036, d - 0.16, -w / 2 + 0.03 + ((j + 0.5) * (w - 0.06)) / k, y + 0.055, -0.02, mat(['#24331f', '#3b1520', '#20272b'][(i + j) % 3], 0.25), 'z');
    }
    verre(box(g, w - 0.03, h - 0.14, 0.02, 0, 0.07, d / 2 - 0.015));
    box(g, 0.02, h * 0.4, 0.025, w / 2 - 0.03, h * 0.3, d / 2, chrome(), 0.008);
  };
  const hotteInclinee = (g, o) => {
    const { w, d, h } = o, v = box(g, w, Math.hypot(h, d) * 0.72, 0.03, 0, 0, 0, noir(), 0.006);
    v.position.set(0, h * 0.42, d * 0.08);
    v.rotation.x = -Math.atan2(d * 0.62, h * 0.7);
    box(g, w, 0.05, d * 0.45, 0, 0, d / 2 - d * 0.225, mat('#26282b', 0.4, 0.3), 0.006);
    box(g, w * 0.5, h, d * 0.32, 0, 0, -d / 2 + d * 0.16, mat('#26282b', 0.4, 0.3), 0.006);
  };
  const etagereEpices = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1), n = Math.max(2, Math.round(h / 0.18)), k = Math.round(w / 0.075), bocaux = ['#b5502c', '#caa33a', '#6d7f3c', '#7d5135', '#d8cfbd'];
    for (const x of cotes) box(g, 0.014, h, d, x * (w / 2 - 0.007), 0, 0, m);
    for (let i = 0; i < n; i++) {
      const y = (i * h) / n;
      box(g, w - 0.028, 0.014, d, 0, y, 0, m);
      box(g, w - 0.028, 0.012, 0.01, 0, y + 0.045, d / 2 - 0.006, m);
      for (let j = 0; j < k; j++) {
        const x = -w / 2 + 0.02 + ((j + 0.5) * (w - 0.04)) / k;
        cyl(g, 0.023, 0.023, 0.07, x, y + 0.014, 0, mat(bocaux[(i * 2 + j) % 5], 0.5), 14);
        cyl(g, 0.024, 0.024, 0.014, x, y + 0.084, 0, inox(), 14);
      }
    }
  };
  // desserte à roulettes : trois plateaux
  const desserte = (g, o) => {
    const { w, d, h } = o, m = mat(o.c2, 0.45, 0.4), x = w / 2 - 0.02, z = d / 2 - 0.02;
    for (const a of cotes) for (const b of cotes) {
      tube(g, [a * x, 0.06, b * z], [a * x, h - 0.01, b * z], 0.011, m);
      couche(g, 0.03, 0.022, a * x, 0.03, b * z, mat('#202225', 0.6));
    }
    for (const y of [0.12, (h + 0.05) / 2, h - 0.05]) box(g, w - 0.01, 0.025, d - 0.01, 0, y, 0, bois(o.c1), 0.004);
    for (const b of cotes) couche(g, 0.011, 2 * x, 0, h - 0.011, b * z, m);
  };
  // table sur un pied central évasé
  const tulipe = (g, o) => {
    const { w, d, h } = o, m = mat(o.c2, 0.3), t = cyl(g, 0.5, 0.485, 0.028, 0, h - 0.028, 0, mat(o.c1, 0.35), 56);
    t.scale.set(w, 1, d);
    const profil = [[0.25, 0], [0.24, 0.015], [0.09, 0.05], [0.04, 0.16], [0.035, 0.6], [0.09, 0.97], [0.12, 1]].map(([r, y]) => new T.Vector2(r * Math.min(w, d) * 1.05, y * (h - 0.028)));
    g.add(new T.Mesh(new T.LatheGeometry(profil, 40), m));
  };
  // table rectangulaire à deux piétements en X
  const tableX = (g, o) => {
    const { w, d, h } = o, m = mat(o.c2, 0.45, 0.4), e = 0.03, x = w / 2 - 0.22;
    box(g, w, 0.04, d, 0, h - 0.04, 0, mat(o.c1, 0.55), 0.006);
    for (const a of cotes) for (const b of cotes) tube(g, [a * x, 0.02, b * (d / 2 - 0.08)], [a * x, h - 0.05, -b * (d / 2 - 0.12)], e, m);
    tube(g, [-x, (h - 0.03) / 2, 0], [x, (h - 0.03) / 2, 0], e * 0.6, m);
  };
  const tableMurale = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1);
    box(g, w, 0.025, d - 0.02, 0, h - 0.025, 0.01, m, 0.006);
    box(g, w, 0.09, 0.02, 0, h - 0.115, -d / 2 + 0.01, m);
    for (const x of cotes) {
      box(g, 0.025, h - 0.025, 0.02, x * w * 0.3, 0, -d / 2 + 0.01, bois(o.c2));
      tube(g, [x * w * 0.3, 0.03, -d / 2 + 0.02], [x * w * 0.3, h - 0.035, d * 0.22], 0.011, bois(o.c2));
    }
  };
  // chaise coque sur quatre pieds ; p.bras : avec accoudoirs
  const coque = (g, o, p) => {
    const { w, d, h } = o, m = mat(o.c1, p && p.bras ? 0.95 : 0.45), s = 0.45, l = p && p.bras ? w - 0.08 : w;
    for (const x of cotes) for (const z of cotes) tube(g, [x * w * 0.22, s - 0.02, z * d * 0.2], [x * (w / 2 - 0.02), 0.006, z * (d / 2 - 0.02)], 0.013, bois(o.c2));
    box(g, l, 0.05, d * 0.86, 0, s - 0.03, d * 0.05, m, 0.022);
    const dos = box(g, l, h - s, 0.04, 0, 0, 0, m, 0.018);
    dos.position.set(0, (h + s) / 2 - 0.004, -d / 2 + 0.055);
    dos.rotation.x = -0.1;
    if (l === w) return;
    for (const x of cotes) box(g, 0.05, 0.2, d * 0.72, x * (w / 2 - 0.025), s, -0.02, m, 0.022);
  };
  const chaiseHaute = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1), s = h * 0.6;
    for (const x of cotes) for (const z of cotes) tube(g, [x * w * 0.28, s, z * d * 0.22], [x * (w / 2 - 0.02), 0.008, z * (d / 2 - 0.02)], 0.016, m);
    box(g, w * 0.62, 0.04, d * 0.5, 0, s, 0, tissu(o.c2), 0.018);
    box(g, w * 0.62, h - s, 0.03, 0, s, -d * 0.25, tissu(o.c2), 0.014);
    for (const x of cotes) box(g, 0.022, 0.16, d * 0.46, x * w * 0.32, s + 0.04, 0, m);
    box(g, w * 0.8, 0.022, d * 0.32, 0, s + 0.2, d * 0.3, mat('#f6f5f1', 0.4), 0.01);
    box(g, w * 0.6, 0.02, 0.1, 0, h * 0.26, d * 0.32, m);
  };
  const bancDossier = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1), s = 0.46;
    legs(g, w, d, s - 0.04, bois(o.c2), 0.06, 0.022);
    box(g, w, 0.045, d, 0, s - 0.045, 0, m, 0.008);
    for (const x of cotes) box(g, 0.045, h - s, 0.035, x * (w / 2 - 0.05), s, -d / 2 + 0.02, m);
    for (const y of [0.4, 0.8]) box(g, w, (h - s) * 0.26, 0.025, 0, s + (h - s) * y - 0.03, -d / 2 + 0.02, m, 0.006);
    box(g, w, 0.03, 0.03, 0, h - 0.03, -d / 2 + 0.02, m, 0.008);
  };
  // banquette d'angle : assises coffres et dossiers contre les deux murs, retour à gauche
  const banquetteAngle = (g, o) => {
    const { w, d, h } = o, p = 0.5, s = 0.46, m = bois(o.c2), c = tissu(o.c1);
    box(g, w, s - 0.08, p, 0, 0, -d / 2 + p / 2, m);
    box(g, p, s - 0.08, d - p, -w / 2 + p / 2, 0, p / 2, m);
    box(g, w, 0.08, p, 0, s - 0.08, -d / 2 + p / 2, c, 0.03);
    box(g, p, 0.08, d - p, -w / 2 + p / 2, s - 0.08, p / 2, c, 0.03);
    box(g, w, h - s, 0.08, 0, s, -d / 2 + 0.04, c, 0.03);
    box(g, 0.08, h - s, d - 0.08, -w / 2 + 0.04, s, 0.04, c, 0.03);
  };
  // vaisselier : buffet à portes, étagères à assiettes au-dessus
  const vaisselier = (g, o) => {
    const { w, d, h } = o, bas = 0.88, p = d * 0.62, z = -d / 2 + p / 2, m = bois(o.c1), n = 3;
    B.cabinet(g, { w, d, h: bas, c1: o.c1, c2: o.c1 }, { plinth: 0.07, colW: 0.5, handleAt: 'top' });
    for (const x of cotes) box(g, 0.022, h - bas, p, x * (w / 2 - 0.011), bas, z, m);
    box(g, w, h - bas, 0.012, 0, bas, -d / 2 + 0.006, mat(U.shade(o.c1, -0.08), 0.7));
    box(g, w, 0.03, p + 0.02, 0, h - 0.03, z + 0.01, m);
    for (let i = 1; i < n; i++) {
      const y = bas + (i * (h - bas)) / n, k = Math.max(2, Math.round(w / 0.24));
      box(g, w - 0.04, 0.022, p, 0, y, z, m);
      for (let j = 0; j < k; j++) couche(g, 0.095, 0.012, -w / 2 + ((j + 0.5) * w) / k, y + 0.12, z - p * 0.25, email(j % 2 ? '#f5f3ed' : '#c8d3d6'), 'z');
    }
  };
  // petits appareils
  const cafetiere = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.35, 0.3);
    box(g, w, 0.05, d, 0, 0, 0, m, 0.012);
    box(g, w, h, d * 0.55, 0, 0, -d * 0.225, m, 0.02);
    box(g, w * 0.9, h * 0.28, d * 0.86, 0, h * 0.7, -d * 0.04, m, 0.02);
    cyl(g, 0.014, 0.012, 0.05, 0, h * 0.58, d * 0.22, chrome(), 14);
    cyl(g, 0.034, 0.028, 0.07, 0, 0.05, d * 0.22, email('#f7f6f3'), 18);
  };
  const grillePain = (g, o) => {
    const { w, d, h } = o;
    box(g, w, h - 0.01, d, 0, 0.01, 0, mat(o.c1, 0.3, 0.2), 0.035);
    box(g, w - 0.06, 0.01, d - 0.05, 0, 0, 0, noir());
    for (const z of cotes) box(g, w * 0.72, 0.004, 0.028, 0, h - 0.002, z * d * 0.17, noir());
    box(g, 0.02, 0.018, 0.04, w / 2 + 0.004, h * 0.6, 0, noir(), 0.006);
  };
  const bouilloire = (g, o) => {
    const { w, d, h } = o, r = Math.min(w * 0.4, d / 2);
    cyl(g, r, r, 0.02, -w / 2 + r, 0, 0, noir(), 28);
    cyl(g, r * 0.72, r * 0.95, h - 0.05, -w / 2 + r, 0.02, 0, mat(o.c1, 0.3, 0.5), 32);
    boule(g, 0.03, 0.03, 0.03, -w / 2 + r, h - 0.017, 0, noir());
    for (const y of [0.25, 0.8]) couche(g, 0.01, w - 1.6 * r, w / 2 - (w - 1.6 * r) / 2, h * y, 0, noir());
    tube(g, [w / 2 - 0.012, h * 0.24, 0], [w / 2 - 0.012, h * 0.81, 0], 0.011, noir());
  };
  const robot = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.25, 0.1);
    box(g, w, 0.045, d, 0, 0, 0, m, 0.02);
    box(g, w * 0.55, h * 0.72, d * 0.26, 0, 0.03, -d / 2 + d * 0.14, m, 0.03);
    box(g, w * 0.6, h * 0.3, d * 0.92, 0, h * 0.7, -d * 0.03, m, 0.05);
    cyl(g, w * 0.44, w * 0.3, h * 0.4, 0, 0.045, d * 0.17, inox(), 32);
    cyl(g, 0.016, 0.016, h * 0.3, 0, h * 0.42, d * 0.17, chrome(), 12);
  };
  const corbeille = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, fruits = ['#c9362b', '#e08a2c', '#8fa83a', '#d9b532', '#c9362b', '#e08a2c'];
    const bol = new T.Mesh(new T.SphereGeometry(0.5, 32, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(o.c1, 0.6, 0, { side: T.DoubleSide }));
    bol.scale.set(w, h * 1.3, d);
    bol.position.y = h * 0.65;
    g.add(bol);
    fruits.forEach((c, i) => boule(g, r * 0.52, r * 0.52, r * 0.52, i ? Math.cos(i * 1.257) * r * 0.5 : 0, i ? h * 0.62 : h - r * 0.26, i ? Math.sin(i * 1.257) * r * 0.5 : 0, mat(c, 0.55)));
  };
  // table dressée : la table et ses chaises, d'un seul bloc
  const ensembleRepas = (g, o, p) => {
    const { w, d } = o, n = (p && p.n) || 2, h = 0.75, tw = w - 0.1, td = d - 0.7;
    B.table(g, { w: tw, d: td, h, c1: o.c1, c2: o.c2 });
    for (let i = 0; i < n; i++) for (const s of cotes) {
      const c = decale(g, -tw / 2 + ((i + 0.5) * tw) / n, 0, s * (d / 2 - 0.25), (x) => B.chair(x, { w: 0.45, d: 0.5, h: o.h, c1: '#e8e2d6', c2: o.c1 }));
      if (s > 0) c.rotation.y = Math.PI;
    }
  };
  SYM.ensembleRepas = (ctx, f) => {
    const n = f.w > 1.7 ? 3 : 2, tw = f.w - 0.1;
    for (let i = 0; i < n; i++) for (const s of cotes) {
      ctx.save();
      ctx.translate(-tw / 2 + ((i + 0.5) * tw) / n, s * (f.d / 2 - 0.25));
      if (s > 0) ctx.rotate(Math.PI);
      SYM.chair(ctx, { w: 0.45, d: 0.5 });
      ctx.restore();
    }
    body(ctx, { w: tw, d: f.d - 0.7 }, 0.03);
  };

  // ================================================================ salle de bain
  // plan double vasque sur meuble suspendu
  const doubleVasque = (g, o) => {
    const { w, d, h } = o, y = Math.min(0.32, h * 0.38), bas = h - 0.52;
    decale(g, 0, bas, 0, (s) => B.cabinet(s, { w, d, h: 0.5, c1: o.c1, c2: o.c1 }, { rows: 2, cols: 2 }));
    box(g, w, 0.02, d, 0, h - 0.02, 0, email('#f3f1ec'));
    for (const x of cotes) {
      const v = cyl(g, 0.5, 0.42, 0.11, x * w * 0.25, h, 0.03, email('#f7f6f3'), 36);
      v.scale.set(Math.min(0.42, w * 0.32), 1, d * 0.66);
      mitigeur(g, x * w * 0.25, h, -d / 2 + 0.045, y * 0.65, 0.11);
    }
    box(g, 0.05, bas, 0.05, 0, 0, -d / 2 + 0.03, chrome());
  };
  // lavabo sur colonne
  const lavaboColonne = (g, o) => {
    const { w, d, h } = o, m = email(o.c1);
    cyl(g, 0.075, 0.1, h - 0.16, 0, 0, -d * 0.16, m, 28);
    box(g, w, 0.17, d, 0, h - 0.17, 0, m, 0.07);
    box(g, w - 0.14, 0.006, d - 0.18, 0, h - 0.004, 0.03, mat('#dde1e2', 0.2), 0.002);
    mitigeur(g, 0, h, -d / 2 + 0.05, 0.13, 0.1);
  };
  const laveMains = (g, o) => {
    const { w, d, h } = o;
    B.cabinet(g, { w, d, h: h - 0.09, c1: o.c1, c2: o.c1 }, { cols: 1, plinth: 0.05, handleAt: 'top' });
    box(g, w, 0.09, d, 0, h - 0.09, 0, email(CERAMIQUE), 0.02);
    box(g, w * 0.6, 0.004, d * 0.6, -w * 0.1, h - 0.002, 0.01, mat('#d5dadb', 0.2));
    mitigeur(g, w * 0.36, h, 0, 0.11, 0.06);
  };
  // WC suspendu : bâti habillé contre le mur, cuvette sans pied
  const wcSuspendu = (g, o) => {
    const { w, d, h } = o, bati = 0.2, m = email(CERAMIQUE), l = d - bati, lc = Math.min(0.37, w);
    box(g, w, h, bati, 0, 0, -d / 2 + bati / 2, mat(o.c1, 0.6), 0.004);
    box(g, 0.24, 0.16, 0.012, 0, h - 0.24, -d / 2 + bati + 0.005, chrome(), 0.004);
    const c = cyl(g, 0.5, 0.36, 0.28, 0, 0.12, -d / 2 + bati + l * 0.52, m, 40);
    c.scale.set(lc, 1, l * 0.94);
    box(g, lc * 0.72, 0.26, l * 0.4, 0, 0.14, -d / 2 + bati + l * 0.2, m, 0.03);
    const a = cyl(g, 0.5, 0.5, 0.03, 0, 0.4, -d / 2 + bati + l * 0.51, m, 40);
    a.scale.set(lc, 1, l * 0.97);
  };
  const bidet = (g, o) => {
    const { w, d, h } = o, m = email(o.c1), c = cyl(g, 0.5, 0.34, h, 0, 0, 0, m, 40);
    c.scale.set(w, 1, d);
    const v = cyl(g, 0.38, 0.38, 0.004, 0, h, 0.03, mat('#d5dadb', 0.2), 36);
    v.scale.set(w, 1, d * 0.86);
    mitigeur(g, 0, h, -d / 2 + 0.07, 0.1, 0.08);
  };
  // baignoire îlot ovale
  const ilot = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.2, 0, { side: T.DoubleSide });
    const profil = [[0.36, 0], [0.38, 0.01], [0.42, 0.3], [0.475, 0.8], [0.5, 1], [0.485, 1], [0.44, 0.75], [0.36, 0.28], [0, 0.24]].map(([r, y]) => new T.Vector2(r, y * h));
    const cuve = new T.Mesh(new T.LatheGeometry(profil, 56), m);
    cuve.scale.set(w, 1, d);
    g.add(cuve);
  };
  SYM.ilot = (ctx, f) => {
    SYM.round(ctx, f);
    ell(ctx, 0, 0, f.w / 2 - 0.06, f.d / 2 - 0.06);
    ctx.stroke();
    ell(ctx, 0, 0, 0.025, 0.025);
    ctx.stroke();
  };
  // baignoire d'angle : quart de cercle, l'angle au fond à gauche
  const quart = (w, d, r, pas) => {
    const s = new T.Shape();
    s.moveTo(r, r);
    s.lineTo(w - r, r);
    for (let i = 1; i <= pas; i++) {
      const a = (i / pas) * (Math.PI / 2);
      s.lineTo(r + Math.cos(a) * (w - 2 * r), r + Math.sin(a) * (d - 2 * r));
    }
    s.closePath();
    return s;
  };
  // pose à plat une forme dessinée depuis l'angle du fond à gauche
  const dalle = (g, o, forme2d, ep, y, m) => {
    const p = new T.Mesh(new T.ExtrudeGeometry(forme2d, { depth: ep, bevelEnabled: false }), m);
    p.rotation.x = Math.PI / 2;
    p.position.set(-o.w / 2, y + ep, -o.d / 2);
    g.add(p);
    return p;
  };
  const bainAngle = (g, o) => {
    const { w, d, h } = o, m = email(o.c1);
    dalle(g, o, quart(w, d, 0.02, 24), h - 0.05, 0, m);
    dalle(g, o, quart(w, d, 0, 24), 0.05, h - 0.05, m);
    dalle(g, o, quart(w, d, 0.13, 24), 0.004, h, mat('#cfdadd', 0.12));
    mitigeur(g, -w / 2 + 0.06, h, -d / 2 + 0.3, 0.12, 0.1);
  };
  const cabineAngle = (g, o) => {
    const { w, d, h } = o, m = mat(o.c2, 0.4, 0.5), pas = 12, r = 0.02;
    dalle(g, o, quart(w, d, 0, 24), 0.1, 0, email(o.c1));
    const pt = (i) => { const a = (i / pas) * (Math.PI / 2); return [-w / 2 + Math.cos(a) * (w - r), -d / 2 + Math.sin(a) * (d - r)]; };
    for (let i = 0; i < pas; i++) {
      const [x1, z1] = pt(i), [x2, z2] = pt(i + 1), v = verre(box(g, Math.hypot(x2 - x1, z2 - z1), h - 0.14, 0.008, (x1 + x2) / 2, 0.12, (z1 + z2) / 2));
      v.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      for (const y of [0.11, h - 0.012]) tube(g, [x1, y, z1], [x2, y, z2], 0.012, m);
    }
    for (const i of [0, pas / 2, pas]) box(g, 0.022, h - 0.1, 0.022, pt(i)[0], 0.1, pt(i)[1], m);
    tube(g, [-w / 2 + 0.07, 1.0, -d / 2 + 0.07], [-w / 2 + 0.07, h - 0.04, -d / 2 + 0.07], 0.011, chrome());
    cyl(g, 0.1, 0.1, 0.012, -w / 2 + 0.2, h - 0.06, -d / 2 + 0.2, chrome(), 28);
    tube(g, [-w / 2 + 0.07, h - 0.045, -d / 2 + 0.07], [-w / 2 + 0.2, h - 0.045, -d / 2 + 0.2], 0.009, chrome());
  };
  const quartPlan = (ctx, f, k) => {
    ctx.beginPath();
    ctx.moveTo(-f.w / 2 + k, -f.d / 2 + k);
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * (Math.PI / 2);
      ctx.lineTo(-f.w / 2 + k + Math.cos(a) * (f.w - 2 * k), -f.d / 2 + k + Math.sin(a) * (f.d - 2 * k));
    }
    ctx.closePath();
  };
  SYM.quart = (ctx, f) => {
    quartPlan(ctx, f, 0);
    ctx.fill();
    ctx.stroke();
    quartPlan(ctx, f, 0.09);
    ctx.stroke();
    ell(ctx, -f.w / 2 + f.w * 0.35, -f.d / 2 + f.d * 0.35, 0.03, 0.03);
    ctx.stroke();
  };
  const paroi = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.4, 0.5);
    verre(box(g, w - 0.02, h - 0.02, 0.008, 0.01, 0.01, 0));
    box(g, 0.025, h, d, -w / 2 + 0.0125, 0, 0, m);
    for (const y of [0, h - 0.015]) box(g, w, 0.015, d, 0, y, 0, m);
  };
  const lingeColonne = (g, o) => {
    const ht = o.h / 2, un = { w: o.w, d: o.d, h: ht - 0.005, c1: o.c1 };
    B.washer(g, un);
    decale(g, 0, ht, 0, (s) => B.washer(s, Object.assign({}, un, { h: ht })));
  };
  const panierLinge = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.9), n = 9;
    for (let i = 0; i < n; i++) box(g, w - (i % 2) * 0.012, (h - 0.04) / n - 0.004, d - (i % 2) * 0.012, 0, (i * (h - 0.04)) / n, 0, m, 0.012);
    box(g, w, 0.04, d, 0, h - 0.04, 0, tissu(o.c2), 0.015);
  };
  const miroirLed = (g, o, p) => {
    const { w, d, h } = o;
    if (p && p.rond) {
      const couronne = couche(g, 0.5, d * 0.5, 0, h / 2, -d * 0.25, lumiere('#ffffff', 0.8), 'z'), glace = couche(g, 0.5, d * 0.5, 0, h / 2, d * 0.25, miroir(), 'z');
      couronne.scale.set(w, 1, h);
      glace.scale.set(w * 0.95, 1, h * 0.95);
      return;
    }
    box(g, w, h, d * 0.5, 0, 0, -d * 0.25, lumiere('#ffffff', 0.8));
    box(g, w - 0.03, h - 0.03, d * 0.5, 0, 0.015, d * 0.25, miroir());
  };
  const porteServiettes = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.35, 0.5), n = 3;
    for (const x of cotes) {
      box(g, 0.02, 0.02, d, x * (w / 2 - 0.01), 0, 0, m, 0.006);
      tube(g, [x * (w / 2 - 0.01), 0.015, -d * 0.3], [x * (w / 2 - 0.01), h - 0.01, -d * 0.3], 0.01, m);
    }
    for (let i = 0; i < n; i++) couche(g, 0.008, w - 0.02, 0, h - 0.012 - i * h * 0.24, -d * 0.3 + i * 0.05, m);
    box(g, w * 0.5, h * 0.42, 0.03, -w * 0.14, h * 0.58, -d * 0.3, tissu('#e9e3d6'), 0.012);
    box(g, w * 0.44, h * 0.36, 0.03, w * 0.16, h * 0.4, -d * 0.3 + 0.05, tissu('#8fa9a6'), 0.012);
  };
  const chauffeEau = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, m = email(o.c1), z = d / 2 - r;
    cyl(g, r, r, h - 0.17, 0, 0.09, z, m, 40);
    for (const y of [0.09, h - 0.08]) boule(g, 2 * r, 0.16, 2 * r, 0, y, z, m);
    box(g, w * 0.4, h * 0.7, d - r, 0, h * 0.15, -d / 2 + (d - r) / 2, mat('#d5d8da', 0.5));
    for (const x of cotes) cyl(g, 0.012, 0.012, 0.08, x * 0.06, 0, z, mat(x > 0 ? '#3f6ea8' : '#b5402e', 0.5), 12);
  };
  const etagereDouche = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.35, 0.5), flacons = ['#7fa3a8', '#e7e2d6', '#c98f6a', '#55604f'];
    for (const x of cotes) tube(g, [x * (w / 2 - 0.006), 0.006, -d / 2 + 0.008], [x * (w / 2 - 0.006), h - 0.006, -d / 2 + 0.008], 0.006, m);
    for (const y of [0, h * 0.5]) {
      box(g, w, 0.008, d, 0, y, 0, m);
      box(g, w, 0.03, 0.006, 0, y, d / 2 - 0.003, m);
      for (let i = 0; i < 3; i++) cyl(g, 0.026, 0.03, h * 0.28, (i - 1) * w * 0.29, y + 0.008, 0, mat(flacons[(i + (y ? 1 : 0)) % 4], 0.4), 16);
    }
  };
  const serviettesPile = (g, o) => {
    const { w, d, h } = o, n = Math.max(3, Math.round(h / 0.07)), t = [o.c1, U.shade(o.c1, 0.12), o.c2];
    for (let i = 0; i < n; i++) box(g, w - (i % 2) * 0.01, h / n, d - (i % 3) * 0.008, 0, (i * h) / n, 0, tissu(t[i % 3]), h / n / 2.2);
  };

  const KL = ['Façades', 'Plan de travail'], AP = ['Plateau', 'Pieds'], AS = ['Assise', 'Pieds'], pose = { elev: 0.9 };
  Object.assign(FORMES, {
    angleBas: forme('angleBas', KL, angleBas, { c2: PLAN }),
    evier2: forme('evier2', KL, evier2, { c2: PLAN }),
    kbar: forme('table', KL, (g, o) => B.cabinet(g, o, { plinth: 0.1, top: 0.04, colW: 0.6, handleAt: 'top' }), { c2: CHENE }),
    cuisiniere: forme('hob', ['Façade'], cuisiniere),
    colonneFours: forme('cab', ['Façades'], colonneFours),
    frigo2: forme('cab', ['Portes'], frigo2),
    petitFrigo: forme('cab', ['Façade'], petitFrigo),
    congeCoffre: forme('table', ['Cuve'], congeCoffre),
    caveVin: forme('cab', ['—'], caveVin),
    lvaisselle: forme('cab', ['Façade'], B.laveVaisselle),
    hotteMur: forme('rect', ['Inox'], B.hotte, { elev: 1.55, wall: true, outline: true }),
    hotteInclinee: forme('rect', ['—'], hotteInclinee, { elev: 1.45, wall: true, outline: true }),
    etagereEpices: forme('wall', ['Bois'], etagereEpices, { elev: 1.35, wall: true }),
    desserte: forme('table', ['Plateaux', 'Structure'], desserte),
    tulipe: forme('round', AP, tulipe),
    tableX: forme('table', AP, tableX, { c2: NOIR }),
    tableMurale: forme('table', ['Plateau', 'Équerres'], tableMurale, { elev: 0.43, wall: true }),
    coque: forme('chair', AS, coque, { c2: CHENE }),
    chaiseHaute: forme('chair', ['Bois', 'Assise'], chaiseHaute, { c2: '#cfd8d3' }),
    bancDossier: forme('chair', AS, bancDossier),
    banquetteAngle: forme('angleBanc', ['Coussins', 'Coffre'], banquetteAngle, { c2: CHENE }),
    vaisselier: forme('cab', ['Bois'], vaisselier),
    ensembleRepas: forme('ensembleRepas', AP, ensembleRepas),
    microondes: forme('rect', ['Caisson', 'Façade'], B.microondes, Object.assign({ c2: INOX }, pose)),
    cafetiere: forme('rect', ['Corps'], cafetiere, pose),
    grillePain: forme('rect', ['Corps'], grillePain, pose),
    bouilloire: forme('round', ['Corps'], bouilloire, pose),
    robot: forme('rect', ['Corps'], robot, pose),
    corbeille: forme('round', ['Coupe'], corbeille, pose),
    poubelle: forme('rect', ['Cuve', 'Couvercle'], B.poubelle, { c2: '#1d1e20' }),
    doubleVasque: () => meubleVasque({ vasques: 2, cols: () => 2 }, doubleVasque, 'doubleVasque'),
    lavaboColonne: forme('vanity', ['Céramique'], lavaboColonne),
    laveMains: () => meubleVasque({ vasque: 'enc', cols: () => 1, mot: 'p', pose: 'socle' }, laveMains, 'vanity'),
    wcSuspendu: forme('toilet', ['Habillage'], wcSuspendu),
    bidet: forme('ilot', ['Céramique'], bidet),
    ilot: forme('ilot', ['Cuve'], ilot),
    bainAngle: forme('quart', ['Cuve'], bainAngle),
    cabineAngle: forme('quart', ['Receveur', 'Profilés'], cabineAngle, { c2: '#8b8f93' }),
    doucheItal: forme('shower', ['Receveur', 'Profilés'], B.doucheItal, { c2: '#17181a' }),
    paroi: forme('wall', ['Profilés'], paroi),
    seLinge: forme('washer', ['Carrosserie'], B.washer),
    lingeColonne: forme('washer', ['Carrosserie'], lingeColonne),
    panierLinge: forme('rect', ['Panier', 'Couvercle'], panierLinge, { c2: '#e9e3d6' }),
    miroirLed: forme('wall', ['—'], miroirLed, { elev: 1.1, wall: true }),
    porteServiettes: forme('table', ['Structure'], porteServiettes),
    chauffeEau: forme('round', ['Cuve'], chauffeEau, { elev: 1.1, wall: true }),
    etagereDouche: forme('wall', ['Structure'], etagereDouche, { elev: 1.1, wall: true }),
    serviettesPile: forme('rect', ['Serviettes', 'Serviettes'], serviettesPile, pose),
  });
  SYM.angleBanc = (ctx, f) => {
    const w = f.w / 2, d = f.d / 2;
    enL(ctx, f, 0.5);
    ln(ctx, 0.08 - w, 0.08 - d, w, 0.08 - d);
    ln(ctx, 0.08 - w, 0.08 - d, 0.08 - w, d);
  };
  SYM.doubleVasque = (ctx, f) => {
    SYM.cab(ctx, f);
    for (const s of cotes) {
      ell(ctx, s * f.w * 0.25, 0.02, Math.min(0.21, f.w * 0.16), f.d * 0.3);
      ctx.stroke();
    }
  };

  // Dimensions courantes en cm : largeur, profondeur, hauteur
  const FACADE = '#f0eee9';
  gamme('g_', 'cuisine', [
    // cuisines complètes, à composer dans le panneau du meuble : voir formes-cuisine.js
    ['Cuisine droite 300', 300, 62, 215, 'cuisine', FACADE, { int: ['--R60', 'pep80', 'p-l60', 'hqf60', 'p-t0'] }], ['Kitchenette 180', 180, 62, 215, 'cuisine', FACADE, { int: ['p-p0', 'pep60', 'hqf60'] }],
    ['Cuisine en L 300 × 220', 300, 220, 215, 'cuisine', FACADE, { forme: 'G', int: ['p-p0', 'pep80', 'p-l60', '--R60'], gau: ['p-t0', 'hqf60', 'p-p0'] }],
    ['Cuisine en U 320 × 240', 320, 240, 215, 'cuisine', FACADE, { forme: 'U', int: ['p-p0', '-ep80', 'p-p0'], gau: ['p-l60', 'p-t0', '--R60'], dro: ['p-c0', 'hqf60', 'p-p0'] }],
    ['Cuisine basse 240', 240, 62, 90, 'cuisine', FACADE, { int: ['--t0', '-ep80', '--l60', '-qf60'] }], ['Mur de colonnes 300', 300, 62, 215, 'cuisine', FACADE, { int: ['--R60', '--F60', '--C60', '--C0', '--C0'], poignees: 'sans' }],
    ["Meuble bas d'angle", 92, 92, 90, 'angleBas', FACADE], ['Évier double bac', 120, 62, 90, 'evier2', FACADE], ['Colonne garde-manger', 60, 60, 215, 'doors', FACADE, { cols: 1, plinth: 0.1 }], ['Colonne four et micro-ondes', 60, 62, 215, 'colonneFours', FACADE], ['Meuble haut 80', 80, 35, 70, 'khigh', FACADE], ['Meuble haut sur hotte', 60, 35, 36, 'khigh', FACADE, null, { elev: 1.79 }], ['Bar de cuisine', 160, 60, 108, 'kbar', FACADE],
    ['Cuisinière', 60, 60, 90, 'cuisiniere', INOX], ['Lave-vaisselle', 60, 60, 85, 'lvaisselle', INOX], ['Lave-vaisselle 45', 45, 60, 85, 'lvaisselle', '#f0f0ee'], ['Réfrigérateur américain', 91, 74, 178, 'frigo2', INOX], ['Réfrigérateur sous plan', 55, 57, 85, 'petitFrigo', '#f4f4f2'], ['Réfrigérateur rétro', 60, 68, 150, 'petitFrigo', '#9cc3b8'], ['Congélateur coffre', 95, 60, 85, 'congeCoffre', '#f4f4f2'], ['Cave à vin', 60, 58, 125, 'caveVin', '#1b1c1e'],
    ['Hotte murale', 60, 50, 85, 'hotteMur', INOX], ['Hotte inclinée noire', 60, 38, 75, 'hotteInclinee', '#26282b'], ['Micro-ondes', 50, 38, 29, 'microondes', '#1b1c1e'], ['Machine à café', 24, 38, 34, 'cafetiere', '#26282b'], ['Grille-pain', 30, 18, 20, 'grillePain', '#b9362c'], ['Bouilloire', 22, 16, 25, 'bouilloire', INOX], ['Robot pâtissier', 24, 38, 36, 'robot', '#a8c6c0'], ['Corbeille de fruits', 30, 30, 15, 'corbeille', CHENE],
    ['Étagère à épices', 40, 9, 54, 'etagereEpices', CHENE], ['Desserte à roulettes', 60, 40, 85, 'desserte', CHENE, null, { c2: NOIR }], ['Poubelle de cuisine', 38, 30, 62, 'poubelle', INOX], ['Vaisselier', 120, 45, 200, 'vaisselier', CHENE_FONCE],
    ['Grande table 8 personnes', 220, 100, 75, 'tableX', CHENE], ['Table ovale', 180, 100, 75, 'ovale', NOYER, null, { c2: NOYER }], ['Table tulipe', 110, 110, 74, 'tulipe', BLANC], ['Mange-debout', 60, 60, 108, 'tulipe', CHENE, null, { c2: NOIR }], ['Table murale rabattable', 80, 55, 32, 'tableMurale', PIN],
    ['Table et 4 chaises', 130, 155, 88, 'ensembleRepas', CHENE], ['Table et 6 chaises', 190, 160, 88, 'ensembleRepas', CHENE, { n: 3 }],
    ['Chaise coque', 47, 52, 82, 'coque', '#f2f1ed'], ['Chaise à accoudoirs', 58, 58, 82, 'coque', SAUGE, { bras: true }, { c2: NOIR }], ['Tabouret de bar à dossier', 44, 48, 100, 'tabouret', TAUPE, { assise: 0.68 }, { c2: NOIR }], ['Tabouret bas', 34, 34, 45, 'ovale', PIN], ['Chaise haute de bébé', 54, 60, 95, 'chaiseHaute', PIN], ['Banc à dossier', 140, 48, 88, 'bancDossier', CHENE], ["Banquette d'angle", 180, 140, 88, 'banquetteAngle', BEIGE],
  ]);
  gamme('g_', 'sdb', [
    // meubles composés d'avance, à régler dans le panneau du meuble : voir formes-bain.js
    ['Meuble vasque moulée 80 et miroir', 80, 46, 53, 'meubleVasque', CHENE, { vasque: 'enc', cols: () => 1, poignees: 'sans', miroir: 'lum' }, suspendu], ['Meuble 140 à deux vasques et miroirs ronds', 140, 48, 53, 'meubleVasque', SAUGE, { vasques: 2, vasque: 'ronde', cols: () => 2, metal: 'laiton', miroir: 'rond', plan: 'bois' }, suspendu],
    ['Meuble vasque 95 avec colonne', 95, 46, 53, 'meubleVasque', BLANC, { vasque: 'enc', cols: () => 1, colonne: 'd', miroir: 'arm' }, suspendu], ['Plan de toilette bois 100, vasque noire', 100, 48, 53, 'meubleVasque', CHENE, { vasque: 'rect', email: 'noir', metal: 'noir', cols: () => 2, mot: 'n', plan: 'bois', robinet: 'mur' }, suspendu],
    ['Meuble double vasque', 120, 48, 86, 'doubleVasque', CHENE], ['Lavabo sur colonne', 60, 48, 85, 'lavaboColonne', CERAMIQUE], ['Lave-mains sur meuble', 42, 24, 84, 'laveMains', GRAPHITE],
    ['WC suspendu', 45, 72, 112, 'wcSuspendu', '#eceae5'], ['WC avec lave-mains', 37, 68, 90, 'wc', CERAMIQUE, { laveMains: true }], ['Bidet', 36, 54, 40, 'bidet', CERAMIQUE],
    ['Baignoire îlot', 170, 78, 58, 'ilot', CERAMIQUE], ["Baignoire d'angle", 140, 140, 58, 'bainAngle', CERAMIQUE], ['Petite baignoire', 140, 70, 57, 'bain', CERAMIQUE],
    ["Douche à l'italienne", 140, 90, 200, 'doucheItal', '#d9d6cf'], ['Cabine de douche arrondie', 90, 90, 200, 'cabineAngle', CERAMIQUE], ['Paroi de douche', 90, 3, 200, 'paroi', '#26282b'],
    ['Sèche-linge', 60, 62, 85, 'seLinge', CERAMIQUE], ['Lave-linge et sèche-linge superposés', 60, 62, 172, 'lingeColonne', CERAMIQUE], ['Panier à linge', 42, 34, 60, 'panierLinge', '#c4a578'],
    ['Colonne de salle de bain', 38, 33, 175, 'doors', BLANC, { cols: 1, plinth: 0.06 }], ['Meuble bas de salle de bain', 40, 33, 82, 'drawers', CHENE, { rows: 3, cols: 1 }], ['Armoire de toilette à miroir', 80, 15, 65, 'toilette', BLANC, null, { elev: 1.2 }], ['Meuble dessus WC', 64, 24, 175, 'pontWC', BLANC],
    ['Miroir lumineux', 80, 4, 70, 'miroirLed', '#dfe7ea'], ['Miroir lumineux rond', 70, 4, 70, 'miroirLed', '#dfe7ea', { rond: true }], ['Sèche-serviettes', 50, 10, 120, 'seche', BLANC, null, { elev: 0.5 }], ['Porte-serviettes sur pied', 55, 28, 85, 'porteServiettes', NOIR], ['Étagère de douche', 28, 12, 45, 'etagereDouche', NOIR], ['Pile de serviettes', 34, 26, 28, 'serviettesPile', '#c9b8a2', null, { c2: '#8fa9a6' }],
    ['Tapis de bain', 80, 50, 1.5, 'rug', '#dfe3e0'], ['Tabouret de salle de bain', 38, 28, 45, 'table', CHENE], ['Chauffe-eau', 52, 54, 110, 'chauffeEau', CERAMIQUE],
  ]);
})();
