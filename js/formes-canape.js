/* Maquetto — canapé et fauteuil réglables. Chaque côté se choisit à part : accoudoir, rien, méridienne ou retour d'angle ;
   droit, en L ou en U, c'est le même meuble. Tant qu'aucun réglage n'est touché, le modèle garde son dessin d'origine. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { SYM, mat, box, cyl, ball, ln, LIBELLES } = C.atelier;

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

  function canape(reg, ancien, symAncien) {
    const params = [
      { k: 'gauche', label: 'Côté gauche', type: 'choix', options: COTES, def: reg.gauche || 'acc' }, { k: 'droite', label: 'Côté droit', type: 'choix', options: COTES, def: reg.droite || 'acc' },
      { label: 'Places au milieu', unit: ' ', min: 1, max: 8, get: (q, f) => mesures(q, f, reg).n, set: (q, v) => ({ places: Math.round(v) }) }, { k: 'places', cache: true, def: 0 },
      { k: 'prof', label: 'Profondeur du canapé', min: 60, max: 130, def: 0.95, si: (q) => profond(q.gauche) || profond(q.droite) },
      { k: 'larg', label: 'Largeur de la méridienne', min: 60, max: 150, def: 1, si: (q) => q.gauche === 'mer' || q.droite === 'mer' },
      { label: 'Hauteur d’assise', min: 25, max: 60, get: (q, f) => Math.round(assise(q, f.h) * 100), set: (q, v) => ({ ass: v / 100 }) }, { k: 'ass', cache: true, def: 0 },
      { k: 'bras', label: 'Accoudoirs', type: 'choix', options: [['droits', 'Droits'], ['fins', 'Fins'], ['larges', 'Larges'], ['ronds', 'Ronds']], def: reg.bras || 'droits', si: (q) => q.gauche !== 'sans' || q.droite !== 'sans' },
      { k: 'dossier', label: 'Dossier', type: 'choix', options: DOSSIERS, def: reg.dossier || 'coussins' },
      { k: 'pieds', label: 'Pieds', type: 'choix', options: PIEDS, def: reg.pieds || 'courts' },
      { k: 'ouvert', label: 'Ouvert', type: 'choix', options: OUVERT, def: reg.ouvert || 'non' },
      { k: 'deco', label: 'Petits coussins', type: 'num', unit: ' ', min: 0, max: 10, def: reg.deco || 0 },
      { k: 'ton', label: 'Couleurs des coussins et du plaid', type: 'choix', options: TONS, def: reg.ton || 'neutre', si: (q) => q.deco > 0 || q.plaid },
      { k: 'plaid', label: 'Plaid', type: 'check', def: false },
    ];
    const depart = Object.fromEntries(params.filter((p) => p.k).map((p) => [p.k, p.def]));
    const intact = (q) => !!ancien && Object.keys(depart).every((k) => q[k] === depart[k]);
    // un côté profond a besoin de place vers l'avant ; sans lui, le canapé reprend sa profondeur
    const effet = (f) => {
      const q = C.opt(f), long = profond(q.gauche) || profond(q.droite);
      f.d = long ? Math.max(f.d, 1.6) : f.d > 1.2 ? q.prof : f.d;
    };
    for (const p of params.slice(0, 2)) p.effet = effet;
    return {
      params, sym: 'canape', labels: LIBELLES.tissu, c2: '#3b2f27', intact, symAncien, mesures: (q, f) => mesures(q, f, reg),
      build: (g, o) => {
        const q = o.opt || depart;
        if (intact(q)) ancien(g, o);
        else dessiner(g, o, q, mesures(q, o, reg));
      },
      // devant l'assise d'un canapé en L ou en U, il n'y a rien : un clic passe au travers
      creux: (f, x, y, d) => {
        const q = C.opt(f, d), m = mesures(q, f, reg), libre = (c, bord) => !profond(c.genre) || Math.abs(x) < bord;
        return m.long && q.ouvert !== 'lit' && y > m.zf && (x < 0 ? libre(m.g, -m.xa) : libre(m.dr, m.xb));
      },
    };
  }

  // ---------------------------------------------------------------- 3D
  function dessiner(g, o, q, m) {
    const { w, d, h } = o, k = h / 0.8, y = assise(q, h), ep = Math.min(0.14 * k, y * 0.45), pied = Math.min(q.pieds === 'hauts' ? 0.15 : q.pieds === 'sol' ? 0.02 : 0.07 * k, (y - ep) * 0.7);
    const tissu = mat(o.c1, 0.95), clair = mat(U.shade(o.c1, 0.07), 0.95), socle = y - ep - pied, zd = -d / 2, bloc = q.dossier === 'bloc' || q.dossier === 'capitonne';
    const hautDos = Math.max(y + 0.05, q.dossier === 'tetieres' ? h - 0.16 * k : bloc ? h : h - 0.04), places = []; // places : où poser les petits coussins

    /* Rangée de n places, dans un repère à elle : x de gauche à droite pour qui la regarde de face, z du dos vers l'avant.
       a et b : bords de l'assise ; da et db : bords du dossier ; p : profondeur, dossier compris */
    const rangee = (s, a, b, n, da, db, p) => {
      const l = (b - a) / n;
      box(s, db - da, hautDos - pied, m.dos, (da + db) / 2, pied, m.dos / 2, tissu, 0.04);
      if (q.dossier === 'capitonne') for (let r = 0, nl = Math.max(1, Math.round((db - da) / 0.16)); r < 3; r++) for (let i = 0; i < nl; i++)
        ball(s, 0.011, da + ((i + (r % 2 ? 0.5 : 0.25)) * (db - da)) / nl, y + 0.06 + (r * (hautDos - y - 0.1)) / 2.6, m.dos, mat(U.shade(o.c1, -0.25), 0.8));
      for (let i = 0; i < n; i++) place(s, a + i * l, a + (i + 1) * l, p);
    };
    // une place : son coussin d'assise, et ce qui dépasse du dossier
    const place = (s, a, b, p) => {
      const x = (a + b) / 2, l = b - a;
      box(s, l - 0.012, ep, p - m.dos - 0.01, x, y - ep, m.dos + (p - m.dos) / 2, clair, Math.min(0.04, ep * 0.4));
      dosseret(s, x, l, m.dos);
      places.push([s, x, l]);
    };
    const dosseret = (s, x, l, z) => {
      if (bloc) return;
      box(s, l - 0.03, Math.max(0.05, hautDos + 0.02 - y), 0.14, x, y, z + 0.06, clair, 0.05);
      if (q.dossier === 'tetieres') box(s, Math.min(l - 0.06, 0.55), h - hautDos + 0.03, 0.12, x, hautDos - 0.03, z - 0.02, clair, 0.04);
    };
    const pan = (x, z, tourne) => {
      const s = new T.Group();
      s.position.set(x, 0, z);
      s.rotation.y = tourne;
      g.add(s);
      return s;
    };

    // partie droite
    const fond = pan(0, zd, 0), cotes = [[-1, m.g, m.xa], [1, m.dr, m.xb]];
    box(g, w, socle, m.p, 0, pied, zd + m.p / 2, tissu, 0.03);
    rangee(fond, m.xa, m.xb, m.n, -w / 2, w / 2, m.p);
    const hautBras = Math.min(h - 0.02, y + 0.19 * k), bras = (s, x, z, prof) => {
      box(s, m.bras, hautBras - pied, prof, x, pied, z, tissu, q.bras === 'ronds' ? m.bras * 0.48 : Math.min(0.04, m.bras * 0.3));
      if (q.bras === 'ronds') box(s, m.bras - 0.004, (hautBras - pied) * 0.7, prof - 0.004, x, pied, z, tissu, 0.03);
    };
    const points = [[-w / 2 + 0.07, zd + 0.07], [w / 2 - 0.07, zd + 0.07]];
    for (const [c, cote, bord] of cotes) {
      const { genre, l } = cote, x = c * (w / 2 - l / 2);
      if (genre === 'acc') bras(g, x, zd + m.p / 2, m.p);
      points.push([c * (w / 2 - 0.07), profond(genre) ? d / 2 - 0.07 : m.zf - 0.07]);
      if (!profond(genre)) continue;
      points.push([bord + c * 0.07, d / 2 - 0.07]);
      box(g, l, socle, d - m.p + 0.04, x, pied, m.zf + (d - m.p) / 2 - 0.02, tissu, 0.03);
      if (genre === 'mer') place(fond, x - l / 2, x + l / 2, d);
      else {
        // retour : une deuxième rangée, tournée vers le milieu, avec son accoudoir au bout ; l'angle a son propre coussin
        const s = c < 0 ? pan(-w / 2, d / 2, Math.PI / 2) : pan(w / 2, zd, -Math.PI / 2), long = d - m.p, a = c < 0 ? m.bras : m.p, b = c < 0 ? long : d - m.bras;
        rangee(s, a, b, Math.max(1, Math.round((b - a) / 0.75)), 0, d, l);
        box(s, m.bras, hautBras - pied, l, c < 0 ? m.bras / 2 : d - m.bras / 2, pied, l / 2, tissu, Math.min(0.04, m.bras * 0.3));
        box(g, l - m.dos - 0.012, ep, m.p - m.dos - 0.012, c * (w / 2 - m.dos - (l - m.dos) / 2), y - ep, zd + m.dos + (m.p - m.dos) / 2, clair, Math.min(0.04, ep * 0.4));
        dosseret(fond, c * (w / 2 - m.dos - (l - m.dos) / 2 - 0.06), l - m.dos - 0.12, m.dos);
        dosseret(s, c < 0 ? d - m.dos - (m.p - m.dos) / 2 : m.dos + (m.p - m.dos) / 2, m.p - m.dos - 0.04, m.dos);
      }
    }
    if (q.pieds === 'sol') box(g, w - 0.1, pied, m.p - 0.1, 0, 0, zd + m.p / 2, mat('#1d1e20', 0.9));
    else for (const [x, z] of points) cyl(g, q.pieds === 'hauts' ? 0.016 : 0.022, q.pieds === 'hauts' ? 0.01 : 0.018, pied + 0.01, x, 0, z, mat(o.c2, 0.5), 12);

    // déplié : le couchage avance devant l'assise, ou remplit le creux d'un L ; relax : un repose-pieds à chaque bout
    for (const [x0, x1, z0, z1] of ouverture(q, m, d)) {
      const lit = q.ouvert === 'lit', x = (x0 + x1) / 2, z = (z0 + z1) / 2, e = lit ? ep : Math.min(0.12, ep);
      if (lit) box(g, x1 - x0 - 0.02, y - ep - 0.05, z1 - z0 - 0.02, x, 0.05, z, tissu, 0.02);
      box(g, x1 - x0 - 0.012, e, z1 - z0, x, y - ep + (lit ? 0 : 0.02), z, clair, Math.min(0.04, e * 0.4));
    }
    garnir(g, q, m, { y, ep, h, hautBras, places, d, w });
  }
  // rectangles [x0, x1, z0, z1] occupés en plus quand le canapé est ouvert
  function ouverture(q, m, d) {
    if (q.ouvert === 'lit') return [[m.xa, m.xb, m.zf, m.long ? d / 2 : m.zf + Math.max(0.5, 1.4 - (m.p - m.dos))]];
    if (q.ouvert !== 'relax') return [];
    const l = (m.xb - m.xa) / m.n, bouts = m.n > 1 ? [m.xa, m.xb - l] : [m.xa];
    return bouts.map((x) => [x, x + l, m.zf, m.zf + 0.45]);
  }
  function garnir(g, q, m, { y, h, hautBras, places, d, w }) {
    const tons = DECO[q.ton], n = Math.min(places.length * 2, U.clamp(Math.round(q.deco), 0, 10));
    // d'un bout à l'autre, puis vers le milieu ; au second tour, un deuxième coussin sur la même place
    const ordre = places.map((p, i) => [i % 2 ? places.length - 1 - (i >> 1) : i >> 1]).map(([i]) => places[i]);
    for (let i = 0; i < n; i++) {
      const [s, x, l] = ordre[i % ordre.length], tour = i >= ordre.length, c = Math.min(0.42, l * 0.75, Math.max(0.15, h - y)), dz = m.dos + (q.dossier === 'coussins' || q.dossier === 'tetieres' ? 0.13 : 0);
      const b = box(s, c, c, 0.12, 0, 0, 0, mat(tons[i % tons.length], 0.95), 0.05);
      b.position.set(x + (tour ? -1 : 1) * (i % 2 ? 1 : -1) * Math.max(0, l / 2 - c / 2 - 0.03) * 0.8, y + c / 2 - 0.01, dz + 0.1 + (tour ? 0.07 : 0));
      b.rotation.set(-0.28, 0, (i % 3 - 1) * 0.09);
    }
    if (!q.plaid) return;
    // le plaid pend sur un accoudoir, ou se pose au bout d'une méridienne ou d'une assise
    const laine = mat(tons[1], 1), c = q.droite === 'acc' ? 1 : q.gauche === 'acc' ? -1 : 0, lp = Math.min(0.5, m.p * 0.5);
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
  SYM.canape = (ctx, f, px, d) => {
    const q = C.opt(f, d);
    if (d.intact(q)) return SYM[d.symAncien](ctx, f, px, d);
    const m = d.mesures(q, f), w = f.w / 2, p = f.d / 2, trace = (pts) => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    ctx.save();
    ctx.setLineDash([4 * px, 3 * px]);
    for (const [x0, x1, y0, y1] of ouverture(q, m, f.d)) trace([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    ctx.restore();
    trace([[-w, -p], [w, -p], ...(profond(q.droite) ? [[w, p], [m.xb, p], [m.xb, m.zf]] : [[w, m.zf]]), ...(profond(q.gauche) ? [[m.xa, m.zf], [m.xa, p], [-w, p]] : [[-w, m.zf]])]);
    ln(ctx, -w, m.dos - p, w, m.dos - p);
    for (let i = 0; i <= m.n; i++) ln(ctx, m.xa + (i * (m.xb - m.xa)) / m.n, m.dos - p, m.xa + (i * (m.xb - m.xa)) / m.n, m.zf);
    for (const [c, cote, bord] of [[-1, m.g, m.xa], [1, m.dr, m.xb]]) if (cote.genre === 'ang') {
      ln(ctx, c * (w - m.dos), m.dos - p, c * (w - m.dos), p - m.bras);
      ln(ctx, c * w, p - m.bras, bord, p - m.bras);
      ln(ctx, c * (w - m.dos), m.zf, bord, m.zf);
    }
  };

  C.atelier.canape = canape;
})();
