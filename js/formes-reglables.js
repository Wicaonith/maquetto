/* Maquetto — formes à réglages (niche, dressing, cache-litière, bibliothèques d’angle, espalier) et leur symbole de plan */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { SYM, B, mat, chrome, box, cyl, tube, seeded, BOOKS, ln } = C.atelier;

  // mur avancé sous la pente (dessus parallèle au toit), avec une niche à dessus incliné dans le flanc droit
  B.blocNiche = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.92), K = 0.756, hb = Math.max(0.2, h - d * K);
    // la niche s'enfonce de nd dans le bloc depuis son flanc droit ; par défaut jusqu'au fond (toute la largeur du bloc)
    const nd = U.clamp(o.opt && o.opt.nd != null ? o.opt.nd : w, 0.1, w), zN = -d / 2 + Math.min(0.1, d * 0.12), zS = d / 2 - Math.min(0.13, d * 0.15);
    const top = (z) => hb + (z + d / 2) * K, sill = Math.min(0.52, h * 0.3), under = 0.25;
    const V = (pts) => pts.map(([z, y]) => new T.Vector2(-z, y)); // profil vu de côté : x du profil = -z
    const part = (x0, len, hole) => {
      const s = new T.Shape(V([[-d / 2, 0], [-d / 2, hb], [d / 2, h], [d / 2, 0]]));
      if (hole) s.holes.push(new T.Path(V([[zN, sill], [zN, top(zN) - under], [zS, top(zS) - under], [zS, sill]])));
      const mesh = new T.Mesh(new T.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }), m);
      mesh.rotation.y = Math.PI / 2;
      mesh.position.x = x0;
      g.add(mesh);
    };
    if (w - nd > 0.01) part(-w / 2, w - nd, false);
    part(w / 2 - nd, nd, true);
    box(g, 0.004, top(zS) - under - sill, zS - zN, w / 2 - nd + 0.003, sill, (zN + zS) / 2, mat(U.shade(o.c1, -0.16), 0.95)); // fond de la niche, un peu plus sombre pour qu'elle se lise
  };

  // meuble haut d'angle à pan coupé : caisson blanc à cinq côtés, l'angle des murs à l'arrière gauche, porte sur la diagonale
  const anglePts = (w, d) => {
    const s = Math.min(0.35, w * 0.55, d * 0.55);
    return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, -d / 2 + s], [-w / 2 + s, d / 2], [-w / 2, d / 2]];
  };
  B.khautAngle = (g, o) => {
    const { w, d, h } = o, P = anglePts(w, d), C = P[2], D = P[3];
    const sh = new T.Shape(P.map(([x, z]) => new T.Vector2(x, -z)));
    const body = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }), mat(o.c2, 0.7));
    body.rotation.x = -Math.PI / 2;
    g.add(body);
    const len = Math.hypot(D[0] - C[0], D[1] - C[1]), nx = (D[1] - C[1]) / len, nz = (C[0] - D[0]) / len, door = new T.Group();
    door.position.set((C[0] + D[0]) / 2, 0, (C[1] + D[1]) / 2);
    door.rotation.y = Math.atan2(nx, nz);
    box(door, len - 0.03, h - 0.012, 0.018, 0, 0.006, 0.01, mat(o.c1, 0.55), 0.004);
    const knob = cyl(door, 0.014, 0.014, 0.022, len / 2 - 0.06, 0.07, 0.03, mat('#b9bdc2', 0.3, 0.8), 14);
    knob.rotation.x = Math.PI / 2;
    g.add(door);
  };

  // meuble d'entrée sur mesure : niche à gauche avec banc et tiroir, penderie au centre, colonne à tablettes à droite, niveaux à chaussures
  // en bas, casier en haut. Le coin avant droit est coupé par un biseau réglable (o.opt.bw : longueur prise sur la façade, o.opt.bd : retrait
  // au bout ; o.opt.left le met à gauche) : il traverse la colonne et, s'il est large, la penderie.
  const dressingLay = (w, d, q) => {
    const wr = Math.min(0.2, w * 0.25), wl = Math.min(0.3, (w - wr) * 0.36);
    let bw = U.clamp(q.bw != null ? q.bw : 0.5, 0, Math.max(0, w - wl - 0.03)), bd = U.clamp(q.bd != null ? q.bd : 0.3, 0, Math.max(0, d - 0.06));
    if (bw < 0.01 || bd < 0.005) bw = bd = 0;
    const xb = w / 2 - bw; // la façade est droite jusqu'à xb, puis recule jusqu'au bout
    return { wr, wl, bw, bd, xb, front: (x) => d / 2 - (bw && x > xb ? (bd * (x - xb)) / bw : 0) };
  };
  B.dressing = (g, o) => {
    const { w, d, h } = o, q = o.opt || {}, L = dressingLay(w, d, q), G = new T.Group();
    if (q.left) G.scale.x = -1;
    g.add(G);
    const m = mat(o.c1, 0.7), wood = mat(o.c2, 0.6), t = Math.min(0.019, w * 0.04), pl = Math.min(0.07, h * 0.04), zb = -d / 2;
    const x0 = -w / 2, x1 = w / 2, xl = x0 + L.wl, xr = x1 - L.wr; // montants : niche | penderie en xl, penderie | colonne en xr
    const hTop = Math.min(0.33, h * 0.14), hs = Math.min(0.86, h * 0.36), yB = hs + Math.min(0.24, h * 0.1), yT = h - hTop;
    // planche horizontale entre deux abscisses, coupée par le biseau
    const slab = (xa, xc, y, th, mm) => {
      const pts = [[xa, zb], [xc, zb], [xc, L.front(xc)]];
      if (L.xb > xa && L.xb < xc) pts.push([L.xb, d / 2]);
      pts.push([xa, L.front(xa)]);
      const mesh = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))), { depth: th, bevelEnabled: false }), mm || m);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = y;
      G.add(mesh);
    };
    // panneau vertical d'axe x : sa profondeur s'arrête à la façade
    const upright = (x, y, hh) => {
      const dep = Math.max(0.02, L.front(x + t / 2) - zb);
      box(G, t, hh, dep, x, y, zb + dep / 2, m);
    };
    const back = (xa, xc, y, hh) => box(G, xc - xa, hh, 0.006, (xa + xc) / 2, y, zb + 0.003, m);
    slab(x0, x1, 0, pl);
    slab(x0, x1, h - t, t);
    back(x0, x1, pl, hs - pl);
    back(xl, x1, hs, yT - hs); // la niche de gauche reste ouverte sur le mur
    back(x0, x1, yT, hTop);
    upright(x0 + t / 2, 0, yB); // côté gauche, absent à hauteur de la niche
    upright(x0 + t / 2, yT, hTop);
    upright(xl, hs, h - hs - t);
    upright(xr, 0, h);
    upright(x1 - t / 2, 0, h);
    // niveaux à chaussures sous la niche et la penderie, plancher de la penderie, dessous du casier
    const sh = (hs - pl) / 3;
    for (let i = 0; i <= 3; i++) slab(x0 + t, xr - t / 2, pl + i * sh, t);
    slab(x0 + t, xr - t / 2, yT, t);
    // colonne de droite : deux tablettes en haut, le bas libre (parapluies)
    const gap = Math.min(0.34, (yT - pl) * 0.2);
    for (let i = 0; i <= 2; i++) slab(xr + t / 2, x1 - t, yT - i * gap, t);
    // niche de gauche : tiroir et banc en bois
    const wi = L.wl - 1.5 * t, xc = x0 + t + wi / 2;
    box(G, wi - 0.004, yB - 0.03 - hs - t - 0.004, 0.018, xc, hs + t + 0.002, d / 2 - 0.009, m);
    box(G, wi, 0.03, d, xc, yB - 0.03, 0, wood);
    // casier du haut : façade pleine à gauche, panier au-dessus de la penderie
    box(G, wi, hTop - 2 * t - 0.004, 0.018, xc, yT + t + 0.002, d / 2 - 0.009, m);
    const xa = xl + t / 2, xe = xr - t / 2, wc = xe - xa, dc = L.front(xe) - zb; // penderie : largeur, et profondeur la plus courte
    box(G, wc - 0.05, hTop - 2 * t - 0.07, Math.max(0.05, dc - 0.07), xa + wc / 2, yT + t, zb + 0.02 + Math.max(0.05, dc - 0.07) / 2, mat('#b08a5a', 1), 0.01);
    // tringle et bandeau lumineux
    const zr = Math.min(0, zb + dc - 0.06);
    tube(G, [xa, yT - 0.075, zr], [xe, yT - 0.075, zr], 0.0125, chrome());
    box(G, wc - 0.02, 0.006, 0.02, xa + wc / 2, yT - 0.006, zr + 0.04, mat('#fff1cf', 0.4, 0, { emissive: '#ffcf7a', emissiveIntensity: 0.9 }));
  };

  // bac à litière : un bac ouvert, rempli de litière à mi-hauteur
  const litterTray = (g, w, d, h, x, y, z, c1, c2) => {
    const m = mat(c1, 0.6), e = 0.012;
    box(g, w, 0.01, d, x, y, z, m);
    for (const sz of [-1, 1]) box(g, w, h, e, x, y, z + sz * (d / 2 - e / 2), m);
    for (const sx of [-1, 1]) box(g, e, h, d - 2 * e, x + sx * (w / 2 - e / 2), y, z, m);
    box(g, w - 2 * e, h * 0.45, d - 2 * e, x, y + 0.01, z, mat(c2, 1));
  };
  // meuble cache-litière : un coffre fermé, le bac d'un côté, un sas avec un tapis de l'autre. Le chat entre par un trou dans le petit côté
  // du sas (à droite ; o.opt.left : à gauche) ou dans la façade du sas (o.opt.front) ; o.opt.show retire les portes pour voir dedans.
  const litLay = (w) => {
    const t = 0.018, iw = w - 2 * t, sas = U.clamp(iw - 0.55, 0.12, iw * 0.5);
    return { t, sas, xs: w / 2 - t - sas };
  };
  B.cacheLitiere = (g, o) => {
    const { w, d, h } = o, q = o.opt || {}, L = litLay(w), t = L.t, ft = 0.018, G = new T.Group(), m = mat(o.c1, 0.7), di = d - ft, zc = -ft / 2;
    if (q.left) G.scale.x = -1;
    g.add(G);
    // panneau de pw x ph percé d'un passage arrondi, au ras du fond du meuble
    const holed = (pw, ph, hx, hw) => {
      const sh = new T.Shape([new T.Vector2(0, 0), new T.Vector2(pw, 0), new T.Vector2(pw, ph), new T.Vector2(0, ph)]), hp = new T.Path(), r = hw / 2, hh = Math.max(r + 0.02, Math.min(0.24, ph - t - 0.05));
      hp.moveTo(hx - r, t);
      hp.lineTo(hx + r, t);
      hp.lineTo(hx + r, t + hh - r);
      hp.absarc(hx, t + hh - r, r, 0, Math.PI, false);
      hp.lineTo(hx - r, t);
      sh.holes.push(hp);
      const mesh = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }), m);
      G.add(mesh);
      return mesh;
    };
    box(G, w, t, di, 0, 0, zc, m);
    box(G, w + 0.01, t, d + 0.005, 0, h - t, 0, mat(o.c2, 0.6));
    box(G, w - 2 * t, h - 2 * t, 0.006, 0, t, -d / 2 + 0.003, m);
    box(G, t, h - t, di, -w / 2 + t / 2, 0, zc, m);
    if (q.front) {
      box(G, t, h - t, di, w / 2 - t / 2, 0, zc, m);
      holed(w / 2 - L.xs, h - t, L.sas / 2, Math.min(0.2, L.sas - 0.03)).position.set(L.xs, 0, d / 2 - ft);
    } else {
      const p = holed(di, h - t, di / 2, Math.min(0.2, di - 0.1));
      p.rotation.y = -Math.PI / 2;
      p.position.set(w / 2, 0, -d / 2);
      if (!q.show) box(G, w / 2 - L.xs - 0.004, h - t - 0.004, ft, (L.xs + w / 2) / 2, 0.002, d / 2 - ft / 2, m);
    }
    if (!q.show) {
      box(G, L.xs + w / 2 - 0.004, h - t - 0.004, ft, (L.xs - w / 2) / 2, 0.002, d / 2 - ft / 2, m);
      box(G, 0.012, 0.1, 0.012, L.xs - 0.05, h * 0.55, d / 2 + 0.006, chrome());
    }
    // dedans : le bac, et le tapis du sas où tombent les grains
    const bw = Math.min(0.5, L.xs + w / 2 - t - 0.02), bd = Math.min(0.35, di - 0.03), bh = Math.min(0.15, h - 2 * t - 0.2);
    if (bh > 0.03) litterTray(G, bw, bd, bh, (L.xs - w / 2 + t) / 2, t, zc, '#b9bcbf', '#d8cfbd');
    box(G, L.sas - 0.02, 0.008, di - 0.06, L.xs + L.sas / 2, t, zc, mat('#3d4046', 0.95));
  };

  // étagère d'angle : une seule planche en L fixée aux deux murs d'un angle (au fond à droite ; o.opt.left : à gauche), garnie de livres.
  // Sa hauteur au mur se règle par la hauteur de pose ; pour plusieurs niveaux, on en pose plusieurs (demande de l'utilisateur).
  const etagLay = (w, d, q) => ({ pr: U.clamp(q.pr != null ? q.pr : 0.25, 0.08, Math.min(w, d)) });
  B.etagAngle = (g, o) => {
    const { w, d, h } = o, q = o.opt || {}, L = etagLay(w, d, q), G = new T.Group(), t = Math.min(0.025, h);
    const zb = -d / 2, zf = zb + L.pr, zF = d / 2, x0 = -w / 2, x1 = w / 2, xi = x1 - L.pr;
    if (q.left) G.scale.x = -1;
    g.add(G);
    const pts = [[x0, zb], [x1, zb], [x1, zF], [xi, zF], [xi, zf], [x0, zf]];
    const mesh = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))), { depth: t, bevelEnabled: false }), mat(o.c1, 0.6));
    mesh.rotation.x = -Math.PI / 2;
    G.add(mesh);
    const maxH = h - t - 0.005;
    if (q.books === false || maxH < 0.1) return;
    // livres debout contre les deux murs : une rangée sur le bras du fond, une sur le bras de côté (qui prend l'angle)
    const rnd = seeded(Math.round(w * 100) * 31 + Math.round(d * 100) * 7 + Math.round(L.pr * 100));
    const row = (from, to, put) => {
      let p = from, guard = 0;
      const end = from + (to - from) * (0.7 + rnd() * 0.28);
      while (p < end && guard++ < 80) {
        const bw = 0.022 + rnd() * 0.03, bh = Math.min(maxH, 0.18 + rnd() * 0.09), bd = Math.max(0.05, Math.min(L.pr - 0.04, 0.13 + rnd() * 0.06));
        if (p + bw > to) break;
        put(p + bw / 2, bw, bh, bd, mat(BOOKS[(rnd() * BOOKS.length) | 0], 0.9));
        p += bw + 0.002;
      }
    };
    row(x0 + 0.02, xi - 0.01, (c, bw, bh, bd, m) => box(G, bw, bh, bd, c, t, zb + 0.012 + bd / 2, m));
    row(zb + 0.015, zF - 0.02, (c, bw, bh, bd, m) => box(G, bd, bh, bw, x1 - 0.012 - bd / 2, t, c, m));
  };

  // bibliothèque d'angle sous pente (chambre 1, sur le sol surélevé) : un corps contre le mur bas (au fond, côté -z) et un retour le long
  // d'un mur de côté (o.opt.right, o.opt.left). Le dessus suit le rampant : o.opt.hb de haut au fond, h à l'avant du retour.
  const biblLay = (w, d, h, q) => {
    const hb = U.clamp(q.hb != null ? q.hb : 1.1, 0.2, h), pr = U.clamp(q.pr != null ? q.pr : 0.3, 0.12, Math.min(d, w / 2)), s = (h - hb) / d;
    return { hb, pr, s, step: U.clamp(q.step != null ? q.step : 0.34, 0.15, 1.5), right: q.right !== false, left: !!q.left, roof: (z) => hb + s * (z + d / 2), zAt: (y) => (y <= hb ? -d / 2 : s > 1e-6 ? -d / 2 + (y - hb) / s : Infinity) };
  };
  B.biblPente = (g, o) => {
    const { w, d, h } = o, L = biblLay(w, d, h, o.opt || {}), m = mat(o.c1, 0.65), t = 0.018, pl = Math.min(0.06, h * 0.05), zb = -d / 2, zf = zb + L.pr, zF = d / 2;
    const sp = (L.hb - pl) / Math.max(1, Math.round((L.hb - pl) / L.step)); // les cases se répartissent sur la hauteur du fond
    // pièce de profil constant : polygone dans le plan (z, y), tiré entre deux abscisses
    const prof = (pts, x0, x1) => {
      const mesh = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(([z, y]) => new T.Vector2(z, y))), { depth: x1 - x0, bevelEnabled: false }), m);
      mesh.rotation.y = -Math.PI / 2;
      mesh.position.x = x1;
      g.add(mesh);
    };
    const side = (x, z0, z1) => prof([[z0, pl], [z1, pl], [z1, L.roof(z1) - t], [z0, L.roof(z0) - t]], x - t / 2, x + t / 2);
    const top = (z0, z1, x0, x1) => prof([[z0, L.roof(z0) - t], [z1, L.roof(z1) - t], [z1, L.roof(z1)], [z0, L.roof(z0)]], x0, x1);
    const board = (x0, x1, z0, z1, y) => box(g, x1 - x0, t, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, m);
    // corps du fond, ouvert vers l'avant
    box(g, w, pl, L.pr - 0.02, 0, 0, zb + (L.pr - 0.02) / 2, m);
    board(-w / 2, w / 2, zb, zf, pl);
    box(g, w, Math.max(0.02, L.hb - pl - t), 0.006, 0, pl, zb + 0.003, m);
    top(zb, zf, -w / 2, w / 2);
    const xl = L.left ? -w / 2 + L.pr : -w / 2 + t / 2, xr = L.right ? w / 2 - L.pr : w / 2 - t / 2, n = Math.max(1, Math.round((xr - xl) / 0.42));
    for (let i = 0; i <= n; i++) side(xl + ((xr - xl) * i) / n, zb, zf);
    if (L.left) side(-w / 2 + t / 2, zb, zf);
    if (L.right) side(w / 2 - t / 2, zb, zf);
    for (let k = 1; pl + k * sp + 2 * t + 0.2 < L.roof(zf); k++) {
      const y = pl + k * sp, z0 = Math.max(zb, L.zAt(y + 2 * t));
      if (zf - z0 > 0.08) board(-w / 2 + t, w / 2 - t, z0, zf, y);
    }
    // retour le long d'un mur de côté, ouvert vers l'intérieur : il monte avec la pente, ses tablettes hautes s'arrêtent sous le rampant
    const wing = (sx) => {
      const x0 = sx > 0 ? w / 2 - L.pr : -w / 2, x1 = x0 + L.pr, len = zF - zf, nz = Math.max(1, Math.round(len / 0.42));
      box(g, L.pr - 0.02, pl, len, sx * (w / 2 - (L.pr - 0.02) / 2), 0, (zf + zF) / 2, m);
      board(x0, x1, zf, zF, pl);
      prof([[zf, pl], [zF, pl], [zF, L.roof(zF) - t], [zf, L.roof(zf) - t]], sx > 0 ? x1 - 0.006 : x0, sx > 0 ? x1 : x0 + 0.006);
      top(zf, zF, x0, x1);
      for (let i = 1; i <= nz; i++) {
        const z = i < nz ? zf + (len * i) / nz : zF - t / 2;
        box(g, L.pr, L.roof(z - t / 2) - t - pl, t, (x0 + x1) / 2, pl, z, m);
      }
      for (let k = 1; pl + k * sp + 2 * t + 0.2 < L.roof(zF); k++) {
        const y = pl + k * sp, z0 = Math.max(zf, L.zAt(y + 2 * t));
        if (zF - t - z0 > 0.1) board(x0, x1, z0, zF - t, y);
      }
    };
    if (L.right) wing(1);
    if (L.left) wing(-1);
  };

  // espalier mural en acier : échelle à 19 cm du mur, barre de traction multi-prises en haut, module dips, banc incliné (p.bench)
  B.espalier = (g, o, p) => {
    p = p || {};
    const { w, d, h } = o, st = mat(o.c1, 0.5, 0.4), pad = mat(o.c2, 0.75), grip = mat('#0c0c0d', 0.9);
    const z0 = -d / 2, zl = z0 + 0.19, hl = h - 0.05, ux = Math.min(0.345, w / 2 - 0.02), R = 0.0135;
    for (const sx of [-1, 1]) {
      box(g, 0.04, hl, 0.04, sx * ux, 0, zl, st);
      for (const y of [0.25, hl * 0.5, hl - 0.2]) box(g, 0.04, 0.05, 0.19, sx * ux, y, z0 + 0.095, st); // pattes de fixation au mur
    }
    const n = Math.max(3, Math.floor((hl - 0.25) / 0.24) + 1);
    for (let i = 0; i < n; i++) tube(g, [-ux, 0.2 + i * 0.24, zl], [ux, 0.2 + i * 0.24, zl], R, st);
    // barre de traction : deux bras, barre de 1 m aux bouts coudés, prises parallèles
    const yb = hl + 0.02, zb = zl + 0.5, bw = w / 2;
    for (const sx of [-1, 1]) {
      box(g, 0.04, 0.04, 0.52, sx * 0.3, yb - 0.02, zl + 0.25, st);
      tube(g, [sx * 0.3, yb - 0.3, zl + 0.02], [sx * 0.3, yb, zl + 0.3], R, st); // jambe de force
      tube(g, [sx * 0.3, yb, zb], [sx * (bw - 0.12), yb, zb], R, st);
      tube(g, [sx * (bw - 0.12), yb, zb], [sx * bw, yb - 0.06, zb], R, st);
      tube(g, [sx * (bw - 0.11), yb - 0.008, zb], [sx * (bw - 0.01), yb - 0.054, zb], R + 0.004, grip);
      tube(g, [sx * 0.1, yb, zb - 0.2], [sx * 0.1, yb, zb], R, st); // prises serrées, écartées de 20 cm
      tube(g, [sx * 0.1, yb, zb - 0.17], [sx * 0.1, yb, zb - 0.03], R + 0.004, grip);
      const c = cyl(g, 0.045, 0.045, 0.2, sx * 0.19, yb - 0.5, zl + 0.07, pad, 16); // coussins rouges sous la barre
      c.userData.espalier = 1;
    }
    tube(g, [-0.3, yb, zb], [0.3, yb, zb], R, st);
    tube(g, [-0.3, yb, zb - 0.2], [0.3, yb, zb - 0.2], R, st);
    // module dips, accroché aux barreaux vers 1,10 m : dossier rouge, deux bras avec poignées
    const yd = Math.min(1.22, hl * 0.57);
    box(g, 0.26, 0.2, 0.05, 0, yd - 0.12, zl + 0.05, pad, 0.015);
    for (const sx of [-1, 1]) {
      box(g, 0.04, 0.5, 0.04, sx * 0.27, yd - 0.3, zl + 0.045, st);
      box(g, 0.035, 0.035, 0.46, sx * 0.27, yd, zl + 0.27, st);
      tube(g, [sx * 0.27, yd - 0.28, zl + 0.06], [sx * 0.27, yd, zl + 0.3], R, st);
      tube(g, [sx * 0.27, yd + 0.035, zl + 0.36], [sx * 0.27, yd + 0.035, zl + 0.5], R + 0.006, grip);
    }
    tube(g, [-0.27, yd - 0.05, zl + 0.045], [0.27, yd - 0.05, zl + 0.045], R, st);
    // banc incliné de 110 x 28, accroché à un barreau, le pied au sol
    if (p.bench) {
      const yTop = 0.2 + 2 * 0.24 + 0.03, yBot = 0.2, run = Math.max(0.3, d / 2 - 0.07 - (zl + 0.03)), L = Math.hypot(run, yTop - yBot), b = new T.Group();
      b.position.set(0, (yTop + yBot) / 2, zl + 0.03 + run / 2);
      b.rotation.x = Math.atan2(yTop - yBot, run);
      box(b, 0.28, 0.05, L, 0, 0, 0, pad, 0.02);
      box(b, 0.05, 0.04, L, 0, -0.04, 0, st);
      g.add(b);
      box(g, 0.04, yBot - 0.02, 0.04, 0, 0, d / 2 - 0.09, st);
      tube(g, [-0.22, 0.02, d / 2 - 0.09], [0.22, 0.02, d / 2 - 0.09], 0.02, st);
    }
  };

  // symboles : ils suivent les mêmes calculs que la forme 3D
  Object.assign(SYM, {
    khautangle(ctx, f) {
      const P = anglePts(f.w, f.d);
      ctx.beginPath();
      P.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
    cachelitiere(ctx, f, px) {
      const q = C.opt(f), L = litLay(f.w), sx = q.left ? -1 : 1, hw = f.w / 2, hd = f.d / 2, bw = Math.min(0.5, L.xs + hw - 0.04), bd = Math.min(0.35, f.d - 0.05), cx = sx * ((L.xs - hw) / 2);
      ctx.fillRect(-hw, -hd, f.w, f.d);
      ctx.strokeRect(-hw, -hd, f.w, f.d);
      ctx.save();
      ctx.setLineDash([4 * px, 3 * px]);
      ctx.strokeRect(cx - bw / 2, -bd / 2, bw, bd);
      ctx.restore();
      ctx.save();
      ctx.lineWidth = 4 * px;
      if (q.front) ln(ctx, sx * (L.xs + 0.02), hd, sx * (hw - 0.04), hd);
      else ln(ctx, sx * hw, -0.1, sx * hw, 0.1);
      ctx.restore();
    },
    etagangle(ctx, f) {
      const q = C.opt(f), L = etagLay(f.w, f.d, q), sx = q.left ? -1 : 1, hw = f.w / 2, hd = f.d / 2;
      ctx.beginPath();
      ctx.moveTo(-sx * hw, -hd);
      ctx.lineTo(sx * hw, -hd);
      ctx.lineTo(sx * hw, hd);
      ctx.lineTo(sx * (hw - L.pr), hd);
      ctx.lineTo(sx * (hw - L.pr), -hd + L.pr);
      ctx.lineTo(-sx * hw, -hd + L.pr);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
    biblpente(ctx, f) {
      const L = biblLay(f.w, f.d, f.h, C.opt(f)), hw = f.w / 2, hd = f.d / 2, zf = -hd + L.pr;
      ctx.beginPath();
      ctx.moveTo(-hw, -hd);
      ctx.lineTo(hw, -hd);
      if (L.right) {
        ctx.lineTo(hw, hd);
        ctx.lineTo(hw - L.pr, hd);
        ctx.lineTo(hw - L.pr, zf);
      } else ctx.lineTo(hw, zf);
      if (L.left) {
        ctx.lineTo(-hw + L.pr, zf);
        ctx.lineTo(-hw + L.pr, hd);
        ctx.lineTo(-hw, hd);
      } else ctx.lineTo(-hw, zf);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
    dressing(ctx, f) {
      const q = C.opt(f), L = dressingLay(f.w, f.d, q), s = q.left ? -1 : 1, hw = f.w / 2, hd = f.d / 2;
      ctx.beginPath();
      ctx.moveTo(-s * hw, -hd);
      ctx.lineTo(s * hw, -hd);
      ctx.lineTo(s * hw, hd - L.bd);
      ctx.lineTo(s * L.xb, hd);
      ctx.lineTo(-s * hw, hd);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (const x of [-hw + L.wl, hw - L.wr]) ln(ctx, s * x, -hd, s * x, L.front(x));
    },
    blocniche(ctx, f, px) {
      const q = C.opt(f), nd = U.clamp(q.nd != null ? q.nd : f.w, 0.1, f.w), z0 = -f.d / 2 + Math.min(0.1, f.d * 0.12), z1 = f.d / 2 - Math.min(0.13, f.d * 0.15);
      ctx.fillRect(-f.w / 2, -f.d / 2, f.w, f.d);
      ctx.strokeRect(-f.w / 2, -f.d / 2, f.w, f.d);
      ctx.save();
      ctx.setLineDash([4 * px, 3 * px]);
      ctx.strokeRect(f.w / 2 - nd, z0, nd, z1 - z0);
      ctx.restore();
    },
    espalier(ctx, f, px) {
      // vu de dessus : l'échelle contre le mur, la barre de traction devant, le banc quand il est déplié
      const z0 = -f.d / 2, ux = Math.min(0.365, f.w / 2), zb = z0 + 0.69;
      ctx.fillRect(-ux, z0 + 0.15, 2 * ux, 0.08);
      ctx.strokeRect(-ux, z0 + 0.15, 2 * ux, 0.08);
      ln(ctx, -0.3, z0 + 0.23, -0.3, zb);
      ln(ctx, 0.3, z0 + 0.23, 0.3, zb);
      ln(ctx, -f.w / 2, zb, f.w / 2, zb);
      if (f.d > 1.0) {
        ctx.fillRect(-0.14, z0 + 0.22, 0.28, f.d - 0.29);
        ctx.strokeRect(-0.14, z0 + 0.22, 0.28, f.d - 0.29);
      }
      ctx.save();
      ctx.setLineDash([3 * px, 3 * px]);
      ctx.strokeRect(-f.w / 2, -f.d / 2, f.w, f.d);
      ctx.restore();
    },
  });
  C.atelier.litterTray = litterTray;
})();
