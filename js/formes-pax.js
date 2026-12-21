/* Maquetto — PAX (IKEA) : armoire en caissons de 50, 75 ou 100 cm, dont on choisit les portes et l'intérieur (panneau du meuble).
   L'intérieur d'un caisson est découpé en 5 zones de même hauteur. Il est gardé en un mot de 5 lettres, zone du haut d'abord : voir CONTENUS. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { B, SYM, FORMES, mat, glass, chrome, box, tube, body, ln, seeded } = C.atelier;
  const ZONES = 5, EP = 0.018, SOCLE = 0.065;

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
  const reglages = (p) => [
    { k: 'portes', label: 'Portes', type: 'choix', options: PORTES, def: p.portes || 'battantes' },
    { k: 'ouvert', label: 'Portes ouvertes', type: 'check', def: false, si: aPortes },
    { k: 'module', label: 'Largeur des caissons', type: 'choix', options: MODULES, def: p.module || 1 },
    { k: 'garni', label: 'Vêtements à l’intérieur', type: 'check', def: true },
    { k: 'int', type: 'interieur', def: p.int || null, lire },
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
  function caisson(g, x0, x1, y0, y1, z0, z1, mot, o) {
    const zh = (y1 - y0) / ZONES, l = x1 - x0, xc = (x0 + x1) / 2, prof = z1 - z0, zc = (z0 + z1) / 2, m = mat(o.c1, 0.7), fil = chrome(), garni = o.opt.garni;
    const hasard = seeded(Math.round(x0 * 1000) + mot.charCodeAt(0) * 31 + mot.charCodeAt(ZONES - 1)), facade = mat(U.shade(o.c1, -0.04), 0.62);
    const suite = (i) => {
      let k = i + 1;
      while (k < ZONES && mot[k] === '-') k++;
      return k - i; // zones libres sous la tringle, la sienne comprise
    };
    for (let i = 0; i < ZONES; i++) {
      const bas = y1 - (i + 1) * zh, haut = bas + zh, c = mot[i], bloc = (x) => x === 't' || x === 'g';
      // planche sous une étagère, ou au-dessus d'un bloc de tiroirs ou de paniers
      if (i < ZONES - 1 && (c === 'e' || (bloc(mot[i + 1]) && !bloc(c)))) box(g, l, EP, prof - 0.02, xc, bas - EP / 2, zc - 0.01, m);
      if (c === 'e' && garni) {
        const piles = Math.max(1, Math.floor(l / 0.32)), pas = l / piles;
        for (let p = 0; p < piles; p++) for (let k = 0, n = Math.floor(hasard() * 5); k < n; k++)
          box(g, Math.min(0.26, pas - 0.04) - hasard() * 0.02, 0.034, Math.min(0.32, prof - 0.08), x0 + (p + 0.5) * pas, bas + EP / 2 + k * 0.036, zc, mat(TISSUS[Math.floor(hasard() * TISSUS.length)], 0.95));
      } else if (c === 'p') {
        const y = haut - 0.07;
        if (prof >= 0.45) tube(g, [x0, y, zc], [x1, y, zc], 0.0125, fil);
        else tube(g, [xc, y, z0], [xc, y, z1 - 0.03], 0.0125, fil);
        if (garni) pendus(g, x0, x1, y, suite(i) * zh - 0.17, zc, prof, hasard);
      } else if (c === 't') {
        for (let k = 0; k < 2; k++) {
          const y = bas + (k * zh) / 2;
          box(g, l - 0.03, zh * 0.36, prof - 0.06, xc, y + 0.012, zc - 0.025, m);
          box(g, l - 0.012, zh / 2 - 0.035, 0.018, xc, y + 0.006, z1 - 0.035, facade); // le vide au-dessus sert de poignée
          box(g, l - 0.004, 0.03, 0.006, xc, y + zh / 2 - 0.029, z1 - 0.046, mat(U.shade(o.c1, -0.32), 0.9)); // ombre de ce vide
        }
      } else if (c === 'g') {
        for (let k = 0; k < 2; k++) {
          const y = bas + (k * zh) / 2 + 0.015, hb = zh * 0.3, xa = x0 + 0.02, xb = x1 - 0.02, za = z0 + 0.03, zb = z1 - 0.035;
          for (const yy of [y, y + hb / 2, y + hb]) {
            for (const z of [za, zb]) tube(g, [xa, yy, z], [xb, yy, z], 0.003, fil);
            for (const x of [xa, xb]) tube(g, [x, yy, za], [x, yy, zb], 0.003, fil);
          }
          for (let q = 0, n = Math.max(2, Math.round(l / 0.07)); q <= n; q++) tube(g, [xa + ((xb - xa) * q) / n, y, zb], [xa + ((xb - xa) * q) / n, y + hb, zb], 0.002, fil);
          box(g, xb - xa, 0.004, zb - za, xc, y, (za + zb) / 2, mat('#b9bcc0', 0.6, 0.4));
          if (garni) box(g, (xb - xa) * 0.86, hb * 0.7, (zb - za) * 0.86, xc, y + 0.004, (za + zb) / 2, mat(TISSUS[Math.floor(hasard() * TISSUS.length)], 0.98), 0.03);
        }
      } else if (c === 'c') {
        for (let k = 0; k < 2; k++) {
          const s = new T.Group(), pl = Math.min(0.34, prof - 0.06);
          box(s, l - 0.01, 0.014, pl, 0, 0, 0, m);
          tube(s, [-l / 2 + 0.01, 0.03, pl / 2 - 0.02], [l / 2 - 0.01, 0.03, pl / 2 - 0.02], 0.004, fil);
          if (garni) for (let p = 0, n = Math.floor(l / 0.23); p < n; p++) {
            const mc = mat(TISSUS[Math.floor(hasard() * TISSUS.length)], 0.7), x = -l / 2 + ((p + 0.5) * l) / n;
            for (const dx of [-0.047, 0.047]) {
              box(s, 0.08, 0.035, 0.25, x + dx, 0.014, 0, mc, 0.015);
              box(s, 0.075, 0.05, 0.1, x + dx, 0.04, -0.07, mc, 0.02);
            }
          }
          s.rotation.x = 0.25; // l'avant plonge vers la personne
          s.position.set(xc, bas + (k * zh) / 2 + 0.05, zc);
          g.add(s);
        }
      } else if (c === 'n') {
        const y = haut - 0.08, n = Math.max(2, Math.floor((l - 0.06) / 0.07)), chute = Math.min(0.62, suite(i) * zh - 0.13);
        for (const z of [z0 + 0.05, z1 - 0.06]) tube(g, [x0 + 0.01, y, z], [x1 - 0.01, y, z], 0.006, fil);
        for (let q = 0; q < n; q++) {
          const x = x0 + 0.04 + ((l - 0.08) * q) / (n - 1);
          tube(g, [x, y, z0 + 0.05], [x, y, z1 - 0.06], 0.005, fil);
          if (garni && hasard() > 0.25) box(g, 0.02, chute, Math.min(0.4, prof - 0.16), x, y - chute + 0.008, zc, mat(TISSUS[Math.floor(hasard() * TISSUS.length)], 0.95));
        }
      }
    }
  }

  // ---------------------------------------------------------------- portes
  // une porte, centrée sur x et z, tournée vers l'avant ; `poignee` : -1 à gauche, 1 à droite, 0 aucune
  function porte(l, h, o, genre, poignee) {
    const s = new T.Group(), m = mat(o.c2, 0.6), ep = EP - 0.002;
    if (genre === 'verre') {
      const b = Math.min(0.055, l * 0.2);
      for (const c of [-1, 1]) {
        box(s, b, h, ep, c * (l / 2 - b / 2), 0, 0, m);
        box(s, l - 2 * b, b, ep, 0, c < 0 ? 0 : h - b, 0, m);
      }
      box(s, l - 2 * b, h - 2 * b, 0.005, 0, b, 0, glass());
    } else box(s, l, h, ep, 0, 0, 0, m);
    if (genre === 'miroir') box(s, l - 0.006, h - 0.006, 0.004, 0, 0.003, ep / 2, mat('#dfe7ea', 0.05, 0.9));
    if (poignee) box(s, 0.012, Math.min(0.2, h * 0.3), 0.024, poignee * (l / 2 - 0.035), h * 0.46, ep / 2 + 0.01, chrome());
    return s;
  }
  const genreDe = (portes, i) => {
    const fin = portes.replace('coul_', '');
    return fin === 'mixte' ? (i % 2 ? 'miroir' : 'plein') : fin;
  };
  const nbCoulissantes = (w) => Math.max(2, Math.round(w / 1.1));
  // portes battantes d'un caisson : une seule jusqu'à 60 cm, deux au-delà
  const battants = (l) => (l > 0.6 ? 2 : 1);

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
      const n = battants(l), lp = l / n - 0.004, hp = h - SOCLE - 0.004;
      for (let k = 0; k < n; k++) {
        const gauche = n === 2 ? k === 0 : i % 2 === 0; // côté des gonds
        const p = porte(lp, hp, o, genreDe(q.portes, rang++), gauche ? 1 : -1);
        if (q.ouvert) {
          p.rotation.y = gauche ? -Math.PI / 2 : Math.PI / 2;
          p.position.set(gauche ? xa + EP / 2 + 0.001 : xb - EP / 2 - 0.001, SOCLE + 0.002, z1 + 0.003 + lp / 2);
        } else p.position.set(xa + (k + 0.5) * (l / n), SOCLE + 0.002, z1 + 0.002 + EP / 2);
        g.add(p);
      }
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
      if (!coul && q.ouvert && aPortes(q)) for (const s of battants(l) === 2 ? [0, 1] : [i % 2]) ln(ctx, x + (s ? l - 0.01 : 0.01), hd, x + (s ? l - 0.01 : 0.01), hd + l / battants(l));
      x += l;
    });
    if (aPortes(q)) ln(ctx, -hw, y, hw, y);
    if (coul) for (let i = 0, n = nbCoulissantes(f.w); i < n; i++) {
      const p = q.ouvert && i % 2 ? i - 1 : i, yy = hd - (i % 2 ? 0.055 : 0.02);
      ln(ctx, -hw + (p * f.w) / n, yy, -hw + ((p + 1) * f.w) / n, yy);
    }
    if (aPortes(q)) return;
    // sans porte : la tringle, en pointillés
    ctx.save();
    ctx.setLineDash([4 * px, 3 * px]);
    ln(ctx, -hw + 0.03, 0, hw - 0.03, 0);
    ctx.restore();
  };

  FORMES.pax = (p) => ({ sym: 'pax', labels: ['Caissons', 'Portes'], params: reglages(p || {}), build: B.pax });
  C.pax = { ZONES, CONTENUS, MODELES, caissons, interieur };
})();
