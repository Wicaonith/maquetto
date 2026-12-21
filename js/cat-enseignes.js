/* Maquetto — meubles de Conforama, BUT, Leroy Merlin et Castorama : formes simplifiées, dimensions des fiches produit */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U;
  const { gamme, FORMES, SYM, B, mat, chrome, box, cyl, legs, ln } = S3D.Catalog.atelier;
  const BLANC = '#f4f3ef', CHENE = '#cfae7c', CHENE_FONCE = '#a27b4f', NOYER = '#7a5a3c', PIN = '#dcc08f', NOIR = '#2a2b2e', GRIS = '#8d969c', FONCE = '#4b4f55', BEIGE = '#d9cdb8', GRAPHITE = '#5b5f64';

  // ---------------------------------------------------------------- formes propres à ces gammes
  // meuble sous vasque, suspendu ou à poser (p.sol), avec sa vasque et son mitigeur
  const vasque = (g, o, p) => {
    const { w, d, h } = o;
    B.cabinet(g, { w, d, h: h - 0.02, c1: o.c1, c2: o.c2 }, { plinth: p && p.sol ? 0.08 : 0, rows: 2, cols: w > 1.1 ? 2 : 1 });
    box(g, w, 0.02, d, 0, h - 0.02, 0, mat('#f3f1ec', 0.25));
    const v = cyl(g, 0.5, 0.42, 0.12, 0, h, 0.02, mat('#f7f6f3', 0.15), 36);
    v.scale.set(Math.min(0.5, w * 0.6), 1, d * 0.68);
    cyl(g, 0.012, 0.014, 0.22, 0, h, -d / 2 + 0.045, chrome(), 12);
    box(g, 0.02, 0.016, 0.11, 0, h + 0.2, -d / 2 + 0.09, chrome(), 0.006);
  };
  // dressing sans portes : un module par mètre environ, une moitié en penderie, l'autre en tablettes
  const dressing = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.7), e = 0.018, n = Math.max(1, Math.round(w / 0.7)), l = (w - e) / n;
    for (let i = 0; i <= n; i++) box(g, e, h, d, -w / 2 + e / 2 + i * l, 0, 0, m);
    box(g, w, h, 0.006, 0, 0, -d / 2 + 0.003, m);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + e / 2 + (i + 0.5) * l, tablettes = i % 2 ? [0.06, 0.24, 0.42, 0.6, 0.78] : [0.06, 0.84];
      for (const y of [...tablettes.map((k) => k * h), h - e]) box(g, l - e, e, d - 0.01, x, y, 0, m);
      if (i % 2) continue;
      const tringle = cyl(g, 0.012, 0.012, l - e, 0, 0, 0, chrome(), 14);
      tringle.rotation.z = Math.PI / 2;
      tringle.position.set(x, h * 0.79, 0);
      const k = Math.max(3, Math.floor((l - 0.1) / 0.07)), teintes = ['#5c6b7a', '#b7a58c', '#8a4b45', '#e7e3da', '#3f4d44'];
      for (let j = 0; j < k; j++) box(g, 0.035, h * 0.4, Math.min(0.42, d * 0.8), x - l / 2 + 0.07 + ((j + 0.5) * (l - 0.14)) / k, h * 0.37, 0, mat(teintes[(i + j) % 5], 0.95), 0.012);
    }
  };
  // canapé panoramique : un dossier et deux méridiennes
  const sofaU = (g, o) => {
    const { w, d, h } = o, k = h / 0.8, pied = 0.07 * k, base = 0.2 * k, coussin = 0.14 * k, dos = 0.2, lm = Math.min(0.95, w * 0.3), p = Math.min(0.95, d * 0.6), y = pied + base;
    const tissu = mat(o.c1, 0.95), clair = mat(U.shade(o.c1, 0.07), 0.95), n = Math.max(1, Math.round((w - 2 * lm) / 0.75)), l = (w - 2 * lm) / n;
    box(g, w, base, p, 0, pied, -d / 2 + p / 2, tissu, 0.03);
    box(g, w, h - pied - 0.04, dos, 0, pied, -d / 2 + dos / 2, tissu, 0.04);
    const place = (x, larg, prof) => {
      box(g, larg - 0.012, coussin, prof - dos - 0.01, x, y, -d / 2 + dos + (prof - dos) / 2, clair, 0.04);
      box(g, larg - 0.03, Math.max(0.05, h - y - coussin - 0.02), 0.14, x, y + coussin, -d / 2 + dos + 0.06, clair, 0.05);
    };
    for (const s of [-1, 1]) {
      box(g, lm, base, d - p + 0.04, s * (w / 2 - lm / 2), pied, d / 2 - (d - p + 0.04) / 2, tissu, 0.03);
      place(s * (w / 2 - lm / 2), lm, d);
    }
    for (let i = 0; i < n; i++) place(-w / 2 + lm + (i + 0.5) * l, l, p);
    legs(g, w, d, pied, mat(o.c2, 0.5), 0.07);
  };
  SYM.sofaU = (ctx, f) => {
    const w = f.w / 2, d = f.d / 2, lm = Math.min(0.95, f.w * 0.3), p = Math.min(0.95, f.d * 0.6);
    ctx.beginPath();
    [[-w, -d], [w, -d], [w, d], [w - lm, d], [w - lm, p - d], [lm - w, p - d], [lm - w, d], [-w, d]].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ln(ctx, -w, -d + 0.2, w, -d + 0.2);
    for (const s of [-1, 1]) ln(ctx, s * (w - lm), -d + 0.2, s * (w - lm), p - d);
  };
  Object.assign(FORMES, {
    vasque: (p) => ({ sym: 'vanity', labels: ['Façades'], build: (g, o) => vasque(g, o, p) }),
    dressing: () => ({ sym: 'cab', labels: ['Structure'], build: dressing }),
    cases: (p) => ({ sym: 'cab', labels: ['Structure'], build: (g, o) => B.kallax(g, o, p) }),
    sofaU: () => ({ sym: 'sofaU', labels: ['Tissu', 'Pieds'], c2: '#3b2f27', build: sofaU }),
  });

  // Dimensions relevées sur les fiches des sites en décembre 2026, à travers un moteur de recherche. Les sites de Conforama et de BUT vendent aussi
  // les meubles d'autres marchands : ces modèles changent souvent. À vérifier avant d'acheter. Écriture des lignes : voir catalog.js.
  const coulissantes = { cols: 2, handle: false }, suspendu = { elev: 0.27, wall: true };
  gamme('cf_', 'conforama', [
    ["IDA canapé d'angle convertible", 219, 147, 84, 'sofaL', GRIS], ["INDIAN canapé d'angle convertible", 289, 188, 88, 'sofaL', '#4a6076'], ["Canapé d'angle convertible 4 places 280", 280, 137, 84, 'sofaL', GRIS], ['Canapé panoramique convertible 313', 313, 213, 90, 'sofaU', GRIS],
    ['NATURALE buffet 140', 140, 39.6, 80.5, 'doors', CHENE, { cols: 3 }], ['NATURALE meuble TV 140', 140, 39.6, 40.5, 'tv', CHENE], ['NATURALE meuble TV 120', 120, 39.6, 40.5, 'tv', CHENE],
    ['NATURALE table extensible 140', 140, 90, 76, 'table', CHENE, null, { c2: NOIR }], ['NATURALE table extensible ouverte 200', 200, 90, 76, 'table', CHENE, null, { c2: NOIR }],
    ['LEYTN buffet 140', 140, 41, 78.5, 'doors', NOYER, { cols: 3 }], ['LEYTN meuble TV 170', 170, 40, 50.5, 'tv', NOYER], ['LEYTN table basse 100 × 60', 100, 60, 45, 'table', NOYER, null, { c2: NOIR }], ['DETROIT meuble TV 113', 113, 40, 55, 'tv', CHENE_FONCE],
    ['DIVA armoire portes coulissantes 160', 160, 64, 200, 'doors', BEIGE, coulissantes], ['Armoire portes coulissantes 199', 199, 60, 200, 'doors', BLANC, coulissantes], ['VERONA armoire 4 portes 181', 181, 59, 237, 'doors', BLANC, { cols: 4 }], ['VERTIGO armoire 4 portes 228', 228, 59, 215, 'doors', GRAPHITE, { cols: 4 }],
    ['Lit coffre gris 160 × 200', 165, 217, 113, 'bed', GRIS], ['Lit coffre bois 160 × 200', 166.4, 211.3, 113, 'bed', CHENE],
    ['VIGO commode 4 tiroirs 80', 80, 40, 76, 'drawers', BLANC, { rows: 4, cols: 1 }], ['FLAM commode 2 tiroirs 80', 80, 40, 80, 'drawers', PIN, { rows: 2, cols: 1 }], ['FLAM commode 4 tiroirs 110', 110, 40, 80, 'drawers', PIN, { rows: 2, cols: 2 }], ['OTTA commode 6 tiroirs 111', 111, 43, 73.5, 'drawers', PIN, { rows: 3, cols: 2 }],
    ['Commode noyer 3 tiroirs 80', 80, 39, 78, 'drawers', NOYER, { rows: 3, cols: 1, legs: 0.12 }], ['Commode pin noir 3 tiroirs 75', 75, 35, 70, 'drawers', NOIR, { rows: 3, cols: 1 }], ['Commode blanche 6 tiroirs 119', 119.4, 40, 75, 'drawers', BLANC, { rows: 3, cols: 2 }], ['Commode 6 tiroirs 130', 130, 40, 74, 'drawers', CHENE_FONCE, { rows: 3, cols: 2 }],
  ]);
  gamme('bt_', 'but', [
    ["LOUNGITUDE canapé d'angle convertible 241", 241, 148, 71, 'sofaL', FONCE], ["Canapé d'angle convertible 4 places 244", 244, 138, 86, 'sofaL', '#5f7a66'], ['Canapé 3 places compact 170', 170, 62.5, 63, 'sofa', NOIR], ['Canapé 2 places compact 120', 120, 62.5, 63, 'sofa', NOIR, { n: 2 }], ['Fauteuil compact 70', 70, 62.5, 63, 'sofa', NOIR, { n: 1 }],
    ['EKKO armoire portes coulissantes 140', 140, 41.5, 200, 'doors', CHENE, coulissantes], ['HEVA armoire portes coulissantes 140', 140.1, 64, 203, 'doors', CHENE, coulissantes], ['NIKITO armoire portes coulissantes 217', 217, 62, 215, 'doors', BLANC, coulissantes], ['PEGANE armoire portes coulissantes 225', 225, 65, 210, 'doors', GRAPHITE, coulissantes],
    ['PEGANE lit 140 × 190', 149, 200, 80, 'bed', BLANC], ['PEGANE commode 130', 130, 41, 83, 'drawers', BLANC, { rows: 3, cols: 2 }], ['NIKITO commode 3 tiroirs 120', 120, 46, 74, 'drawers', BLANC, { rows: 3, cols: 1 }],
    ['MODFU buffet 160', 160, 40, 90, 'doors', CHENE_FONCE, { cols: 4 }], ['Buffet de cuisine 150', 150, 45, 74, 'doors', BLANC, coulissantes], ['PEGANE meuble TV 140', 140, 40, 50.5, 'tv', CHENE_FONCE], ['Meuble TV sesham massif 118', 118, 30, 40, 'tv', '#8a5a33'], ['Meuble TV chêne et blanc 120', 120, 40, 34, 'tv', CHENE],
    ['Meuble TV bois massif 115', 115, 30, 42, 'tv', PIN], ['DUO meuble TV suspendu 160', 160, 34.6, 30, 'tv', CHENE, { plinth: 0 }, suspendu],
    ['COLUMBUS table extensible 160', 160, 90, 75, 'table', CHENE, null, { c2: NOIR }], ['COLUMBUS table extensible ouverte 200', 200, 90, 75, 'table', CHENE, null, { c2: NOIR }], ['Table à manger 180 × 80', 180, 80, 75, 'table', CHENE], ['Chaise rembourrée à accoudoirs', 62.5, 60, 85, 'sofa', BEIGE, { n: 1 }],
  ]);
  const caisson = (l) => ({ plinth: 0, cols: l > 60 ? 2 : 1, handleAt: 'top' }), pose = { sol: true }, mural = (h) => ({ elev: U.r3(0.85 - h / 100), wall: true });
  gamme('lm_', 'leroymerlin', [
    ...[45, 60, 80, 90].map((l) => ['DELINIA ID meuble bas ' + l + ' (sans plan de travail)', l, 58, 76.8, 'doors', l === 60 ? BLANC : '#a5a9ac', caisson(l)]),
    ['SENSEA REMIX meuble vasque 60', 60, 46, 73, 'vasque', CHENE, null, mural(73)], ['SENSEA REMIX meuble vasque 75', 75, 46, 58, 'vasque', BLANC, null, mural(58)], ['SENSEA REMIX meuble vasque 90', 90, 46, 73, 'vasque', BLANC, null, mural(73)],
    ['SENSEA NEO LINE meuble vasque 90', 90, 48, 64, 'vasque', '#9b9d9d', null, mural(64)], ['SENSEA NEO LINE meuble vasque 105', 105, 48, 65, 'vasque', '#8fa08a', null, mural(65)],
    ["SPACEO Evo'M dressing 140", 140, 54, 204.8, 'dressing', BLANC], ["SPACEO Evo'M dressing 220", 220, 54, 230.4, 'dressing', CHENE], ['SPACEO Home dressing 120', 120, 60, 240, 'dressing', BLANC], ['SPACEO Home dressing 200', 200, 60, 200, 'dressing', BLANC],
    ['SPACEO Kub 1 case', 36, 31.7, 36.1, 'cases', CHENE, { cols: 1, rows: 1 }], ['SPACEO Kub 2 cases', 36, 31.7, 70.5, 'cases', BLANC, { cols: 1, rows: 2 }], ['SPACEO Kub 4 cases', 36, 31.7, 139.3, 'cases', BLANC, { cols: 1, rows: 4 }], ['SPACEO Kub 6 cases', 104.8, 31.7, 70.4, 'cases', BLANC, { cols: 3, rows: 2 }], ['SPACEO Kub 12 cases', 139.2, 31.7, 104.9, 'cases', BLANC, { cols: 4, rows: 3 }],
    ['SPACEO étagère métal 5 tablettes 100', 100, 50, 196, 'open', FONCE], ['SPACEO étagère murale 60', 60, 23.5, 2.5, 'wshelf', BLANC], ['SPACEO étagère murale 90', 90, 23.5, 2.5, 'wshelf', BLANC],
  ]);
  gamme('ca_', 'castorama', [
    ...[[37.5, 20, 37.5], [50, 58, 75], [75, 35, 187.5], [100, 45, 187.5], [50, 45, 225], [50, 58, 225], [100, 45, 225], [100, 58, 225]].map(([l, p, h]) => ['GoodHome ATOMIA caisson ' + l + ' × ' + p + ' × ' + h, l, p, h, 'open', BLANC]),
    ...[60, 80, 120].map((l) => ['GoodHome IMANDRA meuble vasque à poser ' + l, l, 45, 82, 'vasque', l === 120 ? NOIR : BLANC, pose]),
    ...[80, 100, 120].map((l) => ['GoodHome IMANDRA meuble vasque suspendu ' + l, l, 45, 60, 'vasque', l === 100 ? NOIR : BLANC, null, mural(60)]),
    ...[15, 30, 40, 50, 60, 80, 100].map((l) => ['GoodHome CARAWAY meuble bas ' + l + ' (sans plan de travail)', l, 57, 72, 'doors', BLANC, caisson(l)]), ['GoodHome CARAWAY meuble bas demi-hauteur 60', 60, 57, 51, 'doors', BLANC, caisson(60)],
    ['GoodHome RAND étagère de garage 97', 97, 40, 180, 'open', NOIR], ['GoodHome RYLE étagère de garage 90', 90, 40, 180, 'open', FONCE], ['EXA étagère de garage 120', 120, 45, 180, 'open', GRIS],
  ]);
})();
