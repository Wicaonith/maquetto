/* Rubrique Déco & luminaires : modèles courants, sans marque, aux dimensions habituelles */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, T = window.THREE;
  const { gamme, FORMES, SYM, B, mat, box, cyl, tube, body, ln, couche, boule, lumiere, decale, miroir, cale, forme, seeded, listeDeChoix, reglable, TEINTES } = S3D.Catalog.atelier;
  const { BLANC, CHENE, CHENE_FONCE, NOYER, NOIR, BEIGE, TAUPE, SAUGE, CERAMIQUE, DORE } = TEINTES;
  const cotes = [-1, 1], TERRE = '#b8623c', FEUILLE = '#4f7d4a', tour = Math.PI * 2;
  const bois = (c) => mat(c, 0.6), tissu = (c, k) => mat(k ? U.shade(c, k) : c, 0.95), metal = (c) => mat(c, 0.4, 0.5), double = (c, r) => mat(c, r == null ? 0.8 : r, 0, { side: T.DoubleSide });

  // surface de révolution : profil [rayon, hauteur] de bas en haut
  const revolution = (g, profil, m, x, y, z) => {
    const p = new T.Mesh(new T.LatheGeometry(profil.map(([r, h]) => new T.Vector2(r, h)), 36), m);
    p.position.set(x || 0, y || 0, z || 0);
    g.add(p);
    return p;
  };
  // cylindre ouvert en haut et en bas, pour les abat-jour
  const ouvert = (g, haut, bas, h, x, y, z, m) => {
    const c = cyl(g, haut, bas, h, x, y, z, m, 36);
    c.geometry.dispose();
    c.geometry = new T.CylinderGeometry(haut, bas, h, 36, 1, true);
    return c;
  };
  const abat = (c) => mat(c, 0.9, 0, { side: T.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.35 });
  const fil = (g, x, z, y0, y1) => cyl(g, 0.004, 0.004, y1 - y0, x, y0, z, mat('#222222', 0.6), 6);
  const rosace = (g, h, m, l) => (l ? box(g, l, 0.025, 0.06, 0, h - 0.025, 0, m, 0.006) : cyl(g, 0.055, 0.055, 0.025, 0, h - 0.025, 0, m, 24));
  const pot = (g, r, h, c) => {
    cyl(g, r, r * 0.76, h, 0, 0, 0, mat(c, 0.8), 28);
    cyl(g, r * 0.92, r * 0.92, 0.008, 0, h - 0.004, 0, mat('#3b2a1e', 1), 24);
  };

  // ================================================================ luminaires
  // lampadaire arc : socle à gauche, abat-jour à droite
  const arc = (g, o) => {
    const { w, d, h } = o, m = metal(o.c2), r = d / 2, x0 = -w / 2 + r * 0.8, x1 = w / 2 - r, pas = 14, pt = (i) => { const a = (i / pas) * Math.PI * 0.86; return [x0 + ((1 - Math.cos(a)) / (1 - Math.cos(Math.PI * 0.86))) * (x1 - x0), h * 0.45 + Math.sin(a) * (h * 0.55 - 0.012), 0]; };
    cyl(g, r * 0.8, r * 0.8, 0.05, x0, 0, 0, mat('#e9e7e2', 0.25), 32);
    tube(g, [x0, 0.04, 0], pt(0), 0.012, m);
    for (let i = 0; i < pas; i++) tube(g, pt(i), pt(i + 1), 0.011, m);
    const y = pt(pas)[1];
    const dome = revolution(g, [[r, 0], [r * 0.94, r * 0.4], [r * 0.6, r * 0.78], [0.02, r * 0.92]], double(o.c1, 0.4), x1, y - r * 0.92, 0);
    dome.castShadow = true;
    boule(g, 0.09, 0.09, 0.09, x1, y - r * 0.6, 0, lumiere());
  };
  const trepied = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, sh = Math.min(0.32, h * 0.24), m = bois(o.c2);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * tour + Math.PI / 2; tube(g, [Math.cos(a) * 0.03, h - sh + 0.03, Math.sin(a) * 0.03], [Math.cos(a) * (r - 0.02), 0.006, Math.sin(a) * (r - 0.02)], 0.013, m); }
    cyl(g, 0.05, 0.05, 0.03, 0, h - sh, 0, m, 20);
    ouvert(g, r * 0.8, r * 0.98, sh, 0, h - sh, 0, abat(o.c1));
    boule(g, 0.08, 0.08, 0.08, 0, h - sh * 0.55, 0, lumiere());
  };
  // liseuse articulée, sur pied ou à poser
  const liseuse = (g, o) => {
    const { w, d, h } = o, m = metal(o.c1), r = Math.min(0.13, d / 2), x = -w / 2 + r, grand = h > 0.9, coude = grand ? h - 0.24 : h * 0.55;
    cyl(g, r, r, 0.02, x, 0, 0, m, 28);
    tube(g, [x, 0.02, 0], grand ? [x, coude, 0] : [x - r * 0.4, coude, 0], 0.009, m);
    tube(g, grand ? [x, coude, 0] : [x - r * 0.4, coude, 0], [w / 2 - 0.12, h - 0.02, 0], 0.009, m);
    boule(g, 0.03, 0.03, 0.03, grand ? x : x - r * 0.4, coude, 0, m);
    const t = decale(g, w / 2 - 0.09, h - 0.025, 0, (s) => {
      revolution(s, [[0.065, -0.13], [0.06, -0.07], [0.022, -0.01], [0.001, 0]], double(o.c1, 0.4));
      boule(s, 0.05, 0.05, 0.05, 0, -0.09, 0, lumiere());
    });
    t.rotation.z = 0.35;
  };
  const globe = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, h);
    if (h > r + 0.05) {
      fil(g, 0, 0, r - 0.01, h - 0.02);
      rosace(g, h, metal(o.c2));
      cyl(g, 0.03, 0.035, 0.05, 0, r - 0.03, 0, metal(o.c2), 20);
    }
    boule(g, w, r, d, 0, r / 2, 0, lumiere(o.c1, 0.45));
  };
  // lanterne en papier : sphère cerclée
  const papier = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, h - 0.05);
    fil(g, 0, 0, r, h);
    boule(g, w, r, d, 0, r / 2, 0, lumiere(o.c1, 0.3));
    for (let i = 1; i < 9; i++) {
      const y = (i / 9) * r, k = Math.sqrt(Math.max(0, 1 - ((2 * y) / r - 1) ** 2)), a = new T.Mesh(new T.TorusGeometry(0.5 * k, 0.003, 6, 40), mat('#d8d0bd', 0.9));
      a.scale.set(w, d, 1);
      a.rotation.x = Math.PI / 2;
      a.position.y = y;
      g.add(a);
    }
  };
  // cloche ou dôme en fibres tressées : anneaux empilés
  const rotin = (g, o) => {
    const { w, d, h } = o, c = Math.min(w * 0.62, h - 0.2), n = 9, m = mat(o.c1, 0.9);
    fil(g, 0, 0, c - 0.02, h);
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), a = new T.Mesh(new T.TorusGeometry(0.5 * Math.sqrt(1 - k * k * 0.94) - 0.006, 0.007, 6, 40), m);
      a.scale.set(w, d, 1);
      a.rotation.x = Math.PI / 2;
      a.position.y = 0.008 + k * (c - 0.016);
      g.add(a);
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * tour;
      let avant = [Math.cos(a) * (w / 2 - 0.006), 0.008, Math.sin(a) * (d / 2 - 0.006)];
      for (let j = 1; j < 5; j++) {
        const k = j / 4, r = Math.sqrt(1 - k * k * 0.94), p = [Math.cos(a) * (w / 2 - 0.006) * r, 0.008 + k * (c - 0.016), Math.sin(a) * (d / 2 - 0.006) * r];
        tube(g, avant, p, 0.004, m);
        avant = p;
      }
    }
    boule(g, 0.1, 0.1, 0.1, 0, c * 0.5, 0, lumiere());
  };
  // plusieurs suspensions sur une même barre
  const barre = (g, o, p) => {
    const { w, d, h } = o, n = (p && p.n) || 3, m = metal(o.c2), l = Math.min(d, w / n - 0.03) / 2;
    rosace(g, h, m, w - 2 * l + 0.06);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + l + (i * (w - 2 * l)) / (n - 1), y = p && p.decale ? [0.0, 0.22, 0.1, 0.3][i % 4] : 0;
      fil(g, x, 0, y + 0.2, h - 0.02);
      revolution(g, [[l, 0], [l * 0.92, 0.07], [l * 0.45, 0.16], [0.02, 0.22]], double(o.c1, 0.4), x, y, 0);
      boule(g, 0.075, 0.075, 0.075, x, y + 0.07, 0, lumiere());
    }
  };
  const lustre = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.3, 0.7), n = 8, y = 0.2;
    fil(g, 0, 0, h * 0.6, h);
    rosace(g, h, m);
    revolution(g, [[0.001, 0], [0.03, 0.02], [0.018, 0.06], [0.05, 0.14], [0.02, 0.22], [0.035, 0.32], [0.01, h * 0.6]], m);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * tour, x = Math.cos(a) * (w / 2 - 0.035), z = Math.sin(a) * (d / 2 - 0.035);
      tube(g, [0, y - 0.04, 0], [x * 0.55, y - 0.12, z * 0.55], 0.007, m);
      tube(g, [x * 0.55, y - 0.12, z * 0.55], [x, y, z], 0.007, m);
      cyl(g, 0.034, 0.02, 0.018, x, y, z, m, 16);
      cyl(g, 0.011, 0.011, 0.08, x, y + 0.018, z, mat('#f7f3e8', 0.6), 12);
      boule(g, 0.026, 0.055, 0.026, x, y + 0.12, z, lumiere('#ffe2ae', 1.2));
    }
  };
  const plafonnier = (g, o) => {
    const { w, d, h } = o, a = cyl(g, 0.5, 0.5, h, 0, 0, 0, mat(o.c2, 0.5), 48), b = cyl(g, 0.47, 0.45, 0.02, 0, -0.004, 0, lumiere('#fff6e4', 0.7), 48);
    a.scale.set(w, 1, d);
    b.scale.set(w, 1, d);
  };
  const rail = (g, o) => {
    const { w, d, h } = o, m = metal(o.c1), n = Math.max(3, Math.round(w / 0.32));
    box(g, w, 0.03, 0.035, 0, h - 0.03, 0, m);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n, s = decale(g, x, h - 0.075, 0, (q) => {
        cyl(q, 0.032, 0.032, h - 0.08, 0, -(h - 0.08), 0, m, 20);
        cyl(q, 0.027, 0.027, 0.006, 0, -(h - 0.078), 0, lumiere(), 20);
      });
      s.rotation.x = i % 2 ? 0.45 : -0.45;
      cyl(g, 0.008, 0.008, 0.05, x, h - 0.075, 0, m, 8);
    }
    box(g, 0.1, 0.02, d, 0, h - 0.02, 0, m);
  };
  const applique = (g, o) => {
    const { w, d, h } = o, m = mat(o.c2, 0.35, 0.6), r = Math.min(w / 2, d * 0.42);
    box(g, 0.07, h * 0.6, 0.018, 0, 0, -d / 2 + 0.009, m, 0.006);
    tube(g, [0, h * 0.35, -d / 2 + 0.015], [0, h * 0.35, d / 2 - r], 0.008, m);
    tube(g, [0, h * 0.35, d / 2 - r], [0, h * 0.5, d / 2 - r], 0.008, m);
    ouvert(g, r * 0.72, r, h * 0.55, 0, h * 0.45, d / 2 - r, abat(o.c1));
  };
  const champignon = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2;
    revolution(g, [[r * 0.6, 0], [r * 0.56, 0.015], [r * 0.24, h * 0.3], [r * 0.2, h * 0.62]], mat(o.c1, 0.3));
    revolution(g, [[r * 0.2, h * 0.56], [r, h * 0.58], [r * 0.94, h * 0.76], [r * 0.6, h * 0.94], [0.001, h]], mat(o.c1, 0.35, 0, { side: T.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.3 }));
  };
  const guirlande = (g, o) => {
    const { w, d, h } = o, n = Math.max(6, Math.round(w / 0.2)), pt = (i) => { const k = (i / n) * 2 - 1; return [k * (w / 2 - 0.004), 0.05 + k * k * (h - 0.06), 0]; };
    for (let i = 0; i < n; i++) {
      tube(g, pt(i), pt(i + 1), 0.006, mat('#26282b', 0.7));
      const [x, y] = pt(i + 0.5);
      boule(g, 0.05, 0.075, d, x, y - 0.012, 0, lumiere('#ffe2ae', 1.2));
    }
  };
  const ventilateur = (g, o) => {
    const { w, h } = o, m = metal(o.c2), l = w / 2 - 0.08;
    cyl(g, 0.06, 0.06, 0.03, 0, h - 0.03, 0, m, 24);
    cyl(g, 0.012, 0.012, h - 0.16, 0, 0.14, 0, m, 10);
    cyl(g, 0.11, 0.12, 0.1, 0, 0.07, 0, m, 32);
    boule(g, 0.2, 0.14, 0.2, 0, 0.07, 0, lumiere('#fff6e4', 0.7));
    for (let i = 0; i < 4; i++) {
      const s = decale(g, 0, 0.12, 0, (q) => box(q, l, 0.01, 0.13, 0.08 + l / 2, 0, 0, bois(o.c1), 0.004));
      s.rotation.y = (i / 4) * tour;
    }
  };
  const bougies = (g, o) => {
    const { w, d, h } = o;
    [[-0.26, -0.12, 1, 0.42], [0.22, -0.16, 0.72, 0.46], [0.02, 0.24, 0.5, 0.5]].forEach(([x, z, k, r]) => {
      const rr = (r * Math.min(w, d)) / 2, ht = k * h - 0.035;
      cyl(g, rr, rr, ht, x * w, 0, z * d, mat(o.c1, 0.7), 24);
      boule(g, 0.013, 0.034, 0.013, x * w, ht + 0.018, z * d, lumiere('#ffb347', 1.6));
    });
  };

  // ================================================================ plantes
  // feuille : ovale plat, courbé, du point de départ vers la direction donnée
  const feuille = (g, l, large, x, y, z, cap, pente, m) => {
    const p = new T.PlaneGeometry(large, l, 6, 8), q = p.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const k = q.getY(i) / l + 0.5, u = (q.getX(i) / large) * 2;
      q.setXYZ(i, (u * large * Math.pow(Math.sin(Math.PI * Math.min(0.995, 0.06 + k * 0.94)), 0.75)) / 2, k * l * (1 - 0.1 * k), -(k * k) * l * 0.32 + u * u * large * 0.12);
    }
    p.computeVertexNormals();
    const f = new T.Mesh(p, m), s = new T.Group();
    f.rotation.x = Math.PI / 2 - pente;
    f.scale.z = -1;
    s.add(f);
    s.rotation.y = cap;
    s.position.set(x, y, z);
    g.add(s);
    return s;
  };
  // plante à grandes feuilles portées par des tiges
  const grandesFeuilles = (g, o, p) => {
    const { w, d, h } = o, q = p || {}, n = q.n || 9, r = Math.min(w, d) / 2, hp = Math.min(0.34, h * 0.28), l = r * (q.l || 0.8), lg = l * (q.large || 0.85);
    pot(g, r * 0.5, hp, o.c2);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, k = (i + 0.5) / n, y = hp + (h - hp - l * 0.55) * (0.25 + 0.75 * k), e = r * (0.42 - 0.3 * k), x = Math.sin(a) * e, z = Math.cos(a) * e;
      tube(g, [Math.sin(a) * r * 0.1, hp - 0.01, Math.cos(a) * r * 0.1], [x, y, z], 0.006, mat(U.shade(o.c1, -0.1), 0.8));
      feuille(g, l, lg, x, y, z, a, 0.35 + 0.6 * k, double(U.shade(o.c1, ((i % 3) - 1) * 0.08), 0.6));
    }
  };
  // palmier : un stipe et des palmes en éventail
  const palmier = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, hp = Math.min(0.34, h * 0.2), y = h * 0.52, n = 9, m = double(o.c1, 0.7);
    pot(g, r * 0.42, hp, o.c2);
    tube(g, [0, hp - 0.01, 0], [0, y, 0], 0.03, mat('#7a5a3c', 0.95));
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, k = i / n, l = r * 1.02, haut = (h - y) * (0.35 + 0.62 * k), pt = (t) => [Math.sin(a) * l * t * (1 - 0.35 * k), y + haut * Math.sin(t * Math.PI * 0.62) - (1 - k) * 0.12 * t * t, Math.cos(a) * l * t * (1 - 0.35 * k)];
      for (let j = 0; j < 8; j++) {
        const p0 = pt(j / 8), p1 = pt((j + 1) / 8);
        tube(g, p0, p1, 0.004, m);
        if (j) for (const s of cotes) feuille(g, 0.2 * (1.15 - j / 9), 0.03, p0[0], p0[1], p0[2], a + s * 1.05, 0.1, m);
      }
    }
  };
  // langue de belle-mère : lames dressées
  const lames = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, hp = h * 0.3, n = 11, m = [double(o.c1, 0.6), double(U.shade(o.c1, 0.18), 0.6)];
    pot(g, r * 0.95, hp, o.c2);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, e = r * 0.6 * Math.sqrt(i / n), l = (h - hp) * (1 - 0.35 * ((i * 5) % 7) / 7);
      const f = cyl(g, 0.004, r * 0.17, l, Math.sin(a) * e, hp - 0.01, Math.cos(a) * e, m[i % 2], 8);
      f.scale.z = 0.25;
      f.rotation.y = a;
    }
  };
  const cactus = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, hp = h * 0.24, m = mat(o.c1, 0.8), e = r * 0.42, bras = (s, y, l) => {
      tube(g, [0, y, 0], [s * (r - e * 0.65), y, 0], e * 0.55, m);
      cyl(g, e * 0.6, e * 0.6, l, s * (r - e * 0.65), y, 0, m, 16);
      boule(g, e * 1.2, e * 1.2, e * 1.2, s * (r - e * 0.65), y + l, 0, m);
      boule(g, e * 1.2, e * 1.2, e * 1.2, s * (r - e * 0.65), y, 0, m);
    };
    pot(g, r * 0.85, hp, o.c2);
    cyl(g, e, e * 0.95, h - hp - e, 0, hp - 0.01, 0, m, 20);
    boule(g, 2 * e, 2 * e, 2 * e, 0, h - e, 0, m);
    bras(1, h * 0.5, h * 0.22);
    bras(-1, h * 0.42, h * 0.2);
  };
  // petit arbre : tronc et houppier fait de touffes ; p.rond : taillé en boule
  const arbre = (g, o, p) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, hp = Math.min(0.36, h * 0.22), n = p && p.rond ? 0 : 13, y = h - r, m = [mat(o.c1, 0.95, 0, { flatShading: true }), mat(U.shade(o.c1, 0.14), 0.95, 0, { flatShading: true })];
    pot(g, Math.min(r * 0.62, 0.2), hp, o.c2);
    tube(g, [0, hp - 0.01, 0], [0, y, 0], 0.018, mat('#7b6650', 0.95));
    if (!n) return void boule(g, 2 * r, 2 * r, 2 * r, 0, y, 0, m[0]);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, k = i / (n - 1), t = r * (0.72 - 0.1 * (i % 3)), e = (r - t / 2) * Math.sqrt(1 - (2 * k - 1) ** 2), yy = h - t / 2 - k * (2 * r - t) * 0.95;
      boule(g, t, t * 0.8, t, Math.cos(a) * e, yy, Math.sin(a) * e, m[i % 2]);
      tube(g, [0, Math.max(hp, yy - r * 0.5), 0], [Math.cos(a) * e * 0.8, yy, Math.sin(a) * e * 0.8], 0.006, mat('#7b6650', 0.95));
    }
  };
  // plante retombante, suspendue au plafond (p.suspendue) ou posée sur une étagère
  const retombante = (g, o, p) => {
    const { w, d, h } = o, s = p && p.suspendue, r = Math.min(w, d) / 2, hp = 0.15, y = s ? h * 0.52 : h - hp - 0.07, m = [double(o.c1, 0.7), double(U.shade(o.c1, 0.16), 0.7)];
    decale(g, 0, y, 0, (q) => pot(q, r * 0.6, hp, o.c2));
    if (s) for (let i = 0; i < 3; i++) { const a = (i / 3) * tour; tube(g, [Math.cos(a) * r * 0.6, y + hp - 0.01, Math.sin(a) * r * 0.6], [0, h - 0.005, 0], 0.003, mat('#cdbd9c', 1)); }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * tour, l = (y + hp) * (0.55 + 0.45 * (((i * 5) % 7) / 6)), k = 7;
      for (let j = 0; j <= k; j++) {
        const t = j / k, e = r * (0.55 + 0.36 * Math.min(1, t * 2.4)), yy = Math.max(0.03, y + hp + 0.03 - t * l);
        const f = boule(g, 0.055, 0.012, 0.045, Math.cos(a + t * 0.4) * (e - 0.02), yy, Math.sin(a + t * 0.4) * (e - 0.02), m[(i + j) % 2], 8);
        f.rotation.set(0.7 * Math.sin(a), 0, -0.7 * Math.cos(a));
      }
    }
    for (let i = 0; i < 7; i++) boule(g, 0.09, 0.05, 0.09, Math.cos(i * 0.9) * r * 0.35, y + hp + 0.03, Math.sin(i * 0.9) * r * 0.35, m[i % 2], 10);
  };
  const bouquet = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, hv = h * 0.5, fleurs = [o.c1, U.shade(o.c1, 0.3), '#f4efe4'];
    vaseProfil(g, r * 0.5, hv, o.c2);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, e = (r - 0.035) * Math.sqrt(i / 13), x = Math.cos(a) * e, z = Math.sin(a) * e, y = h - 0.035 - (i / 13) * h * 0.18;
      tube(g, [x * 0.2, hv - 0.03, z * 0.2], [x, y, z], 0.003, mat(FEUILLE, 0.9));
      if (i % 4 === 3) feuille(g, 0.1, 0.045, x * 0.8, y - 0.07, z * 0.8, a, 0.4, double(FEUILLE));
      boule(g, 0.07, 0.06, 0.07, x, y, z, mat(fleurs[i % 3], 0.9, 0, { flatShading: true }));
    }
  };
  const herbes = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, hv = h * 0.42;
    vaseProfil(g, r * 0.62, hv, o.c2);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, e = (r - 0.03) * Math.sqrt((i + 1) / 16), y = h - 0.09 - ((i * 7) % 5) * h * 0.035, x = Math.cos(a) * e, z = Math.sin(a) * e;
      tube(g, [0, hv - 0.05, 0], [x, y, z], 0.0025, mat('#b9a67c', 1));
      boule(g, 0.04, 0.17, 0.04, x, y + 0.005, z, mat(i % 2 ? o.c1 : U.shade(o.c1, 0.12), 1));
    }
  };
  function vaseProfil(g, r, h, c) {
    return revolution(g, [[0.001, 0], [r * 0.6, 0], [r * 0.95, h * 0.28], [r, h * 0.45], [r * 0.62, h * 0.78], [r * 0.5, h * 0.9], [r * 0.62, h], [r * 0.52, h], [r * 0.4, h * 0.9]], double(c, 0.45));
  }
  const vases = (g, o, p) => {
    const { w, d, h } = o, trio = p && p.trio;
    if (!trio) return void vaseProfil(g, Math.min(w, d) / 2, h, o.c1);
    [[-0.29, -0.1, 0.21, 1, o.c1], [0.06, 0.14, 0.18, 0.6, o.c2], [0.32, -0.12, 0.18, 0.78, U.shade(o.c1, 0.25)]].forEach(([x, z, r, k, c]) => decale(g, x * w, 0, z * d, (s) => vaseProfil(s, Math.min(r * w, d * 0.36), k * h, c)));
  };
  const sapin = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, n = 6, m = mat(o.c1, 0.95, 0, { flatShading: true }), boules = [o.c2, '#d9b24c', '#e9e7e2'];
    cyl(g, r * 0.3, r * 0.24, 0.16, 0, 0, 0, mat('#7a5a3c', 0.9), 20);
    cyl(g, 0.03, 0.035, h * 0.2, 0, 0.12, 0, mat('#5f4630', 1), 12);
    const bas = 0.22, k = (h - bas - 0.08) / n;
    for (let i = 0; i < n; i++) {
      const ri = r * (1 - i / (n + 0.6)), y = bas + i * k;
      cyl(g, ri * 0.14, ri, k * 1.65 > h - 0.08 - y ? h - 0.08 - y : k * 1.65, 0, y, 0, m, 14);
      const nb = Math.max(4, Math.round(ri * 16));
      for (let j = 0; j < nb; j++) { const a = (j / nb) * tour + i * 0.7; boule(g, 0.055, 0.055, 0.055, Math.cos(a) * ri * 0.86, y + 0.045, Math.sin(a) * ri * 0.86, mat(boules[(i + j) % 3], 0.25, 0.4)); }
    }
    const e = new T.Mesh(new T.OctahedronGeometry(0.055), lumiere('#ffe08a', 0.8));
    e.position.y = h - 0.055;
    g.add(e);
  };

  // ================================================================ murs, miroirs, textiles
  const miroirRond = (g, o) => {
    const c = couche(g, 0.5, o.d * 0.8, 0, o.h / 2, -o.d * 0.1, mat(o.c1, 0.4, 0.4), 'z'), v = couche(g, 0.5, o.d * 0.5, 0, o.h / 2, o.d * 0.25, miroir(), 'z');
    for (const [x, k] of [[c, 1], [v, 0.93]]) x.geometry = new T.CylinderGeometry(0.5 * k, 0.5 * k, k === 1 ? o.d * 0.8 : o.d * 0.5, 56);
    c.scale.set(o.w, 1, o.h);
    v.scale.set(o.w, 1, o.h);
  };
  const soleil = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, h) / 2, m = mat(o.c1, 0.4, 0.5), n = 28;
    for (let i = 0; i < n; i++) { const a = (i / n) * tour, l = i % 2 ? r - 0.008 : r * 0.78; tube(g, [Math.cos(a) * r * 0.4, h / 2 + Math.sin(a) * r * 0.4, -d * 0.2], [Math.cos(a) * l, h / 2 + Math.sin(a) * l, -d * 0.2], 0.007, m); }
    couche(g, r * 0.48, d * 0.7, 0, h / 2, -d * 0.15, m, 'z');
    couche(g, r * 0.42, d * 0.4, 0, h / 2, d * 0.3, miroir(), 'z');
  };
  const horloge = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, h) / 2, n = mat('#1d1f22', 0.6), z = d / 2;
    couche(g, r, d * 0.9, 0, h / 2, -d * 0.05, mat(o.c2, 0.45, 0.3), 'z');
    couche(g, r * 0.92, d * 0.9, 0, h / 2, 0, mat(o.c1, 0.7), 'z');
    for (let i = 0; i < 12; i++) { const a = (i / 12) * tour, k = i % 3 ? 0.8 : 0.74; tube(g, [Math.sin(a) * r * k, h / 2 + Math.cos(a) * r * k, z * 0.92], [Math.sin(a) * r * 0.86, h / 2 + Math.cos(a) * r * 0.86, z * 0.92], 0.004, n); }
    tube(g, [0, h / 2, z * 0.94], [-r * 0.42, h / 2 + r * 0.25, z * 0.94], 0.006, n);
    tube(g, [0, h / 2, z * 0.94], [r * 0.38, h / 2 + r * 0.6, z * 0.94], 0.004, n);
  };
  // ---- tableaux où l'on écrit et où l'on punaise
  // panneau entouré d'un cadre ; rend l'épaisseur du cadre, et l'avant du panneau
  function panneau(g, o, p, m) {
    const { w, h } = o, e = Math.min(0.02, w / 6, h / 6), z = -o.d / 2, c = mat(o.c2, 0.4, 0.3);
    box(g, w - e, h - e, p * 0.6, 0, e / 2, z + p * 0.3, m);
    for (const y of [0, h - e]) box(g, w, e, p, 0, y, z + p / 2, c);
    for (const s of cotes) box(g, e, h - 2 * e, p, (s * (w - e)) / 2, e, z + p / 2, c);
    return { e, z: z + p * 0.6 };
  }
  const FEUTRES = ['#1f2023', '#2458b8', '#c4342b', '#2f8f4e'], POSTITS = ['#f7e27a', '#f5b8c4', '#a9d8f0', '#bfe3a8', '#fdfdfb'];
  const tableauBlanc = (g, o, q) => {
    const { w, h, d } = o, { e, z } = panneau(g, o, d * 0.35, mat(o.c1, 0.12)), l = Math.min(0.4, w * 0.6), hasard = seeded(3), trait = (x, y, lt, ht, c) => box(g, lt, ht, 0.001, x, y, z, mat(c, 0.7));
    // rebord, avec ses feutres et sa brosse
    box(g, l, Math.min(0.012, h / 8), d * 0.65, 0, 0, d * 0.175, mat(o.c2, 0.4, 0.3));
    if (l > 0.2) {
      FEUTRES.forEach((c, i) => {
        const f = cyl(g, 0.007, 0.007, 0.11, 0, 0, 0, mat(c, 0.5), 12);
        f.rotation.z = Math.PI / 2;
        f.position.set(-l / 2 + 0.075, 0.019 + (i > 1 ? 0.013 : 0), d * (i % 2 ? 0.1 : 0.32));
      });
      box(g, 0.1, 0.03, d * 0.45, l / 2 - 0.07, 0.012, d * 0.2, mat('#3c3f44', 0.8), 0.004);
    }
    // des lignes alignées à gauche, sous un titre
    if (q.contenu === 'ecrit') for (let y = h - 0.14, i = 0; y > 0.15; y -= 0.075, i++) {
      const long = w * 0.84 * (0.35 + hasard() * 0.6);
      trait(-w * 0.42 + long / 2, y, long, i ? 0.006 : 0.012, FEUTRES[i ? i % 2 : 2]);
    }
    if (q.contenu === 'planning') {
      const L = w - 2 * e - 0.04, bas = 0.09, H = h - bas - e - 0.03, n = Math.max(1, Math.round(H / 0.13));
      if (H > 0.05) {
        for (let i = 0; i <= 7; i++) trait(-L / 2 + (i * L) / 7, bas, 0.003, H, FEUTRES[0]);
        for (let i = 0; i <= n; i++) trait(0, bas + (i * H) / n, L, 0.003, FEUTRES[0]);
        for (let i = 0; i < n * 2; i++) trait(-L / 2 + ((Math.floor(hasard() * 7) + 0.5) * L) / 7, bas + ((Math.floor(hasard() * n) + 0.35) * H) / n, L / 11, 0.018, FEUTRES[1 + Math.floor(hasard() * 3)]);
      }
    }
  };
  const tableauLiege = (g, o, q) => {
    const { w, h, d } = o, { e, z } = panneau(g, o, d, mat(o.c1, 0.95)), hasard = seeded(9), L = w - 2 * e, H = h - 2 * e;
    // grains du liège
    for (let i = 0; i < 70; i++) box(g, 0.006, 0.004, 0.0006, (hasard() - 0.5) * L * 0.96, e + hasard() * H * 0.96, z, mat(U.shade(o.c1, i % 2 ? -0.18 : 0.15), 0.95));
    if (q.contenu === 'vide') return;
    // un papier par case, un peu de travers
    const nx = Math.max(1, Math.floor(L / 0.17)), ny = Math.max(1, Math.floor(H / 0.19));
    for (let i = 0; i < nx * ny; i++) {
      if (hasard() < 0.25) continue;
      const grand = hasard() < 0.3, lp = Math.min(grand ? 0.11 : 0.076, (L / nx) * 0.7), hp = Math.min(grand ? 0.15 : 0.076, (H / ny) * 0.7), x = -L / 2 + ((i % nx) + 0.5) * (L / nx), y = e + (Math.floor(i / nx) + 0.5) * (H / ny);
      const papier = new T.Mesh(new T.BoxGeometry(lp, hp, 0.001), mat(grand ? POSTITS[4] : POSTITS[Math.floor(hasard() * 4)], 0.9));
      papier.position.set(x, y, z + 0.0015);
      papier.rotation.z = (hasard() - 0.5) * 0.16;
      g.add(papier);
      boule(g, 0.01, 0.01, 0.008, x, y + hp * 0.4, z + 0.003, mat(FEUTRES[1 + Math.floor(hasard() * 3)], 0.4));
    }
  };
  const tableau = (labels, contenus, depart, dessin, c2) => () => Object.assign(reglable([listeDeChoix({})('contenu', 'Dessus', contenus, depart)], null, dessin), { sym: 'wall', labels, wall: true, elev: 1, c2 });

  // composition de cadres : positions et tailles en fraction de l'ensemble
  const cadres = (g, o, p) => {
    const { w, d, h } = o, t = [o.c1, '#c98f6a', '#e3ddd0', '#5a6b61', '#d9b98a', '#33363b'];
    const plan = p && p.trio ? [[0, 0, 0.31, 1], [0.345, 0, 0.31, 1], [0.69, 0, 0.31, 1]] : [[0, 0.36, 0.38, 0.64], [0, 0, 0.38, 0.32], [0.42, 0.5, 0.28, 0.5], [0.42, 0, 0.28, 0.46], [0.74, 0.62, 0.26, 0.38], [0.74, 0.12, 0.26, 0.46]];
    plan.forEach(([x, y, l, k], i) => {
      const lw = l * w, lh = k * h, cx = -w / 2 + x * w + lw / 2, m = Math.min(0.05, lw * 0.14);
      box(g, lw, lh, d * 0.8, cx, y * h, -d * 0.1, mat(o.c2, 0.6));
      box(g, lw - 0.03, lh - 0.03, d * 0.2, cx, y * h + 0.015, d * 0.36, mat('#f4f2ec', 0.9));
      box(g, lw - 0.03 - 2 * m, lh - 0.03 - 2 * m, d * 0.08, cx, y * h + 0.015 + m, d * 0.46, mat(t[i % 6], 0.9));
    });
  };
  const macrame = (g, o) => {
    const { w, d, h } = o, m = tissu(o.c1), n = 2 * Math.max(4, Math.round(w / 0.07)) + 1;
    couche(g, 0.012, w, 0, h - 0.012, 0, bois(o.c2));
    for (let i = 0; i < n; i++) {
      const k = Math.abs((i + 0.5) / n - 0.5) * 2, l = (h - 0.03) * (1 - 0.45 * k);
      cyl(g, 0.011, 0.011, l, (((i + 0.5) / n) * 2 - 1) * w * 0.46, h - 0.02 - l, 0.011 - d / 2, m, 8);
    }
    for (let j = 0; j < 4; j++) for (const s of cotes) tube(g, [s * w * 0.42, h - 0.1 - j * 0.09, d / 2 - 0.009], [0, h - 0.24 - j * 0.09, d / 2 - 0.009], 0.009, tissu(o.c1, 0.06));
  };
  // store : enrouleur (toile lisse) ou vénitien (p.lames)
  const store = (g, o, p) => {
    const { w, d, h } = o, m = mat(o.c1, 0.8);
    box(g, w, 0.05, d, 0, h - 0.05, 0, mat(U.shade(o.c1, -0.08), 0.6), 0.008);
    if (p && p.lames) {
      const n = Math.round((h - 0.08) / 0.045);
      for (let i = 0; i < n; i++) box(g, w - 0.01, 0.004, Math.min(0.045, d - 0.005), 0, 0.03 + (i * (h - 0.09)) / n, 0, m).rotation.x = 0.5;
      for (const x of cotes) box(g, 0.012, h - 0.05, 0.002, x * w * 0.32, 0, 0.012, tissu(o.c1, -0.12));
    } else box(g, w - 0.03, h - 0.04, 0.004, 0, 0.012, 0, m);
    box(g, w - 0.02, 0.022, 0.024, 0, 0, 0, mat(U.shade(o.c1, -0.08), 0.6), 0.006);
  };
  const voilage = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 1, 0, { transparent: true, opacity: 0.5 }), n = Math.max(4, Math.round(w / 0.07));
    for (let i = 0; i < n; i++) cyl(g, d * 0.36, d * 0.36, h - 0.03, -w / 2 + ((i + 0.5) * w) / n, 0, (i % 2 ? 1 : -1) * d * 0.13, m, 10);
    couche(g, 0.011, w, 0, h - 0.012, 0, metal(o.c2));
  };
  const doubleRideau = (g, o) => {
    const { w, h } = o, l = w * 0.24;
    for (const s of cotes) decale(g, s * (w / 2 - l / 2 - 0.02), 0, 0, (q) => {
      const n = Math.max(3, Math.round(l / 0.07));
      for (let i = 0; i < n; i++) cyl(q, o.d * 0.4, o.d * 0.4, h - 0.03, -l / 2 + ((i + 0.5) * l) / n, 0, (i % 2 ? 1 : -1) * o.d * 0.09, tissu(o.c1), 10);
    });
    couche(g, 0.012, w, 0, h - 0.014, 0, metal(o.c2));
    for (const s of cotes) boule(g, 0.04, 0.04, 0.04, s * (w / 2 - 0.02), h - 0.02, 0, metal(o.c2));
  };
  // tapis à motifs : 'losanges' (berbère), 'rayures' ou 'orient' (médaillon et bordures)
  const tapisMotif = (g, o, p) => {
    const { w, d, h } = o, a = tissu(o.c1), b = tissu(o.c2), y = h, pave = (l, k, x, z, m, haut, tourne) => { const q = box(g, l, 0.004, k, x, y - 0.004 + (haut || 0), z, m); if (tourne) q.rotation.y = Math.PI / 4; };
    box(g, w, h, d, 0, 0, 0, a);
    if (p.motif === 'rayures') {
      const n = Math.round(d / 0.16);
      for (let i = 0; i < n; i += 2) pave(w, d / n, 0, -d / 2 + ((i + 0.5) * d) / n, b, 0.002);
    } else if (p.motif === 'losanges') {
      const nx = Math.max(2, Math.round(w / 0.5)), nz = Math.max(2, Math.round(d / 0.5)), px = w / nx, pz = d / nz, trait = (x1, z1, x2, z2) => { const q = box(g, Math.hypot(x2 - x1, z2 - z1), 0.004, 0.022, (x1 + x2) / 2, y - 0.002, (z1 + z2) / 2, b); q.rotation.y = -Math.atan2(z2 - z1, x2 - x1); };
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = -w / 2 + (i + 0.5) * px, z = -d / 2 + (j + 0.5) * pz, u = px / 2 - 0.015, v = pz / 2 - 0.015;
        trait(x - u, z, x, z - v); trait(x, z - v, x + u, z); trait(x + u, z, x, z + v); trait(x, z + v, x - u, z);
      }
    } else {
      const creme = tissu('#e6d8bd'), k = Math.min(w, d);
      pave(w - 0.1, d - 0.1, 0, 0, b, 0.001);
      pave(w - 0.3, d - 0.3, 0, 0, creme, 0.002);
      pave(w - 0.34, d - 0.34, 0, 0, a, 0.003);
      pave(k * 0.36, k * 0.36, 0, 0, b, 0.004, true);
      pave(k * 0.27, k * 0.27, 0, 0, creme, 0.005, true);
      pave(k * 0.18, k * 0.18, 0, 0, a, 0.006, true);
      for (const x of cotes) for (const z of cotes) pave(k * 0.12, k * 0.12, x * (w / 2 - 0.17 - k * 0.12), z * (d / 2 - 0.17 - k * 0.12), creme, 0.004, true);
    }
  };
  const coussins = (g, o, p) => {
    const { w, d, h } = o, n = (p && p.n) || 1, l = Math.min(h, w), t = [o.c1, o.c2];
    for (let i = 0; i < n; i++) {
      const c = box(g, l, l, 0.14, 0, 0, 0, tissu(t[i % 2]), 0.065);
      c.position.set(n > 1 ? -w / 2 + l / 2 + (i * (w - l)) / (n - 1) : 0, l / 2, -d / 2 + 0.09 + i * 0.05);
      c.rotation.x = -0.12;
    }
  };
  const paravent = (g, o) => {
    const { w, d, h } = o, n = Math.max(3, Math.round(w / 0.42)), pas = w / n, a = Math.atan2(d - 0.03, pas), l = pas / Math.cos(a), m = bois(o.c1);
    for (let i = 0; i < n; i++) {
      const s = decale(g, -w / 2 + (i + 0.5) * pas, 0, 0, (q) => {
        for (const x of cotes) box(q, 0.028, h, 0.022, x * (l / 2 - 0.014), 0, 0, m);
        for (const y of [0.1, h * 0.52, h - 0.04]) box(q, l - 0.05, 0.035, 0.02, 0, y, 0, m);
        box(q, l - 0.05, h - 0.16, 0.006, 0, 0.12, 0, tissu(o.c2));
      });
      s.rotation.y = (i % 2 ? -1 : 1) * a;
    }
  };

  // ================================================================ objets
  const porteManteau = (g, o) => {
    const { w, d, h } = o, m = bois(o.c1), r = Math.min(w, d) / 2;
    cyl(g, 0.017, 0.022, h - 0.02, 0, 0.02, 0, m, 16);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * tour, c = Math.cos(a), s = Math.sin(a);
      tube(g, [0, 0.12, 0], [c * (r - 0.012), 0.012, s * (r - 0.012)], 0.012, m);
      tube(g, [0, h - 0.18, 0], [c * r * 0.62, h - 0.06, s * r * 0.62], 0.009, m);
      tube(g, [0, h - 0.52, 0], [c * r * 0.42, h - 0.42, s * r * 0.42], 0.009, m);
    }
    boule(g, 0.045, 0.045, 0.045, 0, h - 0.022, 0, m);
  };
  const livres = (g, o) => {
    const { w, d, h } = o, n = Math.max(3, Math.round(h / 0.035)), t = [o.c1, '#e3ddd0', '#5a6b61', o.c2, '#2f3f55'];
    for (let i = 0; i < n; i++) {
      const l = w * (1 - ((i * 3) % 4) * 0.05), k = d * (1 - ((i * 5) % 3) * 0.06), e = h / n;
      box(g, l, e - 0.002, k, 0, i * e, 0, mat(t[i % 5], 0.7));
      box(g, l - 0.01, e - 0.012, 0.004, 0, i * e + 0.005, k / 2, mat('#f3efe4', 0.9));
    }
  };
  const panier = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, n = 8, m = [mat(o.c1, 0.95), mat(U.shade(o.c1, -0.1), 0.95)];
    for (let i = 0; i < n; i++) { const c = cyl(g, r - 0.004, r - 0.01, (h * 0.86) / n, 0, (i * h * 0.86) / n, 0, m[i % 2], 32); c.scale.set(w / (2 * r), 1, d / (2 * r)); }
    boule(g, w * 0.86, h * 0.34, d * 0.86, 0, h * 0.83, 0, tissu(o.c2));
  };
  const globeTerre = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2 - 0.012, y = h - r - 0.014, m = mat(DORE, 0.35, 0.7);
    cyl(g, r * 0.6, r * 0.66, 0.02, 0, 0, 0, bois(o.c2), 28);
    cyl(g, 0.012, 0.014, h - 2 * r - 0.03, 0, 0.02, 0, m, 12);
    boule(g, 2 * r, 2 * r, 2 * r, 0, y, 0, mat(o.c1, 0.45));
    for (const [x, yy, z, k] of [[0.5, 0.35, 0.72, 0.6], [-0.6, 0.2, 0.7, 0.5], [0.1, -0.45, 0.82, 0.45], [-0.2, 0.6, -0.7, 0.7], [0.7, -0.2, -0.6, 0.5]]) boule(g, r * k, r * k * 0.8, r * k, x * r * 0.76, y + yy * r * 0.8, z * r * 0.76, mat('#b9a56b', 0.7));
    const a = new T.Mesh(new T.TorusGeometry(r + 0.006, 0.006, 8, 48), m);
    a.position.y = y;
    a.rotation.y = 0.4;
    g.add(a);
  };
  const sculpture = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.75), r = Math.min(w, h * 0.72) / 2 - 0.03;
    box(g, w * 0.5, h * 0.12, d, 0, 0, 0, mat(o.c2, 0.6), 0.004);
    const a = new T.Mesh(new T.TorusGeometry(r, Math.min(0.03, d * 0.35), 16, 48), m);
    a.position.y = h - r - 0.03;
    a.scale.x = w / 2 / (r + 0.03);
    g.add(a);
    boule(g, r * 0.7, r * 0.7, Math.min(d * 0.9, r * 0.7), 0, h - r - 0.03, 0, m);
    cyl(g, 0.012, 0.012, h - 2 * r - 0.06 - h * 0.12 + 0.03, 0, h * 0.12, 0, m, 12);
  };
  const aquarium = (g, o) => {
    const { w, d, h } = o, bas = h * 0.56, n = 9;
    B.cabinet(g, { w, d, h: bas, c1: o.c1, c2: o.c1 }, { plinth: 0.05, colW: 0.5, handle: false });
    const eau = box(g, w - 0.012, h - bas - 0.09, d - 0.012, 0, bas + 0.012, 0, mat('#8cc7d6', 0.1, 0, { transparent: true, opacity: 0.38, depthWrite: false }));
    eau.userData.noShadow = true;
    box(g, w - 0.014, 0.05, d - 0.014, 0, bas + 0.004, 0, mat('#c9b48a', 1));
    for (let i = 0; i < n; i++) {
      const x = -w * 0.42 + ((i * 0.84) / (n - 1)) * w, l = (h - bas) * (0.3 + 0.35 * (((i * 5) % 7) / 6));
      cyl(g, 0.003, 0.018, l, x, bas + 0.05, -d * 0.2 + (i % 3) * d * 0.1, mat(i % 2 ? '#4f8a4a' : '#7ba84f', 0.8), 8);
      if (i % 3 === 1) boule(g, 0.05, 0.026, 0.014, x + 0.05, bas + l * 0.9 + 0.06, d * 0.12, mat('#e5792b', 0.5));
    }
    for (const x of cotes) for (const z of cotes) box(g, 0.008, h - bas - 0.05, 0.008, x * (w / 2 - 0.004), bas, z * (d / 2 - 0.004), mat('#1d1f22', 0.5));
    box(g, w, 0.055, d, 0, h - 0.055, 0, mat('#1d1f22', 0.5), 0.006);
  };
  // arbre à chat : socle, deux mâts en corde, niche, plateaux et panier en haut
  const arbreChat = (g, o) => {
    const { w, d, h } = o, p = tissu(o.c1), corde = mat(o.c2, 1), e = 0.04, x1 = -w * 0.28, x2 = w * 0.28, z = -d * 0.18, plateau = (l, k, x, y, zz) => box(g, l, e, k, x, y, zz, p, 0.015);
    box(g, w, 0.05, d, 0, 0, 0, p, 0.012);
    cyl(g, 0.045, 0.045, h - 0.24, x1, 0.05, z, corde, 20);
    cyl(g, 0.045, 0.045, h * 0.66, x2, 0.05, z, corde, 20);
    const n = { l: w * 0.56, h: h * 0.2, p: d * 0.7, y: h * 0.3 };
    for (const y of [n.y, n.y + n.h]) box(g, n.l, 0.025, n.p, w * 0.2, y, 0, p, 0.008);
    for (const s of cotes) box(g, 0.025, n.h, n.p, w * 0.2 + s * (n.l / 2 - 0.0125), n.y, 0, p, 0.008);
    box(g, n.l, n.h, 0.025, w * 0.2, n.y, -n.p / 2 + 0.0125, p, 0.008);
    plateau(w * 0.52, d * 0.62, x1 + w * 0.04, h * 0.2, 0);
    plateau(w * 0.5, d * 0.6, x1 + w * 0.03, h * 0.6, 0);
    plateau(w * 0.48, d * 0.62, w * 0.24, h * 0.05 + h * 0.66, 0);
    const r = Math.min(w * 0.52, d * 0.8) / 2;
    decale(g, x1 + r * 0.1, h - 0.2, 0, (s) => {
      cyl(s, r, r * 0.86, 0.045, 0, 0, 0, p, 32);
      const a = new T.Mesh(new T.TorusGeometry(r - 0.045, 0.045, 12, 36), p);
      a.rotation.x = Math.PI / 2;
      a.position.y = 0.09;
      s.add(a);
    });
    box(g, w * 0.4, h * 0.28, 0.016, w * 0.24, h * 0.71, -d * 0.24, p, 0.006);
  };
  const chatCouche = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, a = new T.Mesh(new T.TorusGeometry(0.5 - 0.11, 0.11, 14, 40), tissu(o.c1));
    a.rotation.x = Math.PI / 2;
    a.scale.set(w, d, h / 0.22);
    a.position.y = h / 2;
    g.add(a);
    boule(g, r * 1.5, h * 0.5, r * 1.5, 0, h * 0.26, 0, tissu(o.c2));
  };
  const etagereCubes = (g, o) => {
    const { w, d, h } = o, n = 3, l = w / (n + 0.4), m = bois(o.c1), e = 0.016;
    for (let i = 0; i < n; i++) {
      const c = Math.min(l, h * 0.62), x = -w / 2 + c / 2 + (i * (w - c)) / (n - 1), y = i % 2 ? h - c : 0;
      for (const s of cotes) box(g, e, c, d, x + s * (c / 2 - e / 2), y, 0, m);
      for (const yy of [0, c - e]) box(g, c - 2 * e, e, d, x, y + yy, 0, m);
    }
    decale(g, -w / 2 + 0.12, e, 0, (s) => vaseProfil(s, 0.035, 0.13, o.c2));
  };
  const etagereCadre = (g, o) => {
    const { w, d, h } = o, m = metal(o.c2), n = 3;
    for (const x of cotes) for (const z of cotes) box(g, 0.012, h, 0.012, x * (w / 2 - 0.006), 0, z * (d / 2 - 0.006), m);
    for (const y of [0, h - 0.012]) {
      for (const z of cotes) box(g, w, 0.012, 0.012, 0, y, z * (d / 2 - 0.006), m);
      for (const x of cotes) box(g, 0.012, 0.012, d, x * (w / 2 - 0.006), y, 0, m);
    }
    for (let i = 0; i < n; i++) box(g, w - 0.024, 0.018, d - 0.004, 0, 0.012 + (i * (h - 0.04)) / n, 0, bois(o.c1));
  };

  const AB = ['Abat-jour', 'Pied'], PL = ['Feuillage', 'Pot'], suspendu = (h) => ({ elev: 2.5 - h, c2: '#26282b' }), mural = (y, c2) => ({ elev: y, wall: true, ...(c2 ? { c2 } : {}) });
  Object.assign(FORMES, {
    lampeArc: forme('lampeArc', AB, arc, { c2: '#26282b' }),
    trepied: forme('lamp', AB, trepied, { c2: CHENE }),
    liseuse: forme('lampeArc', ['Métal'], liseuse),
    globe: forme('lamp', ['Globe', 'Monture'], globe),
    papier: forme('lamp', ['Papier'], papier),
    rotin: forme('lamp', ['Fibres'], rotin),
    barreSusp: forme('barreSusp', ['Abat-jour', 'Barre'], barre),
    lustre: forme('lamp', ['Métal'], lustre),
    plafonnier: forme('lamp', ['—', 'Monture'], plafonnier),
    railSpots: forme('barreSusp', ['Métal'], rail),
    applique: forme('lamp', ['Abat-jour', 'Monture'], applique, mural(1.55, DORE)),
    champignon: forme('lamp', ['Verre'], champignon, { elev: 0.5 }),
    guirlande: forme('wall', ['—'], guirlande, mural(1.95)),
    ventilateur: forme('ventilateur', ['Pales', 'Moteur'], ventilateur),
    bougies: forme('rect', ['Cire'], cale(bougies), { elev: 0.75 }),
    grandesFeuilles: forme('plant', PL, cale(grandesFeuilles), { c2: CERAMIQUE }),
    palmier: forme('plant', PL, cale(palmier), { c2: '#c4a578' }),
    lames: forme('plant', PL, lames, { c2: CERAMIQUE }),
    cactus: forme('plant', PL, cale(cactus), { c2: TERRE }),
    arbre: forme('plant', PL, arbre, { c2: TERRE }),
    retombante: forme('plant', PL, cale(retombante), { c2: CERAMIQUE }),
    bouquet: forme('plant', ['Fleurs', 'Vase'], cale(bouquet), { c2: '#d9e2e2', elev: 0.75 }),
    herbes: forme('plant', ['Herbes', 'Vase'], cale(herbes), { c2: TAUPE }),
    vases: forme('round', ['Vase'], vases, { elev: 0.75 }),
    sapin: forme('plant', ['Branches', 'Boules'], sapin, { c2: '#b3262e' }),
    miroirRond: forme('wall', ['Cadre'], miroirRond, mural(1.2)),
    soleil: forme('wall', ['Métal'], soleil, mural(1.3)),
    horloge: forme('wall', ['Cadran', 'Cadre'], horloge, mural(1.6, '#26282b')),
    cadres: forme('wall', ['Œuvres', 'Cadres'], cadres, mural(1.2, '#2b2d30')),
    tableauBlanc: tableau(['Surface', 'Cadre'], [['vide', 'Rien'], ['ecrit', 'Des notes au feutre'], ['planning', 'Un planning']], 'vide', tableauBlanc, '#b9bdc2'),
    tableauLiege: tableau(['Liège', 'Cadre'], [['vide', 'Rien'], ['notes', 'Des papiers punaisés']], 'notes', tableauLiege, CHENE),
    macrame: forme('wall', ['Corde', 'Bâton'], macrame, mural(1.1, CHENE_FONCE)),
    store: forme('wall', ['Store'], store, mural(1.0)),
    voilage: forme('wall', ['Voile', 'Tringle'], voilage, mural(0.03, '#8b8f93')),
    doubleRideau: forme('wall', ['Tissu', 'Tringle'], doubleRideau, mural(0.03, '#26282b')),
    tapisMotif: forme('rug', ['Fond', 'Motif'], tapisMotif, { flat: true }),
    coussins: forme('rect', ['Coussin', 'Coussin'], coussins, { elev: 0.45 }),
    paravent: forme('paravent', ['Cadre', 'Toile'], paravent),
    porteManteau: forme('lamp', ['Bois'], porteManteau),
    livres: forme('rect', ['Couvertures', 'Couvertures'], livres, { elev: 0.45, c2: '#c98f6a' }),
    panierPlaid: forme('round', ['Panier', 'Plaid'], panier, { c2: '#e9e3d6' }),
    globeTerre: forme('round', ['Océans', 'Socle'], globeTerre, { elev: 0.75, c2: CHENE_FONCE }),
    sculpture: forme('rect', ['Sculpture', 'Socle'], sculpture, { elev: 0.75, c2: CHENE_FONCE }),
    aquarium: forme('cab', ['Meuble'], aquarium),
    arbreChat: forme('rect', ['Peluche', 'Corde'], arbreChat, { c2: '#c9a877' }),
    panierChat: forme('rugRound', ['Bord', 'Coussin'], chatCouche, { c2: '#efe9dd' }),
    etagereCubes: forme('wall', ['Bois', 'Vase'], etagereCubes, mural(1.4, TERRE)),
    etagereCadre: forme('wall', ['Tablettes', 'Cadre'], etagereCadre, mural(1.1, '#26282b')),
  });

  // ================================================================ symboles de plan
  SYM.lampeArc = (ctx, f) => {
    const r = f.d / 2, x0 = -f.w / 2 + r * 0.8, x1 = f.w / 2 - r;
    ln(ctx, x0, 0, x1, 0);
    for (const [x, k] of [[x0, 0.6], [x1, 1]]) decalePlan(ctx, x, () => SYM.round(ctx, { w: 2 * r * k, d: 2 * r * k }));
  };
  // dessine sur le plan en décalant de x, puis remet le repère en place
  function decalePlan(ctx, x, dessin) {
    ctx.save();
    ctx.translate(x, 0);
    dessin();
    ctx.restore();
  }
  SYM.barreSusp = (ctx, f) => {
    const n = Math.max(3, Math.round(f.w / 0.35)), r = Math.min(f.d, f.w / n - 0.03) / 2;
    body(ctx, { w: f.w, d: Math.min(0.06, f.d) }, 0.01);
    for (let i = 0; i < n; i++) decalePlan(ctx, -f.w / 2 + r + (i * (f.w - 2 * r)) / (n - 1), () => SYM.round(ctx, { w: 2 * r, d: 2 * r }));
  };
  SYM.ventilateur = (ctx, f) => {
    for (let i = 0; i < 2; i++) body(ctx, i ? { w: 0.13, d: f.d } : { w: f.w, d: 0.13 }, 0.03);
    SYM.round(ctx, { w: 0.24, d: 0.24 });
  };
  SYM.paravent = (ctx, f) => {
    const n = Math.max(3, Math.round(f.w / 0.42)), z = f.d / 2 - 0.015;
    for (let i = 0; i < n; i++) ln(ctx, -f.w / 2 + (i * f.w) / n, i % 2 ? -z : z, -f.w / 2 + ((i + 1) * f.w) / n, i % 2 ? z : -z);
  };

  // Dimensions courantes en cm : largeur, profondeur, hauteur. Les luminaires de plafond finissent à 2,50 m du sol.
  gamme('g_', 'deco', [
    ['Lampadaire arc', 130, 36, 200, 'lampeArc', NOIR], ['Lampadaire trépied', 52, 52, 150, 'trepied', '#efe6d2'], ['Liseuse sur pied', 48, 26, 150, 'liseuse', NOIR], ['Lampe de bureau articulée', 42, 18, 45, 'liseuse', '#b9362c', null, { elev: 0.75 }], ['Lampe champignon', 26, 26, 32, 'champignon', '#e8a06a'], ['Lampe globe à poser', 25, 25, 25, 'globe', '#fff3df', null, { elev: 0.5 }],
    ['Suspension globe', 35, 35, 90, 'globe', '#fff3df', null, suspendu(0.9)], ['Suspension en papier', 55, 55, 85, 'papier', '#f7f2e4', null, suspendu(0.85)], ['Suspension en rotin', 55, 55, 80, 'rotin', '#c4a06a', null, suspendu(0.8)], ['Trois suspensions sur barre', 100, 24, 90, 'barreSusp', NOIR, null, suspendu(0.9)], ['Quatre suspensions décalées', 120, 24, 110, 'barreSusp', DORE, { n: 4, decale: true }, suspendu(1.1)], ['Lustre à bougies', 70, 70, 85, 'lustre', DORE, null, suspendu(0.85)],
    ['Plafonnier', 40, 40, 9, 'plafonnier', '#fff6e4', null, { elev: 2.41, c2: CERAMIQUE }], ['Rail de spots', 120, 12, 18, 'railSpots', NOIR, null, { elev: 2.32 }], ['Ventilateur de plafond', 132, 132, 36, 'ventilateur', NOYER, null, { elev: 2.14, c2: '#26282b' }], ['Applique murale', 18, 24, 28, 'applique', '#efe6d2'], ['Guirlande lumineuse', 250, 5, 35, 'guirlande', '#ffe2ae'], ['Bougies', 24, 18, 18, 'bougies', '#f4ecd8'],
    ['Monstera', 85, 85, 120, 'grandesFeuilles', '#3f7446', { n: 10, l: 0.72, large: 0.9 }], ['Ficus lyrata', 65, 65, 165, 'grandesFeuilles', '#4d7f42', { n: 20, l: 0.95, large: 0.72 }], ["Palmier d'intérieur", 100, 100, 175, 'palmier', '#5b8a4c'], ['Sansevieria', 26, 26, 75, 'lames', '#4c7a4e'], ['Cactus', 32, 32, 85, 'cactus', '#5a8a55'], ['Olivier en pot', 75, 75, 170, 'arbre', '#8a9c78'], ['Buis en boule', 42, 42, 80, 'arbre', '#4a7040', { rond: true }],
    ['Plante suspendue', 40, 40, 100, 'retombante', '#5f9250', { suspendue: true }, { elev: 1.5 }], ["Plante retombante d'étagère", 32, 32, 60, 'retombante', '#5f9250', null, { elev: 1.2 }], ['Bouquet de fleurs', 32, 32, 42, 'bouquet', '#d8707f'], ['Herbes de pampa', 50, 50, 120, 'herbes', '#d9c7a4'], ['Trio de vases', 42, 22, 32, 'vases', TERRE, { trio: true }, { c2: '#e3ddd0' }], ['Grand vase', 30, 30, 55, 'vases', SAUGE, null, { elev: 0 }], ['Sapin de Noël', 110, 110, 185, 'sapin', '#2f5b3a'],
    ['Miroir rond', 70, 4, 70, 'miroirRond', NOIR], ['Grand miroir en pied', 70, 4, 170, 'mirror', '#e6eef2', null, { elev: 0.05, c2: CHENE }], ['Miroir soleil', 80, 4, 80, 'soleil', DORE], ['Horloge murale', 45, 5, 45, 'horloge', '#f4f2ec'], ['Mur de cadres', 160, 3, 100, 'cadres', '#486d8a'], ['Trois affiches', 165, 3, 70, 'cadres', '#8fa08a', { trio: true }], ['Tenture en macramé', 70, 4, 100, 'macrame', '#ece3cf'], ['Étagères cubes murales', 110, 20, 60, 'etagereCubes', CHENE], ['Étagère murale à cadre', 60, 20, 70, 'etagereCadre', CHENE],
    ['Tableau blanc Veleda horizontal', 120, 6, 90, 'tableauBlanc', '#fbfcfc'], ['Tableau blanc Veleda vertical', 60, 6, 90, 'tableauBlanc', '#fbfcfc'], ['Tableau en liège horizontal', 90, 2, 60, 'tableauLiege', '#c69a63'], ['Tableau en liège vertical', 60, 2, 90, 'tableauLiege', '#c69a63'],
    ['Tapis berbère', 200, 290, 1.5, 'tapisMotif', '#efe9db', { motif: 'losanges' }, { c2: '#3a3632' }], ["Tapis d'Orient", 170, 240, 1.2, 'tapisMotif', '#8c2f2b', { motif: 'orient' }, { c2: '#27374f' }], ['Tapis à rayures', 140, 200, 1.2, 'tapisMotif', '#e6dfd0', { motif: 'rayures' }, { c2: '#6f8791' }], ['Tapis de couloir', 80, 250, 1.2, 'tapisMotif', '#7d8a86', { motif: 'orient' }, { c2: '#3e4a48' }],
    ['Voilage', 140, 9, 245, 'voilage', '#ffffff'], ['Paire de rideaux', 220, 12, 245, 'doubleRideau', SAUGE], ['Store enrouleur', 120, 6, 150, 'store', '#e3ddd0'], ['Store vénitien', 120, 6, 150, 'store', '#c9a271', { lames: true }], ['Paravent', 160, 32, 170, 'paravent', CHENE_FONCE, null, { c2: '#f0ebdf' }],
    ['Coussin', 45, 18, 45, 'coussins', '#c98f6a'], ['Trio de coussins', 100, 28, 45, 'coussins', SAUGE, { n: 3 }, { c2: '#e3ddd0' }], ['Pile de livres', 26, 19, 14, 'livres', '#a8442f'], ['Panier à plaid', 45, 45, 42, 'panierPlaid', '#c4a578'], ['Globe terrestre', 30, 30, 42, 'globeTerre', '#5f8ea3'], ['Sculpture', 26, 10, 38, 'sculpture', '#e9e4d8'],
    ['Porte-manteau sur pied', 50, 50, 178, 'porteManteau', CHENE], ['Aquarium sur meuble', 100, 42, 130, 'aquarium', BLANC], ['Arbre à chat', 60, 50, 145, 'arbreChat', BEIGE], ['Panier pour chat ou chien', 60, 60, 18, 'panierChat', TAUPE],
  ]);
})();
