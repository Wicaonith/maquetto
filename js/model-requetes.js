/* Modèle, requêtes : pièce sous un point, surfaces, mur le plus proche, place d'un meuble contre les murs */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model;

  M.roomAt = (p) => M.derived.rooms.find((r) => M.inRoom(p, r)) || null;
  // pièce sélectionnée, ou null
  M.selRoom = () => (M.sel && M.sel.kind === 'room' ? M.roomAt(M.sel) : null);
  // nom et style d'une pièce : ceux de départ tant qu'elle n'a pas les siens
  M.roomStyle = (room) => (room && room.seed) || M.DEFAULT_ROOM;
  /** Donne à une pièce un style à elle (level.rooms), pour pouvoir le changer. */
  M.ensureSeed = function (room) {
    if (!room.seed) {
      room.seed = Object.assign({ x: U.r3(room.label.x), y: U.r3(room.label.y) }, M.DEFAULT_ROOM);
      M.level.rooms.push(room.seed);
    }
    return room.seed;
  };
  // pièce qui borde un mur du côté L ou R, ou null
  M.wallSideRoom = (wallId, side) => (M.derived.wallRooms.get(wallId) || {})[side] || null;
  // pièce « hors surface » (balcon, terrasse, gaine) : pas de plafond, pas comptée dans les totaux
  M.isExt = (r) => !!(r && r.seed && r.seed.ext);
  // surfaces d'un niveau (celui qui est affiché par défaut), sans les pièces hors surface
  const somme = (k, i) => M.derivedOf(i == null ? M.state.cur : i).rooms.reduce((s, r) => s + (M.isExt(r) ? 0 : r[k]), 0);
  M.totalArea = (i) => somme('area', i);
  M.totalCarrez = (i) => somme('carrez', i);

  /** Mur dont l'axe passe à moins de maxD de p : le plus proche, ou null. */
  M.nearestWall = function (p, maxD) {
    let best = null, bd = maxD;
    for (const w of M.walls) {
      const pr = U.projSeg(p, w.a, w.b);
      if (pr.d < bd) {
        bd = pr.d;
        best = w;
      }
    }
    return best;
  };

  // ensemble des nœuds d'une file de murs alignés (pour déplacer un pan de mur entier)
  M.chainKeys = function (w0) {
    const d0 = M.wallDir(w0), walls = new Set([w0]), keys = new Set(), queue = [w0];
    while (queue.length) {
      const w = queue.pop();
      for (const e of ['a', 'b']) {
        const k = U.key(w[e]);
        keys.add(k);
        for (const o of M.walls) {
          if (walls.has(o)) continue;
          if (U.key(o.a) !== k && U.key(o.b) !== k) continue;
          if (Math.abs(U.cross(M.wallDir(o), d0)) < 0.02) {
            walls.add(o);
            queue.push(o);
          }
        }
      }
    }
    return keys;
  };
  // bouts de murs posés sur ces nœuds : les objets mêmes, pour les déplacer
  M.endpointsAt = function (keys) {
    const refs = [];
    for (const w of M.walls) for (const e of ['a', 'b']) if (keys.has(U.key(w[e]))) refs.push(w[e]);
    return refs;
  };

  /** Les quatre coins d'un meuble sur le plan. x, y et rot remplacent les siens, pour essayer une autre place. */
  M.furnCorners = function (f, x, y, rot) {
    if (x == null) x = f.x;
    if (y == null) y = f.y;
    const r = U.rad(rot == null ? f.rot : rot), c = Math.cos(r), s = Math.sin(r), hw = f.w / 2, hd = f.d / 2;
    return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, ly]) => ({ x: x + lx * c - ly * s, y: y + lx * s + ly * c }));
  };

  // angle qui tourne un objet mural dos au mur le plus proche de p ; null s'il n'y en a pas à moins de 35 cm
  function dosAuMur(f, p) {
    let best = null, bd = 0.35;
    for (const w of M.walls) {
      const pr = U.projSeg(p, w.a, w.b);
      if (pr.tRaw < 0 || pr.tRaw > 1) continue;
      const gap = Math.abs(pr.d - w.t / 2 - f.d / 2);
      if (gap < bd) {
        bd = gap;
        best = w;
      }
    }
    if (!best) return null;
    const n = U.perp(M.wallDir(best)), side = U.dot(U.sub(p, best.a), n) >= 0 ? 1 : -1;
    return U.deg(Math.atan2(-n.x * side, n.y * side));
  }
  // écart entre les coins d'un meuble et la face du mur tournée vers p : { gap, nn, w }, nn étant la normale de cette face.
  // null si le meuble n'est pas en face du mur.
  function ecartAuMur(w, coins, p) {
    const d = M.wallDir(w), n = U.perp(d), nn = U.mul(n, U.dot(U.sub(p, w.a), n) >= 0 ? 1 : -1);
    let gap = Infinity, smin = Infinity, smax = -Infinity;
    for (const c of coins) {
      const v = U.sub(c, w.a), sc = U.dot(v, d);
      gap = Math.min(gap, U.dot(v, nn) - w.t / 2);
      smin = Math.min(smin, sc);
      smax = Math.max(smax, sc);
    }
    return smax < 0 || smin > M.wallLen(w) ? null : { gap, nn, w };
  }
  // plaque le meuble contre les murs dont il est à moins de tol : deux au plus, pour un coin de pièce
  function plaquer(f, res, rot, tol) {
    const used = new Set();
    for (let pass = 0; pass < 2; pass++) {
      const cs = M.furnCorners(f, res.x, res.y, rot);
      let best = null;
      for (const w of M.walls) {
        const e = used.has(w) ? null : ecartAuMur(w, cs, res);
        if (!e) continue;
        if (Math.abs(e.gap) < 1e-5) used.add(w);
        else if (Math.abs(e.gap) < tol && (!best || Math.abs(e.gap) < Math.abs(best.gap))) best = e;
      }
      if (!best) break;
      res.x -= best.nn.x * best.gap;
      res.y -= best.nn.y * best.gap;
      used.add(best.w);
    }
  }
  /**
   * Aimantation d'un meuble qu'on pose en (x, y) : grille, puis plaquage contre les murs. Un objet mural se tourne dos au mur.
   * @param {Object} f le meuble
   * @param {{free: boolean, tol: number, garderRot: boolean}} [opts] free : aucune aimantation ; tol : distance de plaquage, 12 cm par défaut ;
   *   garderRot : ne pas tourner un objet mural
   * @returns {{x: number, y: number, rot: ?number}} rot : nouvelle orientation en degrés, null si elle ne change pas
   */
  M.snapFurniture = function (f, x, y, opts) {
    opts = opts || {};
    const st = M.state.settings, res = { x, y, rot: null };
    if (opts.free) return res;
    if (st.snap) {
      res.x = U.snap(x, st.grid);
      res.y = U.snap(y, st.grid);
    }
    const def = S3D.Catalog && S3D.Catalog.get(f.type);
    let rot = f.rot;
    if (def && def.wall && !opts.garderRot) {
      const dos = dosAuMur(f, res);
      if (dos != null) {
        rot = dos;
        res.rot = Math.round(rot * 100) / 100;
      }
    }
    plaquer(f, res, rot, opts.tol || 0.12);
    return res;
  };
})();
