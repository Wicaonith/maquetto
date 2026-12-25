/* Éditeur 2D : aimantation du curseur et recherche de l'objet qu'il touche */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, E = S3D.Editor, { view, keys, toS, visible } = E.base;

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
    const nodes = [];
    for (const w of M.walls) for (const e of ['a', 'b']) if (!(o.skipPts && o.skipPts.has(w[e]))) nodes.push(w[e]);
    const noeud = plusProche(p, nodes, tol);
    if (noeud) return Object.assign(res, { x: noeud.x, y: noeud.y, node: true });
    const below = belowNodes(), dessous = below.find((q) => U.dist(p, q) < tol * 0.9);
    if (dessous) return Object.assign(res, { x: dessous.x, y: dessous.y, below: true });

    let { x, y } = surGrille(p), { ax, ay } = alignements(p, nodes.concat(below), tol * 0.7), lock = null;
    if (ax) x = ax.x;
    if (ay) y = ay.y;
    if (o.from) {
      const a = U.deg(Math.atan2(Math.abs(y - o.from.y), Math.abs(x - o.from.x)));
      if (a < 8) {
        y = o.from.y;
        ay = null;
        lock = { x: 1, y: 0 };
      } else if (a > 82) {
        x = o.from.x;
        ax = null;
        lock = { x: 0, y: 1 };
      }
    }
    for (const w of M.walls) {
      if (o.skipWalls && o.skipWalls.has(w)) continue;
      const pr0 = U.projSeg(p, w.a, w.b);
      if (!(pr0.d < tol * 0.9 && pr0.tRaw > 0 && pr0.tRaw < 1)) continue;
      const hit = lock && U.lineInter(o.from, lock, w.a, U.sub(w.b, w.a));
      const q = hit && U.dist(hit, p) < tol * 3 ? hit : U.projSeg({ x, y }, w.a, w.b).pt;
      return Object.assign(res, { x: q.x, y: q.y, wall: w });
    }
    if (ax) res.guides.push([ax, { x, y }]);
    if (ay) res.guides.push([ay, { x, y }]);
    return Object.assign(res, { x, y });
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
  const sortedFurniture = () => M.furniture.slice().sort((a, b) => a.elev + a.h - (b.elev + b.h));
  function hitTest(p) {
    const tol = 6 / view.scale, joints = M.derived.joints;
    const n = E.base.noteSous(toS(p));
    if (n) return n;
    for (const f of M.furniture.slice().reverse()) {
      const d = C.get(f.type);
      if (d && d.reseau && visible(d.reseau) && U.dist(p, centreSymbole(f)) <= C.rayonPoint(1 / view.scale) * 1.3) return { kind: 'furniture', id: f.id };
    }
    // un tuyau enterré passe sous tout, mais se dessine par-dessus
    for (const f of M.furniture) if (C.get(f.type)?.enterre && visible('eau')) {
      const l = U.rot(U.sub(p, f), -U.rad(f.rot));
      if (!C.get(f.type).creux(f, l.x, l.y)) return { kind: 'furniture', id: f.id };
    }
    for (const o of M.openings) {
      const w = M.wallById(o.wall), j = w && joints.get(w.id);
      if (!j) continue;
      const v = U.sub(p, w.a), s = U.dot(v, j.d), t = U.dot(v, j.n);
      if (Math.abs(s - o.pos) <= o.w / 2 + tol && Math.abs(t) <= w.t / 2 + tol * 1.5) return { kind: 'opening', id: o.id };
    }
    for (const w of M.walls) {
      const j = joints.get(w.id);
      if (j && U.inPoly(p, j.poly)) return { kind: 'wall', id: w.id };
    }
    const fs = sortedFurniture().reverse();
    for (const f of fs) {
      const fd = C.get(f.type);
      if (fd && (fd.reseau || fd.enterre || (fd.tuyau && !visible(fd.tuyau)))) continue;
      const l = U.rot(U.sub(p, f), -U.rad(f.rot));
      if (fd && fd.edgeHit && Math.abs(l.x) < f.w / 2 - tol && Math.abs(l.y) < f.d / 2 - tol) continue; // sous-pente : on l'attrape par son bord, pour laisser cliquer ce qui est dessous
      if (fd && fd.creux && fd.creux(f, l.x, l.y, fd)) continue;
      if (Math.abs(l.x) <= f.w / 2 + tol * 0.6 && Math.abs(l.y) <= f.d / 2 + tol * 0.6) return { kind: 'furniture', id: f.id };
    }
    for (const w of M.walls) if (U.projSeg(p, w.a, w.b).d <= w.t / 2 + tol) return { kind: 'wall', id: w.id };
    const r = M.roomAt(p);
    if (r) return { kind: 'room', x: r.label.x, y: r.label.y };
    return null;
  }
  /** Milieu, dans le plan, du symbole d'une prise, d'une arrivée d'eau… */
  const centreSymbole = (f) => U.add(f, U.rot(C.centrePoint(f, 1 / view.scale), U.rad(f.rot || 0)));
  function furnHandles(f) {
    if ((C.get(f.type) || {}).reseau) return []; // trop petit pour des poignées
    const r = U.rad(f.rot), out = [];
    const loc = (lx, ly) => toS(U.add(f, U.rot({ x: lx, y: ly }, r)));
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push({ type: 'resize', sx, sy, p: loc((sx * f.w) / 2, (sy * f.d) / 2) });
    const top = loc(0, -f.d / 2), up = U.rot({ x: 0, y: -1 }, r);
    out.push({ type: 'rotate', p: { x: top.x + up.x * 24, y: top.y + up.y * 24 }, from: top });
    return out;
  }

  Object.assign(E.base, { snapPoint, snapRoomCorner, surGrille, sortedFurniture, hitTest, furnHandles, centreSymbole });
})();
