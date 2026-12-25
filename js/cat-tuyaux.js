/* Tuyaux, gaines et conduits de la rubrique Plomberie : un tracé dans la boîte du meuble, dont le diamètre et les coudes se règlent.
   d.tuyau (la clé d'affichage, 'eau') les marque : ils se masquent avec la plomberie, traversent murs et meubles sans alerte et se comptent en mètres. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { def, SYM, mat, box, ball, tube, listeDeChoix, reglable, changerProfondeur } = C.atelier;

  const TRACES = [['droit', 'Droit, à l’horizontale'], ['montant', 'Droit, à la verticale'], ['equerre', 'Coudé contre le mur'], ['angle', 'Coudé dans l’angle de deux murs']];
  const SENS = [['droite', 'À droite'], ['gauche', 'À gauche']], VERS = [['haut', 'Vers le haut'], ['bas', 'Vers le bas']];
  const DIAMETRES = [10, 12, 14, 16, 18, 20, 22, 25, 32, 40, 50, 63, 80, 100, 125, 150, 160, 200].map((v) => [v, v + ' mm']);

  /**
   * Axe du tuyau dans le repère du meuble : points [x, y, z], le dos contre le mur (z négatif).
   * @param {Object} q réglages @param {{w: number, d: number, h: number}} f @returns {{points: number[][], r: number}} r : rayon
   */
  function axe(q, f) {
    const r = Math.min(q.diam / 1000, f.w, f.d, f.h) / 2, x = f.w / 2, z = f.d / 2, s = q.sens === 'gauche' ? -1 : 1;
    if (q.trace === 'montant') return { points: [[0, 0, 0], [0, f.h, 0]], r };
    if (q.trace === 'equerre') {
      const [a, b] = q.vers === 'bas' ? [f.h - r, 0] : [r, f.h];
      return { points: [[-s * x, a, 0], [s * (x - r), a, 0], [s * (x - r), b, 0]], r };
    }
    if (q.trace === 'angle') return { points: [[-s * x, f.h / 2, r - z], [s * (x - r), f.h / 2, r - z], [s * (x - r), f.h / 2, z]], r };
    return { points: [[-x, f.h / 2, 0], [x, f.h / 2, 0]], r };
  }
  const longueur = ({ points }) => points.slice(1).reduce((s, p, i) => s + Math.hypot(...p.map((v, k) => v - points[i][k])), 0);
  const entre = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

  // ---------------------------------------------------------------- 3D
  const REPETE = 150; // anneaux ou colliers dessinés au plus sur un côté
  // fn(t0, t1) pour chaque anneau de largeur l, tous les pas mètres
  function anneaux(long, pas, l, fn) {
    const n = Math.min(REPETE, Math.floor(long / pas));
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) / n, e = l / long / 2;
      fn(c - e, c + e);
    }
  }
  const ASPECTS = {
    // tube lisse, manchons au coude et colliers tous les mètres
    lisse(g, points, r, m) {
      points.slice(1).forEach((b, i) => {
        const a = points[i], long = Math.max(Math.hypot(...b.map((v, k) => v - a[k])), 0.001), manchon = Math.min(0.5, (r * 3) / long);
        tube(g, a, b, r, m);
        if (i) tube(g, a, entre(a, b, manchon), r * 1.15, m);
        if (i < points.length - 2) tube(g, entre(a, b, 1 - manchon), b, r * 1.15, m);
        anneaux(long, 0.9, 0.015, (t0, t1) => tube(g, entre(a, b, t0), entre(a, b, t1), r * 1.1 + 0.001, mat('#8d9196', 0.4, 0.7)));
      });
      for (const p of points.slice(1, -1)) ball(g, r * 1.15, ...p, m).geometry = new T.SphereGeometry(r * 1.15, 20, 14);
    },
    // gaine annelée
    gaine(g, points, r, m) {
      points.slice(1).forEach((b, i) => {
        const a = points[i], long = Math.max(Math.hypot(...b.map((v, k) => v - a[k])), 0.001);
        tube(g, a, b, r * 0.93, m);
        anneaux(long, 0.03, 0.013, (t0, t1) => tube(g, entre(a, b, t0), entre(a, b, t1), r, m));
      });
      for (const p of points.slice(1, -1)) ball(g, r, ...p, m).geometry = new T.SphereGeometry(r * 0.97, 20, 14);
    },
    // profil carré
    carre(g, points, r, m) {
      points.slice(1).forEach((b, i) => {
        const a = points[i], fin = points.length - 2, bas = b.map((v, k) => Math.min(v, a[k])), haut = b.map((v, k) => Math.max(v, a[k]));
        // le côté qui touche le coude avance d'un rayon pour fermer l'angle
        const k = [0, 1, 2].reduce((x, y) => (haut[y] - bas[y] > haut[x] - bas[x] ? y : x), 0), monte = b[k] > a[k];
        [0, 1, 2].filter((x) => x !== k).forEach((x) => ((bas[x] -= r), (haut[x] += r)));
        if (i < fin) monte ? (haut[k] += r) : (bas[k] -= r);
        box(g, haut[0] - bas[0], haut[1] - bas[1], haut[2] - bas[2], (haut[0] + bas[0]) / 2, bas[1], (haut[2] + bas[2]) / 2, m);
      });
    },
  };

  // ---------------------------------------------------------------- plan : un trait de la couleur du tuyau, un rond là où il monte ou descend
  SYM.tuyau = function (ctx, f, px, d) {
    const { points, r } = axe(C.opt(f, d), f), couleur = f.color || d.c1, large = Math.max(2 * r, 2.5 * px);
    const trait = (l, c) => {
      ctx.lineWidth = l;
      ctx.strokeStyle = c;
      ctx.beginPath();
      points.forEach(([x, , z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
      ctx.stroke();
    };
    ctx.lineJoin = 'round';
    trait(large + 1.5 * px, U.mix(couleur, '#20242a', 0.55));
    trait(large, couleur);
    const [a, b] = points.slice(-2);
    if (a[1] === b[1]) return;
    ctx.beginPath();
    ctx.arc(b[0], b[2], Math.max(r, 4 * px), 0, Math.PI * 2);
    ctx.fillStyle = couleur;
    ctx.fill();
    ctx.lineWidth = 1.2 * px;
    ctx.strokeStyle = U.mix(couleur, '#20242a', 0.55);
    ctx.stroke();
  };

  // ---------------------------------------------------------------- réglages
  // tailles de la boîte pour un tracé : l'épaisseur suit le diamètre, le reste garde la longueur déjà choisie
  function ajuster(f, trace, avant, diam) {
    const e = diam / 1000, long = avant === 'montant' ? f.h : f.w, autre = trace === avant ? null : 0.6;
    const [w, d, h] = {
      droit: [long, e, e], montant: [e, e, long], equerre: [long, e, autre || f.h], angle: [long, autre || f.d, e],
    }[trace];
    f.w = U.r3(w);
    f.h = U.r3(h);
    changerProfondeur(f, d);
  }
  function tuyau(id, nom, c1, diam, aspect, plus) {
    const reg = Object.assign({ trace: 'droit' }, plus && plus.reg), long = (plus && plus.long) || 1, e = diam / 1000, debout = reg.trace === 'montant';
    const choix = listeDeChoix(reg), coude = (q) => q.trace === 'equerre' || q.trace === 'angle', [rugueux, metal] = (plus && plus.matiere) || [0.5, 0];
    const params = [
      choix('trace', 'Tracé', TRACES, 'droit', { effet: (f, v, avant) => ajuster(f, v, avant, C.opt(f).diam) }),
      choix('sens', 'Côté du coude', SENS, 'droite', { si: coude }),
      choix('vers', 'Après le coude', VERS, 'haut', { si: (q) => q.trace === 'equerre' }),
      choix('diam', aspect === 'carre' ? 'Côté' : 'Diamètre', DIAMETRES, diam, { effet: (f, v) => ajuster(f, C.opt(f).trace, C.opt(f).trace, +v) }),
    ];
    def(id, nom, 'eau', debout ? e : long, e, debout ? long : e, Object.assign(reglable(params, null, (g, o, q) => {
      const { points, r } = axe(q, o);
      ASPECTS[aspect](g, points, r, mat(o.c1, rugueux, metal));
    }), {
      c1, labels: ['Couleur'], sym: 'tuyau', tuyau: 'eau', wall: true, elev: (plus && plus.elev) || 0, longueur: (f) => longueur(axe(C.opt(f), f)),
      // un bout d'équerre se reconnaît mieux qu'un mètre de tube vu de loin
      vignette: { w: e * 7, d: e, h: e * 7, opt: { trace: 'equerre' } },
    }));
  }

  tuyau('tuyau_froid', 'Tuyau d’eau froide', '#1f6fd1', 16, 'lisse', { elev: 0.1 });
  tuyau('tuyau_chaud', 'Tuyau d’eau chaude', '#d13a2f', 16, 'lisse', { elev: 0.15 });
  tuyau('tuyau_cuivre', 'Tuyau de cuivre', '#b8734a', 14, 'lisse', { elev: 0.2, matiere: [0.3, 0.8] });
  tuyau('tuyau_evac', 'Tuyau d’évacuation PVC', '#b9bcbe', 40, 'lisse', { elev: 0.1 });
  tuyau('tuyau_chute', 'Descente d’évacuation PVC', '#b9bcbe', 100, 'lisse', { reg: { trace: 'montant' }, long: 2.5 });
  tuyau('tuyau_gaz', 'Tuyau de gaz', '#d9a400', 18, 'lisse', { elev: 0.25 });
  tuyau('tuyau_vmc', 'Gaine de ventilation (VMC)', '#c3c7cc', 125, 'gaine', { elev: 2.3, matiere: [0.35, 0.7] });
  tuyau('tuyau_gouttiere', 'Descente de gouttière', '#8b9298', 80, 'lisse', { reg: { trace: 'montant' }, long: 2.5, matiere: [0.5, 0.4] });
  tuyau('tuyau_poele', 'Conduit de poêle', '#2a2b2e', 150, 'lisse', { reg: { trace: 'montant' }, long: 1.5, elev: 1 });
  tuyau('tuyau_goulotte', 'Goulotte (cache-tuyaux)', '#f1f0ec', 40, 'carre', { elev: 0.05 });
})();
