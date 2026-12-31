/* Rubrique Informatique & multimédia : modèles courants, sans marque, aux dimensions habituelles, et les fauteuils Quersus.
   Ce qui se pose sur un bureau part à 75 cm du sol ; la hauteur de pose se change dans le panneau du meuble. */
(function () {
  'use strict';
  const S3D = window.S3D, C = S3D.Catalog, T = window.THREE;
  const { gamme, FORMES, SYM, mat, glass, chrome, box, cyl, tube, body, ln, ell, emprise, couche, boule, decale, cale, forme, sport } = C.atelier;
  const { planche, anneau, pave } = sport;
  const NOIR = '#1f2023', ARGENT = '#c3c6ca', BLANC = '#f1f1ef', GRIS = '#5b5f64', BUREAU = 0.75, cotes = [-1, 1];
  const mate = (c) => mat(c, 0.55), alu = () => mat('#8b8f94', 0.35, 0.6), sombre = () => mat('#121315', 0.5), image = () => mat('#3f77a8', 0.2, 0, { emissive: 0x1b3852 });
  // matière qui éclaire de sa propre couleur : diodes, ventilateurs, voyants
  const lueur = (c) => mat(c, 0.4, 0, { emissive: c, emissiveIntensity: 0.7 });
  const voyant = (g, x, y, z) => box(g, 0.006, 0.006, 0.004, x, y, z, lueur('#5fd38a'));

  // ================================================================ écrans
  // dalle de l pour h, face à l'avant ; rayon : écran incurvé, fait de bandes qui se tournent vers l'utilisateur
  const dalle = (g, l, h, x, y, z, m, rayon) => {
    const n = rayon ? 12 : 1, total = rayon ? 2 * Math.asin(Math.min(0.95, l / 2 / rayon)) : 0, pas = total / n, bande = rayon ? 2 * rayon * Math.tan(pas / 2) + 0.001 : l;
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * pas;
      decale(g, x + (rayon || 0) * Math.sin(a), y, z + (rayon || 0) * (1 - Math.cos(a)), (s) => {
        box(s, bande, h, 0.022, 0, 0, 0, m, rayon ? 0 : 0.006);
        box(s, bande - (rayon ? 0 : 0.016), h - 0.022, 0.003, 0, 0.014, 0.012, image());
      }).rotation.y = -a;
    }
  };
  // image posée devant une planche inclinée, qui va de a (en bas) à b (en haut), en [hauteur, z]
  const imageInclinee = (g, l, a, b, marge) => {
    const dy = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dy, dz), k = marge / n, p = (t) => [a[0] + dy * t - (dz / n) * 0.005, a[1] + dz * t + (dy / n) * 0.005];
    planche(g, l - 2 * marge, 0.002, p(k), p(1 - k), image(), 0, 0);
  };
  // écran sur son pied ; p.debout : tourné à la verticale, p.rayon : incurvé, en mètres
  const ecran = (g, { w, d, h, c1 }, p) => {
    const q = p || {}, m = mate(c1), ht = Math.min(w * (q.debout ? 1.72 : q.large ? 0.44 : 0.58), h - 0.04), zp = -d / 2 + Math.min(0.08, d * 0.4), z = zp + 0.05;
    box(g, Math.min(0.28, w * 0.6), 0.012, d, 0, 0, 0, m, 0.004);
    box(g, 0.045, h - ht * 0.45, 0.02, 0, 0.01, zp, m, 0.006);
    box(g, 0.09, 0.09, 0.03, 0, h - ht * 0.5 - 0.045, zp + 0.024, m);
    dalle(g, w, ht, 0, h - ht, z, m, q.rayon);
  };
  // deux écrans côte à côte, tenus par un mât serré au bord du bureau
  const ecransBras = (g, { w, d, h, c1 }) => {
    const m = mate(c1), l = w / 2 - 0.005, ht = Math.min(l * 0.58, h - 0.04), zm = -d / 2 + 0.05, z = d / 2 - 0.02, y = h - ht / 2;
    box(g, 0.1, 0.02, 0.1, 0, 0, zm, m, 0.006);
    cyl(g, 0.018, 0.018, y + 0.03, 0, 0, zm, alu(), 20);
    for (const s of cotes) {
      tube(g, [0, y, zm], [s * l * 0.3, y, (zm + z) / 2 - 0.03], 0.015, m);
      tube(g, [s * l * 0.3, y, (zm + z) / 2 - 0.03], [s * (l / 2 + 0.0025), y, z - 0.03], 0.013, m);
      box(g, 0.09, 0.09, 0.02, s * (l / 2 + 0.0025), y - 0.045, z - 0.02, m);
      dalle(g, l, ht, s * (l / 2 + 0.0025), h - ht, z, m);
    }
  };
  // ordinateur dans l'écran : bandeau sous l'image, pied en équerre
  const toutEnUn = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.4, 0.3), ht = Math.min(w * 0.66, h - 0.05), z = d * 0.12;
    box(g, w * 0.26, 0.008, d, 0, 0, 0, m, 0.003);
    planche(g, w * 0.24, 0.008, [0.004, -d / 2 + 0.005], [h * 0.5, z - 0.008], m, 0, 0);
    box(g, w, ht, 0.014, 0, h - ht, z, m, 0.005);
    box(g, w - 0.004, ht * 0.84, 0.003, 0, h - ht * 0.845, z + 0.007, mat(c2, 0.4));
    box(g, w - 0.03, ht * 0.84 - 0.03, 0.002, 0, h - ht * 0.845 + 0.015, z + 0.009, image());
  };

  // ================================================================ claviers et ordinateurs portables
  // touches sur `rangs` lignes ; la barre d'espace est au milieu de la première
  const touches = (g, l, p, x, y, z, m, rangs, e) => {
    const n = Math.max(4, Math.round(l / 0.0195)), a = l / n, b = p / rangs;
    for (let j = 0; j < rangs; j++) for (let i = 0; i < n; i++) {
      const espace = j === 0 && Math.abs(i - (n - 1) / 2) < n * 0.18;
      if (!espace) box(g, a - 0.003, e, b - 0.003, x + (i - (n - 1) / 2) * a, y, z + p / 2 - (j + 0.5) * b, m);
    }
    box(g, l * 0.36, e, b - 0.003, x, y, z + p / 2 - b / 2, m);
  };
  // p.pave : avec un pavé numérique
  const clavier = (g, { w, d, h, c1, c2 }, p) => {
    const m = mate(c1), t = mat(c2, 0.7), e = Math.min(0.008, h * 0.35), libre = w - 0.016, num = p && p.pave ? 0.21 : 0, l = libre * (1 - num) - (num ? 0.008 : 0);
    box(g, w, h - e, d, 0, 0, 0, m, 0.005);
    touches(g, l, d - 0.016, -w / 2 + 0.008 + l / 2, h - e - 0.0005, 0, t, 5, e);
    if (!num) return;
    const a = (libre * num) / 4, b = (d - 0.016) / 5;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) box(g, a - 0.003, e, b - 0.003, w / 2 - 0.008 - (i + 0.5) * a, h - e - 0.0005, d / 2 - 0.008 - (j + 0.5) * b, t);
  };
  const souris = (g, { w, d, h, c1, c2 }) => {
    boule(g, w, h, d, 0, h / 2, 0, mat(c1, 0.45));
    box(g, w * 0.5, h * 0.2, d * 0.5, 0, 0, 0, mat(c1, 0.45), 0.004);
    couche(g, h * 0.18, w * 0.12, 0, h * 0.86, -d * 0.22, mat(c2, 0.6));
  };
  // grand tapis, avec son clavier et sa souris
  const poste = (g, { w, d, h, c1, c2 }) => {
    const e = 0.004, l = Math.min(0.44, w * 0.52), clair = '#e4e5e6';
    box(g, w, e, d, 0, 0, 0, mat(c2, 0.95));
    decale(g, -w * 0.12, e, d * 0.08, (s) => clavier(s, { w: l, d: Math.min(0.14, d * 0.45), h: h * 0.6, c1, c2: clair }, { pave: true }));
    decale(g, w * 0.34, e, d * 0.08, (s) => souris(s, { w: 0.064, d: Math.min(0.115, d * 0.4), h: h - e, c1, c2: clair }));
  };
  // ordinateur portable ; p.ferme : capot rabattu, p.pied : surélevé sur un support
  const portable = (g, { w, d, h, c1, c2 }, p) => {
    const q = p || {}, m = mat(c1, 0.35, 0.5), y0 = q.pied ? h * 0.38 : 0, e = 0.016, ecr = Math.min(w * 0.65, (h - y0 - e) * 1.06), b = q.ferme ? d : d - Math.sqrt(Math.max(0, ecr * ecr - (h - y0 - e) ** 2)), z = d / 2 - b / 2, zc = d / 2 - b;
    box(g, w, q.ferme ? h * 0.55 : e, b, 0, y0, z, m, 0.005);
    if (q.ferme) {
      box(g, w, h * 0.43, b, 0, h * 0.57, z, m, 0.004);
      return void cyl(g, 0.018, 0.018, 0.001, 0, h - 0.0008, z, mat(c2, 0.4), 24);
    }
    touches(g, w * 0.84, b * 0.42, 0, y0 + e, z - b * 0.16, sombre(), 5, 0.0015);
    box(g, w * 0.34, 0.0008, b * 0.3, 0, y0 + e, z + b * 0.29, mat(c2, 0.5));
    planche(g, w, 0.007, [y0 + e, zc + 0.003], [h - 0.002, -d / 2 + 0.005], m, 0, 0);
    imageInclinee(g, w, [y0 + e, zc + 0.003], [h - 0.002, -d / 2 + 0.005], 0.009);
    if (!q.pied) return;
    for (const s of cotes) {
      planche(g, 0.03, 0.006, [0.003, d / 2 - 0.02], [y0 - 0.004, zc + 0.02], alu(), s * w * 0.3, 0);
      box(g, 0.03, 0.006, b * 0.9, s * w * 0.3, y0 - 0.006, z, alu());
    }
    box(g, w * 0.66, 0.006, b * 0.9, 0, 0, z, alu(), 0.002);
  };

  // ================================================================ unités centrales
  const ventilateur = (g, r, x, y, z, m) => {
    anneau(g, r * 0.88, r * 0.1, x, y, z, m);
    couche(g, r * 0.24, 0.006, x, y, z, sombre(), 'z');
  };
  const tour = (g, { w, d, h, c1, c2 }) => {
    const m = mate(c1), z = d / 2;
    box(g, w, h - 0.01, d - 0.006, 0, 0.01, -0.003, m, 0.006);
    for (const x of cotes) for (const k of cotes) box(g, 0.03, 0.012, 0.03, x * (w / 2 - 0.025), 0, k * (d / 2 - 0.04), sombre());
    box(g, w - 0.03, 0.035, 0.004, 0, h - 0.075, z - 0.004, mat(c2, 0.5));
    for (let i = 0; i < 7; i++) box(g, w - 0.05, 0.004, 0.004, 0, 0.05 + i * 0.018, z - 0.004, sombre());
    couche(g, 0.009, 0.006, w * 0.3, h * 0.72, z - 0.003, alu(), 'z');
    for (const i of [0, 1]) box(g, 0.014, 0.006, 0.004, -w * 0.22 + i * 0.024, h * 0.72, z - 0.004, sombre());
    voyant(g, w * 0.3, h * 0.65, z - 0.003);
  };
  // tour de jeu : une vitre sur le côté droit, des ventilateurs éclairés
  const tourJeu = (g, { w, d, h, c1, c2 }) => {
    const m = mate(c1), l = lueur(c2), t = 0.012, y0 = 0.025, hi = h - y0, r = Math.min(0.06, w * 0.29, hi * 0.15);
    for (const k of cotes) box(g, w * 0.9, y0, 0.05, 0, 0, k * (d / 2 - 0.05), sombre(), 0.006);
    box(g, t, hi, d, -w / 2 + t / 2, y0, 0, m);
    for (const y of [y0, h - t]) box(g, w - t, t, d, t / 2, y, 0, m);
    box(g, w - t, hi - 2 * t, t, t / 2, y0 + t, -d / 2 + t / 2, m);
    box(g, w - t, hi - 2 * t, t, t / 2, y0 + t, d / 2 - t * 1.5, sombre());
    box(g, 0.004, hi - 2 * t, d - 2 * t, w / 2 - 0.004, y0 + t, 0, glass());
    for (let i = 0; i < 3; i++) ventilateur(g, r, 0, y0 + hi * (0.2 + i * 0.3), d / 2 - 0.006, l);
    // carte mère, carte graphique, alimentation et un ventilateur derrière la vitre
    box(g, 0.006, hi * 0.6, d * 0.6, -w / 2 + 0.03, y0 + hi * 0.33, -d * 0.08, mat('#25342c', 0.7));
    box(g, w * 0.55, 0.045, d * 0.58, -w * 0.1, y0 + hi * 0.4, -d * 0.1, mat('#3b3e43', 0.4));
    box(g, 0.004, 0.012, d * 0.5, w * 0.18, y0 + hi * 0.4 + 0.016, -d * 0.1, l);
    box(g, w - 0.04, hi * 0.18, d - 0.05, 0, y0 + t, 0, sombre());
    const f = new T.Group();
    ventilateur(f, r * 0.9, 0, 0, 0, l);
    f.rotation.y = Math.PI / 2;
    f.position.set(-w * 0.12, y0 + hi * 0.74, -d * 0.12);
    g.add(f);
  };
  const boitier = (g, { w, d, h, c1, c2 }) => {
    box(g, w, h, d, 0, 0, 0, mat(c1, 0.4, 0.3), Math.min(0.015, h * 0.3));
    for (const i of [0, 1]) box(g, 0.012, 0.005, 0.003, -w * 0.25 + i * 0.022, h * 0.4, d / 2, mat(c2, 0.5));
    voyant(g, w * 0.32, h * 0.42, d / 2);
  };

  // ================================================================ impression
  // p.laser : bac à papier en bas et sortie sur le dessus ; p.scanner : vitre et chargeur au-dessus
  const imprimante = (g, { w, d, h, c1, c2 }, p) => {
    const q = p || {}, m = mate(c1), n = mat(c2, 0.5), hs = q.scanner ? h * 0.26 : 0, hc = h - hs, z = d / 2, papier = mat('#fbfbf9', 0.9);
    if (q.laser) {
      box(g, w, hc, d - 0.01, 0, 0, -0.005, m, 0.015);
      box(g, w - 0.04, hc * 0.24, 0.012, 0, 0.012, z - 0.012, n, 0.004);
      if (!q.scanner) {
        box(g, w * 0.62, 0.004, d * 0.5, 0, hc - 0.003, 0.02, n);
        box(g, 0.21, 0.004, d * 0.4, 0, hc, 0.03, papier);
      } else {
        box(g, w * 0.66, hc * 0.24, 0.006, 0, hc * 0.68, z - 0.011, sombre());
        box(g, 0.21, 0.004, 0.02, 0, hc * 0.72, z - 0.012, papier);
      }
    } else {
      const corps = d * 0.86, zc = -d / 2 + corps / 2;
      box(g, w, hc, corps, 0, 0, zc, m, 0.015);
      box(g, w * 0.62, hc * 0.36, 0.006, 0, hc * 0.12, zc + corps / 2 - 0.002, sombre());
      box(g, w * 0.56, 0.008, d - corps + 0.01, 0, hc * 0.12, z - (d - corps + 0.01) / 2, n, 0.003);
      box(g, 0.21, 0.003, d - corps, 0, hc * 0.12 + 0.008, z - (d - corps) / 2 - 0.004, papier);
    }
    if (q.scanner) {
      box(g, w, hs * 0.94, d * 0.86, 0, hc + hs * 0.06, -d * 0.07, m, 0.012);
      box(g, w - 0.01, hs * 0.06, d * 0.84, 0, hc, -d * 0.07, sombre());
    }
    const avant = q.laser ? z - 0.008 : -d / 2 + d * 0.86;
    box(g, w * 0.26, hc * 0.18, 0.006, -w * 0.3, hc * 0.74, avant, sombre());
    box(g, w * 0.2, hc * 0.12, 0.002, -w * 0.3, hc * 0.77, avant + 0.003, image());
  };
  // imprimante 3D fermée : cadre, vitres, plateau et tête, une bobine sur le dessus
  const imprimante3D = (g, { w, d, h, c1, c2 }) => {
    const m = mate(c1), t = 0.03, hb = h * 0.13;
    box(g, w, hb, d, 0, 0, 0, m, 0.008);
    box(g, w, t, d, 0, h - t, 0, m, 0.008);
    for (const x of cotes) for (const z of cotes) box(g, t, h - hb - t, t, x * (w / 2 - t / 2), hb, z * (d / 2 - t / 2), m);
    box(g, w - 2 * t, h - hb - t, 0.006, 0, hb, -d / 2 + 0.01, m);
    box(g, w - 2 * t, h - hb - t, 0.004, 0, hb, d / 2 - 0.008, glass());
    for (const x of cotes) box(g, 0.004, h - hb - t, d - 2 * t, x * (w / 2 - 0.008), hb, 0, glass());
    box(g, w * 0.68, 0.012, d * 0.68, 0, h * 0.34, 0, mat('#5a5e63', 0.6, 0.3));
    couche(g, 0.006, w - 2 * t, 0, h * 0.76, 0, chrome());
    box(g, 0.06, 0.09, 0.06, w * 0.08, h * 0.7, 0, sombre(), 0.006);
    cyl(g, 0.035, 0.05, 0.08, 0, h * 0.34 + 0.012, 0, lueur(c2), 6);
    box(g, w * 0.3, hb * 0.5, 0.004, -w * 0.28, hb * 0.25, d / 2, image());
  };

  // ================================================================ réseau et alimentation
  const box_ = (g, o) => {
    box(g, o.w, o.h, o.d, 0, 0, 0, mate(o.c1), 0.018);
    box(g, o.w * 0.5, 0.004, 0.003, 0, o.h * 0.5, o.d / 2, lueur(o.c2));
  };
  const routeur = (g, { w, d, h, c1, c2 }) => {
    const e = Math.min(0.04, h * 0.25), m = mate(c1);
    box(g, w, e, d - 0.02, 0, 0, 0.01, m, 0.01);
    for (let i = 0; i < 4; i++) box(g, 0.006, 0.003, 0.006, (i - 1.5) * 0.02, e, d * 0.3, lueur(c2));
    for (let i = 0; i < 4; i++) box(g, 0.014, h - e * 0.4, 0.009, (i / 3 - 0.5) * (w - 0.05), e * 0.4, -d / 2 + 0.005, m, 0.003);
  };
  const nas = (g, { w, d, h, c1, c2 }) => {
    const n = Math.max(1, Math.round(w / 0.045)), l = (w - 0.024) / n;
    box(g, w, h - 0.006, d - 0.008, 0, 0.006, -0.004, mate(c1), 0.005);
    box(g, w * 0.8, 0.008, d * 0.8, 0, 0, 0, sombre());
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.012 + (i + 0.5) * l;
      box(g, l - 0.004, h * 0.72, 0.008, x, h * 0.1, d / 2 - 0.005, mat(c2, 0.5), 0.002);
      voyant(g, x, h * 0.88, d / 2 - 0.008);
    }
  };
  // coffret mural : porte vitrée sur un commutateur, un panneau de prises et un onduleur
  const baie = (g, { w, d, h, c1 }) => {
    const m = mate(c1), t = 0.02, n = Math.max(2, Math.floor((h - 0.08) / 0.0445));
    for (const s of cotes) box(g, t, h, d, s * (w / 2 - t / 2), 0, 0, m);
    for (const y of [0, h - t]) box(g, w - 2 * t, t, d, 0, y, 0, m);
    box(g, w - 2 * t, h - 2 * t, 0.008, 0, t, -d / 2 + 0.004, m);
    box(g, w - 2 * t, h - 2 * t, 0.005, 0, t, d / 2 - 0.006, glass());
    for (let i = 0; i < n; i++) {
      const y = 0.04 + i * 0.0445, vide = i % 3 === 2;
      if (vide) continue;
      box(g, w - 0.08, 0.04, d * 0.5, 0, y, d * 0.12, i % 3 ? mat('#3b3e43', 0.5) : sombre());
      for (let k = 0; k < 12; k++) box(g, 0.016, 0.012, 0.004, (k / 11 - 0.5) * (w - 0.18), y + 0.014, d * 0.37, i % 3 ? lueur('#5fd38a') : alu());
    }
    box(g, 0.012, 0.09, 0.014, w / 2 - 0.05, h / 2 - 0.045, d / 2 - 0.007, alu());
  };
  const onduleur = (g, { w, d, h, c1 }) => {
    box(g, w, h, d - 0.006, 0, 0, -0.003, mate(c1), 0.01);
    box(g, w * 0.6, h * 0.2, 0.006, 0, h * 0.68, d / 2 - 0.004, image());
    couche(g, 0.012, 0.006, 0, h * 0.5, d / 2 - 0.004, alu(), 'z');
  };
  const multiprise = (g, { w, d, h, c1 }) => {
    const n = Math.max(2, Math.round((w - 0.05) / 0.06)), m = mate(c1);
    box(g, w, h - 0.002, d, 0, 0, 0, m, 0.01);
    for (let i = 0; i < n; i++) cyl(g, 0.019, 0.019, 0.003, -w / 2 + 0.03 + ((i + 0.5) * (w - 0.08)) / n, h - 0.003, 0, mat('#c9cac9', 0.7), 20);
    box(g, 0.018, 0.006, 0.026, w / 2 - 0.028, h - 0.006, 0, lueur('#d9472b'));
  };

  // ================================================================ son, dessin et jeu
  const casque = (g, { w, d, h, c1, c2 }) => {
    const m = mate(c1), r = w / 2 - 0.02, y = h - r - 0.012;
    cyl(g, d * 0.48, d / 2, 0.014, 0, 0, 0, mat(c2, 0.5), 32);
    cyl(g, 0.009, 0.009, h - 0.04, 0, 0.012, 0, mat(c2, 0.5), 16);
    const a = new T.Mesh(new T.TorusGeometry(r, 0.011, 12, 32, Math.PI), m);
    a.position.set(0, y, 0);
    g.add(a);
    for (const s of cotes) {
      box(g, 0.012, 0.05, 0.02, s * r, y - 0.045, 0, m, 0.004);
      couche(g, 0.036, 0.03, s * (r + 0.004), y - 0.07, 0, m);
      couche(g, 0.033, 0.016, s * (r - 0.018), y - 0.07, 0, sombre());
    }
  };
  // micro sur bras articulé, serré au bord du bureau
  const micro = (g, { w, d, h, c1 }) => {
    const m = mate(c1), x0 = -w / 2 + 0.04, coude = [x0 + w * 0.14, h - 0.012, 0], bout = [w / 2 - 0.05, h * 0.62, 0];
    box(g, 0.07, 0.05, d, x0, 0, 0, m, 0.008);
    tube(g, [x0, 0.04, 0], coude, 0.01, m);
    tube(g, coude, bout, 0.01, m);
    cyl(g, 0.028, 0.028, 0.14, bout[0], bout[1] - 0.16, 0, m, 24);
    boule(g, 0.066, 0.07, 0.066, bout[0], bout[1] - 0.16, 0, mat('#7d8187', 0.6, 0.4));
    anneau(g, 0.042, 0.004, bout[0], bout[1] - 0.09, 0, m, 'sol');
  };
  // une enceinte à chaque bout : la place de l'écran reste libre entre les deux
  const enceintes = (g, { w, d, h, c1, c2 }) => {
    const l = Math.min(0.16, w * 0.3);
    for (const s of cotes) {
      const x = s * (w / 2 - l / 2);
      box(g, l, h, d - 0.006, x, 0, -0.003, mate(c1), 0.006);
      couche(g, l * 0.38, 0.008, x, h * 0.34, d / 2 - 0.005, mat(c2, 0.6), 'z');
      couche(g, l * 0.17, 0.008, x, h * 0.76, d / 2 - 0.005, mat(c2, 0.6), 'z');
    }
  };
  const caisson = (g, { w, d, h, c1, c2 }) => {
    for (const x of cotes) for (const z of cotes) cyl(g, 0.018, 0.018, 0.02, x * (w / 2 - 0.04), 0, z * (d / 2 - 0.04), sombre(), 16);
    box(g, w, h - 0.018, d - 0.008, 0, 0.018, -0.004, mate(c1), 0.01);
    couche(g, Math.min(w, h) * 0.4, 0.008, 0, h * 0.52, d / 2 - 0.006, mat(c2, 0.8), 'z');
  };
  const tabletteGraphique = (g, { w, d, h, c1, c2 }) => {
    const e = h * 0.45;
    box(g, w, e, d, 0, 0, 0, mate(c1), 0.004);
    box(g, w * 0.8, 0.001, d - 0.03, w * 0.07, e, 0, mat(c2, 0.9));
    for (let i = 0; i < 4; i++) box(g, 0.012, 0.0015, 0.02, -w * 0.43, e, (i - 1.5) * 0.028, sombre());
    couche(g, h * 0.25, 0.15, w * 0.14, h * 0.75, d * 0.1, sombre()).rotation.y = 0.5;
  };
  const tablette = (g, { w, d, h, c1, c2 }) => {
    box(g, w * 0.5, 0.008, d, 0, 0, 0, mat(c2, 0.4, 0.4), 0.003);
    planche(g, w * 0.3, 0.006, [0.006, -d / 2 + 0.01], [h * 0.6, -d * 0.18], mat(c2, 0.4, 0.4), 0, 0);
    planche(g, w, 0.008, [0.02, d * 0.22], [h - 0.004, -d * 0.24], mate(c1), 0, 0);
    imageInclinee(g, w, [0.02, d * 0.22], [h - 0.004, -d * 0.24], 0.008);
  };
  // console à plat et sa manette devant
  const consoleJeu = (g, { w, d, h, c1, c2 }) => {
    const p = d * 0.66, z = -d / 2 + p / 2, zm = d / 2 - 0.05;
    box(g, w, h * 0.42, p, 0, 0, z, mate(c1), 0.008);
    box(g, w * 0.98, h * 0.1, p * 0.98, 0, h * 0.42, z, lueur(c2));
    box(g, w, h * 0.48, p, 0, h * 0.52, z, mate(c1), 0.008);
    box(g, 0.1, 0.028, 0.055, 0, 0.004, zm - 0.02, mate(c1), 0.012);
    for (const s of cotes) {
      boule(g, 0.042, 0.032, 0.085, s * 0.056, 0.016, zm, mate(c1));
      cyl(g, 0.009, 0.007, 0.008, s * 0.024, 0.03, zm - 0.004, sombre(), 16);
    }
  };
  // siège baquet sur cinq roulettes
  const fauteuilJeu = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.6), a = mat(c2, 0.6), n = sombre(), r = Math.min(w, d) / 2 - 0.03, y = h * 0.36, zd = -d * 0.28;
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * Math.PI * 2 + Math.PI / 2, x = Math.cos(t), z = Math.sin(t);
      tube(g, [0, 0.11, 0], [x * r, 0.07, z * r], 0.022, n);
      boule(g, 0.055, 0.06, 0.055, x * r, 0.03, z * r, n);
    }
    cyl(g, 0.028, 0.028, y - 0.12, 0, 0.1, 0, chrome(), 20);
    box(g, w * 0.5, 0.11, d * 0.68, 0, y - 0.03, 0.03, m, 0.045);
    decale(g, 0, y + 0.05, zd, (s) => {
      box(s, w * 0.5, h - y - 0.08, 0.1, 0, 0, 0, m, 0.045);
      box(s, w * 0.1, h - y - 0.2, 0.012, 0, 0.06, 0.05, a, 0.004);
      for (const k of cotes) {
        box(s, 0.07, (h - y) * 0.44, 0.13, k * w * 0.27, 0.06, 0.03, a, 0.03);
        box(s, 0.07, (h - y) * 0.24, 0.12, k * w * 0.23, (h - y) * 0.58, 0.025, a, 0.03);
      }
      box(s, w * 0.32, 0.13, 0.09, 0, (h - y) * 0.66, 0.08, m, 0.04);
      box(s, w * 0.36, 0.17, 0.09, 0, 0.09, 0.08, m, 0.04);
    }).rotation.x = -0.09;
    for (const k of cotes) {
      box(g, 0.08, 0.06, d * 0.62, k * w * 0.28, y + 0.03, 0.04, a, 0.028);
      tube(g, [k * w * 0.24, y - 0.01, 0], [k * w * 0.43, y + 0.02, 0], 0.016, n);
      tube(g, [k * w * 0.43, y + 0.02, 0], [k * w * 0.43, y + 0.2, 0], 0.018, n);
      box(g, 0.09, 0.03, 0.27, k * (w / 2 - 0.045), y + 0.2, 0.03, n, 0.012);
    }
  };
  // contour symétrique, de bas en haut : [demi-largeur, hauteur], extrudé vers l'avant sur e, bords arrondis de b
  const galbe = (g, demi, e, z, m, b) => {
    const pts = [...demi, ...demi.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new T.Vector2(x, y));
    const s = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(pts), { depth: e, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 }), m);
    s.position.z = z;
    g.add(s);
  };
  // Quersus VAOS.2, à ses dimensions : dossier plein à épaules et à ailes basses, appuie-tête en pointe, assise à rebords.
  // p.ailes : la seconde couleur couvre aussi l'avant des ailes ; p.coutures : elle ne fait que les coutures
  const vaos = cale((g, { c1, c2 }, p) => {
    const q = p || {}, m = mat(c1, 0.85), a = mat(c2, 0.85), bord = q.coutures ? m : a, n = mat('#17181a', 0.35), fil = q.coutures ? a : mat('#24262a', 0.8), y = 0.46;
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * Math.PI * 2 + Math.PI / 2, x = Math.cos(t), z = Math.sin(t);
      tube(g, [0, 0.13, 0], [x * 0.2, 0.115, z * 0.2], 0.028, n);
      tube(g, [x * 0.2, 0.115, z * 0.2], [x * 0.32, 0.08, z * 0.32], 0.022, n);
      boule(g, 0.06, 0.062, 0.06, x * 0.32, 0.031, z * 0.32, n);
    }
    cyl(g, 0.028, 0.034, 0.24, 0, 0.1, 0, n, 20);
    box(g, 0.26, 0.05, 0.28, 0, 0.32, 0, n, 0.012);
    // assise : coussin, rouleau à l'avant, rebords
    box(g, 0.42, 0.1, 0.46, 0, y - 0.1, 0.02, m, 0.035);
    box(g, 0.51, 0.1, 0.13, 0, y - 0.1, 0.235, m, 0.045);
    for (const s of cotes) {
      box(g, 0.075, 0.12, 0.4, s * 0.225, y - 0.09, -0.02, bord, 0.03);
      box(g, 0.006, 0.004, 0.42, s * 0.185, y - 0.001, 0.01, fil);
      // accoudoirs
      box(g, 0.12, 0.03, 0.06, s * 0.24, 0.335, -0.02, n, 0.008);
      box(g, 0.035, 0.18, 0.06, s * 0.3, 0.34, -0.02, chrome(), 0.008);
      box(g, 0.045, 0.2, 0.07, s * 0.3, 0.5, -0.02, n, 0.012);
      box(g, 0.1, 0.028, 0.24, s * 0.3, 0.7, 0.01, n, 0.012);
    }
    decale(g, 0, y - 0.06, -0.2, (s) => {
      galbe(s, [[0.2, 0.01], [0.25, 0.08], [0.255, 0.2], [0.2, 0.34], [0.278, 0.6], [0.19, 0.725], [0.185, 0.76], [0.115, 0.878]], 0.07, -0.05, bord, 0.012);
      galbe(s, [[0.115, 0.04], [0.12, 0.64]], 0.018, 0.028, m, 0.006);
      for (const k of cotes) {
        const aile = new T.Shape([[0.13, 0.04], [0.19, 0.03], [0.235, 0.09], [0.24, 0.2], [0.185, 0.34], [0.262, 0.6], [0.19, 0.7], [0.135, 0.64]].map(([x, v]) => new T.Vector2(k * x, v)));
        const f = new T.Mesh(new T.ExtrudeGeometry(aile, { depth: 0.022, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 2 }), q.ailes ? a : m);
        f.position.z = 0.03;
        s.add(f);
        // aile basse, ressortie vers l'avant
        box(s, 0.05, 0.24, 0.1, k * 0.222, 0.045, 0.045, q.ailes ? a : m, 0.024).rotation.y = -k * 0.35;
        box(s, 0.004, 0.6, 0.004, k * 0.127, 0.04, 0.056, fil);
      }
      galbe(s, [[0.13, 0.655], [0.176, 0.755], [0.108, 0.866]], 0.026, 0.032, m, 0.008);
      box(s, 0.27, 0.005, 0.004, 0, 0.645, 0.056, fil);
    }).rotation.x = -0.13;
  });
  // siège de simulation de conduite : châssis, volant, pédales
  const simulateur = (g, { w, d, h, c1, c2 }) => {
    const m = mat(c1, 0.5, 0.4), t = mat(c2, 0.8), z0 = -d / 2, x = w / 2 - 0.025, zv = d * 0.12, yv = h * 0.62;
    for (const s of cotes) {
      box(g, 0.05, 0.05, d, s * x, 0, 0, m);
      tube(g, [s * x, 0.04, zv + 0.12], [s * x, yv - 0.06, zv + 0.06], 0.022, m);
      box(g, 0.07, 0.2, 0.42, s * w * 0.29, 0.22, z0 + 0.42, t, 0.03);
    }
    for (const z of [z0 + 0.05, d * 0.02, d / 2 - 0.05]) box(g, w - 0.05, 0.05, 0.05, 0, 0, z, m);
    box(g, w * 0.52, 0.12, 0.46, 0, 0.18, z0 + 0.44, t, 0.04);
    box(g, 0.3, 0.14, 0.3, 0, 0.05, z0 + 0.42, m);
    planche(g, w * 0.52, 0.11, [0.27, z0 + 0.26], [h - 0.03, z0 + 0.07], t, 0, 0.04);
    tube(g, [-x, yv - 0.06, zv + 0.06], [x, yv - 0.06, zv + 0.06], 0.02, m);
    box(g, 0.18, 0.16, 0.2, 0, yv - 0.05, zv + 0.08, sombre(), 0.02);
    const v = new T.Group();
    anneau(v, 0.14, 0.014, 0, 0, 0, sombre());
    box(v, 0.27, 0.035, 0.012, 0, -0.018, 0, alu());
    couche(v, 0.035, 0.03, 0, 0, 0, sombre(), 'z');
    v.position.set(0, yv + 0.05, zv - 0.09);
    v.rotation.x = 0.35;
    g.add(v);
    planche(g, w * 0.6, 0.02, [0.06, d / 2 - 0.4], [0.24, d / 2 - 0.08], m, 0, 0);
    for (const i of [-1, 0, 1]) planche(g, 0.05, 0.012, [0.15, d / 2 - 0.22], [0.31, d / 2 - 0.2], alu(), i * 0.1, 0);
  };

  // ================================================================ projection
  const projecteur = (g, { w, d, h, c1 }) => {
    const m = mate(c1), e = Math.min(0.12, h * 0.55), z = d / 2;
    box(g, w, e, d - 0.012, 0, 0, -0.006, m, 0.02);
    couche(g, e * 0.38, 0.02, w * 0.22, e / 2, z - 0.01, sombre(), 'z');
    couche(g, e * 0.27, 0.004, w * 0.22, e / 2, z, mat('#6fa3c8', 0.05, 0.2), 'z');
    for (let i = 0; i < 5; i++) box(g, w * 0.3, 0.004, 0.004, -w * 0.22, e * 0.25 + i * e * 0.12, z - 0.012, sombre());
    cyl(g, 0.014, 0.014, h - e, 0, e, 0, m, 16);
    cyl(g, 0.06, 0.06, 0.015, 0, h - 0.015, 0, m, 28);
  };
  const toile = (g, { w, d, h, c1 }) => {
    const m = mate(c1), ht = Math.min(d, 0.09, h * 0.2), hi = h - ht, b = Math.min(0.04, w * 0.04);
    box(g, w, ht, d, 0, hi, 0, m, 0.012);
    box(g, w - 0.1, hi, 0.003, 0, 0.01, 0, sombre());
    box(g, w - 0.1 - 2 * b, hi - 2 * b, 0.002, 0, b + 0.01, 0.003, mat('#fbfbfa', 0.95));
    couche(g, 0.012, w - 0.08, 0, 0.012, 0, m);
  };

  // ================================================================ symboles de plan
  Object.assign(SYM, {
    ecranPC(ctx, f, px) {
      emprise(ctx, f, px);
      pave(ctx, 0, 0, Math.min(0.28, f.w * 0.6), f.d);
      pave(ctx, 0, f.d * 0.1, f.w, Math.min(0.03, f.d * 0.3));
    },
    portable(ctx, f) {
      body(ctx, f, 0.01);
      ln(ctx, -f.w / 2, -f.d * 0.24, f.w / 2, -f.d * 0.24);
      ctx.strokeRect(-f.w * 0.17, f.d * 0.24, f.w * 0.34, f.d * 0.16);
    },
    clavier(ctx, f) {
      body(ctx, f, 0.006);
      for (const k of [-0.2, 0.05, 0.28]) ln(ctx, -f.w * 0.45, f.d * k, f.w * 0.45, f.d * k);
    },
    souris(ctx, f) {
      ell(ctx, 0, 0, f.w / 2, f.d / 2);
      ctx.fill();
      ctx.stroke();
      ln(ctx, 0, -f.d / 2, 0, -f.d * 0.1);
    },
    poste(ctx, f) {
      const l = Math.min(0.44, f.w * 0.52);
      body(ctx, f, 0.01);
      pave(ctx, -f.w * 0.12, f.d * 0.08, l, Math.min(0.14, f.d * 0.45));
      ell(ctx, f.w * 0.34, f.d * 0.08, 0.032, Math.min(0.0575, f.d * 0.2));
      ctx.stroke();
    },
    deuxEnceintes(ctx, f, px) {
      const l = Math.min(0.16, f.w * 0.3);
      emprise(ctx, f, px);
      for (const s of cotes) pave(ctx, s * (f.w / 2 - l / 2), 0, l, f.d);
    },
    simulateur(ctx, f, px) {
      emprise(ctx, f, px);
      pave(ctx, 0, -f.d / 2 + 0.36, f.w * 0.6, 0.62);
      pave(ctx, 0, f.d / 2 - 0.24, f.w * 0.6, 0.32);
      ln(ctx, -0.14, f.d * 0.12 - 0.09, 0.14, f.d * 0.12 - 0.09);
    },
  });

  // ================================================================ formes et modèles
  const pose = { elev: BUREAU }, mural = (y) => ({ elev: y, wall: true });
  Object.assign(FORMES, {
    ecranPC: forme('ecranPC', ['Coque'], ecran, pose),
    ecransBras: forme('ecranPC', ['Coque'], ecransBras, pose),
    toutEnUn: forme('ecranPC', ['Coque', 'Tour de l’image'], toutEnUn, { c2: NOIR, ...pose }),
    portable: forme('portable', ['Coque', 'Pavé tactile'], portable, { c2: '#a9adb2', ...pose }),
    clavier: forme('clavier', ['Coque', 'Touches'], clavier, { c2: '#3a3c40', ...pose }),
    souris: forme('souris', ['Coque', 'Molette'], souris, { c2: '#6d7177', ...pose }),
    poste: forme('poste', ['Clavier & souris', 'Tapis'], poste, { c2: '#3a3f47', ...pose }),
    tour: forme('rect', ['Boîtier', 'Lecteur'], tour, { c2: '#3a3c40' }),
    tourJeu: forme('rect', ['Boîtier', 'Éclairage'], tourJeu, { c2: '#4aa8ff' }),
    boitier: forme('rect', ['Boîtier', 'Prises'], boitier, { c2: NOIR, ...pose }),
    imprimante: forme('table', ['Coque', 'Bacs'], imprimante, { c2: '#3a3c40', ...pose }),
    imprimante3D: forme('table', ['Cadre', 'Pièce imprimée'], imprimante3D, { c2: '#e08a2b', ...pose }),
    boxInternet: forme('rect', ['Coque', 'Voyant'], box_, { c2: '#4aa8ff', ...pose }),
    routeur: forme('rect', ['Coque', 'Voyants'], routeur, { c2: '#5fd38a', ...pose }),
    nas: forme('rect', ['Boîtier', 'Tiroirs'], nas, { c2: '#3a3c40', ...pose }),
    baie: forme('cab', ['Coffret'], baie, mural(1.6)),
    onduleur: forme('rect', ['Coque'], onduleur),
    multiprise: forme('rect', ['Coque'], multiprise),
    casque: forme('round', ['Casque', 'Support'], casque, { c2: ARGENT, ...pose }),
    micro: forme('lampeArc', ['Métal'], micro, pose),
    enceintesPC: forme('deuxEnceintes', ['Corps', 'Membranes'], enceintes, { c2: '#3a3c40', ...pose }),
    caisson: forme('rect', ['Corps', 'Membrane'], caisson, { c2: '#3a3c40' }),
    tabletteGraphique: forme('rect', ['Coque', 'Surface'], tabletteGraphique, { c2: '#34363a', ...pose }),
    tablette: forme('ecranPC', ['Coque', 'Support'], tablette, { c2: ARGENT, ...pose }),
    consoleJeu: forme('rect', ['Coque', 'Éclairage'], consoleJeu, { c2: '#4aa8ff', elev: 0.5 }),
    fauteuilJeu: forme('chair', ['Revêtement', 'Bandes'], fauteuilJeu, { c2: '#c2242b' }),
    vaos: forme('chair', ['Revêtement', 'Bords'], vaos, { c2: '#d8d3d2' }),
    simulateur: forme('simulateur', ['Châssis', 'Siège'], simulateur, { c2: '#26282b' }),
    projecteur: forme('rect', ['Coque'], projecteur, { elev: 2.25, plafond: true }),
    toile: forme('wall', ['Carter'], toile, mural(0.85)),
  });

  // Dimensions courantes en cm : largeur, profondeur, hauteur, pied compris pour les écrans
  gamme('g_', 'info', [
    ['Écran 24 pouces', 54, 19, 45, 'ecranPC', NOIR], ['Écran 27 pouces', 61, 20, 48, 'ecranPC', NOIR], ['Écran 32 pouces', 71, 23, 54, 'ecranPC', NOIR], ['Écran 24 pouces à la verticale', 32, 19, 60, 'ecranPC', NOIR, { debout: true }],
    ['Écran large incurvé 34 pouces', 81, 25, 48, 'ecranPC', NOIR, { large: true, rayon: 1.5 }], ['Écran très large incurvé 49 pouces', 119, 38, 52, 'ecranPC', NOIR, { large: true, rayon: 1 }], ['Deux écrans sur bras articulés', 112, 30, 52, 'ecransBras', NOIR],
    ['Ordinateur tout-en-un 24 pouces', 55, 15, 46, 'toutEnUn', ARGENT],
    ['Ordinateur portable 14 pouces', 31, 29, 21, 'portable', ARGENT], ['Ordinateur portable 16 pouces', 36, 33, 24, 'portable', GRIS], ['Ordinateur portable fermé', 31, 22, 1.8, 'portable', ARGENT, { ferme: true }], ['Ordinateur portable sur support', 31, 29, 36, 'portable', ARGENT, { pied: true }],
    ['Tour PC', 18, 40, 38, 'tour', NOIR], ['Tour PC de jeu vitrée', 22, 46, 48, 'tourJeu', NOIR], ['Mini PC', 13, 13, 5, 'boitier', ARGENT],
    ['Clavier', 44, 14, 2.6, 'clavier', NOIR, { pave: true }], ['Clavier compact', 30, 11.5, 2.6, 'clavier', BLANC, null, { c2: '#d5d7d9' }], ['Souris', 6.4, 11.5, 3.8, 'souris', NOIR], ['Clavier et souris sur grand tapis', 90, 40, 4.2, 'poste', NOIR],
    ['Imprimante jet d’encre multifonction', 43, 36, 18, 'imprimante', NOIR, { scanner: true }], ['Imprimante laser', 36, 36, 19, 'imprimante', BLANC, { laser: true }], ['Imprimante laser multifonction', 41, 40, 32, 'imprimante', BLANC, { laser: true, scanner: true }], ['Imprimante 3D', 39, 39, 46, 'imprimante3D', GRIS],
    ['Enceintes de bureau, la paire', 95, 20, 25, 'enceintesPC', NOIR], ['Caisson de basses', 30, 32, 33, 'caisson', NOIR], ['Casque audio sur support', 19, 12, 27, 'casque', NOIR], ['Micro sur bras articulé', 55, 7, 45, 'micro', NOIR], ['Tablette graphique', 34, 22, 1.8, 'tabletteGraphique', NOIR], ['Tablette sur support', 25, 15, 19, 'tablette', GRIS],
    ['Box internet', 22, 18, 5, 'boxInternet', BLANC], ['Routeur Wi-Fi', 26, 18, 18, 'routeur', NOIR], ['Serveur NAS', 20, 22, 17, 'nas', NOIR], ['Baie réseau murale', 60, 45, 50, 'baie', NOIR], ['Onduleur', 13, 34, 22, 'onduleur', NOIR], ['Multiprise', 36, 5.5, 4, 'multiprise', BLANC],
    ['Console de jeux et sa manette', 30, 38, 7, 'consoleJeu', NOIR], ['Fauteuil de jeu', 70, 68, 130, 'fauteuilJeu', NOIR], ['Siège de simulation de conduite', 60, 145, 115, 'simulateur', NOIR],
    ['Vidéoprojecteur au plafond', 32, 26, 25, 'projecteur', BLANC], ['Écran de projection 100 pouces', 239, 9, 150, 'toile', BLANC],
  ]);
  // Quersus VAOS.2 : 68 à 73 cm de large, 125 à 132 cm de haut, assise de 43 à 50 cm (schémas du fabricant). La profondeur est estimée, les teintes sont relevées à l'œil.
  const q = (nom, c1, c2, o) => ['Fauteuil de jeu Quersus VAOS.' + nom, 70, 70, 128, 'vaos', c1, o || null, { c2 }];
  gamme('g_', 'info', [
    q('2.5 bleu saphir', '#3f5273', '#d8d3d2'), q('2.5 gris New York', '#484b50', '#8b8e93'), q('2.5 gris anthracite', '#2d3034', '#55585d'), q('2.5 noir onyx', '#1f2023', '#3a3c40'),
    q('2.2 noir et gris titane', '#1f2023', '#85888c', { ailes: true }), q('2.3 noir à coutures rouges', '#1f2023', '#b3262c', { coutures: true }), q('2.4 blanc et noir', '#ececea', '#1f2023'),
  ]);
})();
