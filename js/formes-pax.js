/* PAX (IKEA) : armoire en caissons de 50, 75 ou 100 cm, dont on choisit les portes et l'intérieur (panneau du meuble).
   L'intérieur d'un caisson est découpé en 5 zones de même hauteur. Il est gardé en un mot de 5 lettres, zone du haut d'abord : voir CONTENUS. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { B, SYM, FORMES, EP, mat, chrome, box, tube, body, ln, seeded, porte, battantes, battantesPlan, pointilles, listeDeChoix } = C.atelier;
  const ZONES = 5, SOCLE = 0.065;

  const CONTENUS = { '-': 'Vide', e: 'Étagère', p: 'Penderie', t: 'Tiroirs', g: 'Paniers', c: 'Chaussures', n: 'Pantalons' };
  // aménagements tout prêts d'un caisson ; une penderie ou un porte-pantalon descend dans les zones vides qui le suivent
  const MODELES = [
    ['ep-tt', 'Penderie et tiroirs'], ['ep---', 'Penderie longue'], ['p-p--', 'Double penderie'], ['eeeee', 'Étagères'], ['eeett', 'Étagères et tiroirs'],
    ['eeggg', 'Étagères et paniers'], ['ep-cc', 'Penderie et chaussures'], ['ep-n-', 'Penderie et pantalons'], ['-----', 'Vide'],
  ];
  const DEPART = ['ep-tt', 'eeett', 'ep---', 'p-p--'];
  const PORTES = [
    ['sans', 'Sans porte'], ['battantes', 'Battantes'], ['miroir', 'Battantes, miroir'], ['mixte', 'Battantes, un miroir sur deux'], ['verre', 'Battantes, vitrées'],
    ['coul', 'Coulissantes'], ['coul_miroir', 'Coulissantes, miroir'], ['coul_mixte', 'Coulissantes, un miroir sur deux'],
  ];
  const MODULES = [[0.5, '50 cm'], [0.75, '75 cm'], [1, '100 cm']];

  // largeur de chaque caisson, de gauche à droite : autant de caissons de la taille choisie que possible, puis un plus petit pour le reste
  function caissons(w, module) {
    const n = Math.floor((w + 0.01) / module), reste = w - n * module;
    if (!n) return [w];
    if (n > 12) return new Array(12).fill(w / 12);
    return reste >= 0.2 ? [...new Array(n).fill(module), reste] : new Array(n).fill(w / n);
  }
  // intérieur des n premiers caissons : ce qui est gardé dans le meuble, complété par les aménagements de départ
  const valide = (s) => typeof s === 'string' && s.length === ZONES && [...s].every((c) => Object.hasOwn(CONTENUS, c));
  const interieur = (garde, n) => Array.from({ length: n }, (_, i) => (Array.isArray(garde) && valide(garde[i]) ? garde[i] : DEPART[i % DEPART.length]));
  // intérieur lu dans un fichier : null s'il ne contient rien d'utilisable
  const lire = (v) => (Array.isArray(v) && v.length ? interieur(v, Math.min(v.length, 13)) : null);

  const aPortes = (o) => o.portes !== 'sans';
  // les réglages d'une armoire PAX : portes, largeur des caissons, vêtements, puis l'intérieur de chaque caisson
  const reglages = (p) => [
    listeDeChoix(p)('portes', 'Portes', PORTES, 'battantes'),
    { k: 'ouvert', label: 'Portes ouvertes', type: 'check', def: false, si: aPortes },
    listeDeChoix(p)('module', 'Largeur des caissons', MODULES, 1),
    { k: 'garni', label: 'Vêtements à l’intérieur', type: 'check', def: true },
    { k: 'int', type: 'interieur', def: p.int || null, lire, cases: {
      titre: 'Intérieur', colonne: 'Caisson', contenus: CONTENUS, modeles: () => MODELES,
      largeurs: (q, f) => caissons(f.w, q.module), zones: () => ZONES, mots: (q, n) => interieur(q.int, n),
      avis: (q) => (aPortes(q) && q.portes !== 'verre' ? 'Cochez « Portes ouvertes » pour voir l’intérieur en 3D. ' : '') + 'De haut en bas. Une penderie prend aussi les zones vides en dessous.',
    } },
  ];

  // ---------------------------------------------------------------- intérieur
  const TISSUS = ['#6f7f8f', '#d9d4c9', '#3a4350', '#a56a55', '#8b9a83', '#c9b79a', '#54596b', '#e9e7e2', '#7b5f6d', '#2c2f36'];
  // vêtements suspendus entre deux abscisses ; dans un caisson peu profond, la tringle va du fond vers l'avant
  function pendus(g, x0, x1, y, chute, z, prof, hasard) {
    const profond = prof >= 0.45, l = x1 - x0, long = profond ? l : prof, large = profond ? Math.min(0.5, prof - 0.06) : Math.min(0.48, l - 0.06), xc = (x0 + x1) / 2;
    const n = Math.max(1, Math.floor((long - 0.08) / 0.055));
    for (let i = 0; i < n; i++) {
      if (hasard() < 0.18) continue; // un trou de temps en temps
      const p = -long / 2 + 0.06 + i * 0.055, ep = 0.022 + hasard() * 0.018, hh = Math.min(chute, 0.62 + hasard() * 0.5), ll = large * (0.82 + hasard() * 0.18);
      const m = mat(TISSUS[Math.floor(hasard() * TISSUS.length)], 0.95);
      box(g, profond ? ep : ll, hh, profond ? ll : ep, profond ? xc + p : xc, y - 0.05 - hh, profond ? z : z + p, m);
    }
  }
  const tissu = (hasard, rugosite) => mat(TISSUS[Math.floor(hasard() * TISSUS.length)], rugosite);
  // zones dont dispose ce qui pend à la tringle de la zone i : la sienne, et les zones vides en dessous
  const libres = (mot, i) => {
    let n = i + 1;
    while (n < ZONES && mot[n] === '-') n++;
    return n - i;
  };
  /* Contenu d'une zone, par lettre. Chaque dessin reçoit k, les mesures du caisson (voir caisson), et bas, la hauteur du bas de la zone. */
  // linge plié en piles sur l'étagère
  function etagere(g, k, bas) {
    if (!k.garni) return;
    const piles = Math.max(1, Math.floor(k.l / 0.32)), pas = k.l / piles;
    for (let p = 0; p < piles; p++) for (let i = 0, n = Math.floor(k.hasard() * 5); i < n; i++)
      box(g, Math.min(0.26, pas - 0.04) - k.hasard() * 0.02, 0.034, Math.min(0.32, k.prof - 0.08), k.x0 + (p + 0.5) * pas, bas + EP / 2 + i * 0.036, k.zc, tissu(k.hasard, 0.95));
  }
  // tringle et vêtements pendus sur nz zones
  function penderie(g, k, bas, nz) {
    const y = bas + k.zh - 0.07;
    if (k.prof >= 0.45) tube(g, [k.x0, y, k.zc], [k.x1, y, k.zc], 0.0125, k.fil);
    else tube(g, [k.xc, y, k.z0], [k.xc, y, k.z1 - 0.03], 0.0125, k.fil);
    if (k.garni) pendus(g, k.x0, k.x1, y, nz * k.zh - 0.17, k.zc, k.prof, k.hasard);
  }
  // deux tiroirs l'un sur l'autre
  function tiroirs(g, k, bas) {
    for (let i = 0; i < 2; i++) {
      const y = bas + (i * k.zh) / 2;
      box(g, k.l - 0.03, k.zh * 0.36, k.prof - 0.06, k.xc, y + 0.012, k.zc - 0.025, k.m);
      box(g, k.l - 0.012, k.zh / 2 - 0.035, 0.018, k.xc, y + 0.006, k.z1 - 0.035, k.facade); // le vide au-dessus sert de poignée
      box(g, k.l - 0.004, 0.03, 0.006, k.xc, y + k.zh / 2 - 0.029, k.z1 - 0.046, mat(U.shade(k.c1, -0.32), 0.9)); // ombre de ce vide
    }
  }
  // deux paniers en fil
  function paniers(g, k, bas) {
    for (let i = 0; i < 2; i++) {
      const y = bas + (i * k.zh) / 2 + 0.015, hb = k.zh * 0.3, xa = k.x0 + 0.02, xb = k.x1 - 0.02, za = k.z0 + 0.03, zb = k.z1 - 0.035;
      for (const yy of [y, y + hb / 2, y + hb]) {
        for (const z of [za, zb]) tube(g, [xa, yy, z], [xb, yy, z], 0.003, k.fil);
        for (const x of [xa, xb]) tube(g, [x, yy, za], [x, yy, zb], 0.003, k.fil);
      }
      for (let q = 0, n = Math.max(2, Math.round(k.l / 0.07)); q <= n; q++) tube(g, [xa + ((xb - xa) * q) / n, y, zb], [xa + ((xb - xa) * q) / n, y + hb, zb], 0.002, k.fil);
      box(g, xb - xa, 0.004, zb - za, k.xc, y, (za + zb) / 2, mat('#b9bcc0', 0.6, 0.4));
      if (k.garni) box(g, (xb - xa) * 0.86, hb * 0.7, (zb - za) * 0.86, k.xc, y + 0.004, (za + zb) / 2, tissu(k.hasard, 0.98), 0.03);
    }
  }
  // paires de chaussures sur une tablette s
  function paires(s, k) {
    for (let p = 0, n = Math.floor(k.l / 0.23); p < n; p++) {
      const mc = tissu(k.hasard, 0.7), x = -k.l / 2 + ((p + 0.5) * k.l) / n;
      for (const dx of [-0.047, 0.047]) {
        box(s, 0.08, 0.035, 0.25, x + dx, 0.014, 0, mc, 0.015);
        box(s, 0.075, 0.05, 0.1, x + dx, 0.04, -0.07, mc, 0.02);
      }
    }
  }
  // deux tablettes à chaussures, inclinées
  function chaussures(g, k, bas) {
    for (let i = 0; i < 2; i++) {
      const s = new T.Group(), pl = Math.min(0.34, k.prof - 0.06);
      box(s, k.l - 0.01, 0.014, pl, 0, 0, 0, k.m);
      tube(s, [-k.l / 2 + 0.01, 0.03, pl / 2 - 0.02], [k.l / 2 - 0.01, 0.03, pl / 2 - 0.02], 0.004, k.fil);
      if (k.garni) paires(s, k);
      s.rotation.x = 0.25; // l'avant plonge vers la personne
      s.position.set(k.xc, bas + (i * k.zh) / 2 + 0.05, k.zc);
      g.add(s);
    }
  }
  // porte-pantalons : des tiges d'avant en arrière, et des pantalons qui pendent sur nz zones
  function pantalons(g, k, bas, nz) {
    const y = bas + k.zh - 0.08, n = Math.max(2, Math.floor((k.l - 0.06) / 0.07)), chute = Math.min(0.62, nz * k.zh - 0.13);
    for (const z of [k.z0 + 0.05, k.z1 - 0.06]) tube(g, [k.x0 + 0.01, y, z], [k.x1 - 0.01, y, z], 0.006, k.fil);
    for (let q = 0; q < n; q++) {
      const x = k.x0 + 0.04 + ((k.l - 0.08) * q) / (n - 1);
      tube(g, [x, y, k.z0 + 0.05], [x, y, k.z1 - 0.06], 0.005, k.fil);
      if (k.garni && k.hasard() > 0.25) box(g, 0.02, chute, Math.min(0.4, k.prof - 0.16), x, y - chute + 0.008, k.zc, tissu(k.hasard, 0.95));
    }
  }
  const ZONE = { e: etagere, p: penderie, t: tiroirs, g: paniers, c: chaussures, n: pantalons };
  // intérieur d'un caisson, entre x0 et x1, y0 et y1, z0 et z1 ; mot : son contenu, zone du haut d'abord
  function caisson(g, x0, x1, y0, y1, z0, z1, mot, o) {
    const zh = (y1 - y0) / ZONES, l = x1 - x0, prof = z1 - z0, bloc = (c) => c === 't' || c === 'g';
    const k = { x0, x1, z0, z1, zh, l, prof, xc: (x0 + x1) / 2, zc: (z0 + z1) / 2, c1: o.c1, m: mat(o.c1, 0.7), fil: chrome(), garni: o.opt.garni,
      hasard: seeded(Math.round(x0 * 1000) + mot.charCodeAt(0) * 31 + mot.charCodeAt(ZONES - 1)), facade: mat(U.shade(o.c1, -0.04), 0.62) };
    for (let i = 0; i < ZONES; i++) {
      const bas = y1 - (i + 1) * zh, c = mot[i];
      // planche sous une étagère, ou au-dessus d'un bloc de tiroirs ou de paniers
      if (i < ZONES - 1 && (c === 'e' || (bloc(mot[i + 1]) && !bloc(c)))) box(g, l, EP, prof - 0.02, k.xc, bas - EP / 2, k.zc - 0.01, k.m);
      if (ZONE[c]) ZONE[c](g, k, bas, libres(mot, i));
    }
  }

  // ---------------------------------------------------------------- portes
  const genreDe = (portes, i) => {
    const fin = portes.replace('coul_', '');
    return fin === 'mixte' ? (i % 2 ? 'miroir' : 'plein') : fin;
  };
  const nbCoulissantes = (w) => Math.max(2, Math.round(w / 1.1));

  B.pax = (g, o) => {
    const { w, d, h } = o, q = o.opt, larg = caissons(w, q.module), mots = interieur(q.int, larg.length), m = mat(o.c1, 0.7);
    const coul = q.portes.startsWith('coul'), av = q.portes === 'sans' ? 0 : coul ? 0.08 : EP + 0.002; // place prise par les portes à l'avant
    const z0 = -d / 2, z1 = d / 2 - av, prof = z1 - z0, zc = (z0 + z1) / 2, vu = !aPortes(q) || q.ouvert || q.portes === 'verre';
    let x = -w / 2, rang = 0;
    larg.forEach((l, i) => {
      const xa = x, xb = x + l, xm = (xa + xb) / 2;
      x = xb;
      box(g, l, SOCLE, prof - 0.01, xm, 0, zc - 0.005, m);
      if (vu) {
        for (const c of [xa + EP / 2, xb - EP / 2]) box(g, EP, h - SOCLE, prof, c, SOCLE, zc, m);
        for (const y of [SOCLE, h - EP]) box(g, l - 2 * EP, EP, prof, xm, y, zc, m);
        box(g, l - 2 * EP, h - SOCLE - 2 * EP, 0.006, xm, SOCLE + EP, z0 + 0.004, mat(U.shade(o.c1, -0.03), 0.8));
        caisson(g, xa + EP, xb - EP, SOCLE + EP, h - EP, z0 + 0.008, z1, mots[i], o);
      } else box(g, l - 0.001, h - SOCLE, prof, xm, SOCLE, zc, m); // portes fermées : rien à montrer dedans
      if (!av || coul) return;
      battantes(g, o, { xa, xb, y: SOCLE + 0.002, h: h - SOCLE - 0.004, z: z1, gauche: i % 2 === 0, genre: () => genreDe(q.portes, rang++), ouvert: q.ouvert });
    });
    if (!coul) return;
    // deux rails : une porte sur deux passe devant l'autre ; ouvertes, elles se rangent par paires
    const n = nbCoulissantes(w), lp = w / n + 0.02, alu = mat('#c9ccd0', 0.35, 0.8);
    for (const y of [0.02, h - 0.04]) box(g, w, 0.04, av - 0.004, 0, y, z1 + av / 2, alu);
    for (let i = 0; i < n; i++) {
      const place = q.ouvert && i % 2 ? i - 1 : i, p = porte(lp, h - 0.11, o, genreDe(q.portes, i), 0);
      for (const c of [-1, 1]) box(p, 0.016, h - 0.11, 0.026, c * (lp / 2 - 0.008), 0, 0, alu);
      p.position.set(U.clamp(-w / 2 + (place + 0.5) * (w / n), -w / 2 + lp / 2, w / 2 - lp / 2), 0.06, z1 + (i % 2 ? 0.02 : 0.058));
      g.add(p);
    }
  };

  // ---------------------------------------------------------------- plan
  SYM.pax = (ctx, f, px) => {
    const q = C.opt(f), hw = f.w / 2, hd = f.d / 2, larg = caissons(f.w, q.module), coul = q.portes.startsWith('coul'), y = hd - (coul ? 0.08 : 0.02);
    body(ctx, f, 0.005);
    let x = -hw;
    larg.forEach((l, i) => {
      if (i) ln(ctx, x, -hd, x, aPortes(q) ? y : hd);
      if (!coul && q.ouvert && aPortes(q)) battantesPlan(ctx, x, x + l, hd, i % 2 === 0);
      x += l;
    });
    if (aPortes(q)) ln(ctx, -hw, y, hw, y);
    if (coul) for (let i = 0, n = nbCoulissantes(f.w); i < n; i++) {
      const p = q.ouvert && i % 2 ? i - 1 : i, yy = hd - (i % 2 ? 0.055 : 0.02);
      ln(ctx, -hw + (p * f.w) / n, yy, -hw + ((p + 1) * f.w) / n, yy);
    }
    if (aPortes(q)) return;
    // sans porte : la tringle, en pointillés
    pointilles(ctx, px, () => ln(ctx, -hw + 0.03, 0, hw - 0.03, 0));
  };

  FORMES.pax = (p) => ({ sym: 'pax', labels: ['Caissons', 'Portes'], params: reglages(p || {}), build: B.pax });
  C.pax = { ZONES, CONTENUS, MODELES, caissons, interieur };
})();
