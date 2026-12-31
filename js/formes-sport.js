/* Formes de la rubrique Sport & jeux : pièces communes aux appareils, puis musculation, cardio et jeux sans marque. Les modèles sont dans cat-sport.js.
   Repère décrit dans catalog.js : dos en -z, sol à y = 0. */
(function () {
  'use strict';
  const S3D = window.S3D, C = S3D.Catalog, T = window.THREE;
  const { FORMES, SYM, mat, glass, chrome, box, cyl, tube, body, ln, ell, emprise } = C.atelier;
  const NOIR = '#1f2124', ANTHRACITE = '#3a3d42', ROUGE = '#c2242b', GOMME = () => mat('#121314', 0.95);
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
  // barre de longueur w, axe en x, avec deux disques de chaque côté ; r : rayon des grands
  function barreChargee(g, w, r, y, z) {
    disque(g, 0.014, w, 0, y, z, chrome(), 16);
    for (const s of cotes) {
      disque(g, 0.025, 0.4, s * (w / 2 - 0.2), y, z, chrome(), 16);
      disque(g, r, 0.05, s * (w / 2 - 0.4), y, z, GOMME(), 40);
      disque(g, r * 0.72, 0.04, s * (w / 2 - 0.35), y, z, mat(ROUGE, 0.7), 40);
    }
  }
  // planche de largeur l et d'épaisseur e, tendue entre deux points [hauteur, z] ; x : son milieu
  function planche(g, l, e, a, b, m, x, r) {
    const dy = b[0] - a[0], dz = b[1] - a[1], p = box(g, l, e, Math.hypot(dy, dz), 0, 0, 0, m, r == null ? 0.025 : r);
    p.position.set(x || 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    p.rotation.x = -Math.atan2(dy, dz);
    return p;
  }
  // colonne de plaques de fonte entre ses deux guides
  function charge(g, x, z, h) {
    const n = 14, e = Math.min(0.045, (h * 0.5) / n);
    for (const s of cotes) tube(g, [x + s * 0.1, 0.06, z], [x + s * 0.1, h - 0.05, z], 0.011, chrome());
    for (let i = 0; i < n; i++) box(g, 0.29, e - 0.005, 0.1, x, 0.08 + i * e, z, GOMME());
  }
  const poulie = (g, x, y, z) => disque(g, 0.05, 0.025, x, y, z, GOMME(), 24);

  // ---------------------------------------------------------------- musculation
  // presse à cuisses à 45° : le siège à l'avant, le chariot sur ses rails vers l'arrière
  const presse = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.5, 0.4), pad = mat(c2, 0.8), z0 = -d / 2, x = w * 0.27, bas = [0.2, d * 0.1], haut = [h - 0.04, z0 + 0.12];
    const rail = (k, dx) => [dx, bas[0] + (haut[0] - bas[0]) * k, bas[1] + (haut[1] - bas[1]) * k];
    for (const s of cotes) {
      box(g, 0.06, 0.06, d, s * x, 0, 0, m);
      tube(g, rail(0, s * x), rail(1, s * x), 0.026, chrome());
      tube(g, [s * x, 0.05, haut[1]], rail(1, s * x), 0.032, m);
      tube(g, [s * x, 0.05, bas[1]], rail(0, s * x), 0.032, m);
    }
    for (const z of [z0 + 0.04, d / 2 - 0.04]) box(g, w, 0.05, 0.07, 0, 0, z, m, 0.01);
    tube(g, rail(1, -x), rail(1, x), 0.032, m);
    const chariot = new T.Group(), [, y, z] = rail(0.5, 0);
    box(chariot, w * 0.6, 0.46, 0.035, 0, 0.02, 0, m, 0.01);
    box(chariot, w * 0.56, 0.42, 0.01, 0, 0.04, 0.02, GOMME());
    disque(chariot, 0.022, w, 0, 0.05, -0.08, chrome(), 16);
    for (const s of cotes) for (const i of [0, 1]) disque(chariot, 0.2, 0.04, s * (w / 2 - 0.05 - i * 0.045), 0.05, -0.08, GOMME(), 40);
    chariot.position.set(0, y, z);
    chariot.rotation.x = Math.atan2(haut[0] - bas[0], bas[1] - haut[1]);
    g.add(chariot);
    planche(g, w * 0.44, 0.08, [0.3, d * 0.09], [0.24, d * 0.25], pad);
    planche(g, w * 0.44, 0.08, [0.27, d * 0.25], [0.8, d / 2 - 0.06], pad);
    tube(g, [0, 0.05, d / 2 - 0.05], [0, 0.72, d / 2 - 0.09], 0.028, m);
    for (const s of cotes) tube(g, [s * w * 0.32, 0.06, d * 0.2], [s * w * 0.32, 0.45, d * 0.2], 0.016, GOMME());
  };
  // banc de développé couché, sa barre chargée sur les supports
  const developpe = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c2, 0.45, 0.4), r = Math.min(0.225, h * 0.2), y = h - r, z = -d / 2 + 0.3, x = Math.min(0.56, w * 0.27);
    for (const s of cotes) {
      box(g, 0.07, y - 0.02, 0.07, s * x, 0, z, m);
      box(g, 0.07, 0.05, 0.6, s * x, 0, -d / 2 + 0.3, m);
      box(g, 0.05, 0.07, 0.03, s * x, y - 0.03, z + 0.05, m);
    }
    box(g, 2 * x, 0.05, 0.05, 0, 0.12, z, m);
    box(g, 0.05, 0.05, d - 0.35, 0, 0.32, 0.12, m);
    tube(g, [0, 0.02, d / 2 - 0.12], [0, 0.34, d / 2 - 0.2], 0.028, m);
    box(g, 0.5, 0.045, 0.06, 0, 0, d / 2 - 0.12, m, 0.01);
    box(g, 0.29, 0.08, d - 0.24, 0, 0.36, 0.12, mat(c1, 0.8), 0.03);
    barreChargee(g, w, r, y, z);
  };
  const bancIncline = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c2, 0.45, 0.4), pad = mat(c1, 0.8), l = Math.min(0.3, w * 0.6), y = Math.min(0.42, h * 0.38), z = d * 0.1;
    for (const s of cotes) box(g, s < 0 ? w : w * 0.7, 0.05, 0.06, 0, 0, s * (d / 2 - 0.05), m, 0.01);
    box(g, 0.06, 0.05, d - 0.1, 0, 0.03, 0, m);
    tube(g, [0, 0.05, d / 2 - 0.1], [0, y - 0.05, z + 0.08], 0.028, m);
    tube(g, [0, 0.05, -d / 2 + 0.12], [0, h * 0.62, -d * 0.2], 0.022, m);
    planche(g, l, 0.07, [y, z], [y + 0.05, d / 2 - 0.1], pad);
    planche(g, l, 0.07, [y + 0.02, z - 0.06], [h - 0.035, -d * 0.32], pad);
    disque(g, 0.05, l + 0.12, 0, y - 0.12, d / 2 - 0.07, GOMME(), 20);
  };
  // station à charge guidée : colonne à l'arrière, poulie haute, presse et rouleaux pour les jambes
  const station = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.5, 0.4), pad = mat(c2, 0.8), z0 = -d / 2, zm = z0 + 0.42, za = zm + 0.36, zb = d / 2 - 0.12;
    for (const z of [z0 + 0.04, zm + 0.1]) box(g, w, 0.05, 0.07, 0, 0, z, m, 0.01);
    box(g, 0.07, 0.05, d, 0, 0, 0, m);
    for (const z of [z0 + 0.05, zm]) box(g, 0.07, h - 0.05, 0.07, 0, 0.05, z, m);
    charge(g, 0, z0 + 0.22, h * 0.8);
    box(g, 0.07, 0.07, za - z0 + 0.04, 0, h - 0.07, (z0 + za) / 2, m);
    for (const z of [z0 + 0.22, za]) poulie(g, 0, h - 0.1, z);
    tube(g, [0, h - 0.14, za], [0, h - 0.3, za], 0.004, GOMME());
    tube(g, [-w * 0.36, h - 0.31, za], [w * 0.36, h - 0.31, za], 0.014, chrome());
    for (const s of cotes) {
      tube(g, [s * w * 0.36, h - 0.31, za], [s * w * 0.45, h - 0.38, za], 0.016, GOMME());
      tube(g, [s * 0.05, h * 0.74, zm + 0.04], [s * w * 0.42, h * 0.72, zm + 0.1], 0.024, m); // bras du butterfly
      tube(g, [s * w * 0.42, h * 0.72, zm + 0.1], [s * w * 0.42, h * 0.46, zm + 0.3], 0.024, m);
      box(g, 0.08, 0.3, 0.12, s * w * 0.4, h * 0.44, zm + 0.28, pad, 0.03);
    }
    box(g, 0.28, 0.62, 0.07, 0, 0.56, zm + 0.1, pad, 0.025);
    box(g, 0.34, 0.08, 0.42, 0, 0.45, zm + 0.36, pad, 0.03);
    box(g, 0.05, 0.4, 0.05, 0, 0.05, zm + 0.48, m);
    tube(g, [0, 0.42, zm + 0.5], [0, 0.42, zb], 0.024, m);
    tube(g, [0, 0.42, zb], [0, 0.12, zb], 0.022, m);
    for (const y of [0.16, 0.46]) disque(g, 0.05, 0.4, 0, y, zb, pad, 20);
  };
  // deux colonnes à poulie réglable, reliées en haut par une barre de traction
  const doublePoulie = (g, { w, d, h, c1 }) => {
    const m = mat(c1, 0.5, 0.4), z0 = -d / 2, zf = d / 2 - 0.12;
    for (const s of cotes) {
      const x = s * (w / 2 - 0.17);
      box(g, 0.34, 0.05, 0.07, x, 0, z0 + 0.04, m);
      box(g, 0.07, 0.05, d, x, 0, 0, m);
      box(g, 0.07, h - 0.05, 0.07, x, 0.05, z0 + 0.05, m);
      tube(g, [x, 0.05, zf], [x, h - 0.06, z0 + 0.42], 0.03, chrome());
      charge(g, x, z0 + 0.22, h * 0.86);
      box(g, 0.07, 0.06, 0.42, x, h - 0.06, z0 + 0.25, m);
      const k = 0.55, z = zf + (z0 + 0.42 - zf) * k, y = h * k;
      box(g, 0.1, 0.16, 0.1, x, y - 0.08, z, m, 0.01);
      poulie(g, x, y, z + 0.09);
      tube(g, [x, y - 0.04, z + 0.12], [x, y - 0.24, z + 0.12], 0.004, GOMME());
      tube(g, [x - 0.06, y - 0.25, z + 0.12], [x + 0.06, y - 0.25, z + 0.12], 0.015, GOMME());
    }
    box(g, w - 0.34, 0.07, 0.07, 0, h - 0.07, z0 + 0.05, m);
    tube(g, [-w / 2 + 0.17, h - 0.03, z0 + 0.42], [w / 2 - 0.17, h - 0.03, z0 + 0.42], 0.018, m);
  };
  // cadre guidé : la barre coulisse sur deux tiges
  const cadreGuide = (g, { w, d, h, c1 }) => {
    const m = mat(c1, 0.5, 0.4), z0 = -d / 2, x = Math.min(0.62, w * 0.29), zb = z0 + d * 0.45;
    for (const s of cotes) {
      box(g, 0.07, 0.05, d, s * x, 0, 0, m);
      for (const z of [z0 + 0.05, d / 2 - 0.1]) box(g, 0.07, h - 0.1, 0.07, s * x, 0.05, z, m);
      box(g, 0.07, 0.06, d - 0.05, s * x, h - 0.06, -0.025, m);
      tube(g, [s * x, 0.05, zb], [s * x, h - 0.05, zb], 0.016, chrome());
      box(g, 0.08, 0.14, 0.07, s * x, h * 0.55 - 0.07, zb, GOMME(), 0.01);
      box(g, 0.05, 0.06, d * 0.5, s * (x - 0.07), h * 0.3, d * 0.12, mat(ROUGE, 0.6));
    }
    for (const y of [0.05, h - 0.06]) box(g, 2 * x, 0.05, 0.05, 0, y, z0 + 0.05, m);
    barreChargee(g, w, 0.225, h * 0.55, zb);
  };
  // arbre à disques : les plus grands en bas
  const arbreDisques = (g, { w, d, h, c1 }) => {
    const m = mat(c1, 0.5, 0.4);
    for (const s of cotes) box(g, w, 0.05, 0.06, 0, 0, s * (d / 2 - 0.03), m, 0.01);
    box(g, 0.06, 0.05, d, 0, 0, 0, m);
    for (const s of cotes) tube(g, [0, 0.04, s * (d / 2 - 0.06)], [0, h - 0.03, 0], 0.026, m);
    [[0.27, 0.225, d * 0.24], [0.27, 0.225, -d * 0.24], [0.68, 0.17, 0], [h - 0.12, 0.11, 0]].forEach(([y, r, z], i) => {
      disque(g, 0.024, w - 0.02, 0, y, z, chrome(), 16);
      const rayon = Math.min(r, d * 0.24 - 0.004 + (z ? 0 : 0.1));
      for (const s of cotes) for (let k = 0; k < 2; k++) disque(g, rayon, 0.045, s * (0.08 + k * 0.05), y, z, i === 2 ? mat(ROUGE, 0.7) : GOMME(), 40);
    });
  };
  const barreTraction = (g, { w, d, h, c1 }) => {
    const m = mat(c1, 0.5, 0.4), z0 = -d / 2, zb = d / 2 - 0.03, y = h - 0.03;
    for (const s of cotes) {
      const x = s * w * 0.28;
      box(g, 0.08, h, 0.012, x, 0, z0 + 0.006, m);
      tube(g, [x, y, z0], [x, y, zb], 0.02, m);
      tube(g, [x, 0.04, z0 + 0.01], [x, y, zb - 0.1], 0.014, m);
      tube(g, [s * w * 0.32, y, zb], [s * w * 0.49, y - 0.06, zb], 0.018, GOMME());
    }
    tube(g, [-w * 0.32, y, zb], [w * 0.32, y, zb], 0.018, m);
  };
  // deux barres basses pour les dips, l'une à côté de l'autre
  const barresDips = (g, { w, d, h, c1 }) => {
    const m = mat(c1, 0.5, 0.3), r = 0.018;
    for (const s of cotes) {
      const x = s * (w / 2 - r);
      for (const z of cotes) {
        tube(g, [x, 0.02, z * (d / 2 - 0.05)], [x, h - r, z * (d / 2 - 0.05)], r, m);
        box(g, 0.03, 0.025, 0.1, x - s * 0.006, 0, z * (d / 2 - 0.05), GOMME(), 0.008);
      }
      tube(g, [x, h - r, -d / 2], [x, h - r, d / 2], r, GOMME());
      tube(g, [x, 0.14, -d / 2 + 0.05], [x, 0.14, d / 2 - 0.05], r * 0.8, m);
    }
  };
  // espalier de gymnastique : deux montants, des barreaux, celui du haut en avant
  const espalierBois = (g, { w, d, h, c1 }) => {
    const m = mat(c1, 0.6), n = Math.max(3, Math.round(h / 0.165));
    for (const s of cotes) box(g, 0.035, h, d - 0.04, s * (w / 2 - 0.0175), 0, -0.02, m, 0.006);
    for (let i = 0; i < n; i++) {
      const haut = i === n - 1;
      disque(g, 0.018, w - 0.05, 0, 0.12 + (i * (h - 0.2)) / (n - 1), haut ? d / 2 - 0.02 : 0, m, 16);
    }
    for (const s of cotes) box(g, 0.035, 0.07, 0.05, s * (w / 2 - 0.0175), h - 0.12, d / 2 - 0.025, m, 0.006);
  };
  const caisseBois = (g, { w, d, h, c1 }) => {
    box(g, w, h, d, 0, 0, 0, mat(c1, 0.75), 0.004);
    for (const s of cotes) box(g, 0.12, 0.035, 0.003, 0, h * 0.72, s * (d / 2), GOMME(), 0.001);
    for (const s of cotes) box(g, 0.003, 0.035, 0.12, s * (w / 2), h * 0.72, 0, GOMME(), 0.001);
  };
  // dalles emboîtées, d'environ 60 cm de côté
  const dalles = (g, { w, d, h, c1 }) => {
    const nx = Math.max(1, Math.round(w / 0.6)), nz = Math.max(1, Math.round(d / 0.6)), m = mat(c1, 0.95);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) box(g, w / nx - 0.004, h, d / nz - 0.004, ((i + 0.5) / nx - 0.5) * w, 0, ((j + 0.5) / nz - 0.5) * d, m);
  };

  // ---------------------------------------------------------------- cardio et pilates
  // tapis de course replié : le plateau debout contre la console
  const tapisPlie = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.55, 0.2), z0 = -d / 2;
    for (const s of cotes) {
      box(g, 0.06, 0.05, d, s * (w / 2 - 0.03), 0, 0, m, 0.01);
      tube(g, [s * (w / 2 - 0.03), 0.04, z0 + 0.2], [s * (w / 2 - 0.03), h * 0.9, z0 + 0.1], 0.026, m);
      box(g, w * 0.1, h - 0.16, 0.02, s * w * 0.36, 0.12, 0.13, mat(c2, 0.8));
      disque(g, 0.035, 0.03, s * (w / 2 - 0.06), 0.035, z0 + 0.05, GOMME(), 16);
    }
    box(g, w, 0.14, 0.07, 0, h * 0.86, z0 + 0.1, m, 0.02);
    box(g, w * 0.86, 0.14, 0.32, 0, 0.05, z0 + 0.34, m, 0.03);
    box(g, w * 0.86, h - 0.1, 0.1, 0, 0.1, 0.07, m, 0.02);
    box(g, w * 0.6, h - 0.2, 0.006, 0, 0.15, 0.123, GOMME());
  };
  // vélo de biking : roue d'inertie apparente à l'avant, posture de course
  const biking = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.45, 0.3), n = mat(c2, 0.7), z0 = -d / 2, r = Math.min(0.24, d * 0.2), roue = [0, r + 0.09, z0 + r + 0.06], ped = [0, 0.34, d * 0.03];
    const guidon = [0, h - 0.08, z0 + d * 0.27], selle = [0, h * 0.84, d * 0.24];
    patins(g, w, d, n);
    box(g, 0.07, 0.06, d - 0.08, 0, 0.03, 0, m, 0.01);
    disque(g, r, 0.035, ...roue, chrome(), 48);
    disque(g, r * 0.45, 0.05, ...roue, m);
    for (const s of cotes) {
      tube(g, [s * 0.05, roue[1], roue[2]], [s * 0.05, h * 0.6, z0 + d * 0.3], 0.02, m);
      tube(g, [s * 0.09, ped[1], ped[2]], [s * 0.09, ped[1] + s * 0.16, ped[2] + 0.04], 0.012, chrome());
      box(g, 0.1, 0.025, 0.08, s * 0.15, ped[1] + s * 0.16 - 0.012, ped[2] + 0.04, GOMME());
      tube(g, [s * 0.2, guidon[1], guidon[2]], [s * 0.2, guidon[1] + 0.06, guidon[2] - 0.2], 0.016, GOMME());
    }
    tube(g, [0, h * 0.6, z0 + d * 0.3], ped, 0.034, m);
    tube(g, [0, 0.08, d * 0.3], [0, h * 0.55, d * 0.17], 0.034, m);
    tube(g, [0, h * 0.4, z0 + d * 0.38], [0, h * 0.4, d * 0.2], 0.026, m);
    tube(g, [0, h * 0.55, z0 + d * 0.31], guidon, 0.02, chrome());
    tube(g, [0, h * 0.5, d * 0.18], selle, 0.02, chrome());
    tube(g, [-0.2, guidon[1], guidon[2]], [0.2, guidon[1], guidon[2]], 0.016, GOMME());
    disque(g, 0.11, 0.05, 0.03, ...ped.slice(1), n);
    box(g, 0.16, 0.06, 0.27, 0, selle[1], selle[2], n, 0.025);
    box(g, 0.13, 0.09, 0.02, 0, h - 0.09, guidon[2] - 0.03, n, 0.008);
  };
  // rameur à eau : cadre de bois et cuve transparente
  const rameurEau = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.5), z0 = -d / 2, y = h * 0.5, r = Math.min(0.26, w * 0.46), zc = z0 + r + 0.05, x = 0.1;
    for (const s of cotes) {
      box(g, 0.045, 0.07, d - 0.06, s * x, y - 0.09, 0.03, m, 0.008);
      box(g, 0.035, 0.09, r * 2 + 0.1, s * (w / 2 - 0.02), 0.03, zc, m, 0.01);
      box(g, 0.12, 0.26, 0.03, s * 0.13, y - 0.02, zc + r + 0.14, GOMME()).rotation.x = -0.6;
    }
    for (const z of [z0 + 0.025, zc + r + 0.06]) box(g, w, 0.06, 0.05, 0, 0, z, m, 0.008);
    box(g, w * 0.7, y - 0.05, 0.05, 0, 0, d / 2 - 0.03, m, 0.008);
    cyl(g, r, r, 0.1, 0, 0.07, zc, mat('#4f9cc4', 0.15, 0, { transparent: true, opacity: 0.75 }), 40);
    cyl(g, r, r, 0.17, 0, 0.065, zc, glass(), 40);
    cyl(g, 0.05, 0.05, 0.05, 0, 0.23, zc, GOMME(), 24);
    box(g, 0.24, h - 0.28, 0.04, 0, 0.27, zc + 0.05, m, 0.01);
    box(g, 0.14, 0.09, 0.012, 0, h - 0.11, zc + 0.08, GOMME(), 0.004);
    box(g, 0.29, 0.05, 0.23, 0, y, d * 0.14, mat(c2, 0.7), 0.022);
    tube(g, [-0.2, y + 0.1, zc + 0.12], [0.2, y + 0.1, zc + 0.12], 0.016, GOMME());
  };
  // reformer de Pilates : chariot sur rails, ressorts et barre de pied
  const reformer = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.6), pad = mat(c2, 0.8), z0 = -d / 2, y = h * 0.42;
    for (const s of cotes) {
      box(g, 0.05, 0.12, d, s * (w / 2 - 0.025), y - 0.12, 0, m, 0.008);
      for (const z of cotes) box(g, 0.06, y - 0.1, 0.06, s * (w / 2 - 0.035), 0, z * (d / 2 - 0.06), m);
      tube(g, [s * (w / 2 - 0.05), y - 0.02, d / 2 - 0.3], [s * (w / 2 - 0.05), h - 0.03, d / 2 - 0.16], 0.016, chrome());
      tube(g, [s * w * 0.36, y - 0.02, z0 + 0.03], [s * w * 0.36, h * 0.8, z0 + 0.03], 0.014, chrome());
      boule(g, 0.13, 0.13, 0.09, s * w * 0.26, y + 0.12, z0 + d * 0.3, pad);
      tube(g, [s * 0.05, y - 0.05, d * 0.18], [s * 0.05, y - 0.05, d / 2 - 0.3], 0.012, chrome());
    }
    for (const s of cotes) box(g, w - 0.1, 0.1, 0.04, 0, y - 0.11, s * (d / 2 - 0.02), m);
    box(g, w - 0.12, 0.09, d * 0.46, 0, y, -d * 0.02, pad, 0.03);
    box(g, 0.24, 0.05, 0.24, 0, y + 0.04, z0 + d * 0.16, pad, 0.02);
    box(g, w - 0.1, 0.05, 0.28, 0, y, d / 2 - 0.16, pad, 0.02);
    disque(g, 0.03, w - 0.06, 0, h - 0.03, d / 2 - 0.16, GOMME(), 20);
  };

  // ---------------------------------------------------------------- jeux
  // baby-foot : les barres dépassent devant et derrière, w est la longueur du terrain
  const babyfoot = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.55), p = Math.min(0.76, d * 0.7), haut = 0.26, y = h - haut, yb = h - 0.07, vert = mat('#3f8a4f', 0.9), n = 8;
    for (const s of cotes) {
      box(g, w, haut, 0.035, 0, y, s * (p / 2 - 0.0175), m, 0.006);
      box(g, 0.035, haut, p, s * (w / 2 - 0.0175), y, 0, m, 0.006);
      for (const z of cotes) box(g, 0.08, y, 0.08, s * (w / 2 - 0.05), 0, z * (p / 2 - 0.05), m, 0.006);
      box(g, 0.004, 0.09, 0.2, s * (w / 2 - 0.037), y + 0.05, 0, GOMME());
    }
    box(g, w - 0.07, 0.02, p - 0.07, 0, y + 0.03, 0, vert);
    box(g, 0.006, 0.002, p - 0.07, 0, y + 0.05, 0, mat('#f4f4f2', 0.7));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * (w - 0.1), rouge = [0, 1, 3, 5].includes(i), cote = rouge ? 1 : -1, l = d - 0.1, z = cote * 0.05, joueurs = [1, 2, 3, 5, 5, 3, 2, 1][i];
      disque(g, 0.008, l, x, yb, z, chrome(), 12, 'z');
      disque(g, 0.017, 0.12, x, yb, cote * (d / 2 - 0.06), GOMME(), 16, 'z');
      for (let k = 0; k < joueurs; k++) box(g, 0.022, 0.1, 0.03, x, yb - 0.075, ((k + 0.5) / joueurs - 0.5) * (p - 0.12), mat(rouge ? ROUGE : c2, 0.5), 0.006);
    }
  };
  const billard = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.5), tapis = mat(c2, 0.95), b = 0.11, noir = GOMME();
    for (const x of cotes) for (const z of cotes) box(g, 0.13, h - 0.24, 0.13, x * (w / 2 - 0.2), 0, z * (d / 2 - 0.18), m, 0.02);
    box(g, w - 0.08, 0.2, d - 0.08, 0, h - 0.26, 0, m, 0.01);
    box(g, w - 2 * b, 0.02, d - 2 * b, 0, h - 0.06, 0, tapis);
    for (const s of cotes) {
      box(g, w, 0.06, b - 0.04, 0, h - 0.06, s * (d / 2 - (b - 0.04) / 2), m, 0.015);
      box(g, b - 0.04, 0.06, d, s * (w / 2 - (b - 0.04) / 2), h - 0.06, 0, m, 0.015);
      box(g, w - 0.14, 0.045, 0.045, 0, h - 0.055, s * (d / 2 - b + 0.0175), tapis, 0.01);
      box(g, 0.045, 0.045, d - 0.14, s * (w / 2 - b + 0.0175), h - 0.055, 0, tapis, 0.01);
      for (const x of [-1, 0, 1]) cyl(g, 0.055, 0.055, 0.006, x * (w / 2 - b + 0.01), h - 0.0055, s * (d / 2 - b + 0.01), noir, 24);
    }
    // les boules en triangle, et la blanche
    const COULEURS = ['#e0b32c', '#2b4fa0', '#c2242b', '#5b3b86', '#1f2124', '#d9772b', '#2f7a4a', '#7a2a2a', '#e0b32c', '#2b4fa0'];
    let i = 0;
    for (let k = 0; k < 4; k++) for (let j = 0; j <= k; j++) boule(g, 0.057, 0.057, 0.057, w * 0.2 + k * 0.05, h - 0.0115, (j - k / 2) * 0.058, mat(COULEURS[i++], 0.2));
    boule(g, 0.057, 0.057, 0.057, -w * 0.25, h - 0.0115, 0, mat('#f7f5ee', 0.2));
  };
  const flechettes = (g, { w, h, d, c1 }) => {
    const r = Math.min(w, h) / 2, y = h / 2, dos = -d / 2;
    disque(g, r, d * 0.7, 0, y, dos + d * 0.35, mat(c1, 0.8), 48, 'z');
    for (let i = 0; i < 20; i++) {
      const part = new T.Mesh(new T.CircleGeometry(r * 0.76, 4, (i * Math.PI) / 10, Math.PI / 10), mat(i % 2 ? '#efe6cf' : '#1a1b1d', 0.9));
      part.position.set(0, y, dos + d * 0.71);
      g.add(part);
    }
    for (const k of [0.74, 0.44]) anneau(g, r * k, r * 0.025, 0, y, dos + d * 0.71, mat(ROUGE, 0.7));
    disque(g, r * 0.08, d * 0.3, 0, y, dos + d * 0.85, mat(ROUGE, 0.7), 20, 'z');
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
    presse(ctx, f, px) {
      emprise(ctx, f, px);
      for (const s of cotes) pave(ctx, s * f.w * 0.27, 0, 0.06, f.d);
      pave(ctx, 0, -f.d * 0.15, f.w, 0.12);
      pave(ctx, 0, f.d * 0.28, f.w * 0.44, f.d * 0.38);
    },
    developpe(ctx, f, px) {
      emprise(ctx, f, px);
      pave(ctx, 0, 0.12, 0.29, f.d - 0.24);
      ln(ctx, -f.w / 2, -f.d / 2 + 0.3, f.w / 2, -f.d / 2 + 0.3);
      for (const s of cotes) pave(ctx, s * (f.w / 2 - 0.38), -f.d / 2 + 0.3, 0.09, 0.45);
    },
    station(ctx, f, px) {
      emprise(ctx, f, px);
      pave(ctx, 0, 0, 0.07, f.d);
      pave(ctx, 0, -f.d / 2 + 0.22, Math.min(0.36, f.w), 0.3);
      pave(ctx, 0, -f.d / 2 + 0.78, Math.min(0.34, f.w), 0.42);
      ln(ctx, -f.w * 0.42, -f.d / 2 + 0.6, f.w * 0.42, -f.d / 2 + 0.6);
    },
    doublePoulie(ctx, f, px) {
      emprise(ctx, f, px);
      for (const s of cotes) pave(ctx, s * (f.w / 2 - 0.17), -f.d / 2 + 0.2, 0.34, 0.4), pave(ctx, s * (f.w / 2 - 0.17), 0, 0.07, f.d);
      ln(ctx, -f.w / 2 + 0.34, -f.d / 2 + 0.05, f.w / 2 - 0.34, -f.d / 2 + 0.05);
    },
    dalles(ctx, f) {
      const nx = Math.max(1, Math.round(f.w / 0.6)), ny = Math.max(1, Math.round(f.d / 0.6));
      body(ctx, f, 0.005);
      for (let i = 1; i < nx; i++) ln(ctx, (i / nx - 0.5) * f.w, -f.d / 2, (i / nx - 0.5) * f.w, f.d / 2);
      for (let i = 1; i < ny; i++) ln(ctx, -f.w / 2, (i / ny - 0.5) * f.d, f.w / 2, (i / ny - 0.5) * f.d);
    },
    barresDips(ctx, f, px) {
      emprise(ctx, f, px);
      for (const s of cotes) pave(ctx, s * (f.w / 2 - 0.02), 0, 0.04, f.d);
    },
    babyfoot(ctx, f, px) {
      const p = Math.min(0.76, f.d * 0.7);
      emprise(ctx, f, px);
      pave(ctx, 0, 0, f.w, p);
      for (let i = 0; i < 8; i++) {
        const x = ((i + 0.5) / 8 - 0.5) * (f.w - 0.1), s = [0, 1, 3, 5].includes(i) ? 1 : -1;
        ln(ctx, x, -s * p * 0.5, x, (s * f.d) / 2);
      }
    },
    billard(ctx, f) {
      body(ctx, f, 0.04);
      ctx.strokeRect(-f.w / 2 + 0.1, -f.d / 2 + 0.1, f.w - 0.2, f.d - 0.2);
      for (const x of [-1, 0, 1]) for (const y of cotes) rond(ctx, x * (f.w / 2 - 0.1), y * (f.d / 2 - 0.1), 0.05);
    },
  });

  // ---------------------------------------------------------------- formes
  const forme = (sym, labels, build, plus) => (p) => Object.assign({ sym, labels, build: (g, o) => build(g, o, p) }, plus);
  const ACIER = ['Acier', 'Coussins'], COUSSINS = ['Coussins', 'Structure'];
  Object.assign(FORMES, {
    presse: forme('presse', ACIER, presse, { c2: '#26282b' }),
    developpe: forme('developpe', COUSSINS, developpe, { c2: ANTHRACITE }),
    bancIncline: forme('banc', COUSSINS, bancIncline, { c2: ANTHRACITE }),
    station: forme('station', ACIER, station, { c2: '#26282b' }),
    doublePoulie: forme('doublePoulie', ['Acier'], doublePoulie),
    cadreGuide: forme('rack', ['Acier'], cadreGuide),
    arbreDisques: forme('rack', ['Acier'], arbreDisques),
    barreTraction: forme('wall', ['Acier'], barreTraction, { wall: true, elev: 2.05 }),
    barresDips: forme('barresDips', ['Acier'], barresDips),
    espalierBois: forme('wall', ['Bois'], espalierBois, { wall: true }),
    caisseBois: forme('rect', ['Bois'], caisseBois),
    dalles: forme('dalles', ['Dalles'], dalles, { flat: true }),
    tapisPlie: forme('rect', ['Bâti', 'Repose-pieds'], tapisPlie, { c2: '#8f9499' }),
    biking: forme('appareil', ['Cadre', 'Selle & guidon'], biking, { c2: NOIR }),
    rameurEau: forme('appareil', ['Bois', 'Siège'], rameurEau, { c2: NOIR }),
    reformer: forme('banc', ['Cadre', 'Coussins'], reformer, { c2: '#26282b' }),
    babyfoot: forme('babyfoot', ['Caisse', 'Équipe'], babyfoot, { c2: '#2b5c9e' }),
    billard: forme('billard', ['Bois', 'Tapis'], billard, { c2: '#2f7a4a' }),
    flechettes: forme('wall', ['Contour'], flechettes, { wall: true, elev: 1.505 }),
  });
  C.atelier.sport = { NOIR, ANTHRACITE, ROUGE, GOMME, cotes, disque, anneau, boule, patins, console_, haltere, barreChargee, planche, pave, rond, forme };
})();
