/* Étagères murales : planche avec ou sans équerres, crémaillère à plusieurs tablettes, tablette d'angle ronde */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { SYM, B, DARK, mat, box, seeded, objets, rangeeDeLivres, contour, listeDeChoix, nombreAuto, reglable } = C.atelier;
  const MAX = 10, EP = 0.018; // tablettes au plus ; épaisseur d'une tablette

  const EQUERRES = [['sans', 'Sans (fixation cachée)'], ['metal', 'En métal'], ['console', 'Consoles, avec renfort']];
  const DESSUS = [['rien', 'Rien'], ['livres', 'Des livres'], ['objets', 'Quelques objets'], ['mixte', 'Livres et objets']];

  // ---------------------------------------------------------------- équerres et contenu
  /**
   * Équerre dans l'angle du mur (en z0) et du dessous d'une planche (en y).
   * @param {number} p longueur sous la planche @param {number} h longueur contre le mur @param {boolean} renfort barre en biais
   */
  function equerre(g, x, y, z0, p, h, m, renfort) {
    const l = 0.025, e = 0.004;
    box(g, l, h, e, x, y - h, z0 + e / 2, m);
    box(g, l, e, p, x, y - e, z0 + p / 2, m);
    if (!renfort) return;
    const a = p * 0.8, b = h * 0.8, barre = new T.Mesh(new T.BoxGeometry(l * 0.6, Math.hypot(a, b), e * 1.5), m);
    barre.position.set(x, y - b / 2, z0 + a / 2);
    barre.rotation.x = Math.atan2(a, b);
    g.add(barre);
  }
  // une équerre à chaque bout, et une tous les 80 cm au plus
  function equerres(g, o, y, q) {
    const n = Math.max(2, Math.ceil(o.w / 0.8) + 1), bord = Math.min(0.12, o.w * 0.2), p = o.d * 0.85, h = Math.min(0.2, p * 0.8), m = mat(o.c2, 0.45, 0.5);
    for (let i = 0; i < n; i++) equerre(g, -o.w / 2 + bord + (i * (o.w - 2 * bord)) / (n - 1), y, -o.d / 2, p, h, m, q.equerres === 'console');
  }
  // ce qui est posé sur une tablette, dont le dessus est en y ; i : son rang, pour alterner
  function garnir(g, o, y, libre, quoi, i, hasard) {
    const genre = quoi === 'mixte' ? (i % 2 ? 'objets' : 'livres') : quoi;
    if (genre === 'livres') rangeeDeLivres(g, -o.w * 0.47, o.w * 0.94, y, Math.min(0.27, libre - 0.02), -o.d / 2, o.d, hasard);
    else if (genre === 'objets') objets(g, -o.w * 0.46, o.w * 0.92, y, Math.min(0.28, libre), 0, o.d * 0.85, hasard);
  }

  // ---------------------------------------------------------------- planche murale
  // Les équerres et ce qui est posé dessus dépassent des dimensions du meuble, qui sont celles de la planche.
  const planche = () => {
    const choix = listeDeChoix({});
    return Object.assign(reglable([choix('equerres', 'Équerres', EQUERRES, 'sans'), choix('dessus', 'Dessus', DESSUS.slice(0, 3), 'rien')], B.shelfWall, (g, o, q) => {
      B.shelfWall(g, o);
      if (q.equerres !== 'sans') equerres(g, o, 0, q);
      garnir(g, o, o.h, 0.3, q.dessus, 0, seeded(7));
    }), { sym: 'wall', wall: true, elev: 1.4, c2: DARK, labels: ['Planche', 'Équerres'], bicolore: (q) => q.equerres !== 'sans' });
  };

  // ---------------------------------------------------------------- crémaillère
  const nbTablettes = (q, h) => U.clamp(Math.round(q.nt > 0 ? q.nt : h / 0.36), 1, MAX), bordMontant = (w) => Math.min(0.15, w * 0.15), nbMontants = (q, w) => U.clamp(Math.round(q.nm > 0 ? q.nm : Math.ceil((w - 2 * bordMontant(w)) / 0.7) + 1), 2, MAX);
  // l'étagère à crémaillères en 3D : montants à fentes, consoles, tablettes et ce qui est posé dessus
  function dessinerCremaillere(g, o, q) {
    const { w, d, h } = o, n = nbTablettes(q, h), nm = nbMontants(q, w), pas = h / n, bord = bordMontant(w), fond = -d / 2, r = Math.min(0.014, d / 4);
    const bois = mat(o.c1, 0.6), acier = mat(o.c2, 0.45, 0.5), trou = mat(U.shade(o.c2, -0.45), 0.9), hasard = seeded(11), xs = Array.from({ length: nm }, (_, i) => -w / 2 + bord + (i * (w - 2 * bord)) / (nm - 1));
    for (const x of xs) {
      box(g, 0.025, h, r, x, 0, fond + r / 2, acier);
      // la double rangée de fentes
      for (const s of [-1, 1]) box(g, 0.004, h * 0.98, 0.001, x + s * 0.006, h * 0.01, fond + r, trou);
    }
    for (let i = 0; i < n; i++) {
      const y = i * pas + Math.min(0.05, pas * 0.3), p = d - r;
      for (const x of xs) {
        // console : haute contre le montant, fine au bord
        const bras = new T.Shape([[0, 0], [p * 0.95, 0], [p * 0.95, -0.012], [0, -Math.min(0.045, pas * 0.25)]].map(([a, b]) => new T.Vector2(a, b)));
        const c = new T.Mesh(new T.ExtrudeGeometry(bras, { depth: 0.006, bevelEnabled: false }), acier);
        c.rotation.y = -Math.PI / 2;
        c.position.set(x + 0.003, y, fond + r);
        g.add(c);
      }
      box(g, w, Math.min(EP, pas * 0.3), p, 0, y, r / 2, bois, 0.002);
      garnir(g, o, y + EP, pas - EP - 0.05, q.dessus, i, hasard);
    }
  }
  const cremaillere = () => {
    const choix = listeDeChoix({});
    return Object.assign(reglable([
      ...nombreAuto('nt', 'Tablettes', MAX, (q, f) => nbTablettes(q, f.h)), ...nombreAuto('nm', 'Montants', MAX, (q, f) => nbMontants(q, f.w)), choix('dessus', 'Sur les tablettes', DESSUS, 'mixte'),
    ], null, dessinerCremaillere), { sym: 'cremaillere', wall: true, elev: 0.4, c2: '#e4e3df', labels: ['Tablettes', 'Montants'] });
  };
  SYM.cremaillere = (ctx, f, px, d) => {
    SYM.rect(ctx, f, px, d);
    const nm = nbMontants(C.opt(f, d), f.w), bord = bordMontant(f.w);
    for (let i = 0; i < nm; i++) {
      const x = -f.w / 2 + bord + (i * (f.w - 2 * bord)) / (nm - 1);
      ctx.beginPath();
      ctx.moveTo(x, -f.d / 2);
      ctx.lineTo(x, f.d * 0.35);
      ctx.stroke();
    }
  };

  // ---------------------------------------------------------------- tablette d'angle ronde
  // quart de rond dont l'angle droit est dans le coin des murs : au fond à gauche, ou à droite
  const quart = (f, cote) => {
    const s = cote === 'droite' ? -1 : 1, x0 = (-s * f.w) / 2, z0 = -f.d / 2, bord = Array.from({ length: 17 }, (_, i) => ((i / 16) * Math.PI) / 2);
    return [[x0, z0], ...bord.map((a) => [x0 + s * f.w * Math.cos(a), z0 + f.d * Math.sin(a)])];
  };
  const nbRondes = (q, h) => U.clamp(Math.round(q.nt > 0 ? q.nt : h < 0.12 ? 1 : h / 0.3 + 1), 1, MAX);
  // les tablettes d'angle en quart de rond, en 3D ; des objets près du coin si on en demande
  function dessinerRonde(g, o, q) {
    const n = nbRondes(q, o.h), ep = Math.min(0.025, o.h / n), pts = quart(o, q.cote), m = mat(o.c1, 0.6), hasard = seeded(5), s = q.cote === 'droite' ? 1 : -1;
    const forme = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)));
    for (let i = 0; i < n; i++) {
      const y = n > 1 ? (i * (o.h - ep)) / (n - 1) : 0, t = new T.Mesh(new T.ExtrudeGeometry(forme, { depth: ep, bevelEnabled: false }), m);
      t.rotation.x = -Math.PI / 2;
      t.position.y = y;
      g.add(t);
      // un ou deux objets près du coin, là où la tablette est profonde
      if (q.dessus === 'objets') objets(g, s > 0 ? 0 : -o.w * 0.45, o.w * 0.45, y + ep, n > 1 ? (o.h - ep) / (n - 1) - ep : 0.28, -o.d * 0.2, o.d * 0.4, hasard);
    }
  }
  const ronde = () => {
    const choix = listeDeChoix({});
    return Object.assign(reglable([
      ...nombreAuto('nt', 'Tablettes', MAX, (q, f) => nbRondes(q, f.h)), choix('cote', 'Angle des murs', [['gauche', 'À gauche'], ['droite', 'À droite']], 'gauche'), choix('dessus', 'Dessus', [DESSUS[0], DESSUS[2]], 'rien'),
    ], null, dessinerRonde), {
      sym: 'tabletteRonde', wall: true, elev: 1.4, horsPhoto: true, labels: ['Tablettes'],
      creux: (f, x, y, d) => !U.inPoly({ x, y }, quart(f, C.opt(f, d).cote).map(([a, b]) => ({ x: a, y: b }))),
    });
  };
  SYM.tabletteRonde = (ctx, f, px, d) => contour(ctx, quart(f, C.opt(f, d).cote));

  // équerre seule, à mettre sous n'importe quelle planche : son dessus arrive à elev + h
  const equerreSeule = () => ({ sym: 'wall', wall: true, elev: 1.2, horsPhoto: true, labels: ['Métal'], build: (g, o) => {
    const l = Math.min(o.w, 0.025) / 0.025, m = mat(o.c1, 0.45, 0.5), k = new T.Group();
    equerre(k, 0, o.h, -o.d / 2, o.d, o.h, m, true);
    k.scale.x = l;
    g.add(k);
  } });

  Object.assign(C.atelier, { planche, cremaillere, ronde, equerreSeule });
})();
