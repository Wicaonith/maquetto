/* Escaliers réglables : droit, quart tournant (en L), demi-tournant (en U) ou en colimaçon.
   On monte depuis l'avant du meuble (+z) vers le fond (-z), comme l'escalier droit d'origine. Les marches sont des polygones
   [x, z] dans le repère du meuble : la 3D, le plan et les clics s'en servent. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { SYM, mat, box, cyl, tube, ln, contour, limon, listeDeChoix, nombreAuto, longueurAuto, reglable } = C.atelier;

  const FORMES = [['droit', 'Droit'], ['L', 'Quart tournant (en L)'], ['U', 'Demi-tournant (en U)'], ['colimacon', 'En colimaçon']];
  const SENS = [['droite', 'Vers la droite'], ['gauche', 'Vers la gauche']];
  const TOURNANTS = [['palier', 'Un palier'], ['marches', 'Des marches tournantes']];
  const RAMPES = [['non', 'Sans'], ['gauche', 'À gauche'], ['droite', 'À droite'], ['deux', 'Des deux côtés']];
  const ROTATIONS = [[270, 'Trois quarts de tour'], [360, 'Un tour'], [450, 'Un tour et quart']];
  const HAUTEUR_MARCHE = 0.18, GIRON = 0.22, LARGEUR = 0.9, JOUR = 0.1, RAMPE = 0.9, MAX = 40;
  // marches prises par le virage
  const VIRAGE = { L: 3, U: 5 };

  const tournant = (q) => q.forme === 'L' || q.forme === 'U';
  const nombre = (q, f) => U.clamp(Math.round(q.marches > 0 ? q.marches : f.h / HAUTEUR_MARCHE), tournant(q) ? (q.tournant === 'marches' ? VIRAGE[q.forme] : 1) + 2 : 2, MAX);
  // largeur des volées d'un escalier en L ou en U
  function largeur(q, f) {
    const haut = q.forme === 'U' ? f.w / 2 - 0.005 : Math.min(f.w, f.d) * 0.95;
    return q.larg > 0 ? Math.min(Math.max(q.larg, 0.2), haut) : Math.min(LARGEUR, q.forme === 'U' ? f.w * 0.48 : Math.min(f.w, f.d) * 0.5);
  }

  // ---------------------------------------------------------------- géométrie
  /**
   * Marches, limons et rampes d'un escalier, pour le sens « vers la droite » puis retournées au besoin.
   * @returns {{marches: Object[], volees: Object[], cotes: {gauche: number[][], droite: number[][]}, poteaux: number[][], centre: ?number[], n: number, avant: number}}
   *   marche : poly [x, z], y (dessus), nez (bord qu'on enjambe), milieu (passage), volee (vrai sur une volée droite)
   */
  function plan(q, f) {
    const { w, d, h } = f, n = nombre(q, f), t = traceur(n, h / n);
    if (q.forme === 'colimacon') marchesEnColimacon(t, q, f, n, h / n);
    else if (!tournant(q)) t.volee([-w / 2, d / 2], [0, -1], d, w, n);
    else deuxVolees(t, q, f, n);
    return q.sens === 'gauche' && q.forme !== 'droit' ? retourner(t.p) : t.p;
  }
  /* Ce qui trace un escalier de n marches, hautes de mont. Les marches s'ajoutent l'une après l'autre dans p, chacune une hauteur au-dessus de la précédente. */
  function traceur(n, mont) {
    const p = { marches: [], volees: [], cotes: { gauche: [], droite: [] }, poteaux: [], centre: null, n, avant: 0 };
    const marche = (poly, nez, milieu, volee) => p.marches.push({ poly, nez, milieu, volee, y: (p.marches.length + 1) * mont });
    const hauteur = () => p.marches.length * mont;
    // volée droite de k marches : o coin de départ à gauche, u sens de la montée, r vers la droite, longueur l, largeur e
    const volee = (o, u, l, e, k) => {
      const r = [-u[1], u[0]], a = (s, t) => [o[0] + u[0] * s + r[0] * t, o[1] + u[1] * s + r[1] * t], y0 = hauteur();
      for (let j = 0; j < k; j++) marche([a((j * l) / k, 0), a((j * l) / k, e), a(((j + 1) * l) / k, e), a(((j + 1) * l) / k, 0)], [a((j * l) / k, 0), a((j * l) / k, e)], a(((j + 0.5) * l) / k, e / 2), true);
      if (k) p.volees.push({ a, l, e, y0, y1: hauteur(), k });
      p.cotes.gauche.push([...a(0, 0.03), y0], [...a(l, 0.03), hauteur()]);
      p.cotes.droite.push([...a(0, e - 0.03), y0], [...a(l, e - 0.03), hauteur()]);
    };
    // marches tournantes en éventail autour du point P, le long du chemin extérieur
    const eventail = (P, chemin, m, interieur) => {
      const long = [0];
      for (let i = 1; i < chemin.length; i++) long.push(long[i - 1] + Math.hypot(chemin[i][0] - chemin[i - 1][0], chemin[i][1] - chemin[i - 1][1]));
      const total = long[long.length - 1], point = (s) => {
        const i = Math.max(1, long.findIndex((x) => x >= s - 1e-9)), t = (s - long[i - 1]) / (long[i] - long[i - 1] || 1);
        return [chemin[i - 1][0] + (chemin[i][0] - chemin[i - 1][0]) * t, chemin[i - 1][1] + (chemin[i][1] - chemin[i - 1][1]) * t];
      };
      const y0 = hauteur();
      for (let j = 0; j < m; j++) {
        const s0 = (j * total) / m, s1 = ((j + 1) * total) / m, a = point(s0), b = point(s1), mi = point((s0 + s1) / 2);
        marche([P, a, ...chemin.filter((c, i) => long[i] > s0 + 1e-9 && long[i] < s1 - 1e-9), b], [a, P], [P[0] + (mi[0] - P[0]) * 0.6, P[1] + (mi[1] - P[1]) * 0.6]);
      }
      // la rampe passe 3 cm en retrait du bord
      chemin.forEach((c, i) => {
        const l = Math.hypot(P[0] - c[0], P[1] - c[1]) || 1;
        p.cotes.gauche.push([c[0] + ((P[0] - c[0]) * 0.03) / l, c[1] + ((P[1] - c[1]) * 0.03) / l, y0 + ((hauteur() - y0) * long[i]) / (total || 1)]);
      });
      interieur.forEach((c, i) => p.cotes.droite.push([c[0], c[1], y0 + ((hauteur() - y0) * i) / Math.max(1, interieur.length - 1)]));
    };
    return { p, marche, hauteur, volee, eventail };
  }
  // colimaçon : des marches en part de gâteau autour du centre
  function marchesEnColimacon(t, q, f, n, mont) {
    const { w, d } = f, R = Math.min(w, d) / 2, pas = -U.rad(q.rotation) / n, arc = Math.max(2, Math.ceil(-pas / (Math.PI / 16))), dir = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
    t.p.centre = [0, 0, Math.min(0.05, R * 0.3)];
    for (let i = 0; i < n; i++) {
      const a0 = i * pas, pts = [];
      for (let k = 0; k <= arc; k++) pts.push(dir(a0 + (k * pas) / arc, R));
      t.marche([[0, 0], ...pts], [pts[0], [0, 0]], dir(a0 + pas / 2, R * 0.6));
      t.p.cotes.gauche.push([...dir(a0 + pas / 2, R - 0.04), (i + 1) * mont]);
    }
  }
  // escalier en L ou en U : une volée, le virage, puis une seconde volée
  function deuxVolees(t, q, f, n) {
    const { w, d } = f, e = largeur(q, f), m = q.tournant === 'marches' ? VIRAGE[q.forme] : 1, reste = n - m;
    const l1 = d - e, l2 = q.forme === 'L' ? w - e : d - e, n1 = q.avant > 0 ? Math.min(Math.round(q.avant), reste) : Math.round((reste * l1) / (l1 + l2 || 1));
    t.p.avant = n1;
    t.volee([-w / 2, d / 2], [0, -1], l1, e, n1);
    const [depart, sens] = (q.forme === 'L' ? virageL : virageU)(t, w, d, e, m);
    t.volee(depart, sens, l2, e, reste - n1);
  }
  /* Virage, large de e : un palier (m = 1) ou m marches en éventail. Rend le coin de départ et le sens de la volée suivante. */
  // quart de tour
  function virageL(t, w, d, e, m) {
    const zp = -d / 2 + e, A = [-w / 2, zp], P = [-w / 2 + e, zp], O = [-w / 2, -d / 2], B = [-w / 2 + e, -d / 2];
    if (m === 1) t.marche([A, O, B, P], [A, P], [-w / 2 + e / 2, -d / 2 + e / 2]);
    else t.eventail(P, [A, O, B], m, [P]);
    if (m === 1) t.p.cotes.gauche.push([O[0] + 0.03, O[1] + 0.03, t.hauteur()]);
    t.p.poteaux.push([...O, t.hauteur()]);
    return [B, [1, 0]];
  }
  // demi-tour
  function virageU(t, w, d, e, m) {
    const zp = -d / 2 + e, A = [-w / 2, zp], O1 = [-w / 2, -d / 2], O2 = [w / 2, -d / 2], B = [w / 2, zp], I1 = [-w / 2 + e, zp], I2 = [w / 2 - e, zp];
    if (m === 1) t.marche([A, O1, O2, B], [A, I1], [0, (zp - d / 2) / 2]);
    else t.eventail([0, zp], [A, O1, O2, B], m, [I1, I2]);
    if (m === 1) {
      t.p.cotes.gauche.push([O1[0] + 0.03, O1[1] + 0.03, t.hauteur()], [O2[0] - 0.03, O2[1] + 0.03, t.hauteur()]);
      t.p.cotes.droite.push([I1[0] - 0.03, zp - 0.03, t.hauteur()], [I2[0] + 0.03, zp - 0.03, t.hauteur()]);
    }
    t.p.poteaux.push([...O1, t.hauteur()], [...O2, t.hauteur()]);
    return [B, [0, 1]];
  }
  // escalier qui tourne à gauche : le même, vu dans un miroir
  function retourner(p) {
    const x = (c) => [-c[0], ...c.slice(1)];
    return Object.assign(p, {
      marches: p.marches.map((m) => ({ ...m, poly: m.poly.map(x), nez: m.nez.map(x), milieu: x(m.milieu) })),
      volees: p.volees.map((v) => ({ ...v, a: (s, t) => x(v.a(s, t)) })),
      cotes: { gauche: p.cotes.droite.map(x), droite: p.cotes.gauche.map(x) },
      poteaux: p.poteaux.map(x),
    });
  }

  // ---------------------------------------------------------------- 3D
  function plateau(g, poly, y, ep, m) {
    const mesh = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(poly.map(([x, z]) => new T.Vector2(x, -z))), { depth: ep, bevelEnabled: false }), m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y - ep;
    g.add(mesh);
  }
  // planche verticale posée le long du segment [a, b], décalée vers c
  function planche(g, a, b, c, y, haut, retrait, m) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 0.001, s = Math.sign((c[0] - a[0]) * -dz / l + (c[1] - a[1]) * dx / l) || 1;
    const p = box(g, Math.max(l - retrait, 0.004), haut, 0.018, (a[0] + b[0]) / 2 - (dz / l) * 0.009 * s, y, (a[1] + b[1]) / 2 + (dx / l) * 0.009 * s, m);
    p.rotation.y = Math.atan2(-dz, dx);
  }
  // l'escalier en 3D : marches et contremarches, limons, poteaux des paliers, fût du colimaçon, puis les rampes
  function dessiner(g, o, q) {
    const p = plan(q, o), mont = o.h / p.n, ajoure = q.ajoure, ep = ajoure ? 0.045 : 0.04, m1 = mat(o.c1, 0.6), m2 = mat(o.c2, 0.6);
    for (const m of p.marches) {
      plateau(g, m.poly, m.y, Math.min(ep, mont * 0.6), m1);
      if (!ajoure) planche(g, m.nez[0], m.nez[1], m.milieu, m.y - mont, Math.max(mont - ep, 0.004), m.volee ? 0.08 : 0.02, m2);
    }
    // limons sous les volées droites, poteaux sous les paliers, fût au centre d'un colimaçon
    const lp = ajoure ? 0.05 : 0.04, hp = Math.min(ajoure ? 0.28 : 0.24, o.h);
    for (const v of p.volees) for (const t of [lp / 2, v.e - lp / 2]) {
      const a = v.a(0, t), b = v.a(1, t);
      limon(g, a, [b[0] - a[0], b[1] - a[1]], v.l, v.y0, v.y1, lp, hp, m2);
    }
    for (const [x, z, y] of p.poteaux) box(g, 0.08, y, 0.08, x + (x < 0 ? 0.04 : -0.04), 0, z + 0.04, m2);
    if (p.centre) cyl(g, p.centre[2], p.centre[2], o.h + (q.garde ? RAMPE : 0), 0, 0, 0, m2, 16);
    rampes(g, o, q, p, m1, m2);
  }

  // les rampes des côtés demandés : une main courante portée par des barreaux
  function rampes(g, o, q, p, m1, m2) {
    // colimaçon : une seule rampe, côté extérieur
    const cotes = q.forme === 'colimacon' ? (q.garde ? ['gauche', 'droite'].filter((k) => p.cotes[k].length) : []) : { non: [], gauche: ['gauche'], droite: ['droite'], deux: ['gauche', 'droite'] }[q.rampe];
    for (const k of cotes) {
      const pts = p.cotes[k].map(([x, z, y]) => [x, y + RAMPE, z]);
      for (let i = 1; i < pts.length; i++) tube(g, pts[i - 1], pts[i], 0.022, m1);
      // un barreau tous les 30 cm environ
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.3));
        for (let j = i === 1 ? 0 : 1; j <= n; j++) {
          const t = j / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t;
          cyl(g, 0.012, 0.012, RAMPE, x, y - RAMPE, z, m2, 8);
        }
      }
    }
  }

  // ---------------------------------------------------------------- réglages
  /**
   * Escalier réglable.
   * @param {Object} reg départ du modèle (forme, ajoure…)
   * @param {?function(Object, Object)} ancien dessin d'origine, gardé tant qu'aucun réglage n'est touché
   */
  function escalier(reg, ancien) {
    const choix = listeDeChoix(reg), colimacon = (q) => q.forme === 'colimacon';
    // une nouvelle forme reprend une emprise qui lui va
    const effet = (f, v, avant) => {
      if (v === avant) return;
      const q = C.opt(f), n = nombre(q, f), virage = tournant(q) ? (q.tournant === 'marches' ? VIRAGE[q.forme] : 1) : 0, cote = LARGEUR + Math.ceil((n - virage) / 2) * GIRON;
      const taille = { droit: [LARGEUR, Math.max(2, n * GIRON)], L: [cote, cote], U: [2 * LARGEUR + JOUR, cote], colimacon: [1.6, 1.6] }[v];
      [f.w, f.d] = taille.map(U.r3);
    };
    const params = [
      choix('forme', 'Forme', FORMES, 'droit', { effet }),
      choix('sens', 'Tourne', SENS, 'droite', { si: (q) => q.forme !== 'droit' }),
      choix('tournant', 'Dans le virage', TOURNANTS, 'palier', { si: tournant }),
      choix('rotation', 'Rotation', ROTATIONS, 360, { si: colimacon }),
      ...nombreAuto('marches', 'Marches', MAX, (q, f) => nombre(q, f)),
      { label: 'Marches avant le virage', unit: ' ', min: 1, max: MAX, si: tournant, get: (q, f) => plan(q, f).avant, set: (q, v) => ({ avant: Math.round(v) }) }, { k: 'avant', cache: true, def: 0 },
      ...longueurAuto('larg', 'Largeur des marches', 20, 150, (q, f) => Math.round(largeur(q, f) * 100), tournant),
      { k: 'ajoure', label: 'Sans contremarches', type: 'check', def: !!reg.ajoure },
      choix('rampe', 'Rampe (en montant)', RAMPES, 'non', { si: (q) => !colimacon(q) }),
      { k: 'garde', label: 'Rampe', type: 'check', def: true, si: colimacon },
    ];
    const r = reglable(params, ancien, dessiner);
    return Object.assign(r, {
      sym: 'escalier', plan: (q, f) => plan(q, f), ouverture: (q, f) => ouverture(q, f, plan(q, f)), poserTremie,
      // marches sous lesquelles il reste moins de `haut` : le sol n'y est pas libre
      bas: (f, haut) => {
        const p = plan(C.opt(f), f);
        return p.marches.filter((m) => (f.elev || 0) + m.y - f.h / p.n < haut).map((m) => local(m.poly));
      },
      // dans le creux d'un L, le jour d'un U ou les coins d'un colimaçon, il n'y a rien : un clic passe au travers
      creux: (f, x, y, d) => {
        const q = C.opt(f, d);
        return !r.intact(q) && !plan(q, f).marches.some((m) => U.inPoly({ x, y }, m.poly.map(([a, b]) => ({ x: a, y: b }))));
      },
    });
  }

  // ---------------------------------------------------------------- trémie et garde-corps
  const FORMES_TREMIE = [['rect', 'Rectangle'], ['L', 'En L'], ['rond', 'Ronde']];
  const local = (pts) => pts.map(([x, y]) => ({ x, y }));
  /** Bord du trou, dans le repère du meuble. */
  function contourTremie(q, f) {
    const w = f.w / 2, d = f.d / 2;
    if (q.forme === 'rond') return Array.from({ length: 32 }, (_, i) => [Math.sin((i * Math.PI) / 16) * Math.min(w, d), Math.cos((i * Math.PI) / 16) * Math.min(w, d)]);
    if (q.forme !== 'L') return [[-w, -d], [w, -d], [w, d], [-w, d]];
    const e = Math.min(q.larg, f.w, f.d), s = q.sens === 'gauche' ? -1 : 1;
    return [[-w, d], [-w, -d], [w, -d], [w, -d + e], [-w + e, -d + e], [-w + e, d]].map(([x, z]) => [s * x, z]);
  }
  // point du meuble → point du plan
  const versPlan = (f) => ([x, z]) => {
    const r = U.rad(f.rot || 0), c = Math.cos(r), s = Math.sin(r);
    return { x: f.x + x * c - z * s, y: f.y + x * s + z * c };
  };
  /** Trémie (trou au sol) : rectangle, en L ou ronde. Une trémie sans réglage reste un rectangle. */
  function tremie() {
    const choix = listeDeChoix({}), enL = (q) => q.forme === 'L';
    return {
      sym: 'tremieForme',
      params: [choix('forme', 'Forme', FORMES_TREMIE, 'rect'), choix('sens', 'Tourne', SENS, 'droite', { si: enL }), { k: 'larg', label: 'Largeur du retour', min: 20, max: 300, def: LARGEUR, si: enL }],
      contour: (f) => contourTremie(C.opt(f), f),
      contourPlan: (f) => contourTremie(C.opt(f), f).map(versPlan(f)),
      creux: (f, x, y) => !U.inPoly({ x, y }, local(contourTremie(C.opt(f), f))),
    };
  }

  /**
   * Trou à faire à l'étage au-dessus d'un escalier, et garde-corps à poser autour, sauf du côté où l'on arrive.
   * @returns {{opt: Object, gardes: number[][][], poses: Object[]}} réglages de la trémie ; bords à fermer [[x, z], [x, z]] dans le repère du meuble ;
   *   garde-corps prêts à poser sur le plan (x, y, rot, w)
   */
  function ouverture(q, f, p) {
    const opt = q.forme === 'L' ? { forme: 'L', sens: q.sens, larg: U.r3(largeur(q, f)) } : { forme: q.forme === 'colimacon' ? 'rond' : 'rect' };
    const bord = contourTremie(opt, f), fin = p.marches[p.marches.length - 1], pres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;
    // on sort par l'arrière de la dernière marche : son bord d'une volée droite, son arc sur un colimaçon
    const coupes = fin.volee ? [fin.poly[2], fin.poly[3]] : [];
    const croix = (a, b) => a[0] * b[1] - a[1] * b[0], A = fin.poly[1], B = fin.poly[fin.poly.length - 1];
    const sortie = q.forme === 'colimacon'
      ? (m) => Math.sign(croix(A, m)) === Math.sign(croix(A, B)) && Math.sign(croix(m, B)) === Math.sign(croix(A, B))
      : (m) => fin.volee && Math.abs(Math.hypot(m[0] - coupes[0][0], m[1] - coupes[0][1]) + Math.hypot(m[0] - coupes[1][0], m[1] - coupes[1][1]) - Math.hypot(coupes[1][0] - coupes[0][0], coupes[1][1] - coupes[0][1])) < 1e-6;
    const gardes = [];
    bord.forEach((a, i) => {
      const b = bord[(i + 1) % bord.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const ts = [0, 1];
      for (const c of coupes) {
        const t = ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / (l * l || 1);
        if (t > 0 && t < 1 && pres(at(t), c)) ts.push(t);
      }
      ts.sort((x, y) => x - y);
      for (let j = 1; j < ts.length; j++) {
        const pa = at(ts[j - 1]), pb = at(ts[j]);
        if ((ts[j] - ts[j - 1]) * l > 0.05 && !sortie(at((ts[j - 1] + ts[j]) / 2))) gardes.push([pa, pb]);
      }
    });
    return { opt, gardes, poses: gardeCorps(f, gardes, bord) };
  }
  /**
   * Garde-corps à poser autour d'une trémie, prêts pour le plan : posés sur le bord, côté plancher.
   * @param {Object} f l'escalier ; @param {number[][][]} gardes bords à fermer, dans son repère
   * @param {number[][]} bord contour du trou, dans son repère
   */
  function gardeCorps(f, gardes, bord) {
    const plan = versPlan(f), ep = C.get('railing').d;
    return gardes.map(([a, b]) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      if (U.inPoly({ x: m[0] + n[0] * 0.01, y: m[1] + n[1] * 0.01 }, local(bord))) n = [-n[0], -n[1]];
      const c = plan([m[0] + (n[0] * ep) / 2, m[1] + (n[1] * ep) / 2]), pa = plan(a), pb = plan(b);
      return { x: U.r3(c.x), y: U.r3(c.y), rot: U.r3(U.deg(Math.atan2(pb.y - pa.y, pb.x - pa.x))), w: U.r3(l) };
    });
  }

  /**
   * Pose la trémie d'un escalier et ses garde-corps sur le niveau du dessus. Les reposer remplace ceux de cet escalier,
   * et une ancienne trémie posée juste au-dessus.
   * @param {Object} f l'escalier ; @param {Object} niveau le niveau du dessus
   * @returns {{remplace: boolean, gardes: number}}
   */
  function poserTremie(f, niveau) {
    const o = C.get(f.type).ouverture(C.opt(f), f), rampe = C.get('railing'), meuble = niveau.furniture;
    const vieux = (x) => x.escalier === f.id || (x.type === 'tremie' && !x.escalier && x.x === f.x && x.y === f.y && (x.rot || 0) === (f.rot || 0));
    const avant = meuble.length;
    for (let i = meuble.length - 1; i >= 0; i--) if (vieux(meuble[i])) meuble.splice(i, 1);
    meuble.push({ id: U.uid(), type: 'tremie', x: f.x, y: f.y, rot: f.rot, w: f.w, d: f.d, h: 0.01, elev: 0, color: '#888888', opt: o.opt, escalier: f.id });
    for (const g of o.poses) meuble.push(Object.assign({ id: U.uid(), type: 'railing', d: rampe.d, h: rampe.h, elev: 0, color: rampe.c1, escalier: f.id }, g));
    return { remplace: meuble.length - o.poses.length - 1 < avant, gardes: o.poses.length };
  }

  // ---------------------------------------------------------------- plan
  SYM.tremieForme = (ctx, f, px, d) => {
    const q = C.opt(f, d);
    if (q.forme === 'rect') return SYM.tremie(ctx, f, px, d);
    ctx.save();
    ctx.setLineDash([6 * px, 4 * px]);
    ctx.beginPath();
    contourTremie(q, f).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  };
  SYM.escalier = (ctx, f, px, d) => {
    const q = C.opt(f, d);
    if (d.intact(q)) return SYM.stairs(ctx, f, px, d);
    const p = plan(q, f);
    for (const m of p.marches) contour(ctx, m.poly);
    if (p.centre) {
      ctx.beginPath();
      ctx.arc(0, 0, p.centre[2], 0, Math.PI * 2);
      ctx.stroke();
    }
    // ligne de foulée : un rond au départ, une flèche vers le haut de l'escalier
    const pts = p.marches.map((m) => m.milieu), [x1, y1] = pts[pts.length - 1], [x0, y0] = pts[pts.length - 2];
    for (let i = 1; i < pts.length; i++) ln(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    const l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, a = Math.min(0.12, f.w * 0.3, f.d * 0.3);
    ctx.beginPath();
    ctx.arc(pts[0][0], pts[0][1], a * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1 - ux * a * 1.4 - uy * a, y1 - uy * a * 1.4 + ux * a);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x1 - ux * a * 1.4 + uy * a, y1 - uy * a * 1.4 - ux * a);
    ctx.stroke();
  };

  Object.assign(C.atelier, { escalier, tremie });
})();
