/* Cuisine réglable : droite, en L ou en U, d'un seul tenant, composée élément par élément dans le panneau du meuble.
   Un élément est gardé en un mot : trois lettres (meuble haut, plan de travail, meuble bas : voir HAUTS, PLANS et BAS), puis sa largeur
   en cm, 0 pour « automatique ». Exemple : « hqf60 », une hotte, une plaque et un four sur 60 cm.
   Les éléments du fond se comptent de gauche à droite, ceux d'un retour à partir de l'angle. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { B, SYM, FORMES, mat, glass, chrome, box, cyl, ball, ln, ell, couche, decale, pointilles, listeDeChoix, LIBELLES } = C.atelier;
  const MAX = 12, EP = 0.018, PLAN = 0.04, INOX = '#c9cdd1';

  const HAUTS = { '-': 'Rien', p: 'Placard', v: 'Vitrine', o: 'Étagères', h: 'Hotte', c: 'Placard et hotte', m: 'Micro-ondes' };
  const PLANS = { '-': 'Libre', e: 'Évier', d: 'Évier double', q: 'Plaque' };
  const BAS = {
    p: 'Placard', t: '3 tiroirs', c: '2 tiroirs', f: 'Four', l: 'Lave-vaisselle', w: 'Lave-linge', o: 'Étagères', b: 'Bouteilles', '-': 'Vide',
    C: 'Colonne placard', F: 'Colonne four', R: 'Réfrigérateur',
  };
  const COLONNES = 'CFR';
  const MODELES = [
    ['p-p', 'Placards haut et bas'], ['--p', 'Placard bas'], ['p-t', 'Tiroirs, placard haut'], ['p-c', 'Grands tiroirs, placard haut'], ['pep', 'Évier, placard haut'], ['-ep', 'Évier seul'],
    ['hqf', 'Plaque, four, hotte'], ['cqf', 'Plaque, four, hotte cachée'], ['hqc', 'Plaque, tiroirs, hotte'], ['p-l', 'Lave-vaisselle'], ['p-w', 'Lave-linge'], ['m-p', 'Micro-ondes en haut'],
    ['--C', 'Colonne placard'], ['--F', 'Colonne four'], ['--R', 'Réfrigérateur'], ['---', 'Plan de travail seul'],
  ];
  const LARGEURS = [0, 15, 20, 30, 40, 45, 50, 60, 70, 80, 90, 100, 120].map((l) => [l, l ? l + ' cm' : 'Auto']);
  const FORMES_CUISINE = [['I', 'Droite'], ['G', 'En L, retour à gauche'], ['D', 'En L, retour à droite'], ['U', 'En U']];
  const CREDENCES = [['plan', 'Comme le plan de travail'], ['blanc', 'Blanche'], ['inox', 'Inox'], ['sans', 'Sans']];
  const TEINTE_HAUT = [['bas', 'Comme en bas'], ['plan', 'Comme le plan de travail'], ['blanc', 'Blancs'], ['bois', 'Bois clair']];
  const POIGNEES = [['barre', 'Barres'], ['bouton', 'Boutons'], ['sans', 'Sans']];

  // ---------------------------------------------------------------- réglages
  const NEUTRE = 'p-p0';
  const valide = (s) => typeof s === 'string' && /^...\d{1,3}$/.test(s) && Object.hasOwn(HAUTS, s[0]) && Object.hasOwn(PLANS, s[1]) && Object.hasOwn(BAS, s[2]);
  const lire = (v) => (Array.isArray(v) && v.length ? v.slice(0, MAX).map((s) => (valide(s) ? s : NEUTRE)) : null);
  const nombre = (v) => U.clamp(Math.round(v) || 1, 1, MAX);
  const aGauche = (q) => q.forme === 'G' || q.forme === 'U', aDroite = (q) => q.forme === 'D' || q.forme === 'U';
  const profondeur = (q, f) => (q.forme === 'I' ? f.d : Math.min(q.prof, f.d * 0.8, f.w * 0.45));

  // largeur de chaque élément sur une longueur donnée ; les « auto » se partagent la place restante, et tout rétrécit si rien ne tient
  function largeurs(mots, longueur) {
    const voulues = mots.map((m) => +m.slice(3) / 100), autos = voulues.filter((l) => !l).length, fixe = voulues.reduce((a, b) => a + b, 0);
    const auto = autos ? Math.max(0.15, (longueur - fixe) / autos) : 0, k = Math.min(1, longueur / (fixe + autos * auto));
    return voulues.map((l) => (l || auto) * k);
  }

  const trop = (mots, longueur) => largeurs(mots, longueur).some((l, i) => l < (+mots[i].slice(3) || 15) / 100 - 0.005);

  // les réglages d'une cuisine : forme, nombre d'éléments de chaque pan, hauteurs, profondeurs et couleurs, puis le détail de chaque pan
  function reglages(p) {
    const pans = [['int', 'nb', 'Mur du fond', () => true], ['gau', 'ng', 'Retour à gauche', aGauche], ['dro', 'nd', 'Retour à droite', aDroite]];
    const mots = (k) => (q, n) => Array.from({ length: n }, (_, i) => (q[k] && q[k][i]) || (p[k] && p[k][i]) || NEUTRE);
    const longueur = (k, q, f) => (k === 'int' ? f.w - profondeur(q, f) * (aGauche(q) + aDroite(q)) : f.d - profondeur(q, f));
    const choix = listeDeChoix(p);
    return [
      choix('forme', 'Forme', FORMES_CUISINE, 'I', { effet: (f, v) => (f.d = v === 'I' ? 0.62 : Math.max(f.d, 1.8)) }),
      ...pans.map(([k, n, nom, si]) => ({ k: n, label: nom + ' : éléments', type: 'num', unit: ' ', min: 1, max: MAX, def: p[k] ? p[k].length : 3, si })),
      { k: 'prof', label: 'Profondeur du plan', min: 40, max: 100, def: 0.62, si: (q) => q.forme !== 'I' },
      { k: 'plan', label: 'Hauteur du plan', min: 70, max: 110, def: 0.9 },
      { k: 'haut', label: 'Bas des meubles hauts', min: 110, max: 200, def: 1.45 },
      { k: 'profh', label: 'Profondeur des meubles hauts', min: 20, max: 60, def: 0.35 },
      choix('teinte', 'Couleur des meubles hauts', TEINTE_HAUT, 'bas'),
      choix('cred', 'Crédence', CREDENCES, 'plan'),
      choix('poignees', 'Poignées', POIGNEES, 'barre'),
      ...pans.map(([k, n, nom, si]) => ({ k, type: 'interieur', def: null, lire, si, cases: {
        titre: nom, colonne: 'Élément', contenus: [HAUTS, PLANS, BAS], modeles: () => MODELES, zones: () => 3, nombre: (q) => nombre(q[n]), mots: mots(k), longueur: (q, f) => longueur(k, q, f),
        largeurs: (q, f) => largeurs(mots(k)(q, nombre(q[n])), longueur(k, q, f)), choixLargeur: LARGEURS,
        avis: (q, f) => (trop(mots(k)(q, nombre(q[n])), longueur(k, q, f)) ? 'Les éléments ne tiennent pas et sont rétrécis. Agrandissez la cuisine ou retirez-en un. ' : '')
          + (k === 'int' ? 'De gauche à droite. ' : 'À partir de l’angle. ') + 'Pour chaque élément : largeur, meuble haut, plan de travail, meuble bas.',
      } })),
    ];
  }

  /* Pans de la cuisine. Chacun a son repère : x le long du mur, de gauche à droite quand on lui fait face, z du mur vers l'avant.
     `vers` passe du repère du pan à celui du meuble ; `angles` dit de quels côtés le pan touche un angle. */
  function pans(f, d) {
    const q = C.opt(f, d), P = profondeur(q, f), g = aGauche(q), dr = aDroite(q), w = f.w / 2, p = f.d / 2, l = [];
    // ajoute un pan à la liste : ses éléments d'un bout à l'autre, et un fileur s'il reste de la place
    const ajoute = (k, tourne, vers, angles) => {
      const X = d.params.find((x) => x.k === k).cases, mots = X.mots(q, X.nombre(q)), larg = X.largeurs(q, f), long = X.longueur(q, f), els = [];
      const inverse = k === 'gau'; // compté depuis l'angle, qui est ici à droite
      let x = 0;
      mots.forEach((mot, i) => {
        els.push({ x0: inverse ? long - x - larg[i] : x, x1: inverse ? long - x : x + larg[i], haut: COLONNES.includes(mot[2]) ? '-' : mot[0], plan: COLONNES.includes(mot[2]) ? '-' : mot[1], bas: mot[2] });
        x += larg[i];
      });
      if (long - x > 0.005) els.push({ x0: inverse ? 0 : x, x1: inverse ? long - x : long, haut: '-', plan: '-', bas: 'fileur' }); // la place perdue est fermée par un panneau
      l.push({ k, tourne, vers, long, angles, els: els.sort((a, b) => a.x0 - b.x0) });
    };
    const x0 = -w + (g ? P : 0);
    ajoute('int', 0, (x, z) => [x0 + x, -p + z], [g, dr]);
    if (g) ajoute('gau', Math.PI / 2, (x, z) => [-w + z, p - x], [false, true]);
    if (dr) ajoute('dro', -Math.PI / 2, (x, z) => [w - z, -p + P + x], [true, false]);
    return { q, P, pans: l };
  }
  const colonne = (e) => COLONNES.includes(e.bas);
  // suites d'éléments voisins qui ne sont pas des colonnes : un seul plan de travail pour chacune
  function plateaux(els) {
    const l = [];
    for (const e of els) {
      const fin = l[l.length - 1];
      if (colonne(e)) continue;
      if (fin && Math.abs(fin[1] - e.x0) < 0.001) fin[1] = e.x1;
      else l.push([e.x0, e.x1]);
    }
    return l;
  }

  // ---------------------------------------------------------------- façades
  // four encastré, façade vitrée et bandeau de boutons, dans le cadre donné
  const facadeFour = (g, w, h, y, z) => {
    box(g, w, h, 0.02, 0, y, z, mat('#141517', 0.2, 0.3));
    box(g, w * 0.8, h * 0.5, 0.004, 0, y + h * 0.16, z + 0.011, mat('#26292d', 0.08, 0.2));
    box(g, w * 0.82, 0.016, 0.03, 0, y + h * 0.76, z + 0.024, chrome());
    for (const x of [-0.36, -0.24, 0.24, 0.36]) couche(g, 0.014, 0.02, x * w, y + h * 0.9, z + 0.018, chrome(), 'z');
  };
  // un panneau de façade entre xa et xb, sa poignée en haut (bas du meuble) ou en bas (meuble haut)
  function facade(g, xa, xb, y, h, z, c, style, poignee) {
    const l = xb - xa - 0.004, x = (xa + xb) / 2, hy = poignee === 'bas' ? y + 0.045 : y + h - 0.05;
    box(g, l, h - 0.004, EP, x, y + 0.002, z - EP / 2, mat(c, 0.55));
    if (!poignee) return;
    if (style === 'barre') box(g, Math.min(0.16, l * 0.6), 0.012, 0.02, x, hy, z + 0.009, chrome());
    else if (style === 'bouton') ball(g, 0.012, x, hy, z + 0.01, chrome());
    else box(g, l, 0.006, 0.004, x, poignee === 'bas' ? y : y + h - 0.005, z - 0.001, mat(U.shade(c, -0.35), 0.9)); // jour en creux des façades sans poignée
  }
  // les portes d'un élément, une tous les 60 cm au plus ; vitrées, un cadre autour d'un verre
  function portes(g, e, y, h, z, c, style, poignee, vitre) {
    const n = Math.max(1, Math.ceil((e.x1 - e.x0 - 0.01) / 0.6)), l = (e.x1 - e.x0) / n;
    for (let i = 0; i < n; i++) {
      const xa = e.x0 + i * l;
      if (!vitre) {
        facade(g, xa, xa + l, y, h, z, c, style, poignee);
        continue;
      }
      const b = Math.min(0.05, l * 0.2, h * 0.2), m = mat(c, 0.55), xc = xa + l / 2;
      for (const s of [-1, 1]) {
        box(g, b, h - 0.004, EP, xc + s * (l / 2 - b / 2 - 0.002), y + 0.002, z - EP / 2, m);
        box(g, l - 2 * b, b, EP, xc, s < 0 ? y + 0.002 : y + h - b - 0.002, z - EP / 2, m);
      }
      box(g, l - 2 * b, h - 2 * b, 0.005, xc, y + b, z - EP / 2, glass()).userData.noShadow = true;
      if (style !== 'sans') box(g, Math.min(0.1, l * 0.4), 0.012, 0.02, xc, y + 0.02, z + 0.009, chrome());
    }
  }
  // caisson ouvert : côtés, fond, dessus, dessous et n planches
  function caissonOuvert(g, e, y, h, prof, c, n) {
    const m = mat(c, 0.6), l = e.x1 - e.x0, x = (e.x0 + e.x1) / 2, t = Math.min(EP, l * 0.1);
    for (const s of [-1, 1]) box(g, t, h, prof, x + s * (l / 2 - t / 2), y, prof / 2, m);
    box(g, l - 2 * t, h, 0.006, x, y, 0.004, mat(U.shade(c, -0.06), 0.8));
    for (let i = 0; i <= n + 1; i++) box(g, l - 2 * t, t, prof - 0.004, x, y + (i * (h - t)) / (n + 1), prof / 2 - 0.002, m);
  }
  const VAISSELLE = ['#f4f3ef', '#8c9ea3', '#c9b79a', '#5f7480'];
  // de la vaisselle alignée sur une tablette, de hauteurs et de couleurs variées
  function vaisselle(g, e, y, h, prof) {
    const l = e.x1 - e.x0 - 0.06, n = Math.floor(l / 0.13);
    for (let i = 0; i < n; i++) {
      const ht = Math.min(h - 0.05, 0.06 + ((i * 7) % 4) * 0.025);
      if (ht > 0.03) cyl(g, 0.045, 0.035, ht, e.x0 + 0.03 + ((i + 0.5) * l) / n, y, prof * 0.5, mat(VAISSELLE[i % 4], 0.35), 16);
    }
  }

  // ---------------------------------------------------------------- éléments
  function meubleBas(g, e, k) {
    const { hp, P, o, q } = k, l = e.x1 - e.x0, x = (e.x0 + e.x1) / 2, z = P - 0.02, S = Math.min(0.1, hp * 0.15), y = S, h = hp - PLAN - S, c = U.shade(o.c1, -0.02), st = q.poignees;
    const appareil = (dessin, c1) => decale(g, x, 0, z / 2, (s) => dessin(s, { w: l - 0.006, d: z, h: hp - PLAN - 0.004, c1, c2: INOX }));
    if (e.bas === '-') return;
    if (e.bas === 'l') return appareil(B.laveVaisselle, INOX);
    if (e.bas === 'w') return appareil(B.washer, '#f6f6f4');
    box(g, l, S, z - 0.05, x, 0, (z - 0.05) / 2, mat('#2b2d30', 0.8));
    if (e.bas === 'o' || e.bas === 'b') return basOuvert(g, e, y, h, z, o.c1);
    box(g, l, h, z - EP - 0.001, x, y, (z - EP) / 2, mat(o.c1, 0.7));
    if (e.bas === 'fileur') facade(g, e.x0, e.x1, y, h, z, c);
    else if (e.bas === 'p') portes(g, e, y, h, z, c, st, 'haut');
    else if (e.bas === 'f') {
      const hf = Math.min(0.595, h);
      if (h - hf > 0.03) facade(g, e.x0, e.x1, y, h - hf, z, c);
      decale(g, x, 0, 0, (s) => facadeFour(s, l - 0.006, hf - 0.004, y + h - hf, z - 0.01));
    } else {
      let bas = y;
      for (const part of e.bas === 't' ? [0.39, 0.39, 0.22] : [0.5, 0.5]) {
        facade(g, e.x0, e.x1, bas, h * part, z, c, st, 'haut');
        bas += h * part;
      }
    }
  }
  // meuble bas ouvert : des étagères de vaisselle, ou un casier à bouteilles
  function basOuvert(g, e, y, h, z, c1) {
    const l = e.x1 - e.x0, n = e.bas === 'b' ? 4 : 1, pas = h / (n + 1);
    caissonOuvert(g, e, y, h, z, c1, n);
    for (let i = 0; i <= n; i++) {
      if (e.bas === 'o') vaisselle(g, e, y + i * pas + EP, pas - EP, z);
      else for (let j = 0, m = Math.max(1, Math.floor((l - 0.04) / 0.1)); j < m; j++) couche(g, Math.min(0.036, l * 0.3), z * 0.6, e.x0 + 0.02 + ((j + 0.5) * (l - 0.04)) / m, y + i * pas + EP + 0.037, z * 0.62, mat(['#24331f', '#3b1520', '#20272b'][(i + j) % 3], 0.25), 'z');
    }
  }
  // une colonne : réfrigérateur surmonté d'un placard, four et micro-ondes encastrés, ou placard sur toute la hauteur
  function grandeColonne(g, e, k) {
    const { H, P, o, q } = k, l = e.x1 - e.x0, x = (e.x0 + e.x1) / 2, z = P - 0.02, c = U.shade(o.c1, -0.02), st = q.poignees;
    const corps = (y, h) => box(g, l, h, z - EP - 0.001, x, y, (z - EP) / 2, mat(o.c1, 0.7));
    if (e.bas === 'R') {
      const hr = H > 2.05 ? 1.85 : H; // au-dessus d'un réfrigérateur, un placard s'il reste de la place
      decale(g, x, 0, z / 2, (s) => B.fridge(s, { w: l - 0.01, d: z, h: hr - 0.004, c1: INOX, c2: INOX }));
      if (H > hr) {
        corps(hr, H - hr);
        portes(g, e, hr, H - hr, z, c, st, 'bas');
      }
      return;
    }
    const S = Math.min(0.1, H * 0.06);
    box(g, l, S, z - 0.05, x, 0, (z - 0.05) / 2, mat('#2b2d30', 0.8));
    corps(S, H - S);
    if (e.bas === 'F' && H > 1.8) {
      portes(g, e, S, 0.71 - S, z, c, st, 'haut');
      decale(g, x, 0, 0, (s) => facadeFour(s, l - 0.006, 0.59, 0.713, z - 0.01));
      decale(g, x, 1.32, z - 0.195, (s) => B.microondes(s, { w: l - 0.006, d: 0.4, h: 0.38, c1: '#1b1c1e', c2: INOX }));
      portes(g, e, 1.71, H - 1.71, z, c, st, 'bas');
    } else if (H > 1.6) {
      portes(g, e, S, 1.3 - S, z, c, st, 'haut');
      portes(g, e, 1.3, H - 1.3, z, c, st, 'bas');
    } else portes(g, e, S, H - S, z, c, st, 'haut');
  }
  const teinteHaut = (q, o) => ({ plan: o.c2, blanc: '#f4f3ef', bois: '#cfae7c' })[q.teinte] || o.c1;
  // le meuble haut d'un élément : placard, vitrine, étagères, hotte, placard et hotte, ou micro-ondes
  function meubleHaut(g, e, k) {
    const { yh, H, hp, P, ph, o, q } = k, l = e.x1 - e.x0, x = (e.x0 + e.x1) / 2, cb = teinteHaut(q, o), c = U.shade(cb, -0.02);
    const placard = (y) => {
      box(g, l, H - y, ph - EP - 0.001, x, y, (ph - EP) / 2, mat(cb, 0.7));
      portes(g, e, y, H - y, ph, c, q.poignees, 'bas');
    };
    if (e.haut === '-' || H - yh < 0.15) return;
    if (e.haut === 'p') placard(yh);
    else if (e.haut === 'v' || e.haut === 'o') {
      const n = Math.max(1, Math.round((H - yh) / 0.33) - 1), pas = (H - yh) / (n + 1), vitre = e.haut === 'v';
      caissonOuvert(g, e, yh, H - yh, ph - (vitre ? EP + 0.002 : 0), cb, n);
      for (let i = 0; i <= n; i++) vaisselle(g, e, yh + i * pas + EP, pas - EP, ph);
      if (vitre) portes(g, e, yh, H - yh, ph, c, q.poignees, 'bas', true);
    } else if (e.haut === 'h') { // une hotte se pose à 65 cm au-dessus de la plaque
      const y = Math.min(H - 0.15, Math.max(yh, hp + 0.65)), d = Math.min(0.5, P);
      decale(g, x, y, d / 2, (s) => B.hotte(s, { w: Math.min(l, 0.9) - 0.004, d, h: H - y, c1: INOX }));
    } else if (e.haut === 'c') {
      placard(yh + 0.04);
      box(g, l - 0.004, 0.038, ph + 0.02, x, yh, (ph + 0.02) / 2, mat(INOX, 0.35, 0.7));
    } else {
      const hm = Math.min(0.36, H - yh), reste = H - yh - hm > 0.12;
      caissonOuvert(g, e, yh, hm, ph, cb, 0);
      decale(g, x, yh + EP, ph / 2, (s) => B.microondes(s, { w: Math.min(0.52, l - 0.05), d: ph - 0.02, h: Math.min(0.29, hm - 0.04), c1: '#1b1c1e', c2: INOX }));
      if (reste) placard(yh + hm);
    }
  }
  // ce qu'un élément porte sur le plan de travail : une plaque de cuisson, ou un évier et son mitigeur
  function surLePlan(g, e, k) {
    const { hp, P } = k, l = e.x1 - e.x0, x = (e.x0 + e.x1) / 2, zc = P / 2 + 0.02;
    if (e.plan === '-') return;
    if (e.plan === 'q') {
      const lp = Math.min(l - 0.03, l > 0.75 ? 0.78 : 0.58), dp = Math.min(0.5, P - 0.1);
      box(g, lp, 0.008, dp, x, hp, zc, mat('#17181a', 0.15, 0.2));
      for (const [sx, sz] of foyers(lp, dp)) {
        const r = new T.Mesh(new T.RingGeometry(lp * 0.1, lp * 0.125, 28), mat('#5a5d61', 0.4));
        r.rotation.x = -Math.PI / 2;
        r.position.set(x + sx, hp + 0.009, zc + sz);
        g.add(r);
      }
      return;
    }
    const cuves = bacs(e, P), inox = mat('#b9bec3', 0.3, 0.85), total = cuves[cuves.length - 1].x1 - cuves[0].x0;
    box(g, total + 0.05, 0.006, cuves[0].d + 0.05, (cuves[0].x0 + cuves[cuves.length - 1].x1) / 2, hp, zc, inox);
    for (const b of cuves) box(g, b.x1 - b.x0, 0.004, b.d, (b.x0 + b.x1) / 2, hp + 0.005, zc, mat('#6f757b', 0.4, 0.7));
    cyl(g, 0.012, 0.016, 0.26, x, hp, 0.07, chrome(), 14);
    box(g, 0.02, 0.016, 0.18, x, hp + 0.244, 0.16, chrome(), 0.006);
  }
  const foyers = (l, d) => [[-l * 0.24, -d * 0.23], [l * 0.24, -d * 0.23], [-l * 0.24, d * 0.23], [l * 0.24, d * 0.23]];
  // cuves de l'évier, dans le repère du pan
  function bacs(e, P) {
    const l = e.x1 - e.x0, x = (e.x0 + e.x1) / 2, d = Math.min(0.4, P - 0.18);
    if (e.plan === 'e') return [{ x0: x - Math.min(0.28, l / 2 - 0.06), x1: x + Math.min(0.28, l / 2 - 0.06), d }];
    const c = Math.min(0.36, l / 2 - 0.05);
    return [{ x0: x - c - 0.01, x1: x - 0.01, d }, { x0: x + 0.01, x1: x + c + 0.01, d }];
  }

  // ---------------------------------------------------------------- 3D
  B.cuisine = (g, o, d) => {
    const f = { w: o.w, d: o.d, opt: o.opt }, { q, P, pans: l } = pans(f, d), H = o.h, hp = Math.min(q.plan, H), yh = Math.max(q.haut, hp + 0.3), ph = Math.min(q.profh, P);
    const k = { q, o, P, H, hp, yh, ph }, plan = mat(o.c2, 0.35), hc = Math.min(yh, H) - hp;
    const cred = q.cred === 'sans' || hc < 0.05 ? null : q.cred === 'plan' ? plan : q.cred === 'inox' ? mat(INOX, 0.35, 0.7) : mat('#f4f3ef', 0.25);
    const long = (s, x0, x1) => {
      box(s, x1 - x0, PLAN, P, (x0 + x1) / 2, hp - PLAN, P / 2, plan, 0.004);
      if (cred) box(s, x1 - x0, hc, 0.008, (x0 + x1) / 2, hp, 0.004, cred);
    };
    for (const pan of l) {
      const s = new T.Group(), { els } = pan, bouts = [els[0], els[els.length - 1]];
      const [x, z] = pan.vers(0, 0);
      s.position.set(x, 0, z);
      s.rotation.y = pan.tourne;
      for (const e of els) {
        if (colonne(e)) grandeColonne(s, e, k);
        else {
          meubleBas(s, e, k);
          surLePlan(s, e, k);
          meubleHaut(s, e, k);
        }
      }
      for (const [x0, x1] of plateaux(els)) long(s, x0, x1);
      bouts.forEach((e, i) => {
        // un plan de travail sans meuble dessous tient sur un panneau à son bout libre
        if (e.bas === '-' && !pan.angles[i]) box(s, 0.03, hp - PLAN, P - 0.04, i ? pan.long - 0.015 : 0.015, 0, P / 2 - 0.01, mat(o.c1, 0.6));
        // les placards hauts se rejoignent dans l'angle
        if (pan.angles[i] && 'pvoc'.includes(e.haut) && H - yh >= 0.15) box(s, P, H - yh, ph - EP, i ? pan.long + P / 2 : -P / 2, yh, (ph - EP) / 2, mat(teinteHaut(q, o), 0.7));
      });
      g.add(s);
    }
    // meubles d'angle, sans façade : les deux pans les cachent
    for (const c of [aGauche(q) && -1, aDroite(q) && 1].filter(Boolean)) {
      const m = P - 0.02, x = c * (o.w / 2 - P / 2), z = -o.d / 2 + P / 2;
      box(g, m, hp - PLAN, m, x + (c * 0.02) / 2, 0, z - 0.01, mat(o.c1, 0.7));
      box(g, P, PLAN, P, x, hp - PLAN, z, plan, 0.004);
      if (!cred) continue;
      box(g, P, hc, 0.008, x, hp, -o.d / 2 + 0.004, cred);
      box(g, 0.008, hc, P, c * (o.w / 2 - 0.004), hp, z, cred);
    }
  };

  // ---------------------------------------------------------------- plan
  SYM.cuisine = (ctx, f, px, d) => {
    const { q, P, pans: l } = pans(f, d);
    // un rectangle d'un pan, passé par vers dans le repère du meuble ; rempli si plein
    const contour = (vers, x0, x1, z0, z1, plein) => {
      ctx.beginPath();
      [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach(([x, z], i) => (i ? ctx.lineTo(...vers(x, z)) : ctx.moveTo(...vers(x, z))));
      ctx.closePath();
      if (plein) ctx.fill();
      ctx.stroke();
    };
    const trait = (vers, x0, z0, x1, z1) => ln(ctx, ...vers(x0, z0), ...vers(x1, z1)), droit = (x, z) => [x, z];
    if (aGauche(q)) contour(droit, -f.w / 2, -f.w / 2 + P, -f.d / 2, -f.d / 2 + P, true);
    if (aDroite(q)) contour(droit, f.w / 2 - P, f.w / 2, -f.d / 2, -f.d / 2 + P, true);
    for (const { vers, els, long } of l) {
      contour(vers, 0, long, 0, P, true);
      trait(vers, 0, P - 0.03, long, P - 0.03);
      for (const e of els) {
        const x = (e.x0 + e.x1) / 2, zc = P / 2 + 0.02;
        if (e.x0 > 0.001) trait(vers, e.x0, P - 0.03, e.x0, P);
        if (colonne(e)) {
          contour(vers, e.x0, e.x1, 0, P);
          trait(vers, e.x0, 0, e.x1, P);
          if (e.bas !== 'R') trait(vers, e.x1, 0, e.x0, P);
        }
        if (e.plan === 'q') for (const [sx, sz] of foyers(Math.min(e.x1 - e.x0 - 0.03, 0.58), Math.min(0.5, P - 0.1))) {
          ell(ctx, ...vers(x + sx, zc + sz), 0.07, 0.07);
          ctx.stroke();
        }
        else if (e.plan !== '-') {
          for (const b of bacs(e, P)) contour(vers, b.x0, b.x1, zc - b.d / 2, zc + b.d / 2);
          ell(ctx, ...vers(x, 0.07), 0.025, 0.025);
          ctx.stroke();
        }
      }
      // meubles hauts en pointillé, comme sur un plan de cuisiniste
      pointilles(ctx, px, () => {
        for (const e of els) if (e.haut !== '-') contour(vers, e.x0, e.x1, 0, Math.min(q.profh, P));
      });
    }
  };
  // au milieu d'un L ou d'un U, il n'y a pas de meuble : un clic passe au travers
  const creux = (f, x, y, d) => {
    const q = C.opt(f, d), P = profondeur(q, f);
    return q.forme !== 'I' && y > -f.d / 2 + P && (!aGauche(q) || x > -f.w / 2 + P) && (!aDroite(q) || x < f.w / 2 - P);
  };

  FORMES.cuisine = (p) => {
    const m = { sym: 'cuisine', labels: LIBELLES.cuisine, c2: '#3b3e42', params: reglages(p), creux };
    m.build = (g, o) => B.cuisine(g, o, m);
    return m;
  };
  C.atelier.facadeFour = facadeFour;
})();
