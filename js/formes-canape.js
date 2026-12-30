/* Canapé et fauteuil réglables. Chaque côté se choisit à part (accoudoir, rien, méridienne ou retour d'angle),
   ce qui donne un canapé droit, en L ou en U. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { SYM, mat, box, cyl, ball, ln, contour, rectangle, pointilles, LIBELLES, listeDeChoix, longueurAuto, nombreAuto, reglable, symboleRegle } = C.atelier;

  const COTES = [['acc', 'Accoudoir'], ['sans', 'Sans accoudoir'], ['mer', 'Méridienne'], ['ang', 'Retour d’angle']];
  const ACCOUDOIRS = { droits: 0.17, fins: 0.08, larges: 0.27, ronds: 0.21 };
  const DOSSIERS = [['coussins', 'Un coussin par place'], ['bloc', 'D’un seul bloc'], ['capitonne', 'Capitonné'], ['tetieres', 'Avec têtières']];
  const PIEDS = [['courts', 'Courts'], ['hauts', 'Hauts et fins'], ['sol', 'Posé au sol']];
  const OUVERT = [['non', 'Non'], ['lit', 'Déplié en lit'], ['relax', 'Repose-pieds sortis']];
  const DECO = { neutre: ['#e8e2d6', '#b9a48d', '#8d969c'], chaud: ['#c98a4b', '#b8623c', '#d9b26a'], froid: ['#2f4858', '#5f7a86', '#a8c6c0'], vert: ['#5c7a5f', '#8fa08a', '#d9cdb8'] };
  const TONS = [['neutre', 'Neutres'], ['chaud', 'Chauds'], ['froid', 'Bleus'], ['vert', 'Verts']];

  const profond = (c) => c === 'mer' || c === 'ang';
  const assise = (q, h) => U.clamp(q.ass || h * 0.5125, h * 0.25, h * 0.85); // hauteur du dessus des coussins
  // largeurs et profondeurs du canapé, dans le repère du meuble
  function mesures(q, f, reg) {
    const { w, d } = f, long = profond(q.gauche) || profond(q.droite), p = long ? Math.min(q.prof, d * 0.7) : d, bras = Math.min(ACCOUDOIRS[q.bras], w * 0.14);
    const cote = (c) => ({ genre: c, l: c === 'acc' ? bras : c === 'sans' ? 0 : Math.min(c === 'mer' ? q.larg : p, w * 0.42) });
    const g = cote(q.gauche), dr = cote(q.droite), xa = -w / 2 + g.l, xb = w / 2 - dr.l, dos = Math.min(q.dossier === 'bloc' || q.dossier === 'capitonne' ? 0.26 : 0.2, p * 0.3);
    const n = U.clamp(Math.round(q.places || (!long && reg.n) || (xb - xa) / 0.75), 1, 8);
    return { long, p, bras, g, dr, xa, xb, dos, n, zf: -d / 2 + p };
  }

  // un modèle de canapé réglable. reg : ses réglages de départ ; ancien, symAncien : le dessin et le symbole d'origine, gardés pour les plans déjà faits
  function canape(reg, ancien, symAncien) {
    const choix = listeDeChoix(reg);
    // un côté profond a besoin de place vers l'avant ; sans lui, le canapé reprend sa profondeur
    const effet = (f) => {
      const q = C.opt(f), long = profond(q.gauche) || profond(q.droite);
      f.d = long ? Math.max(f.d, 1.6) : f.d > 1.2 ? q.prof : f.d;
    };
    const params = [
      choix('gauche', 'Côté gauche', COTES, 'acc', { effet }), choix('droite', 'Côté droit', COTES, 'acc', { effet }),
      ...nombreAuto('places', 'Places au milieu', 8, (q, f) => mesures(q, f, reg).n),
      { k: 'prof', label: 'Profondeur du canapé', min: 60, max: 130, def: 0.95, si: (q) => profond(q.gauche) || profond(q.droite) },
      { k: 'larg', label: 'Largeur de la méridienne', min: 60, max: 150, def: 1, si: (q) => q.gauche === 'mer' || q.droite === 'mer' },
      ...longueurAuto('ass', 'Hauteur d’assise', 25, 60, (q, f) => Math.round(assise(q, f.h) * 100)),
      choix('bras', 'Accoudoirs', [['droits', 'Droits'], ['fins', 'Fins'], ['larges', 'Larges'], ['ronds', 'Ronds']], 'droits', { si: (q) => q.gauche !== 'sans' || q.droite !== 'sans' }),
      choix('dossier', 'Dossier', DOSSIERS, 'coussins'),
      choix('pieds', 'Pieds', PIEDS, 'courts'),
      choix('ouvert', 'Ouvert', OUVERT, 'non'),
      { k: 'deco', label: 'Petits coussins', type: 'num', unit: ' ', min: 0, max: 10, def: reg.deco || 0 },
      choix('ton', 'Couleurs des coussins et du plaid', TONS, 'neutre', { si: (q) => q.deco > 0 || q.plaid }),
      { k: 'plaid', label: 'Plaid', type: 'check', def: false },
    ];
    return Object.assign(reglable(params, ancien, (g, o, q) => dessiner(g, o, q, mesures(q, o, reg))), {
      sym: 'canape', labels: LIBELLES.tissu, c2: '#3b2f27', symAncien, mesures: (q, f) => mesures(q, f, reg),
      // devant l'assise d'un canapé en L ou en U, il n'y a rien : un clic passe au travers
      creux: (f, x, y, d) => {
        const q = C.opt(f, d), m = mesures(q, f, reg), libre = (c, bord) => !profond(c.genre) || Math.abs(x) < bord;
        return m.long && q.ouvert !== 'lit' && y > m.zf && (x < 0 ? libre(m.g, -m.xa) : libre(m.dr, m.xb));
      },
    });
  }

  // ---------------------------------------------------------------- 3D
  // ce que tout le dessin partage : hauteurs, matières, et les places où poser les petits coussins
  function contexte(g, o, q, m) {
    const { w, d, h } = o, ech = h / 0.8, y = assise(q, h), ep = Math.min(0.14 * ech, y * 0.45), pied = Math.min(q.pieds === 'hauts' ? 0.15 : q.pieds === 'sol' ? 0.02 : 0.07 * ech, (y - ep) * 0.7);
    const tissu = mat(o.c1, 0.95), clair = mat(U.shade(o.c1, 0.07), 0.95), bloc = q.dossier === 'bloc' || q.dossier === 'capitonne';
    const hautDos = Math.max(y + 0.05, q.dossier === 'tetieres' ? h - 0.16 * ech : bloc ? h : h - 0.04);
    return { g, o, q, m, w, d, h, y, ep, pied, tissu, clair, bloc, hautDos, socle: y - ep - pied, zd: -d / 2, hautBras: Math.min(h - 0.02, y + 0.19 * ech), places: [] };
  }
  /* Rangée de n places, dans un repère à elle : x de gauche à droite pour qui la regarde de face, z du dos vers l'avant.
     a et b : bords de l'assise ; da et db : bords du dossier ; p : profondeur, dossier compris */
  function rangee(k, s, a, b, n, da, db, p) {
    const { q, m, y, hautDos, pied } = k, l = (b - a) / n;
    box(s, db - da, hautDos - pied, m.dos, (da + db) / 2, pied, m.dos / 2, k.tissu, 0.04);
    if (q.dossier === 'capitonne') for (let r = 0, nl = Math.max(1, Math.round((db - da) / 0.16)); r < 3; r++) for (let i = 0; i < nl; i++)
      ball(s, 0.011, da + ((i + (r % 2 ? 0.5 : 0.25)) * (db - da)) / nl, y + 0.06 + (r * (hautDos - y - 0.1)) / 2.6, m.dos, mat(U.shade(k.o.c1, -0.25), 0.8));
    for (let i = 0; i < n; i++) place(k, s, a + i * l, a + (i + 1) * l, p);
  }
  // une place : son coussin d'assise, et ce qui dépasse du dossier
  function place(k, s, a, b, p) {
    const { m, y, ep } = k, x = (a + b) / 2, l = b - a;
    box(s, l - 0.012, ep, p - m.dos - 0.01, x, y - ep, m.dos + (p - m.dos) / 2, k.clair, Math.min(0.04, ep * 0.4));
    dosseret(k, s, x, l, m.dos);
    k.places.push([s, x, l]);
  }
  // coussin de dossier d'une place, et sa têtière
  function dosseret(k, s, x, l, z) {
    const { q, h, y, hautDos } = k;
    if (k.bloc) return;
    box(s, l - 0.03, Math.max(0.05, hautDos + 0.02 - y), 0.14, x, y, z + 0.06, k.clair, 0.05);
    if (q.dossier === 'tetieres') box(s, Math.min(l - 0.06, 0.55), h - hautDos + 0.03, 0.12, x, hautDos - 0.03, z - 0.02, k.clair, 0.04);
  }
  // sous-groupe de g, posé au sol en (x, z) et tourné autour de la verticale
  function pan(g, x, z, tourne) {
    const s = new T.Group();
    s.position.set(x, 0, z);
    s.rotation.y = tourne;
    g.add(s);
    return s;
  }
  function accoudoir(k, x, z, prof) {
    const { g, q, m, pied, hautBras, tissu } = k;
    box(g, m.bras, hautBras - pied, prof, x, pied, z, tissu, q.bras === 'ronds' ? m.bras * 0.48 : Math.min(0.04, m.bras * 0.3));
    if (q.bras === 'ronds') box(g, m.bras - 0.004, (hautBras - pied) * 0.7, prof - 0.004, x, pied, z, tissu, 0.03);
  }
  // un bout du canapé (c : -1 à gauche, 1 à droite) : accoudoir, rien, méridienne ou retour d'angle ; points reçoit la place de ses pieds
  function bout(k, fond, points, c, cote, bord) {
    const { g, m, w, d, zd } = k, { genre, l } = cote, x = c * (w / 2 - l / 2);
    if (genre === 'acc') accoudoir(k, x, zd + m.p / 2, m.p);
    points.push([c * (w / 2 - 0.07), profond(genre) ? d / 2 - 0.07 : m.zf - 0.07]);
    if (!profond(genre)) return;
    points.push([bord + c * 0.07, d / 2 - 0.07]);
    box(g, l, k.socle, d - m.p + 0.04, x, k.pied, m.zf + (d - m.p) / 2 - 0.02, k.tissu, 0.03);
    if (genre === 'mer') place(k, fond, x - l / 2, x + l / 2, d);
    else retour(k, fond, c, l);
  }
  // retour d'angle : une deuxième rangée, tournée vers le milieu, avec son accoudoir au bout ; l'angle a son propre coussin
  function retour(k, fond, c, l) {
    const { g, m, w, d, zd, y, ep, pied } = k;
    const s = c < 0 ? pan(g, -w / 2, d / 2, Math.PI / 2) : pan(g, w / 2, zd, -Math.PI / 2), a = c < 0 ? m.bras : m.p, b = c < 0 ? d - m.p : d - m.bras;
    rangee(k, s, a, b, Math.max(1, Math.round((b - a) / 0.75)), 0, d, l);
    box(s, m.bras, k.hautBras - pied, l, c < 0 ? m.bras / 2 : d - m.bras / 2, pied, l / 2, k.tissu, Math.min(0.04, m.bras * 0.3));
    box(g, l - m.dos - 0.012, ep, m.p - m.dos - 0.012, c * (w / 2 - m.dos - (l - m.dos) / 2), y - ep, zd + m.dos + (m.p - m.dos) / 2, k.clair, Math.min(0.04, ep * 0.4));
    dosseret(k, fond, c * (w / 2 - m.dos - (l - m.dos) / 2 - 0.06), l - m.dos - 0.12, m.dos);
    dosseret(k, s, c < 0 ? d - m.dos - (m.p - m.dos) / 2 : m.dos + (m.p - m.dos) / 2, m.p - m.dos - 0.04, m.dos);
  }
  // posé au sol : une plinthe sombre ; sinon un pied à chaque point
  function pieds({ g, o, q, m, w, pied, zd }, points) {
    if (q.pieds === 'sol') box(g, w - 0.1, pied, m.p - 0.1, 0, 0, zd + m.p / 2, mat('#1d1e20', 0.9));
    else for (const [x, z] of points) cyl(g, q.pieds === 'hauts' ? 0.016 : 0.022, q.pieds === 'hauts' ? 0.01 : 0.018, pied + 0.01, x, 0, z, mat(o.c2, 0.5), 12);
  }
  // déplié : le couchage avance devant l'assise, ou remplit le creux d'un L ; relax : un repose-pieds à chaque bout
  function deplie({ g, q, m, d, y, ep, tissu, clair }) {
    for (const [x0, x1, z0, z1] of ouverture(q, m, d)) {
      const lit = q.ouvert === 'lit', x = (x0 + x1) / 2, z = (z0 + z1) / 2, e = lit ? ep : Math.min(0.12, ep);
      if (lit) box(g, x1 - x0 - 0.02, y - ep - 0.05, z1 - z0 - 0.02, x, 0.05, z, tissu, 0.02);
      box(g, x1 - x0 - 0.012, e, z1 - z0, x, y - ep + (lit ? 0 : 0.02), z, clair, Math.min(0.04, e * 0.4));
    }
  }
  // le canapé en 3D : socle, places du milieu, les deux bouts, pieds, ce qui se déplie, coussins et plaid
  function dessiner(g, o, q, m) {
    const k = contexte(g, o, q, m), { w, zd } = k, fond = pan(g, 0, zd, 0), points = [[-w / 2 + 0.07, zd + 0.07], [w / 2 - 0.07, zd + 0.07]];
    box(g, w, k.socle, m.p, 0, k.pied, zd + m.p / 2, k.tissu, 0.03);
    rangee(k, fond, m.xa, m.xb, m.n, -w / 2, w / 2, m.p);
    for (const [c, cote, bord] of [[-1, m.g, m.xa], [1, m.dr, m.xb]]) bout(k, fond, points, c, cote, bord);
    pieds(k, points);
    deplie(k);
    coussins(k);
    if (q.plaid) plaid(k);
  }
  // rectangles [x0, x1, z0, z1] occupés en plus quand le canapé est ouvert
  function ouverture(q, m, d) {
    if (q.ouvert === 'lit') return [[m.xa, m.xb, m.zf, m.long ? d / 2 : m.zf + Math.max(0.5, 1.4 - (m.p - m.dos))]];
    if (q.ouvert !== 'relax') return [];
    const l = (m.xb - m.xa) / m.n, bouts = m.n > 1 ? [m.xa, m.xb - l] : [m.xa];
    return bouts.map((x) => [x, x + l, m.zf, m.zf + 0.45]);
  }
  // petits coussins, d'un bout à l'autre, puis vers le milieu ; au second tour, un deuxième coussin sur la même place
  function coussins({ q, m, y, h, places }) {
    const tons = DECO[q.ton], n = Math.min(places.length * 2, U.clamp(Math.round(q.deco), 0, 10));
    const ordre = places.map((p, i) => [i % 2 ? places.length - 1 - (i >> 1) : i >> 1]).map(([i]) => places[i]);
    for (let i = 0; i < n; i++) {
      const [s, x, l] = ordre[i % ordre.length], tour = i >= ordre.length, c = Math.min(0.42, l * 0.75, Math.max(0.15, h - y)), dz = m.dos + (q.dossier === 'coussins' || q.dossier === 'tetieres' ? 0.13 : 0);
      const b = box(s, c, c, 0.12, 0, 0, 0, mat(tons[i % tons.length], 0.95), 0.05);
      b.position.set(x + (tour ? -1 : 1) * (i % 2 ? 1 : -1) * Math.max(0, l / 2 - c / 2 - 0.03) * 0.8, y + c / 2 - 0.01, dz + 0.1 + (tour ? 0.07 : 0));
      b.rotation.set(-0.28, 0, (i % 3 - 1) * 0.09);
    }
  }
  // le plaid pend sur un accoudoir, ou se pose au bout d'une méridienne ou d'une assise
  function plaid({ g, q, m, w, d, y, hautBras }) {
    const laine = mat(DECO[q.ton][1], 1), c = q.droite === 'acc' ? 1 : q.gauche === 'acc' ? -1 : 0, lp = Math.min(0.5, m.p * 0.5);
    if (c) {
      const x = c * (w / 2 - m.bras / 2), z = m.zf - lp / 2 - 0.1;
      box(g, m.bras + 0.02, 0.014, lp, x, hautBras, z, laine, 0.005);
      for (const s of [-1, 1]) box(g, 0.012, s === c ? hautBras * 0.55 : Math.max(0.03, hautBras - y - 0.005), lp, x + s * (m.bras / 2 + 0.006), s === c ? hautBras * 0.45 : y + 0.005, z, laine, 0.004);
      return;
    }
    const mer = m.dr.genre === 'mer' ? m.dr : m.g, large = profond(mer.genre) ? mer.l : (m.xb - m.xa) / m.n, x = mer === m.dr ? w / 2 - large / 2 : -w / 2 + large / 2, avant = profond(mer.genre) ? d / 2 : m.zf;
    box(g, large + 0.012, 0.014, lp, x, y, avant - lp / 2 + 0.012, laine, 0.005);
    box(g, large + 0.012, y * 0.55, 0.012, x, y * 0.45, avant + 0.01, laine, 0.004);
  }

  // ---------------------------------------------------------------- plan
  SYM.canape = symboleRegle((ctx, f, px, q, m) => {
    const w = f.w / 2, p = f.d / 2;
    pointilles(ctx, px, () => {
      for (const [x0, x1, y0, y1] of ouverture(q, m, f.d)) rectangle(ctx, x0, y0, x1, y1);
    });
    contour(ctx, [[-w, -p], [w, -p], ...(profond(q.droite) ? [[w, p], [m.xb, p], [m.xb, m.zf]] : [[w, m.zf]]), ...(profond(q.gauche) ? [[m.xa, m.zf], [m.xa, p], [-w, p]] : [[-w, m.zf]])]);
    ln(ctx, -w, m.dos - p, w, m.dos - p);
    for (let i = 0; i <= m.n; i++) ln(ctx, m.xa + (i * (m.xb - m.xa)) / m.n, m.dos - p, m.xa + (i * (m.xb - m.xa)) / m.n, m.zf);
    for (const [c, cote, bord] of [[-1, m.g, m.xa], [1, m.dr, m.xb]]) if (cote.genre === 'ang') {
      ln(ctx, c * (w - m.dos), m.dos - p, c * (w - m.dos), p - m.bras);
      ln(ctx, c * w, p - m.bras, bord, p - m.bras);
      ln(ctx, c * (w - m.dos), m.zf, bord, m.zf);
    }
  });

  C.atelier.canape = canape;
})();
