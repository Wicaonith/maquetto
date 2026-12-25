/* Différences entre deux plans : meubles, murs et ouvertures ajoutés, retirés, déplacés ou changés. L'affichage est dans ui-comparer.js */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog;
  const Cp = (S3D.Comparaison = {});
  const PRES = 0.02; // en mètres : en dessous, c'est la même place

  const pareil = (a, b) => JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b);
  const cm = (v) => String(U.cm(v)).replace('.', ',');
  const longueur = (d) => (d < 1 ? Math.max(1, Math.round(d * 100)) + ' cm' : U.fmtM(d));
  /**
   * Rapproche deux listes, règle après règle. Une règle donne l'écart entre deux objets, ou null s'ils ne vont pas ensemble ; les plus proches d'abord.
   * @returns {{paires: Object[][], seulsA: Object[], seulsB: Object[]}}
   */
  function apparier(a, b, regles) {
    const paires = [], resteA = new Set(a), resteB = new Set(b);
    for (const ecart of regles) {
      const essais = [];
      for (const x of resteA) for (const y of resteB) {
        const e = ecart(x, y);
        if (e != null) essais.push([e, x, y]);
      }
      for (const [, x, y] of essais.sort((p, q) => p[0] - q[0])) if (resteA.has(x) && resteB.has(y)) {
        paires.push([x, y]);
        resteA.delete(x);
        resteB.delete(y);
      }
    }
    return { paires, seulsA: [...resteA], seulsB: [...resteB] };
  }
  // même identifiant : un plan dupliqué garde ceux de l'original
  const memeId = (x, y) => (x.id === y.id && x.type === y.type ? 0 : null);
  const siPres = (d, max) => (d <= max ? d : null);

  // ------------------------------------------------------------------ ce qui se compare
  // chaque famille : ses objets dans un niveau, leur nom, leur milieu, comment les rapprocher, et ce qui a bougé ou changé
  const tourne = (a, b) => U.angDiff(U.rad(a.rot || 0), U.rad(b.rot || 0)) > 0.01;
  // à peu près la même taille : loin l'un de l'autre, deux blocs de tailles différentes sont deux objets
  const memeTaille = (a, b) => ['w', 'd', 'h'].every((k) => Math.abs(a[k] - b[k]) <= 0.2 * Math.max(a[k], b[k]) + 0.01);
  const MEUBLES = {
    quoi: 'meuble',
    lire: (lv) => lv.furniture.map((f) => Object.assign({}, f)),
    nom: (f) => f.name || (C.get(f.type) || { name: 'Meuble' }).name,
    regles: [memeId, (a, b) => (a.type === b.type && !tourne(a, b) ? siPres(U.dist(a, b), PRES) : null), (a, b) => (a.type === b.type && (U.dist(a, b) < 1 || memeTaille(a, b)) ? U.dist(a, b) : null)],
    bouge(a, b) {
      const d = U.dist(a, b), h = (b.elev || 0) - (a.elev || 0);
      return [d > 0.005 && longueur(d), Math.abs(h) > 0.005 && longueur(Math.abs(h)) + (h > 0 ? ' plus haut' : ' plus bas'), tourne(a, b) && 'tourné'];
    },
    change(a, b) {
      const taille = (f) => [f.w, f.d, f.h].map(cm).join(' × ');
      return [
        taille(a) !== taille(b) && taille(a) + ' → ' + taille(b) + ' cm', (!pareil(a.color, b.color) || !pareil(a.color2, b.color2)) && 'couleur',
        (!pareil(a.opt, b.opt) || !pareil(a.cells, b.cells)) && 'réglages',
      ];
    },
  };
  const bouts = (a, b) => Math.min(Math.max(U.dist(a.a, b.a), U.dist(a.b, b.b)), Math.max(U.dist(a.a, b.b), U.dist(a.b, b.a)));
  // Une cloison coupe en deux le mur sur lequel elle bute : on recolle les morceaux semblables, sinon ce mur aurait l'air changé.
  const FACES = ['color', ...M.HABILLAGE];
  function recoller(walls) {
    const l = walls.map((w) => Object.assign({}, w)), semblables = (x, y) => ['t', 'h', ...FACES.flatMap((k) => [k + 'L', k + 'R'])].every((k) => pareil(x[k], y[k]));
    const retourne = (w) => Object.assign({}, w, { a: w.b, b: w.a }, ...FACES.map((k) => ({ [k + 'L']: w[k + 'R'], [k + 'R']: w[k + 'L'] })));
    // les deux murs mis bout à bout, dans un sens ou dans l'autre ; faux s'ils ne se suivent pas
    const suite = (x, y) => U.key(x.b) === U.key(y.a) && U.dot(M.wallDir(x), M.wallDir(y)) > 0.9999 && semblables(x, y) && Object.assign({}, x, { b: y.b });
    const joindre = (x, y) => suite(x, y) || suite(x, retourne(y)) || suite(retourne(x), y) || suite(retourne(x), retourne(y));
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const w = joindre(l[i], l[j]);
      if (!w) continue;
      l[i] = w;
      l.splice(j, 1);
      j = i; // le mur allongé en touche peut-être un autre
    }
    return l;
  }
  const MURS = {
    quoi: 'mur',
    lire: (lv) => recoller(lv.walls),
    nom: () => 'Mur',
    regles: [(a, b) => siPres(bouts(a, b), PRES), memeId, (a, b) => siPres(bouts(a, b), 0.5)],
    bouge: (a, b) => [bouts(a, b) > 0.005 && longueur(bouts(a, b))],
    change(a, b) {
      const peint = (w) => [w.colorL, w.colorR].sort().concat(M.HABILLAGE.flatMap((k) => [w[k + 'L'], w[k + 'R']]).filter(Boolean));
      return [cm(a.t) !== cm(b.t) && 'épaisseur ' + cm(a.t) + ' → ' + cm(b.t) + ' cm', cm(a.h) !== cm(b.h) && 'hauteur ' + cm(a.h) + ' → ' + cm(b.h) + ' cm', !pareil(peint(a), peint(b)) && 'peinture'];
    },
  };
  const OUVERTURES = {
    quoi: 'ouverture',
    // sa place dans le plan, pas sur son mur : un mur coupé en deux ne la déplace pas
    lire: (lv) => lv.openings.map((o) => {
      const w = lv.walls.find((x) => x.id === o.wall);
      return Object.assign({ type: o.kind, dir: M.wallDir(w), t: w.t }, o, U.add(w.a, U.mul(M.wallDir(w), o.pos)));
    }),
    nom: (o) => M.OPENINGS[o.kind].name,
    regles: [memeId, (a, b) => (a.kind === b.kind ? siPres(U.dist(a, b), PRES) : null), (a, b) => (a.kind === b.kind ? siPres(U.dist(a, b), 1) : null)],
    bouge: (a, b) => [U.dist(a, b) > 0.005 && longueur(U.dist(a, b))],
    change(a, b) {
      const taille = (o) => cm(o.w) + ' × ' + cm(o.h), sens = (o) => [o.hinge || 'a', o.swing || 1];
      return [taille(a) !== taille(b) && taille(a) + ' → ' + taille(b) + ' cm', cm(a.sill || 0) !== cm(b.sill || 0) && 'allège ' + cm(a.sill || 0) + ' → ' + cm(b.sill || 0) + ' cm', a.kind === 'door' && !pareil(sens(a), sens(b)) && 'sens d’ouverture'];
    },
  };

  const VIDE = { furniture: [], walls: [], openings: [] };
  /**
   * Place d'un objet : milieu, angle en radians, longueur, épaisseur, et de quelle hauteur à quelle hauteur.
   * @param {string} quoi 'meuble', 'mur' ou 'ouverture' @param {Object} o e.a ou e.b d'un écart
   */
  Cp.place = function (quoi, o) {
    if (quoi === 'meuble') return { x: o.x, y: o.y, angle: U.rad(o.rot || 0), l: o.w, p: o.d, y0: o.elev || 0, y1: (o.elev || 0) + o.h };
    const dir = o.dir || M.wallDir(o), angle = Math.atan2(dir.y, dir.x);
    if (quoi === 'mur') return Object.assign(U.mid(o.a, o.b), { angle, l: M.wallLen(o), p: o.t, y0: 0, y1: o.h });
    return { x: o.x, y: o.y, angle, l: o.w, p: o.t, y0: o.sill || 0, y1: (o.sill || 0) + o.h };
  };
  /**
   * @param {Object} avant @param {Object} apres plans lus par M.lirePlan
   * @returns {{nom: string, ecarts: {genre: string, quoi: string, nom: string, detail: string, a: ?Object, b: ?Object}[]}[]}
   *   un par niveau, dans l'ordre ; genre : 'ajoute', 'retire', 'deplace' ou 'change' ; a : dans le premier plan, b : dans le second,
   *   null s'il n'y est pas à ce niveau
   */
  Cp.comparer = function (avant, apres) {
    const n = Math.max(avant.state.levels.length, apres.state.levels.length);
    const niveaux = Array.from({ length: n }, (_, i) => {
      const A = avant.state.levels[i], B = apres.state.levels[i], ecarts = [];
      for (const F of [MURS, OUVERTURES, MEUBLES]) {
        const { paires, seulsA, seulsB } = apparier(F.lire(A || VIDE), F.lire(B || VIDE), F.regles);
        const noter = (genre, a, b, detail) => ecarts.push({ genre, quoi: F.quoi, nom: b ? M.avecPlan(apres, () => F.nom(b)) : M.avecPlan(avant, () => F.nom(a)), detail: detail || '', a, b });
        for (const a of seulsA) noter('retire', a, null);
        for (const b of seulsB) noter('ajoute', null, b);
        for (const [a, b] of paires) {
          const bouge = F.bouge(a, b).filter(Boolean), change = F.change(a, b).filter(Boolean);
          if (bouge.length + change.length) noter(change.length ? 'change' : 'deplace', a, b, bouge.concat(change).join(', '));
        }
      }
      return { nom: (B || A).name, ecarts };
    });
    changerDEtage(niveaux);
    return niveaux;
  };
  // un meuble retiré d'un niveau et ajouté à un autre a changé d'étage
  function changerDEtage(niveaux) {
    const de = (genre) => niveaux.flatMap((n) => n.ecarts.filter((e) => e.quoi === 'meuble' && e.genre === genre).map((e) => ({ n, e })));
    const { paires } = apparier(de('retire'), de('ajoute'), [(x, y) => (x.n !== y.n && x.e.a.type === y.e.b.type && memeTaille(x.e.a, y.e.b) ? 0 : null)]);
    for (const [x, y] of paires) {
      Object.assign(x.e, { genre: 'deplace', detail: 'vers «\u00a0' + y.n.nom + '\u00a0»' });
      Object.assign(y.e, { genre: 'deplace', detail: 'depuis «\u00a0' + x.n.nom + '\u00a0»' });
    }
  }
})();
