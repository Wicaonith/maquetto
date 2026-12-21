/* Maquetto — bureau réglable : droit ou en angle, pieds, caissons, tiroirs sous le plateau, étagères et écrans. La hauteur du meuble est celle du plateau :
   ce qui est posé dessus s'y ajoute. Gauche et droite s'entendent assis au bureau, face au mur.
   Tant qu'aucun réglage n'est touché, le modèle garde son dessin d'origine. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { SYM, EP, mat, box, rod, seeded, battantes, objets, rangeeDeLivres, coulisse, course, lampe } = C.atelier;

  const FORMES = [['droit', 'Droit'], ['g', 'En angle, retour à gauche'], ['d', 'En angle, retour à droite']];
  const PIEDS = [['droits', 'Droits'], ['inclines', 'Inclinés'], ['treteaux', 'Tréteaux'], ['cadre', 'Cadre métallique'], ['t', 'En T, réglable en hauteur'], ['panneaux', 'Panneaux pleins'], ['mural', 'Fixé au mur, sans pieds']];
  const CAISSONS = [['sans', 'Sans'], ['tiroirs', 'À tiroirs'], ['porte', 'À porte'], ['niches', 'Étagères ouvertes']];
  const POIGNEES = [['sans', 'Sans'], ['barre', 'Barres chromées'], ['noire', 'Barres noires'], ['laiton', 'Barres dorées'], ['bouton', 'Boutons']];
  const HAUTS = [['sans', 'Rien'], ['rehausse', 'Rehausse d’écran'], ['etagere', 'Une étagère'], ['etageres', 'Deux étagères']];
  const ECRANS = [['sans', 'Aucun'], ['portable', 'Ordinateur portable'], ['1', 'Un écran'], ['2', 'Deux écrans'], ['large', 'Un écran large']];
  const RETOUR = 1.35, RECUL = 0.8, METAL = ['cadre', 't', 'inclines'], COTES = [-1, 1];

  const ecrans = (q, w) => {
    const n = q.ecrans === '2' ? 2 : q.ecrans === '1' || q.ecrans === 'large' ? 1 : 0, l = Math.min(q.ecrans === 'large' ? 0.82 : 0.56, (w - 0.02) / Math.max(1, n));
    return { l, h: l * (q.ecrans === 'large' ? 0.42 : 0.58), xs: Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (l + 0.01)) };
  };
  const profHaut = (m) => Math.min(0.24, m.pr * 0.5); // étagères et rehausse

  // place du retour, des caissons et des jambes ; `s` : le côté du retour, -1 à gauche
  function mesures(q, f) {
    const { w, d } = f, s = q.forme === 'd' ? 1 : -1, angle = q.forme !== 'droit';
    const pr = angle ? Math.min(q.prof || Math.min(0.55, d * 0.6), d * 0.85) : d, lr = angle ? Math.min(q.lr || Math.min(0.55, w * 0.45), w * 0.5) : 0;
    const lc = Math.min(q.lc, w * 0.45), zc = -d / 2 + pr / 2;
    const caissons = [[-1, q.cg], [1, q.cd]].filter(([, genre]) => genre !== 'sans').map(([c, genre]) => {
      // du côté du retour, le caisson se met au bout de celui-ci, tourné vers la chaise
      if (!angle || c !== s) return { c, genre, l: lc, prof: Math.max(0.02, pr - 0.05), x: c * (w / 2 - lc / 2 - 0.01), z: zc - 0.01 };
      const l = Math.min(q.lc, (d - pr) * 0.95);
      return { c, genre, l, prof: Math.max(0.02, lr - 0.03), x: c * (w / 2 - lr / 2), z: d / 2 - l / 2 - 0.005, retour: true };
    });
    const pris = (c) => caissons.some((k) => k.c === c && !k.retour), libre = (c) => w / 2 - (pris(c) ? lc + 0.01 : angle && c === s ? lr : Math.min(0.03, w * 0.1));
    return { s, angle, pr, lr, zc, caissons, pris, xa: -libre(-1), xb: libre(1), plats: U.clamp(Math.round(q.plats), 0, 4) };
  }

  /* Rend un bureau réglable. `reg` : la valeur de départ des réglages du même nom ; `plus` : le reste de la fiche du modèle. */
  function bureauRegle(reg, ancien, symAncien, plus) {
    const choix = (k, label, options, def, p) => Object.assign({ k, label, type: 'choix', options, def: reg[k] || def }, p);
    // passer en angle allonge le meuble vers la pièce, le redresser le raccourcit : son dos reste contre le mur
    const effetForme = (f, v, avant) => {
      if ((v === 'droit') === (avant === 'droit')) return;
      const d0 = f.d, q = C.opt(f), r = U.rad(f.rot || 0);
      if (v === 'droit') f.d = U.r3(mesures(Object.assign({}, q, { forme: avant }), f).pr);
      else {
        f.d = U.r3(Math.max(d0, RETOUR));
        f.opt = Object.assign({}, f.opt, { prof: q.prof || Math.min(d0, 0.8) });
      }
      f.x = U.r3(f.x - (Math.sin(r) * (f.d - d0)) / 2);
      f.y = U.r3(f.y + (Math.cos(r) * (f.d - d0)) / 2);
    };
    const angle = (q) => q.forme !== 'droit', un = (q, genre) => q.cg === genre || q.cd === genre, ferme = (q) => un(q, 'tiroirs') || un(q, 'porte') || q.plats > 0, cm = (v) => Math.round(v * 1000) / 10;
    const params = [
      choix('forme', 'Forme', FORMES, 'droit', { effet: effetForme }),
      { label: 'Profondeur du plateau', min: 30, max: 120, get: (q, f) => cm(mesures(q, f).pr), set: (q, v) => ({ prof: v / 100 }), si: angle },
      { label: 'Largeur du retour', min: 30, max: 120, get: (q, f) => cm(mesures(q, f).lr), set: (q, v) => ({ lr: v / 100 }), si: angle },
      { k: 'prof', cache: true, def: 0 }, { k: 'lr', cache: true, def: 0 },
      { k: 'ep', label: 'Épaisseur du plateau', min: 1, max: 10, def: 0.028 },
      choix('pieds', 'Pieds', PIEDS, 'droits'),
      choix('cg', 'Caisson à gauche', CAISSONS, 'sans'),
      choix('cd', 'Caisson à droite', CAISSONS, 'sans'),
      { k: 'lc', label: 'Largeur des caissons', min: 20, max: 80, def: 0.4, si: (q) => q.cg !== 'sans' || q.cd !== 'sans' },
      { k: 'nt', label: 'Tiroirs par caisson', type: 'num', unit: ' ', min: 1, max: 6, def: reg.nt || 3, si: (q) => un(q, 'tiroirs') },
      { k: 'plats', label: 'Tiroirs sous le plateau', type: 'num', unit: ' ', min: 0, max: 4, def: reg.plats || 0 },
      choix('poignees', 'Poignées', POIGNEES, 'barre', { si: ferme }),
      { k: 'ouvert', label: 'Ouvert', type: 'check', def: false, si: ferme },
      { k: 'voile', label: 'Panneau devant les jambes', type: 'check', def: !!reg.voile },
      choix('haut', 'Au-dessus du plateau', HAUTS, 'sans'),
      choix('ecrans', 'Écrans', ECRANS, 'sans'),
      { k: 'lampe', label: 'Lampe', type: 'check', def: !!reg.lampe },
      { k: 'recul', label: 'Recul de la chaise, sur le plan', type: 'check', def: false },
    ];
    const depart = Object.fromEntries(params.filter((p) => p.k).map((p) => [p.k, p.def]));
    const intact = (q) => !!ancien && Object.keys(depart).every((k) => q[k] === depart[k]);
    return Object.assign({
      params, sym: 'bureau', labels: ['Plateau', 'Structure'], intact, symAncien, mesures,
      build: (g, o) => {
        const q = o.opt || depart;
        if (intact(q)) ancien(g, o);
        else dessiner(g, o, q, mesures(q, o));
      },
      // dans le creux d'un bureau d'angle, il n'y a rien : un clic passe au travers
      creux: (f, x, y, d) => {
        const m = mesures(C.opt(f, d), f);
        return m.angle && y > -f.d / 2 + m.pr && x * m.s < f.w / 2 - m.lr;
      },
    }, plus);
  }

  // ---------------------------------------------------------------- 3D
  // un piètement, dessiné du bord (x = 0) vers les jambes (x > 0), pour un plateau profond de p et posé à la hauteur y
  function pietement(g, genre, p, y, m) {
    const z = p / 2;
    if (genre === 'droits') for (const s of COTES) box(g, 0.045, y, 0.045, 0.04, 0, s * Math.max(0, z - 0.045), m);
    if (genre === 'inclines') for (const s of COTES) rod(g, [0.02, 0.003, s * Math.max(0, z - 0.02)], [0.13, y, s * z * 0.72], 0.012, 0.018, m, 14);
    if (genre === 'treteaux') {
      for (const s of COTES) for (const x of [0.06, 0.4]) rod(g, [x, 0.005, s * z * 0.86], [0.23, y - 0.02, s * z * 0.8], 0.016, 0.016, m, 10);
      box(g, 0.06, 0.04, p * 0.9, 0.23, y - 0.04, 0, m);
      for (const x of [0.12, 0.34]) box(g, 0.03, 0.03, p * 0.82, x, y * 0.35, 0, m);
    }
    if (genre === 'cadre') {
      for (const s of COTES) box(g, 0.04, y, 0.03, 0.04, 0, s * Math.max(0, z - 0.035), m);
      for (const h of [0, y - 0.03]) box(g, 0.04, 0.03, p - 0.07, 0.04, h, 0, m);
    }
    if (genre === 't') {
      box(g, 0.09, y * 0.55, 0.06, 0.2, 0.03, 0, m);
      box(g, 0.065, y * 0.45, 0.04, 0.2, y * 0.55, 0, m);
      box(g, 0.08, 0.03, p - 0.04, 0.2, 0, 0, m, 0.01);
      box(g, 0.05, 0.03, p - 0.12, 0.2, y - 0.03, 0, m);
    }
    if (genre === 'panneaux') box(g, 0.025, y, p - 0.05, 0.023, 0, 0, m);
  }

  function dessiner(g, o, q, m) {
    const { w, d, h } = o, ep = Math.min(q.ep, h * 0.4), y = h - ep, m1 = mat(o.c1, 0.55), m2 = METAL.includes(q.pieds) ? mat(o.c2, 0.45, 0.35) : mat(o.c2, 0.55);
    const front = { c2: U.shade(o.c1, -0.04) }, { s, pr, lr, zc } = m;
    const groupe = (x, z, tourne) => {
      const n = new T.Group();
      n.position.set(x, 0, z);
      n.rotation.y = tourne;
      g.add(n);
      return n;
    };
    box(g, w, ep, pr, 0, y, zc, m1, 0.006);
    if (m.angle) box(g, lr, ep, d - pr, s * (w / 2 - lr / 2), y, d / 2 - (d - pr) / 2, m1, 0.006);

    // un piètement par bout de plateau, sauf là où un caisson le porte
    for (const c of COTES) if (!m.pris(c)) pietement(groupe(c * (w / 2), zc, c < 0 ? 0 : Math.PI), q.pieds, pr, y, m2);
    if (m.angle && !m.caissons.some((k) => k.retour)) pietement(groupe(s * (w / 2 - lr / 2), d / 2, Math.PI / 2), q.pieds, lr, y, m2);
    if (q.pieds === 't') box(g, w - 0.4, 0.05, 0.04, 0, y - 0.05, zc, m2);
    if (q.voile) box(g, w - 0.05, h * 0.4, 0.016, 0, y - h * 0.4, -d / 2 + 0.04, m2);

    for (const k of m.caissons) caisson(groupe(k.x, k.z, k.retour ? (-s * Math.PI) / 2 : 0), k, q, y, m2, front);
    if (m.plats) {
      const l = (m.xb - m.xa) / m.plats, b = Math.min(0.11, y * 0.4), prof = Math.max(0.02, pr - 0.06), xm = (m.xa + m.xb) / 2;
      for (const x of [m.xa + 0.006, m.xb - 0.006]) box(g, 0.012, b, prof, x, y - b, zc - 0.01, m1);
      box(g, m.xb - m.xa, b, 0.012, xm, y - b, zc - pr / 2 + 0.03, m1);
      box(g, m.xb - m.xa, 0.008, prof, xm, y - b, zc - 0.01, m1);
      for (let i = 0; i < m.plats; i++) coulisse(g, l - 0.006, b - 0.004, m.xa + (i + 0.5) * l, y - b + 0.002, zc + pr / 2 - 0.03, q.ouvert ? course(prof) : 0, prof - 0.03, front, q.poignees);
    }
    garnir(g, o, q, m);
  }

  // caisson de largeur k.l, centré, tourné vers l'avant
  function caisson(g, k, q, y, m, front) {
    const { l, prof } = k, t = Math.min(0.018, l * 0.1), y0 = Math.min(0.05, y * 0.1), zf = prof / 2 - EP, ht = y - y0;
    for (const c of COTES) box(g, t, y, prof - EP, c * (l / 2 - t / 2), 0, -EP / 2, m);
    box(g, l - 2 * t, y, 0.01, 0, 0, -prof / 2 + 0.005, m);
    box(g, l - 2 * t, y0, prof - EP - 0.02, 0, 0, -EP / 2 - 0.01, m);
    if (k.genre === 'tiroirs') {
      const n = U.clamp(Math.round(q.nt), 1, 6), hf = ht / n;
      for (let i = 0; i < n; i++) coulisse(g, l - 0.006, hf - 0.005, 0, y0 + i * hf, zf + EP / 2, q.ouvert ? course(prof) * (1 - (0.65 * i) / n) : 0, prof - 0.03, front, q.poignees);
      return;
    }
    if (k.genre === 'niches' || q.ouvert) {
      const hasard = seeded(Math.round(l * 1000) + k.c);
      box(g, l - 2 * t, t, prof - EP - 0.01, 0, y0 + ht / 2, -EP / 2, m);
      for (const i of [0, 1]) objets(g, -l / 2 + t, l - 2 * t, y0 + (i ? ht / 2 + t : 0), ht / 2 - t, 0, prof, hasard);
    }
    if (k.genre === 'porte') battantes(g, front, { xa: -l / 2 + 0.001, xb: l / 2 - 0.001, y: y0, h: ht - 0.004, z: zf - 0.002, gauche: k.c < 0, genre: () => 'plein', ouvert: q.ouvert, style: q.poignees });
  }

  // étagères, écrans et lampe, au-dessus du plateau
  function garnir(g, o, q, m) {
    const { w, d, h } = o, m1 = mat(o.c1, 0.55), m2 = mat(o.c2, 0.5), noir = mat('#1b1c1f', 0.45), image = mat('#3f77a8', 0.2, 0, { emissive: 0x1b3852 }), E = ecrans(q, w), n = E.xs.length;
    const p = profHaut(m), zr = -d / 2 + p / 2 + 0.002, hasard = seeded(Math.round(w * 100) + 3), rehausse = q.haut === 'rehausse';
    if (rehausse) {
      const l = Math.min(1.1, w * 0.95);
      box(g, l, 0.018, p, 0, h + 0.1, zr, m1);
      for (const s of COTES) box(g, 0.018, 0.1, p, s * (l / 2 - 0.009), h, zr, m1);
    } else if (q.haut !== 'sans') {
      // assez haut pour glisser les écrans dessous
      const l = w * 0.96, premier = n ? 0.52 : 0.32, etages = q.haut === 'etageres' ? 2 : 1;
      for (const s of COTES) box(g, 0.02, premier + (etages - 1) * 0.3 + 0.018, p, s * (l / 2 - 0.01), h, zr, m2);
      for (let i = 0; i < etages; i++) {
        const y = h + premier + i * 0.3 + 0.018;
        box(g, l - 0.04, 0.018, p, 0, y - 0.018, zr, m1);
        rangeeDeLivres(g, -l * 0.47, l * 0.45, y, 0.25, -d / 2, p, hasard);
        objets(g, l * 0.02, l * 0.44, y, 0.25, zr, p, hasard);
      }
    }
    const ye = h + (rehausse ? 0.118 : 0), ze = rehausse ? zr : -d / 2 + Math.min(0.17, m.pr * 0.3), zd = m.zc + m.pr * 0.22;
    for (const x of E.xs) {
      box(g, 0.2, 0.01, 0.15, x, ye, ze, noir);
      box(g, 0.035, 0.12, 0.02, x, ye, ze - 0.02, noir);
      box(g, E.l, E.h, 0.02, x, ye + 0.09, ze, noir);
      box(g, E.l - 0.02, E.h - 0.02, 0.004, x, ye + 0.1, ze + 0.011, image);
    }
    if (n) {
      box(g, Math.min(0.42, w * 0.6), 0.018, 0.13, 0, h, zd, noir, 0.006);
      box(g, 0.06, 0.025, 0.1, Math.min(0.32, w * 0.4), h, zd, noir, 0.01);
    }
    if (q.ecrans === 'portable') {
      const e = new T.Group();
      box(g, 0.34, 0.015, 0.23, 0, h, m.zc + 0.05, mat('#b9bcc0', 0.35, 0.6), 0.005);
      box(e, 0.34, 0.22, 0.008, 0, 0, 0, noir);
      box(e, 0.32, 0.2, 0.003, 0, 0.01, 0.005, image);
      e.position.set(0, h + 0.012, m.zc - 0.065);
      e.rotation.x = -0.3;
      g.add(e);
    }
    // la lampe se met du côté opposé au retour
    if (q.lampe) lampe(g, -m.s * (w / 2 - Math.min(0.15, w / 2)), h, q.haut === 'sans' || rehausse ? -d / 2 + Math.min(0.14, m.pr / 2) : m.zc + m.pr * 0.12);
  }

  // ---------------------------------------------------------------- plan
  SYM.bureau = (ctx, f, px, d) => {
    const q = C.opt(f, d);
    if (d.intact(q)) return SYM[d.symAncien](ctx, f, px, d);
    const m = d.mesures(q, f), w = f.w / 2, h = f.d / 2, s = m.s, y = m.pr - h, E = ecrans(q, f.w), trace = (l) => {
      ctx.beginPath();
      l.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    const rect = (xa, ya, xb, yb) => trace([[xa, ya], [xb, ya], [xb, yb], [xa, yb]]);
    ctx.save();
    ctx.setLineDash([4 * px, 3 * px]);
    // la place pour reculer la chaise, puis celle de ce qui s'ouvre
    if (q.recul) {
      const x = (m.xa + m.xb) / 2, l = Math.min(0.35, (m.xb - m.xa) / 2);
      rect(x - l, y, x + l, y + RECUL);
    }
    if (q.ouvert) {
      if (m.plats) rect(m.xa, y, m.xb, y + course(m.pr - 0.06));
      for (const k of m.caissons) {
        const sort = k.genre === 'tiroirs' ? course(k.prof) : k.genre === 'porte' ? (k.l > 0.6 ? k.l / 2 : k.l) : 0;
        if (sort && k.retour) rect(s * (w - m.lr), h - k.l, s * (w - m.lr - sort), h);
        else if (sort) rect(k.x - k.l / 2, y, k.x + k.l / 2, y + sort);
      }
    }
    ctx.restore();
    if (m.angle) trace([[s * w, -h], [-s * w, -h], [-s * w, y], [s * (w - m.lr), y], [s * (w - m.lr), h], [s * w, h]]);
    else rect(-w, -h, w, h);
    if (q.haut !== 'sans') rect(-w * 0.96, -h, w * 0.96, -h + profHaut(m));
    const z = -h + Math.min(0.15, m.pr * 0.3);
    for (const x of E.xs) rect(x - E.l / 2, z, x + E.l / 2, z + 0.03);
    if (q.ecrans === 'portable') rect(-0.17, y - m.pr / 2 - 0.07, 0.17, y - m.pr / 2 + 0.165);
  };

  C.atelier.bureauRegle = bureauRegle;
})();
