/* Éditeur 2D : aimantation du curseur et recherche de l'objet qu'il touche */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, E = S3D.Editor, { view, keys, toS, visible } = E.base;

  // bouts de murs du niveau du dessous, pour poser un mur à l'aplomb
  function belowNodes() {
    const i = M.state.cur;
    if (i < 1) return [];
    const out = [];
    for (const w of M.state.levels[i - 1].walls) out.push(w.a, w.b);
    return out;
  }
  // le point le plus proche de p, à moins de tol
  function plusProche(p, points, tol) {
    let best = null, bd = tol;
    for (const q of points) {
      const d = U.dist(p, q);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    return best;
  }
  // les points avec lesquels p s'aligne : ax à la verticale, ay à l'horizontale
  function alignements(p, points, tol) {
    let ax = null, ay = null, dx = tol, dy = tol;
    for (const q of points) {
      const ex = Math.abs(p.x - q.x), ey = Math.abs(p.y - q.y);
      if (ex < dx) {
        dx = ex;
        ax = q;
      }
      if (ey < dy) {
        dy = ey;
        ay = q;
      }
    }
    return { ax, ay };
  }
  const surGrille = (p) => {
    const st = M.state.settings;
    return st.snap ? { x: U.snap(p.x, st.grid), y: U.snap(p.y, st.grid) } : { x: p.x, y: p.y };
  };

  // tient le trait droit : à moins de 8° de l'horizontale ou de la verticale du départ, pos s'y range. Rend la direction tenue, ou null.
  function redresser(pos, from) {
    const a = U.deg(Math.atan2(Math.abs(pos.y - from.y), Math.abs(pos.x - from.x)));
    if (a < 8) {
      pos.y = from.y;
      return { x: 1, y: 0 };
    }
    if (a > 82) {
      pos.x = from.x;
      return { x: 0, y: 1 };
    }
    return null;
  }
  // point du mur que touche le curseur : là où le trait tenu droit le coupe, sinon le point du mur le plus proche de pos ; null sans mur touché
  function surMur(p, pos, o, lock, tol) {
    for (const w of M.walls) {
      if (o.skipWalls && o.skipWalls.has(w)) continue;
      const pr = U.projSeg(p, w.a, w.b);
      if (!(pr.d < tol * 0.9 && pr.tRaw > 0 && pr.tRaw < 1)) continue;
      const hit = lock && U.lineInter(o.from, lock, w.a, U.sub(w.b, w.a));
      const q = hit && U.dist(hit, p) < tol * 3 ? hit : U.projSeg(pos, w.a, w.b).pt;
      return { x: q.x, y: q.y, wall: w };
    }
    return null;
  }
  /**
   * Aimante un bout de mur, dans l'ordre : bout d'un autre mur, étage du dessous, puis grille, alignements et murs.
   * @param {{x: number, y: number}} p point du plan, en mètres
   * @param {{from: Object=, skipPts: Set=, skipWalls: Set=}} [o] from : départ du mur, tenu droit s'il est presque droit ; skip : ce qu'on déplace
   * @returns {Object} x, y ; node, below ou wall selon ce qui attire ; guides : traits d'alignement à dessiner
   */
  function snapPoint(p, o) {
    o = o || {};
    const tol = 11 / view.scale, res = { x: p.x, y: p.y, node: false, wall: null, guides: [] };
    if (keys.alt) return res;
    const nodes = M.walls.flatMap((w) => [w.a, w.b]).filter((q) => !(o.skipPts && o.skipPts.has(q)));
    const noeud = plusProche(p, nodes, tol);
    if (noeud) return Object.assign(res, { x: noeud.x, y: noeud.y, node: true });
    const below = belowNodes(), dessous = below.find((q) => U.dist(p, q) < tol * 0.9);
    if (dessous) return Object.assign(res, { x: dessous.x, y: dessous.y, below: true });

    const pos = surGrille(p);
    let { ax, ay } = alignements(p, nodes.concat(below), tol * 0.7);
    if (ax) pos.x = ax.x;
    if (ay) pos.y = ay.y;
    const lock = o.from ? redresser(pos, o.from) : null;
    // un trait tenu droit ne suit plus l'alignement qu'il vient de quitter
    if (lock && lock.x) ay = null;
    if (lock && lock.y) ax = null;
    const mur = surMur(p, pos, o, lock, tol);
    if (mur) return Object.assign(res, mur);
    for (const guide of [ax, ay]) if (guide) res.guides.push([guide, { x: pos.x, y: pos.y }]);
    return Object.assign(res, pos);
  }
  // aimante un coin de pièce : coin intérieur existant, sinon grille puis faces des murs
  function snapRoomCorner(p) {
    const tol = 11 / view.scale, joints = M.derived.joints;
    if (keys.alt) return { x: p.x, y: p.y };
    const coin = plusProche(p, [...joints.values()].flatMap((j) => [j.aL, j.aR, j.bL, j.bR]), tol);
    if (coin) return { x: coin.x, y: coin.y };
    let { x, y } = surGrille(p);
    for (const w of M.walls) {
      const j = joints.get(w.id);
      if (!j) continue;
      for (const [a, b] of [[j.aL, j.bL], [j.aR, j.bR]]) {
        const pr = U.projSeg(p, a, b);
        if (pr.d < tol * 0.8 && pr.tRaw > 0 && pr.tRaw < 1) ({ x, y } = U.projSeg({ x, y }, a, b).pt);
      }
    }
    return { x, y };
  }

  // ------------------------------------------------------------------ objet sous le curseur
  // les meubles, du plus bas au plus haut
  const sortedFurniture = () => M.furniture.slice().sort((a, b) => a.elev + a.h - (b.elev + b.h));
  const leMeuble = (f) => ({ kind: 'furniture', id: f.id });
  // p dans le repère du meuble : x le long de sa largeur, y le long de sa profondeur
  const dansMeuble = (f, p) => U.rot(U.sub(p, f), -U.rad(f.rot));
  // prise, arrivée d'eau… : un petit symbole, qu'on attrape avant tout le reste
  function symboleSous(p) {
    const rayon = C.rayonPoint(1 / view.scale) * 1.3;
    for (const f of M.furniture.slice().reverse()) {
      const d = C.get(f.type);
      if (d && d.reseau && visible(d.reseau) && U.dist(p, centreSymbole(f)) <= rayon) return leMeuble(f);
    }
    return null;
  }
  // un tuyau enterré passe sous tout, mais se dessine par-dessus
  function enterreSous(p) {
    if (!visible('eau')) return null;
    for (const f of M.furniture) {
      const d = C.get(f.type), l = dansMeuble(f, p);
      if (d && d.enterre && !d.creux(f, l.x, l.y)) return leMeuble(f);
    }
    return null;
  }
  // l'ouverture sous le point p, à tol près ; null s'il n'y en a pas
  function ouvertureSous(p, tol) {
    for (const o of M.openings) {
      const w = M.wallById(o.wall), j = w && M.derived.joints.get(w.id);
      if (!j) continue;
      const v = U.sub(p, w.a), s = U.dot(v, j.d), t = U.dot(v, j.n);
      if (Math.abs(s - o.pos) <= o.w / 2 + tol && Math.abs(t) <= w.t / 2 + tol * 1.5) return { kind: 'opening', id: o.id };
    }
    return null;
  }
  // mur dont le contour contient p
  function murSous(p) {
    const w = M.walls.find((x) => {
      const j = M.derived.joints.get(x.id);
      return j && U.inPoly(p, j.poly);
    });
    return w ? { kind: 'wall', id: w.id } : null;
  }
  // vrai si p touche le meuble vu de dessus. Un sous-pente s'attrape par son bord, pour laisser cliquer ce qui est dessous.
  function touche(f, p, tol) {
    const fd = C.get(f.type) || {}, l = dansMeuble(f, p), dx = Math.abs(l.x), dy = Math.abs(l.y);
    if (fd.reseau || fd.enterre || (fd.tuyau && !visible(fd.tuyau))) return false;
    if (fd.edgeHit && dx < f.w / 2 - tol && dy < f.d / 2 - tol) return false;
    if (fd.creux && fd.creux(f, l.x, l.y, fd)) return false;
    return dx <= f.w / 2 + tol * 0.6 && dy <= f.d / 2 + tol * 0.6;
  }
  function pieceSous(p) {
    const r = M.roomAt(p);
    return r ? { kind: 'room', x: r.label.x, y: r.label.y } : null;
  }
  /**
   * Ce que touche un point du plan, du dessus vers le dessous : note, symbole, tuyau enterré, ouverture, mur, meuble le plus haut, puis pièce.
   * @returns {?Object} { kind, id }, { kind: 'room', x, y } pour une pièce, ou null
   */
  function hitTest(p) {
    const tol = 6 / view.scale;
    const meuble = () => {
      const f = sortedFurniture().reverse().find((x) => touche(x, p, tol));
      return f ? leMeuble(f) : null;
    };
    // un mur fin s'attrape aussi à côté de son trait, quand rien d'autre n'est là
    const murProche = () => {
      const w = M.walls.find((x) => U.projSeg(p, x.a, x.b).d <= x.t / 2 + tol);
      return w ? { kind: 'wall', id: w.id } : null;
    };
    return E.base.noteSous(toS(p)) || symboleSous(p) || enterreSous(p) || ouvertureSous(p, tol) || murSous(p) || meuble() || murProche() || pieceSous(p);
  }
  /** Milieu, dans le plan, du symbole d'une prise, d'une arrivée d'eau… */
  const centreSymbole = (f) => U.add(f, U.rot(C.centrePoint(f, 1 / view.scale), U.rad(f.rot || 0)));
  // poignées d'un meuble sélectionné, à l'écran : quatre coins pour sa taille, et un rond autour pour le tourner
  function furnHandles(f) {
    if ((C.get(f.type) || {}).reseau) return []; // trop petit pour des poignées
    const r = U.rad(f.rot), out = [];
    const loc = (lx, ly) => toS(U.add(f, U.rot({ x: lx, y: ly }, r)));
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push({ type: 'resize', sx, sy, p: loc((sx * f.w) / 2, (sy * f.d) / 2) });
    // le rond passe au large des coins ; son point est du côté du dos, il montre où est l'angle
    const c = toS(f), rayon = (Math.hypot(f.w, f.d) / 2) * view.scale + 20, dos = U.rot({ x: 0, y: -1 }, r);
    out.push({ type: 'rotate', c, rayon, p: { x: c.x + dos.x * rayon, y: c.y + dos.y * rayon } });
    return out;
  }

  Object.assign(E.base, { snapPoint, snapRoomCorner, surGrille, sortedFurniture, hitTest, furnHandles, centreSymbole });
})();
