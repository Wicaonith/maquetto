/* Rubrique Sport : appareils et matériel. Formes simplifiées, repère décrit dans catalog.js (dos en -z, sol à y = 0) */
(function () {
  'use strict';
  const S3D = window.S3D, C = S3D.Catalog, T = window.THREE;
  const { gamme, FORMES, SYM, mat, chrome, box, cyl, tube, body, ln, ell, emprise } = C.atelier;
  const NOIR = '#1f2124', ANTHRACITE = '#3a3d42', GRIS = '#8f9499', BLEU = '#2b5c9e', ROUGE = '#c2242b', GOMME = () => mat('#121314', 0.95);
  const cotes = [-1, 1];

  // ---------------------------------------------------------------- pièces communes
  // disque ou cylindre couché, axe en x (`axe` = 'z' : axe vers l'avant)
  function disque(g, r, e, x, y, z, m, seg, axe) {
    const c = cyl(g, r, r, e, 0, 0, 0, m, seg || 32);
    if (axe === 'z') c.rotation.x = Math.PI / 2;
    else c.rotation.z = Math.PI / 2;
    c.position.set(x, y, z);
    return c;
  }
  // un anneau de rayon r et d'épaisseur e, vu de face ; plan : 'sol' le couche, 'cote' le met de profil
  function anneau(g, r, e, x, y, z, m, plan) {
    const a = new T.Mesh(new T.TorusGeometry(r, e, 10, 36), m);
    if (plan === 'sol') a.rotation.x = Math.PI / 2;
    else if (plan === 'cote') a.rotation.y = Math.PI / 2;
    a.position.set(x, y, z);
    g.add(a);
    return a;
  }
  // une boule étirée aux mesures w, h, d, centrée en (x, y, z)
  function boule(g, w, h, d, x, y, z, m) {
    const b = new T.Mesh(new T.SphereGeometry(0.5, 32, 20), m);
    b.scale.set(w, h, d);
    b.position.set(x, y, z);
    g.add(b);
    return b;
  }
  // deux barres au sol, devant et derrière
  const patins = (g, w, d, m) => cotes.forEach((s) => box(g, w, 0.05, 0.07, 0, 0, s * (d / 2 - 0.035), m, 0.015));
  const console_ = (g, l, y, z, m) => {
    box(g, l, 0.18, 0.05, 0, y, z, m, 0.015);
    box(g, l * 0.7, 0.09, 0.004, 0, y + 0.06, z + 0.026, mat('#4f86a8', 0.3));
  };
  // haltère couché : axe en x ou en z
  function haltere(g, x, y, z, l, r, axe) {
    const e = l * 0.28;
    disque(g, 0.014, l * 0.5, x, y, z, chrome(), 12, axe);
    for (const s of cotes) disque(g, r, e, x + (axe === 'z' ? 0 : (s * (l - e)) / 2), y, z + (axe === 'z' ? (s * (l - e)) / 2 : 0), GOMME(), 6, axe);
  }

  // ---------------------------------------------------------------- appareils
  const tapisCourse = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.55, 0.2), z0 = -d / 2, x = w / 2 - 0.03;
    for (const z of [z0 + 0.12, d / 2 - 0.12]) box(g, w - 0.02, 0.05, 0.08, 0, 0, z, GOMME());
    box(g, w * 0.9, 0.11, d - 0.04, 0, 0.05, 0.02, m, 0.02);
    box(g, w * 0.62, 0.006, d - 0.4, 0, 0.16, 0.17, GOMME());
    for (const s of cotes) {
      box(g, w * 0.12, 0.02, d - 0.4, s * w * 0.38, 0.16, 0.17, mat(c2, 0.8));
      tube(g, [s * x, 0.08, z0 + 0.3], [s * x, h - 0.1, z0 + 0.12], 0.026, m);
      tube(g, [s * x, h * 0.7, z0 + 0.16], [s * x, h * 0.7, z0 + Math.min(0.6, d * 0.35)], 0.02, GOMME());
    }
    box(g, w * 0.86, 0.09, 0.3, 0, 0.16, z0 + 0.19, m, 0.03);
    box(g, w, 0.15, 0.08, 0, h - 0.15, z0 + 0.09, m, 0.02);
    box(g, w * 0.55, 0.09, 0.004, 0, h - 0.12, z0 + 0.132, mat('#4f86a8', 0.3));
  };

  const velo = (g, { w, d, h, c1, c2 }, allonge) => {
    const m = mat(c1, 0.5, 0.2), a = mat(c2, 0.6), z0 = -d / 2, zr = z0 + Math.min(0.34, d * 0.36), yr = 0.36;
    patins(g, w, d, GOMME());
    tube(g, [0, 0.07, z0 + 0.05], [0, 0.07, d / 2 - 0.05], 0.035, m);
    disque(g, Math.min(0.26, d * 0.28), 0.14, 0, yr, zr, m);
    disque(g, 0.13, 0.15, 0, yr, zr, a);
    for (const s of cotes) {
      tube(g, [s * 0.09, yr, zr], [s * 0.09, yr + s * 0.13, zr + 0.08], 0.012, chrome());
      box(g, 0.1, 0.025, 0.08, s * 0.15, yr + s * 0.13 - 0.012, zr + 0.08, GOMME());
    }
    tube(g, [0, yr, zr], [0, h - 0.12, z0 + 0.14], 0.035, m);
    console_(g, 0.26, h - 0.18, z0 + 0.12, m);
    if (allonge) {
      // assise basse et dossier, comme sur un siège
      const zs = d / 2 - 0.42;
      box(g, 0.1, 0.4, 0.3, 0, 0.05, zs, m, 0.03);
      box(g, 0.42, 0.09, 0.42, 0, 0.45, zs, a, 0.04);
      box(g, 0.4, 0.5, 0.08, 0, 0.55, d / 2 - 0.2, a, 0.04);
      for (const s of cotes) tube(g, [s * (w / 2 - 0.03), 0.62, zs - 0.16], [s * (w / 2 - 0.03), 0.62, zs + 0.16], 0.018, GOMME());
      tube(g, [-w / 2 + 0.03, 0.5, zs], [w / 2 - 0.03, 0.5, zs], 0.015, m);
      return;
    }
    const zs = d / 2 - 0.24, ys = Math.min(0.95, h * 0.68);
    tube(g, [0, 0.12, zr + 0.18], [0, ys - 0.05, zs], 0.03, m);
    box(g, 0.2, 0.08, 0.27, 0, ys - 0.08, zs, a, 0.035);
    for (const s of cotes) tube(g, [s * 0.2, h - 0.2, z0 + 0.14], [s * 0.2, h - 0.14, z0 + 0.36], 0.016, GOMME());
    tube(g, [-0.2, h - 0.2, z0 + 0.14], [0.2, h - 0.2, z0 + 0.14], 0.016, m);
  };

  const elliptique = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.5, 0.2), a = mat(c2, 0.6), z0 = -d / 2, r = Math.min(0.3, d * 0.2), zr = z0 + r + 0.06, x = w / 2 - 0.03;
    patins(g, w * 0.92, d, GOMME());
    tube(g, [0, 0.07, z0 + 0.05], [0, 0.07, d / 2 - 0.05], 0.035, m);
    disque(g, r, 0.16, 0, r + 0.08, zr, m);
    disque(g, r * 0.5, 0.17, 0, r + 0.08, zr, a);
    tube(g, [0, r, zr], [0, h * 0.86, zr - 0.05], 0.04, m);
    console_(g, 0.28, h * 0.86, zr - 0.05, m);
    for (const s of cotes) {
      const y = 0.32 + s * 0.07, zp = zr + r + 0.3 + s * 0.08;
      tube(g, [s * 0.13, r + 0.08 + s * 0.12, zr], [s * 0.13, y, zp + 0.1], 0.02, m);
      box(g, 0.14, 0.04, 0.34, s * 0.14, y, zp, a, 0.015);
      tube(g, [s * x, y, zp - 0.12], [s * x, h * 0.55, zr], 0.018, m); // bras mobile, de la pédale à la poignée
      tube(g, [s * x, h * 0.55, zr], [s * x, h - 0.02, zr + 0.14], 0.02, GOMME());
      tube(g, [s * 0.1, y + 0.01, zp - 0.12], [s * x, y + 0.01, zp - 0.12], 0.014, m);
      tube(g, [0, h * 0.55, zr], [s * x, h * 0.55, zr], 0.016, m);
    }
  };

  const rameur = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.5, 0.2), a = mat(c2, 0.6), z0 = -d / 2, y = h * 0.45, r = Math.min(0.2, h * 0.36), zs = d * 0.18;
    box(g, w, 0.05, 0.07, 0, 0, z0 + 0.12, GOMME(), 0.015);
    box(g, w * 0.7, 0.05, 0.07, 0, 0, d / 2 - 0.06, GOMME(), 0.015);
    disque(g, r, 0.16, 0, r + 0.05, z0 + r, m);
    tube(g, [0, r, z0 + r], [0, h - 0.12, z0 + r + 0.05], 0.025, m);
    box(g, 0.2, 0.13, 0.04, 0, h - 0.13, z0 + r + 0.08, m, 0.01);
    box(g, 0.07, 0.06, d - 2 * r, 0, y - 0.06, r, chrome());
    tube(g, [0, 0.04, d / 2 - 0.06], [0, y - 0.03, d / 2 - 0.06], 0.022, m);
    box(g, 0.3, 0.06, 0.24, 0, y, zs, a, 0.025);
    for (const s of cotes) {
      const p = box(g, 0.11, 0.3, 0.025, s * 0.13, y - 0.12, z0 + 2 * r + 0.14, GOMME());
      p.rotation.x = -0.6;
    }
    tube(g, [-Math.min(0.24, w * 0.4), y + 0.1, z0 + 2 * r + 0.06], [Math.min(0.24, w * 0.4), y + 0.1, z0 + 2 * r + 0.06], 0.015, GOMME());
  };

  // ---------------------------------------------------------------- musculation
  const banc = (g, { w, d, h, c1, c2 }, inclinable) => {
    const m = mat(c2, 0.45, 0.4), pad = mat(c1, 0.8), l = Math.min(0.3, w * 0.85), y = h - 0.07;
    for (const s of cotes) {
      box(g, w, 0.045, 0.05, 0, 0, s * (d / 2 - 0.12), m, 0.01);
      tube(g, [0, 0.03, s * (d / 2 - 0.12)], [0, y, s * (d / 2 - 0.26)], 0.024, m);
    }
    box(g, 0.05, 0.05, d * 0.8, 0, y - 0.05, 0, m);
    if (!inclinable) box(g, l, 0.07, d, 0, y, 0, pad, 0.025);
    else {
      box(g, l, 0.07, d * 0.68, 0, y, -d * 0.16, pad, 0.025);
      box(g, l, 0.07, d * 0.3, 0, y, d * 0.35, pad, 0.025);
    }
  };

  const rack = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.5, 0.4), x = w / 2 - 0.03, z0 = -d / 2, zp = z0 + Math.min(0.5, d * 0.4), hr = h * 0.62, r = 0.016;
    for (const s of cotes) {
      box(g, 0.06, 0.05, d, s * x, 0, 0, m);
      box(g, 0.06, h - 0.05, 0.06, s * x, 0.05, zp, m);
      tube(g, [s * x, 0.05, z0 + 0.04], [s * x, h * 0.75, zp], 0.022, m);
      box(g, 0.05, 0.06, d / 2 - zp - 0.12, s * x, 0.6, (d / 2 - 0.12 + zp) / 2, m); // bras de sécurité
      box(g, 0.05, 0.05, 0.12, s * x, hr, zp + 0.09, mat(c2, 0.7)); // support de barre
      box(g, 0.05, 0.12, 0.02, s * x, hr, zp + 0.15, mat(c2, 0.7));
      for (let i = 0; i < 12; i++) disque(g, 0.011, 0.002, s * x, 0.35 + ((h - 0.55) * i) / 11, zp + 0.031, GOMME(), 10, 'z');
    }
    box(g, w - 0.06, 0.05, 0.05, 0, 0.05, z0 + 0.03, m);
    tube(g, [-x, h - 0.03, zp], [x, h - 0.03, zp], r + 0.006, m);
  };

  const chaiseRomaine = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.5, 0.4), pad = mat(c2, 0.8), x = 0.3, z0 = -d / 2, zp = z0 + 0.3, yd = Math.min(1.17, h * 0.56);
    for (const s of cotes) {
      box(g, 0.06, 0.05, d, s * (w / 2 - 0.03), 0, 0, m);
      tube(g, [s * (w / 2 - 0.03), 0.04, zp], [s * x, h * 0.4, zp], 0.028, m);
      tube(g, [s * x, h * 0.4, zp], [s * x, h - 0.04, zp], 0.028, m);
      tube(g, [s * x, h - 0.04, zp], [s * x, h - 0.025, zp + 0.42], 0.025, m);
      tube(g, [s * x, yd - 0.05, zp], [s * x, yd - 0.05, zp + 0.55], 0.022, m);
      tube(g, [s * x, yd - 0.02, zp + 0.55], [s * x, yd + 0.12, zp + 0.55], 0.018, GOMME());
      box(g, 0.1, 0.05, 0.3, s * x, yd - 0.02, zp + 0.24, pad, 0.02);
      tube(g, [s * 0.12, h - 0.025, zp + 0.42], [s * (w / 2 - 0.02), h - 0.025, zp + 0.42], 0.018, m);
    }
    box(g, w - 0.06, 0.05, 0.05, 0, 0, z0 + 0.03, m);
    box(g, 2 * x, 0.05, 0.05, 0, h * 0.4, zp, m);
    box(g, 0.3, 0.6, 0.06, 0, yd - 0.28, zp + 0.05, pad, 0.025);
    tube(g, [-0.12, h - 0.025, zp + 0.42], [0.12, h - 0.025, zp + 0.42], 0.018, m);
  };

  const rangePoids = (g, { w, d, h, c1 }) => {
    const m = mat(c1, 0.5, 0.4), rangs = [[h * 0.2, d / 2 - 0.16], [h * 0.55, 0], [h * 0.84, -d / 2 + 0.16]];
    for (const s of cotes) {
      box(g, 0.04, 0.04, d, s * (w / 2 - 0.02), 0, 0, m);
      tube(g, [s * (w / 2 - 0.02), 0.03, d / 2 - 0.05], [s * (w / 2 - 0.02), h - 0.02, -d / 2 + 0.06], 0.02, m);
    }
    rangs.forEach(([y, z], i) => {
      box(g, w - 0.04, 0.02, 0.26, 0, y, z, m);
      const n = Math.max(1, Math.floor((w - 0.08) / 0.15)), r = 0.062 - i * 0.012;
      for (let k = 0; k < n; k++) haltere(g, -w / 2 + 0.06 + ((k + 0.5) * (w - 0.12)) / n, y + 0.02 + r, z, 0.24, r, 'z');
    });
  };

  const halteres = (g, { w, d, h }) => {
    const r = h / Math.sqrt(3); // têtes hexagonales posées à plat
    for (const s of cotes) haltere(g, 0, h / 2, s * (d / 2 - r), w, r);
  };

  const kettlebell = (g, { w, d, h, c1 }) => {
    const m = mat(c1, 0.6, 0.3), hb = h * 0.68;
    boule(g, w, hb, d, 0, hb / 2, 0, m);
    cyl(g, w * 0.3, w * 0.32, 0.01, 0, 0, 0, m);
    anneau(g, w * 0.32, w * 0.07, 0, h - w * 0.39, 0, m);
  };

  const barre = (g, { w, h }) => {
    const y = h / 2;
    disque(g, 0.014, w, 0, y, 0, chrome(), 16);
    for (const s of cotes) {
      disque(g, 0.025, 0.4, s * (w / 2 - 0.2), y, 0, chrome(), 16);
      disque(g, h / 2, 0.05, s * (w / 2 - 0.4), y, 0, GOMME(), 40);
      disque(g, h * 0.36, 0.04, s * (w / 2 - 0.35), y, 0, mat(ROUGE, 0.7), 40);
    }
  };

  // ---------------------------------------------------------------- jeux, boxe, tapis
  const pingpong = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.6), blanc = mat('#f4f4f2', 0.6), pied = mat(c2, 0.5, 0.3), e = 0.025, l = 0.02;
    for (const s of cotes) {
      box(g, w / 2 - 0.004, e, d, (s * w) / 4, h - e, 0, m);
      box(g, l, 0.001, d, s * (w / 2 - l / 2), h, 0, blanc);
      box(g, w, 0.001, l, 0, h, s * (d / 2 - l / 2), blanc);
      box(g, w * 0.46, 0.05, 0.03, (s * w) / 4, h - e - 0.05, d / 2 - 0.12, pied);
      box(g, w * 0.46, 0.05, 0.03, (s * w) / 4, h - e - 0.05, -d / 2 + 0.12, pied);
      for (const z of [-d / 2 + 0.12, d / 2 - 0.12]) for (const x of [w * 0.07, w * 0.4]) tube(g, [s * x, 0, z], [s * x, h - e - 0.03, z], 0.018, pied);
      tube(g, [0, h - 0.04, s * (d / 2 - 0.01)], [0, h + 0.1525, s * (d / 2 - 0.01)], 0.008, pied);
    }
    box(g, w, 0.001, 0.006, 0, h, 0, blanc);
    box(g, 0.004, 0.14, d - 0.02, 0, h + 0.004, 0, mat('#20242a', 0.9, 0, { transparent: true, opacity: 0.55 }));
    box(g, 0.008, 0.012, d - 0.02, 0, h + 0.14, 0, blanc);
  };
  const pingpongPliee = (g, { w, d, h, c1, c2 }) => {
    const pied = mat(c2, 0.5, 0.3);
    for (const s of cotes) {
      box(g, w, h - 0.12, 0.025, 0, 0.12, s * 0.09, mat(c1, 0.6));
      box(g, 0.04, 0.04, d - 0.04, s * (w / 2 - 0.12), 0.08, 0, pied);
      box(g, w * 0.7, 0.05, 0.03, 0, h * 0.5, s * 0.06, pied);
      for (const z of cotes) disque(g, 0.05, 0.03, s * (w / 2 - 0.12), 0.05, z * (d / 2 - 0.05), GOMME(), 20);
    }
  };

  const sac = (g, { w, h, c1, c2 }) => {
    const m = mat(c1, 0.6), haut = h * 0.82, r = w / 2;
    cyl(g, r, r, haut - 0.03, 0, 0.015, 0, m, 40);
    cyl(g, r, r * 0.92, 0.015, 0, 0, 0, m, 40);
    for (const y of [0.12, 0.85]) cyl(g, r + 0.002, r + 0.002, 0.05, 0, haut * y, 0, mat(c2, 0.7), 40);
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) tube(g, [x * r * 0.9, haut - 0.02, z * r * 0.9], [0, h - 0.04, 0], 0.006, chrome());
    cyl(g, 0.02, 0.02, 0.05, 0, h - 0.05, 0, chrome(), 16);
  };
  const sacPied = (g, { w, h, c1, c2 }) => {
    const m = mat(c1, 0.6), r = Math.min(0.185, w * 0.24);
    cyl(g, w * 0.4, w / 2, 0.22, 0, 0, 0, mat(c2, 0.8), 40);
    cyl(g, 0.06, 0.08, 0.3, 0, 0.22, 0, GOMME(), 24);
    cyl(g, r, r, h - 0.45 - r, 0, 0.45, 0, m, 40);
    boule(g, 2 * r, 2 * r, 2 * r, 0, h - r, 0, m);
  };

  const natte = (g, { w, d, h, c1 }) => box(g, w, h, d, 0, 0, 0, mat(c1, 0.95));
  const ballon = (g, { w, d, h, c1 }) => boule(g, w, h, d, 0, h / 2, 0, mat(c1, 0.45));
  const step = (g, { w, d, h, c1, c2 }) => {
    for (const s of cotes) box(g, w * 0.2, h - 0.05, d, s * w * 0.4, 0, 0, mat(c2, 0.8), 0.02);
    box(g, w, 0.06, d, 0, h - 0.065, 0, mat(c2, 0.8), 0.02);
    box(g, w - 0.06, 0.005, d - 0.05, 0, h - 0.005, 0, mat(c1, 0.95));
  };
  const trampoline = (g, { w, d, h, c1, c2 }) => {
    const r = Math.min(w, d) / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      cyl(g, 0.016, 0.016, h - 0.03, Math.cos(a) * (r - 0.05), 0, Math.sin(a) * (r - 0.05), chrome(), 12);
    }
    cyl(g, r, r, 0.03, 0, h - 0.034, 0, mat(c1, 0.8), 48);
    cyl(g, r * 0.79, r * 0.79, 0.004, 0, h - 0.004, 0, mat(c2, 0.9), 48);
  };

  // p.arceau : hauteur du cercle ; p.ph : hauteur du panneau
  const panier = (g, { w, d, h, c1, c2 }, p) => {
    const m = mat(c2, 0.5, 0.3), z0 = -d / 2, r = Math.min(0.225, w * 0.24), zb = d / 2 - 2 * r - 0.1, bas = h - p.ph, y = bas + p.ph * 0.16;
    box(g, Math.min(w, 0.5), 0.13, Math.min(d * 0.7, 1.07), 0, 0, z0 + Math.min(d * 0.35, 0.535), mat(NOIR, 0.8), 0.04);
    tube(g, [0, 0.1, z0 + 0.2], [0, bas + p.ph * 0.3, z0 + 0.2], 0.035, m);
    for (const k of [0.25, 0.6]) tube(g, [0, bas + p.ph * (k - 0.1), z0 + 0.2], [0, bas + p.ph * k, zb], 0.018, m);
    box(g, w, p.ph, 0.03, 0, bas, zb, mat(c1, 0.4));
    box(g, w * 0.4, p.ph * 0.42, 0.004, 0, bas + p.ph * 0.22, zb + 0.016, mat(ROUGE, 0.6));
    box(g, w * 0.4 - 0.05, p.ph * 0.42 - 0.05, 0.004, 0, bas + p.ph * 0.22 + 0.025, zb + 0.018, mat(c1, 0.4));
    box(g, 0.1, 0.03, 0.1, 0, y - 0.02, zb + 0.06, mat(ROUGE, 0.6));
    anneau(g, r, 0.009, 0, y, zb + 0.09 + r, mat(ROUGE, 0.5, 0.3), 'sol');
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6, b = a + Math.PI / 12, f = 0.6, zc = zb + 0.09 + r;
      tube(g, [Math.cos(a) * r, y, zc + Math.sin(a) * r], [Math.cos(b) * r * f, y - r * 1.6, zc + Math.sin(b) * r * f], 0.004, mat('#f4f4f2', 0.9));
    }
  };

  const bicyclette = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.4, 0.3), n = mat(c2, 0.8), r = d * 0.195, zr = d / 2 - r - 0.012, y = r + 0.012;
    const guidon = [0, h - 0.06, -zr + 0.2], selle = [0, h - 0.1, zr * 0.42], pedalier = [0, y - 0.06, zr * 0.12], tete = [0, y + (h - y) * 0.6, -zr + 0.13];
    for (const s of cotes) {
      anneau(g, r, 0.012, 0, y, s * zr, GOMME(), 'cote');
      disque(g, 0.03, 0.06, 0, y, s * zr, chrome(), 16);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        tube(g, [0, y, s * zr], [0, y + Math.sin(a) * r, s * zr + Math.cos(a) * r], 0.002, chrome());
      }
    }
    const hautSelle = [0, selle[1] - 0.16, selle[2] - 0.03];
    for (const [a, b] of [[tete, pedalier], [tete, hautSelle], [pedalier, selle], [pedalier, [0, y, zr]], [hautSelle, [0, y, zr]], [guidon, tete], [tete, [0, y, -zr]]]) tube(g, a, b, 0.016, m);
    box(g, 0.15, 0.05, 0.25, 0, selle[1], selle[2], n, 0.02);
    tube(g, [-w / 2 + 0.02, h - 0.03, guidon[2]], [w / 2 - 0.02, h - 0.03, guidon[2]], 0.014, n);
    disque(g, 0.09, 0.01, 0.04, pedalier[1], pedalier[2], chrome());
  };

  // ---------------------------------------------------------------- symboles de plan (vus de dessus)
  const pave = (ctx, x, y, w, h) => {
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  };
  const rond = (ctx, x, y, r) => {
    ell(ctx, x, y, r, r);
    ctx.fill();
    ctx.stroke();
  };
  Object.assign(SYM, {
    tapisCourse(ctx, f) {
      body(ctx, f, 0.04);
      ctx.strokeRect(-f.w * 0.31, -f.d / 2 + 0.36, f.w * 0.62, f.d - 0.4);
      ln(ctx, -f.w / 2, -f.d / 2 + 0.16, f.w / 2, -f.d / 2 + 0.16);
    },
    appareil(ctx, f, px) {
      // vélo, elliptique ou rameur : patins, poutre, guidon et assise
      emprise(ctx, f, px);
      pave(ctx, 0, 0, 0.12, f.d - 0.08);
      for (const s of cotes) ln(ctx, -f.w / 2, s * (f.d / 2 - 0.035), f.w / 2, s * (f.d / 2 - 0.035));
      ln(ctx, -Math.min(0.24, f.w * 0.42), -f.d / 2 + 0.24, Math.min(0.24, f.w * 0.42), -f.d / 2 + 0.24);
      rond(ctx, 0, f.d / 2 - 0.26, 0.13);
    },
    banc(ctx, f, px) {
      emprise(ctx, f, px);
      pave(ctx, 0, 0, Math.min(0.3, f.w * 0.85), f.d);
    },
    rack(ctx, f, px) {
      const zp = -f.d / 2 + Math.min(0.5, f.d * 0.4);
      emprise(ctx, f, px);
      for (const s of cotes) pave(ctx, s * (f.w / 2 - 0.03), 0, 0.06, f.d);
      pave(ctx, 0, zp, f.w, 0.05);
    },
    barre(ctx, f) {
      ln(ctx, -f.w / 2, 0, f.w / 2, 0);
      for (const s of cotes) pave(ctx, s * (f.w / 2 - 0.38), 0, 0.09, f.d);
    },
    pingpong(ctx, f) {
      body(ctx, f, 0.01);
      ln(ctx, -f.w / 2, 0, f.w / 2, 0);
      ln(ctx, 0, -f.d / 2 - 0.03, 0, f.d / 2 + 0.03);
    },
    trampoline(ctx, f) {
      SYM.round(ctx, f);
      ell(ctx, 0, 0, f.w * 0.395, f.d * 0.395);
      ctx.stroke();
    },
    panier(ctx, f, px) {
      const r = Math.min(0.225, f.w * 0.24);
      emprise(ctx, f, px);
      pave(ctx, 0, -f.d / 2 + Math.min(f.d * 0.35, 0.535), Math.min(f.w, 0.5), Math.min(f.d * 0.7, 1.07));
      pave(ctx, 0, f.d / 2 - 2 * r - 0.1, f.w, 0.04);
      ell(ctx, 0, f.d / 2 - r - 0.01, r, r);
      ctx.stroke();
    },
    bicyclette(ctx, f, px) {
      emprise(ctx, f, px);
      pave(ctx, 0, 0, 0.05, f.d);
      ln(ctx, -f.w / 2, -f.d * 0.2, f.w / 2, -f.d * 0.2);
      rond(ctx, 0, f.d * 0.14, 0.08);
    },
  });

  // ---------------------------------------------------------------- modèles
  const forme = (sym, labels, build, plus) => (p) => Object.assign({ sym, labels, build: (g, o) => build(g, o, p) }, plus);
  Object.assign(FORMES, {
    tapisCourse: forme('tapisCourse', ['Bâti', 'Repose-pieds'], tapisCourse, { c2: GRIS }),
    velo: forme('appareil', ['Bâti', 'Selle'], velo, { c2: NOIR }),
    elliptique: forme('appareil', ['Bâti', 'Pédales'], elliptique, { c2: GRIS }),
    rameur: forme('appareil', ['Bâti', 'Siège'], rameur, { c2: NOIR }),
    banc: forme('banc', ['Coussins', 'Structure'], banc, { c2: ANTHRACITE }),
    rack: forme('rack', ['Acier', 'Supports'], rack, { c2: ROUGE }),
    chaiseRomaine: forme('rack', ['Acier', 'Coussins'], chaiseRomaine, { c2: '#26282b' }),
    rangePoids: forme('cab', ['Acier'], rangePoids),
    halteres: forme('rect', ['—'], halteres),
    kettlebell: forme('round', ['Fonte'], kettlebell),
    barre: forme('barre', ['—'], barre),
    pingpong: forme('pingpong', ['Plateau', 'Pieds'], pingpong, { c2: GRIS }),
    pingpongPliee: forme('table', ['Plateau', 'Pieds'], pingpongPliee, { c2: GRIS }),
    sac: forme('round', ['Sac', 'Bandes'], sac, { c2: '#e8e6e1' }),
    sacPied: forme('round', ['Sac', 'Socle'], sacPied, { c2: NOIR }),
    natte: forme('rect', ['Tapis'], natte, { flat: true }),
    ballon: forme('round', ['Ballon'], ballon),
    step: forme('table', ['Dessus', 'Socle'], step, { c2: ANTHRACITE }),
    trampoline: forme('trampoline', ['Bordure', 'Toile'], trampoline, { c2: NOIR }),
    panier: forme('panier', ['Panneau', 'Mât'], panier, { c2: ANTHRACITE }),
    bicyclette: forme('bicyclette', ['Cadre', 'Selle & guidon'], bicyclette, { c2: NOIR }),
  });

  // Dimensions relevées sur les fiches de Decathlon en décembre 2026 (longueur × largeur × hauteur en service). « cotes estimées » : aucune fiche
  // ne donnait l'encombrement complet. Même écriture que les autres gammes (gammes.js) : nom, l, p, h, forme, couleur, options.
  gamme('sp_', 'sport', [
    ['Tapis de course DOMYOS T900', 88, 185, 147, 'tapisCourse', NOIR], ['Tapis de course DOMYOS T540', 79, 177, 141, 'tapisCourse', NOIR], ['Tapis de course DOMYOS T520', 73, 163, 138, 'tapisCourse', NOIR],
    ['Tapis de marche DOMYOS TS100', 66, 135, 133, 'tapisCourse', ANTHRACITE],
    ["Vélo d'appartement DOMYOS EB 120", 54, 91, 130, 'velo', '#e9e9e7'], ["Vélo d'appartement DOMYOS EB 520", 63, 98, 164, 'velo', NOIR], ['Vélo semi-allongé DOMYOS EB Seat', 68, 163, 110, 'velo', NOIR, true],
    ['Elliptique DOMYOS EL 100', 60, 107, 141, 'elliptique', '#e9e9e7'], ['Elliptique DOMYOS EL 500', 68, 124, 155, 'elliptique', NOIR], ['Elliptique DOMYOS EL 520B', 63, 146, 159, 'elliptique', NOIR],
    ['Elliptique DOMYOS EL 900', 67, 195, 170, 'elliptique', NOIR], ['Elliptique pliable DOMYOS 700', 69, 220, 182, 'elliptique', NOIR],
    ['Rameur DOMYOS Essentiel 120', 65, 184, 51.5, 'rameur', NOIR], ['Rameur pliable DOMYOS 100', 42, 150, 62, 'rameur', ANTHRACITE],
    ['Banc de musculation CORENGTH 100', 35.5, 105, 40, 'banc', NOIR], ['Banc de musculation CORENGTH 900', 51, 141, 41, 'banc', NOIR, true],
    ['Rack de musculation CORENGTH 500', 111, 126, 214, 'rack', NOIR], ['Rack compact CORENGTH 100', 77, 127.5, 174.5, 'rack', NOIR], ['Chaise romaine CORENGTH 900', 112, 116, 213, 'chaiseRomaine', NOIR],
    ['Rack de rangement barres et poids CORENGTH', 76.5, 59, 84, 'rangePoids', NOIR],
    ['Paire d’haltères (cotes estimées)', 30, 36, 14, 'halteres', NOIR], ['Kettlebell (cotes estimées)', 18, 18, 27, 'kettlebell', NOIR], ['Barre olympique chargée (cotes estimées)', 220, 45, 45, 'barre', NOIR],
    ['Table de ping-pong PONGORI TTT 100', 274, 152, 76, 'pingpong', BLEU], ['Table de ping-pong PONGORI PPT 530 Medium', 200, 98, 76, 'pingpong', '#3d6f8f'], ['Table de ping-pong PONGORI PPT 530 Medium pliée', 113, 62, 126, 'pingpongPliee', '#3d6f8f'],
    ['Table de ping-pong PONGORI PPT 100 Small', 137, 65, 76, 'pingpong', NOIR],
    ['Sac de frappe OUTSHOCK 900 suspendu', 38, 38, 190, 'sac', NOIR, null, { elev: 0.6 }], ['Sac de frappe OUTSHOCK 32 kg suspendu', 32, 32, 155, 'sac', NOIR, null, { elev: 0.95 }], ['Sac de frappe sur pied OUTSHOCK', 80, 80, 180, 'sacPied', ROUGE],
    ['Tapis de yoga 173 × 61', 61, 173, 0.8, 'natte', '#7c2f45'], ['Tapis de yoga 200 × 75', 75, 200, 0.5, 'natte', GRIS], ['Tapis de protection VAN RYSEL 190 × 98', 98, 190, 0.6, 'natte', NOIR],
    ['Ballon de gym DOMYOS 65', 65, 65, 65, 'ballon', BLEU], ['Step DOMYOS Confort', 92, 32, 15, 'step', '#e2c33a'], ['Step DOMYOS 500', 90, 35, 12, 'step', GRIS], ['Step DOMYOS Essentiel', 72, 37, 16, 'step', '#d6618f'],
    ['Trampoline de fitness DOMYOS 100', 101, 101, 21.5, 'trampoline', BLEU],
    ['Panier de basket TARMAK B100, réglé à 2,20 m (cotes estimées)', 106, 150, 274, 'panier', '#f4f4f2', { ph: 0.64 }], ['Panier de basket enfant TARMAK K100 (cotes estimées)', 46.5, 85, 151, 'panier', '#f4f4f2', { ph: 0.37 }],
    ['Vélo adulte (cotes estimées)', 60, 175, 105, 'bicyclette', BLEU],
  ]);
})();
