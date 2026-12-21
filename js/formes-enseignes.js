/* Maquetto — formes simplifiées communes aux gammes des enseignes (cat-enseignes.js, cat-bricolage.js) */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, T = window.THREE;
  const { FORMES, SYM, B, mat, chrome, box, cyl, tube, legs, body, ln, canape, meubleVasque, lit, bureauRegle } = S3D.Catalog.atelier;
  const LITERIE = '#e9e6df', noir = () => mat('#141517', 0.2, 0.3), miroir = () => mat('#dfe7ea', 0.05, 0.9);

  // ---------------------------------------------------------------- salle de bain et chauffage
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
  // armoire de toilette : un corps peu profond et des portes en miroir
  const toilette = (g, o) => {
    const { w, d, h } = o, n = Math.max(1, Math.round(w / 0.45)), l = w / n;
    box(g, w, h, d - 0.012, 0, 0, -0.006, mat(o.c1, 0.6));
    for (let i = 0; i < n; i++) box(g, l - 0.004, h - 0.004, 0.012, -w / 2 + (i + 0.5) * l, 0.002, d / 2 - 0.006, miroir());
  };
  // WC à poser, avec un lave-mains sur le réservoir si p.laveMains
  const wc = (g, o, p) => {
    const { w, d, h } = o, bac = p && p.laveMains ? 0.09 : 0;
    B.toilet(g, { w, d, h: h - bac, c1: o.c1 });
    if (!bac) return;
    box(g, w, bac - 0.012, 0.24, 0, h - bac + 0.012, -d / 2 + 0.12, mat(o.c1, 0.15), 0.02);
    box(g, w - 0.08, 0.004, 0.14, 0, h - 0.002, -d / 2 + 0.14, mat('#cfd3d4', 0.2));
    cyl(g, 0.01, 0.012, 0.12, 0, h, -d / 2 + 0.04, chrome(), 12);
    box(g, 0.018, 0.014, 0.08, 0, h + 0.11, -d / 2 + 0.07, chrome(), 0.005);
  };
  // meuble qui enjambe les WC : deux montants, deux portes en haut, une tablette dessous
  const pontWC = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.6), e = 0.018, bas = h * 0.62, s = new T.Group();
    for (const x of [-1, 1]) box(g, e, bas, d, x * (w / 2 - e / 2), 0, 0, m);
    box(g, w - 2 * e, e, d - 0.01, 0, h * 0.5, 0, m);
    B.cabinet(s, { w, d, h: h - bas, c1: o.c1, c2: o.c2 }, { cols: 2, handleAt: 'bottom' });
    s.position.y = bas;
    g.add(s);
  };
  // radiateur électrique : une façade à rainures verticales, écartée du mur
  const radiateur = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.4), n = Math.max(3, Math.round(w / 0.09)), l = w / n;
    box(g, w - 0.03, h - 0.03, d - 0.02, 0, 0.015, -0.01, mat(U.shade(o.c1, -0.12), 0.5));
    for (let i = 0; i < n; i++) box(g, l - 0.006, h, 0.024, -w / 2 + (i + 0.5) * l, 0, d / 2 - 0.012, m, 0.008);
    box(g, 0.06, 0.004, 0.03, w / 2 - 0.07, h - 0.002, 0, noir());
  };
  // sèche-serviettes électrique : barres en façade par groupes, fixations au mur et boîtier en bas
  const seche = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.35), z = d / 2 - 0.016, bas = Math.min(0.14, h * 0.2), n = Math.max(4, Math.round((h - bas) / 0.055));
    for (const x of [-1, 1]) {
      box(g, 0.032, h, 0.032, x * (w / 2 - 0.016), 0, z, m, 0.01);
      for (const y of [h * 0.2, h * 0.85]) box(g, 0.024, 0.024, d - 0.02, x * (w / 2 - 0.016), y, -0.01, m);
    }
    for (let i = 0; i < n; i++) if (i % 7 !== 6) box(g, w - 0.05, 0.026, 0.02, 0, bas + (i * (h - bas - 0.03)) / (n - 1), z, m, 0.008);
    box(g, w - 0.05, bas * 0.7, Math.min(0.06, d * 0.6), 0, 0, d / 2 - Math.min(0.06, d * 0.6) / 2, m, 0.01);
  };

  // ---------------------------------------------------------------- séjour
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
  // tabouret de bar à dossier : assise à p.assise mètres, quatre pieds et un repose-pieds
  const tabouret = (g, o, p) => {
    const { w, d, h } = o, s = Math.min(h - 0.08, (p && p.assise) || h * 0.78), m1 = mat(o.c1, 0.8), m2 = mat(o.c2, 0.5), r = 0.014;
    box(g, w, 0.07, d - 0.02, 0, s - 0.07, 0.01, m1, 0.03);
    box(g, w - 0.03, h - s + 0.05, 0.045, 0, s - 0.05, -d / 2 + 0.023, m1, 0.02);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube(g, [sx * w * 0.32, s - 0.06, sz * d * 0.32], [sx * (w / 2 - r), r / 2, sz * (d / 2 - r)], r, m2);
    const y = s * 0.33, a = w * 0.44, b = d * 0.44;
    for (const sz of [-1, 1]) tube(g, [-a, y, sz * b], [a, y, sz * b], r * 0.7, m2);
    for (const sx of [-1, 1]) tube(g, [sx * a, y, -b], [sx * a, y, b], r * 0.7, m2);
  };
  // vitrine : n blocs de deux portes, pleines en bas et vitrées en haut
  const vitrine = (g, o, p) => {
    const n = (p && p.n) || 1, l = o.w / n;
    for (let i = 0; i < n; i++) {
      const s = new T.Group();
      B.billyVitre(s, Object.assign({}, o, { w: l }));
      s.position.x = -o.w / 2 + (i + 0.5) * l;
      g.add(s);
    }
  };

  // ---------------------------------------------------------------- chambre
  // lit en hauteur : superposé (p.n = 2) ou mezzanine, avec barrières et échelle ; p.large : le lit du bas est plus large que celui du haut
  const litHaut = (g, o, p) => {
    const { w, d, h } = o, q = p || {}, t = 0.05, m = mat(o.c1, 0.6), blanc = mat('#f6f5f1', 0.95), couette = mat(o.c2, 0.98);
    const lh = q.large ? Math.min(w, 0.98) : w, xh = (lh - w) / 2, haut = Math.max(0.3, h - 0.46);
    const poteaux = (x, l, y) => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, t, y, t, x + sx * (l / 2 - t / 2), 0, sz * (d / 2 - t / 2), m);
    };
    const couchage = (x, l, y) => {
      for (const sx of [-1, 1]) box(g, 0.025, 0.14, d - 2 * t, x + sx * (l / 2 - 0.02), y, 0, m);
      for (const sz of [-1, 1]) box(g, l - 2 * t, 0.14, 0.025, x, y, sz * (d / 2 - 0.02), m);
      box(g, l - 0.06, 0.02, d - 0.06, x, y + 0.03, 0, m);
      box(g, l - 0.08, 0.14, d - 0.08, x, y + 0.05, 0, blanc, 0.04);
      box(g, l - 0.07, 0.05, d * 0.6, x, y + 0.165, d * 0.17, couette, 0.02);
      const n = l > 1.2 ? 2 : 1, lo = (l - 0.12) / n;
      for (let i = 0; i < n; i++) box(g, lo - 0.08, 0.09, 0.34, x - (l - 0.12) / 2 + (i + 0.5) * lo, y + 0.18, -d / 2 + 0.25, blanc, 0.04);
    };
    poteaux(xh, lh, h);
    couchage(xh, lh, haut);
    for (const y of [h - 0.09, h - 0.21]) {
      for (const sz of [-1, 1]) box(g, lh - 2 * t, 0.07, 0.022, xh, y, sz * (d / 2 - 0.025), m);
      box(g, 0.022, 0.07, d - 2 * t, xh - lh / 2 + 0.025, y, 0, m);
      box(g, 0.022, 0.07, d - 2 * t - 0.42, xh + lh / 2 - 0.025, y, -0.21, m); // passage de l'échelle, côté pieds
    }
    if (q.n === 2) {
      if (q.large) poteaux(0, w, 0.42);
      couchage(0, w, 0.2);
    }
    const xe = xh + lh / 2 - 0.013, z1 = d / 2 - t - 0.02, z0 = z1 - 0.38, k = Math.max(2, Math.round(haut / 0.26));
    for (const z of [z0, z1]) box(g, 0.026, h - 0.02, 0.04, xe, 0, z, m);
    for (let i = 1; i <= k; i++) box(g, 0.026, 0.03, 0.38, xe, (i * haut) / (k + 0.4), (z0 + z1) / 2, m);
  };
  SYM.litHaut = (ctx, f) => {
    SYM.bed(ctx, f);
    const x = f.w / 2, z = f.d / 2 - 0.07;
    for (let i = 0; i < 4; i++) ln(ctx, x - 0.16, z - i * 0.12, x, z - i * 0.12);
    ln(ctx, x - 0.16, z, x - 0.16, z - 0.36);
  };
  // lit dont la tête, plus large, porte un chevet de chaque côté
  const cote = (w) => Math.min(0.5, w * 0.19);
  const litChevets = (g, o) => {
    const { w, d, h } = o, l = cote(w), m = mat(o.c1, 0.6), tete = 0.09, s = new T.Group();
    box(g, w, h, tete, 0, 0, -d / 2 + tete / 2, m, 0.012);
    B.bed(s, { w: w - 2 * l, d: d - tete, h: Math.min(h - 0.05, 0.62), c1: o.c2, c2: o.c1 });
    s.position.z = tete / 2;
    g.add(s);
    for (const x of [-1, 1]) {
      const c = new T.Group();
      B.cabinet(c, { w: l - 0.02, d: 0.4, h: 0.45, c1: o.c1, c2: o.c1 }, { rows: 2, cols: 1 });
      c.position.set(x * (w / 2 - l / 2), 0, -d / 2 + tete + 0.2);
      g.add(c);
    }
  };
  SYM.litChevets = (ctx, f) => {
    const l = cote(f.w);
    ctx.strokeRect(-f.w / 2, -f.d / 2, f.w, 0.09);
    SYM.bed(ctx, { w: f.w - 2 * l, d: f.d });
    for (const x of [-1, 1]) ctx.strokeRect(x * (f.w / 2 - l / 2) - l / 2, -f.d / 2 + 0.09, l, 0.4);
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

  // ---------------------------------------------------------------- bureau, entrée
  // bureau droit : p.plats tiroirs sous le plateau et quatre pieds, ou un caisson de p.tiroirs tiroirs à droite (des deux côtés si p.deux)
  const bureau = (g, o, p) => {
    const { w, d, h } = o, q = p || {}, t = 0.028, y = h - t, m1 = mat(o.c1, 0.55), m2 = mat(o.c2, 0.55), facade = mat(U.shade(o.c1, -0.04), 0.55);
    box(g, w, t, d, 0, y, 0, m1, 0.006);
    if (q.plats) {
      const l = (w - 0.06) / q.plats, b = 0.11;
      box(g, w - 0.06, b, d - 0.05, 0, y - b, -0.01, m1);
      for (let i = 0; i < q.plats; i++) {
        const x = -w / 2 + 0.03 + (i + 0.5) * l;
        box(g, l - 0.01, b - 0.01, 0.016, x, y - b + 0.005, d / 2 - 0.03, facade);
        box(g, 0.1, 0.01, 0.018, x, y - b / 2, d / 2 - 0.016, chrome());
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.045, y, 0.045, sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.045), m2);
      return;
    }
    const l = Math.min(0.42, w * 0.32), n = q.tiroirs || 3, pf = (y - 0.06) / n;
    for (const s of q.deux ? [-1, 1] : [1]) {
      const x = s * (w / 2 - l / 2 - 0.01);
      box(g, l, y, d - 0.05, x, 0, -0.01, m2);
      for (let i = 0; i < n; i++) {
        box(g, l - 0.012, pf - 0.008, 0.016, x, 0.055 + i * pf, d / 2 - 0.03, facade);
        box(g, 0.1, 0.01, 0.018, x, 0.055 + (i + 0.72) * pf, d / 2 - 0.016, chrome());
      }
    }
    if (!q.deux) box(g, 0.025, y, d - 0.05, -w / 2 + 0.023, 0, -0.01, m2);
    box(g, w - 0.04, h * 0.35, 0.016, 0, y - h * 0.35, -d / 2 + 0.05, m2);
  };
  // bureau d'angle : un plateau contre le mur du fond, un retour à gauche, des tablettes au bout du retour si p.tablettes
  const retour = (f) => [Math.min(0.55, f.w * 0.45), Math.min(0.55, f.d * 0.6)];
  const bureauAngle = (g, o, p) => {
    const { w, d, h } = o, t = 0.025, y = h - t, m1 = mat(o.c1, 0.55), m2 = mat(o.c2, 0.45, 0.4), [lr, pr] = retour(o), c = 0.035;
    box(g, w, t, pr, 0, y, -d / 2 + pr / 2, m1);
    box(g, lr, t, d - pr, -w / 2 + lr / 2, y, d / 2 - (d - pr) / 2, m1);
    const pieds = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, -d / 2 + pr], [-w / 2, d / 2], [-w / 2 + lr, d / 2], [-w / 2 + lr, -d / 2 + pr]];
    for (const [x, z] of pieds) box(g, c, y, c, x + (x > -w / 2 && x < w / 2 ? -c / 2 : x < 0 ? c / 2 : -c / 2), 0, z + (z > 0 && z === d / 2 ? -c / 2 : z === -d / 2 ? c / 2 : -c / 2), m2);
    box(g, w - 2 * c, 0.03, 0.02, 0, 0.12, -d / 2 + c / 2, m2);
    if (p && p.tablettes) for (const k of [0.2, 0.55]) box(g, lr - 0.01, 0.018, Math.min(0.3, d - pr), -w / 2 + lr / 2, h * k, d / 2 - Math.min(0.3, d - pr) / 2, m1);
  };
  SYM.bureauAngle = (ctx, f) => {
    const w = f.w / 2, d = f.d / 2, [lr, pr] = retour(f);
    ctx.beginPath();
    [[-w, -d], [w, -d], [w, pr - d], [lr - w, pr - d], [lr - w, d], [-w, d]].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  // vestiaire d'entrée : banc à chaussures (portes si p.portes, étagères sinon), panneau à patères ou miroir, casier en haut
  const vestiaire = (g, o, p) => {
    const { w, d, h } = o, q = p || {}, m = mat(o.c1, 0.65), e = 0.018, banc = Math.min(0.48, h * 0.27), haut = Math.min(0.32, h * 0.18), metal = mat('#26282b', 0.45, 0.5);
    box(g, w, h, e, 0, 0, -d / 2 + e / 2, mat(o.c2, 0.7));
    if (q.portes) B.cabinet(g, { w, d, h: banc, c1: o.c1, c2: o.c1 }, { plinth: 0.05, colW: 0.45, handleAt: 'top' });
    else {
      for (const x of [-1, 1]) box(g, e, banc, d, x * (w / 2 - e / 2), 0, 0, m);
      for (const y of [0.05, banc / 2, banc - e]) box(g, w - 2 * e, e, d - 0.01, 0, y, 0, m);
    }
    for (const x of [-1, 1]) box(g, e, haut, d, x * (w / 2 - e / 2), h - haut, 0, m);
    for (const y of [h - haut, h - e]) box(g, w, e, d, 0, y, 0, m);
    if (q.miroir) box(g, w * 0.38, h - haut - banc - 0.16, 0.008, -w * 0.27, banc + 0.08, -d / 2 + e + 0.004, miroir());
    const x0 = q.miroir ? 0 : -w / 2 + 0.06, n = Math.max(2, Math.round((w / 2 - x0) / 0.18));
    for (let i = 0; i < n; i++) box(g, 0.02, 0.06, 0.07, x0 + ((i + 0.5) * (w / 2 - 0.04 - x0)) / n, h - haut - 0.16, -d / 2 + e + 0.035, metal, 0.006);
  };

  // ---------------------------------------------------------------- cuisine
  // colonne ou meuble bas à électroménager : four, et micro-ondes si la hauteur le permet
  const four = (g, o) => {
    const { w, d, h } = o, z = d / 2 - 0.009, facade = mat(U.shade(o.c1, -0.035), 0.62), colonne = h > 1.2;
    box(g, w, h, d - 0.018, 0, 0, -0.009, mat(o.c1, 0.7));
    const appareil = (y, ha) => {
      box(g, w - 0.02, ha, 0.018, 0, y, z, noir());
      box(g, w - 0.02, 0.09, 0.02, 0, y + ha - 0.09, z, mat('#b9bec3', 0.32, 0.8));
      box(g, w * 0.7, 0.016, 0.024, 0, y + ha - 0.13, d / 2 + 0.008, chrome(), 0.006);
    };
    const porte = (y, ha) => {
      box(g, w - 0.006, ha - 0.006, 0.018, 0, y + 0.003, z, facade);
      box(g, 0.16, 0.012, 0.022, 0, y + ha - 0.05, d / 2 + 0.008, chrome());
    };
    if (!colonne) {
      porte(0, h - 0.6);
      appareil(h - 0.6, 0.594);
      return;
    }
    porte(0, h * 0.34);
    appareil(h * 0.34, 0.595);
    appareil(h * 0.34 + 0.61, 0.38);
    porte(h * 0.34 + 1, h * 0.66 - 1);
  };

  // ---------------------------------------------------------------- jardin et atelier
  // bain de soleil : cadre à lattes et dossier relevé jusqu'à la hauteur annoncée (à plat s'il est bas) ; p.n places côte à côte
  const transat = (g, o, p) => {
    const { w, d, h } = o, n = (p && p.n) || 1, l = w / n, cadre = mat(o.c2, 0.45, 0.3), toile = mat(o.c1, 0.9), monte = Math.max(0, h - 0.38), y = monte > 0.1 ? 0.32 : h - 0.03, dos = Math.max(0.74, monte + 0.02), zc = -d / 2 + dos;
    for (const x of [-1, 1]) box(g, 0.035, 0.05, d, x * (w / 2 - 0.0175), y - 0.05, 0, cadre, 0.01);
    for (const z of [-1, 1]) box(g, w, 0.05, 0.035, 0, y - 0.05, z * (d / 2 - 0.0175), cadre, 0.01);
    for (const x of [-1, 1]) for (const z of [-0.36, 0.36]) box(g, 0.035, y - 0.04, 0.05, x * (w / 2 - 0.0175), 0, z * d, cadre);
    const a = monte > 0.1 ? Math.asin(Math.min(0.98, monte / dos)) : 0;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * l;
      box(g, l - 0.06, 0.03, d / 2 - zc - 0.02, x, y, (zc + d / 2) / 2, toile, 0.01);
      const s = box(g, l - 0.06, 0.03, dos, 0, 0, 0, toile, 0.01);
      s.position.set(x, y + 0.015 + (Math.sin(a) * dos) / 2, zc - (Math.cos(a) * dos) / 2);
      s.rotation.x = a;
    }
  };
  SYM.transat = (ctx, f) => {
    body(ctx, f, 0.03);
    ln(ctx, -f.w / 2, -f.d / 2 + 0.74, f.w / 2, -f.d / 2 + 0.74);
    for (let y = -f.d / 2 + 0.9; y < f.d / 2 - 0.05; y += 0.16) ln(ctx, -f.w / 2 + 0.06, y, f.w / 2 - 0.06, y);
  };
  // établi : plateau de bois, tiroirs dessous (deux armoires si p.armoires), panneau perforé et tablette au-dessus
  const etabli = (g, o, p) => {
    const { w, d, h } = o, y = Math.min(0.9, h), metal = mat(o.c1, 0.5, 0.3), dessus = 0.036, sous = y - dessus;
    box(g, w, dessus, d, 0, sous, 0, mat(o.c2, 0.6));
    if (p && p.armoires) {
      for (const x of [-1, 1]) {
        const s = new T.Group();
        B.cabinet(s, { w: w * 0.34, d: d - 0.04, h: sous, c1: o.c1, c2: o.c1 }, x < 0 ? { cols: 1, handleAt: 'mid' } : { rows: 3, cols: 1 });
        s.position.x = x * w * 0.325;
        g.add(s);
      }
    } else {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.045, sous, 0.045, sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.03), metal);
      box(g, w - 0.06, 0.02, d - 0.08, 0, 0.16, 0, metal);
      box(g, w - 0.1, 0.12, d - 0.06, 0, sous - 0.12, 0, metal);
      box(g, 0.14, 0.012, 0.02, 0, sous - 0.05, d / 2 - 0.022, chrome());
    }
    if (h - y < 0.2) return;
    box(g, w, h - y, 0.02, 0, y, -d / 2 + 0.01, metal);
    box(g, w, 0.02, 0.16, 0, h - 0.03, -d / 2 + 0.09, metal);
    const outils = ['#c2452f', '#e0a53a', '#2f3338', '#3f6f8f', '#8a5a33'], n = Math.max(3, Math.round(w / 0.16));
    for (let i = 0; i < n; i++) {
      const ho = 0.14 + ((i * 5) % 4) * 0.035;
      box(g, 0.03, ho, 0.02, -w / 2 + ((i + 0.5) * w) / n, y + (h - y) * 0.68 - ho, -d / 2 + 0.032, mat(outils[i % 5], 0.6), 0.006);
    }
  };

  Object.assign(FORMES, {
    vasque: (p) => meubleVasque({ cols: (l) => (l > 1.1 ? 2 : 1), pose: p && p.sol ? 'socle' : 'mur', labels: ['Façades'] }, (g, o) => vasque(g, o, p), 'vanity'),
    toilette: () => ({ sym: 'wall', labels: ['Corps'], elev: 1.15, wall: true, build: toilette }),
    wc: (p) => ({ sym: 'toilet', build: (g, o) => wc(g, o, p) }),
    pontWC: () => ({ sym: 'cab', labels: ['Corps'], build: pontWC }),
    bain: () => ({ sym: 'bath', build: B.bathtub }),
    douche: () => ({ sym: 'shower', labels: ['Receveur'], build: B.shower }),
    radiateur: () => ({ sym: 'wall', elev: 0.15, wall: true, build: radiateur }),
    seche: () => ({ sym: 'wall', elev: 0.45, wall: true, build: seche }),
    sofaU: () => canape({ gauche: 'mer', droite: 'mer' }, sofaU, 'sofaU'),
    tabouret: (p) => ({ sym: 'chair', labels: ['Assise', 'Pieds'], c2: '#26282b', build: (g, o) => tabouret(g, o, p) }),
    vitrine: (p) => ({ sym: 'cab', labels: ['Structure'], build: (g, o) => vitrine(g, o, p) }),
    litHaut: (p) => ({ sym: 'litHaut', labels: ['Cadre', 'Couette'], c2: LITERIE, build: (g, o) => litHaut(g, o, p) }),
    litChevets: () => Object.assign(lit({ inverse: true, chevets: 'sol', sous: 'coffre', chevet: cote }, litChevets, 'litChevets'), { c2: LITERIE }),
    dressing: () => ({ sym: 'cab', labels: ['Structure'], build: dressing }),
    cases: (p) => ({ sym: 'cab', labels: ['Structure'], build: (g, o) => B.kallax(g, o, p) }),
    bureau: (p) => {
      const q = p || {}, reg = q.plats ? { plats: q.plats } : { pieds: 'panneaux', voile: true, cd: 'tiroirs', cg: q.deux ? 'tiroirs' : 'sans', nt: q.tiroirs };
      return bureauRegle(reg, (g, o) => bureau(g, o, p), 'table');
    },
    bureauAngle: (p) => bureauRegle({ forme: 'g', cg: p && p.tablettes ? 'niches' : 'sans' }, (g, o) => bureauAngle(g, o, p), 'bureauAngle', { c2: '#26282b' }),
    vestiaire: (p) => ({ sym: 'cab', labels: ['Structure', 'Fond'], build: (g, o) => vestiaire(g, o, p) }),
    four: () => ({ sym: 'cab', labels: ['Façades'], build: four }),
    transat: (p) => ({ sym: 'transat', labels: ['Toile', 'Cadre'], c2: '#4b4f55', build: (g, o) => transat(g, o, p) }),
    etabli: (p) => ({ sym: 'table', labels: ['Métal', 'Plateau'], c2: '#cfae7c', build: (g, o) => etabli(g, o, p) }),
  });
  // ---------------------------------------------------------------- petites briques des rubriques générales
  // cylindre couché, d'axe x (ou z), centré sur le point donné
  const couche = (g, r, l, x, y, z, m, axe) => {
    const c = cyl(g, r, r, l, 0, 0, 0, m, 20);
    c.rotation[axe === 'z' ? 'x' : 'z'] = Math.PI / 2;
    c.position.set(x, y, z);
    return c;
  };
  // boule étirée aux dimensions données, centrée sur le point
  const boule = (g, w, h, d, x, y, z, m, seg) => {
    const b = new T.Mesh(new T.SphereGeometry(0.5, seg || 28, Math.ceil((seg || 28) * 0.6)), m);
    b.scale.set(w, h, d);
    b.position.set(x, y, z);
    g.add(b);
    return b;
  };
  // matière qui éclaire (abat-jour, ampoule, flamme)
  const lumiere = (teinte, force) => mat(teinte || '#fff3d6', 0.7, 0, { emissive: 0xffd9a0, emissiveIntensity: force == null ? 0.9 : force, side: T.DoubleSide });
  // le même dessin, posé ailleurs dans le meuble
  const decale = (g, x, y, z, dessin) => {
    const s = new T.Group();
    dessin(s);
    s.position.set(x, y, z);
    g.add(s);
    return s;
  };
  // dessin libre (plantes, bougies…) ramené exactement à l'emprise et à la hauteur demandées
  const cale = (dessin) => (g, o, p) => {
    const s = new T.Group();
    dessin(s, o, p);
    const b = new T.Box3().setFromObject(s), t = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3());
    s.scale.set(o.w / t.x, o.h / t.y, o.d / t.z);
    s.position.set(-c.x * s.scale.x, -b.min.y * s.scale.y, -c.z * s.scale.z);
    g.add(s);
  };
  // déclare une forme : symbole de plan, noms des deux teintes, dessin (qui reçoit les options de la ligne) et réglages par défaut
  const forme = (sym, labels, build, o) => (p) => Object.assign({ sym, labels, build: (g, x) => build(g, x, p) }, o);
  Object.assign(S3D.Catalog.atelier, { couche, boule, lumiere, decale, miroir, cale, forme });
  // teintes communes aux gammes
  S3D.Catalog.atelier.TEINTES = {
    BLANC: '#f4f3ef', CHENE: '#cfae7c', CHENE_FONCE: '#a27b4f', NOYER: '#7a5a3c', PIN: '#dcc08f', NOIR: '#2a2b2e', GRIS: '#8d969c', FONCE: '#4b4f55', BEIGE: '#d9cdb8',
    GRAPHITE: '#5b5f64', TAUPE: '#9c8e80', SAUGE: '#8fa08a', CERAMIQUE: '#f6f6f4', DORE: '#b9975b',
  };
})();
