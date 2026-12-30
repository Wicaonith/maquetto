/* Modèle, pièces : contours fermés par les murs, côtés, surfaces, et tout ce qui se déduit des murs d'un niveau */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model;
  const { computeJoints, clampOpenings } = M.base;

  // demi-arêtes du graphe des murs : chaque mur compte une fois dans chaque sens. nodes : celles qui partent de chaque nœud, triées par angle.
  function demiAretes(lv, joints) {
    const nodes = new Map(), hes = [];
    const list = (k) => {
      if (!nodes.has(k)) nodes.set(k, []);
      return nodes.get(k);
    };
    for (const w of lv.walls) {
      const ka = U.key(w.a), kb = U.key(w.b);
      if (ka === kb || !joints.has(w.id)) continue;
      const h1 = { from: ka, to: kb, wall: w, dir: 1, ang: Math.atan2(w.b.y - w.a.y, w.b.x - w.a.x), p: w.a, used: false };
      const h2 = { from: kb, to: ka, wall: w, dir: -1, ang: Math.atan2(w.a.y - w.b.y, w.a.x - w.b.x), p: w.b, used: false };
      h1.twin = h2;
      h2.twin = h1;
      list(ka).push(h1);
      list(kb).push(h2);
      hes.push(h1, h2);
    }
    nodes.forEach((l) => l.sort((x, y) => x.ang - y.ang));
    return { nodes, hes };
  }
  // boucle qui part d'une demi-arête et prend, à chaque nœud, le mur voisin du même côté ; null si elle ne revient pas au départ
  function boucle(start, nodes) {
    const loop = [];
    let cur = start;
    for (let n = 0; !cur.used && n < 20000; n++) {
      cur.used = true;
      loop.push(cur);
      const out = nodes.get(cur.to);
      cur = out[(out.indexOf(cur.twin) - 1 + out.length) % out.length];
    }
    return cur === start ? loop : null;
  }
  // les pièces d'un niveau : chaque boucle de murs de plus de 0,25 m² ; les contours qui restent trouent la pièce qui les entoure
  function detectRooms(lv, joints) {
    const { nodes, hes } = demiAretes(lv, joints);
    const rooms = [], others = [];
    for (const start of hes) {
      const loop = start.used ? null : boucle(start, nodes);
      if (!loop) continue;
      const poly = loop.map((h) => h.p), A = U.area(poly);
      if (A > 0.25) rooms.push(makeRoom(loop, poly, joints));
      else if (A < 1e-6) others.push({ loop, poly });
    }
    rattacherIlots(rooms, others, joints);
    return rooms;
  }
  // îlots : murs ou pièces isolés au milieu d'une pièce → trous dans celle-ci
  function rattacherIlots(rooms, others, joints) {
    for (const o of others) {
      const keys = new Set(o.loop.map((h) => h.from));
      let host = null;
      for (const r of rooms) {
        if (r.keys.some((k) => keys.has(k))) continue;
        if (!M.inRoom(o.poly[0], r)) continue;
        if (!host || r.rawArea < host.rawArea) host = r;
      }
      if (!host) continue;
      const foot = loopCorners(o.loop, joints), a = Math.abs(U.area(foot));
      host.holes.push({ poly: o.poly, inner: foot, area: a, closed: Math.abs(U.area(o.poly)) > 0.25 });
      for (const h of o.loop) host.edges.push({ wall: h.wall.id, side: h.dir > 0 ? 'L' : 'R' });
    }
    for (const r of rooms) if (r.holes.length) {
      r.area = Math.max(0, r.rawArea - r.holes.reduce((s, h) => s + h.area, 0));
      r.label = U.labelPoint(r.inner, r.holes.map((h) => h.inner).filter((p) => p.length > 2));
    }
  }

  // coin d'un mur du côté de la pièce, pour une demi-arête : à son départ (fin = 0) ou à son arrivée (fin = 1)
  function coin(joints, h, fin) {
    const j = joints.get(h.wall.id);
    return h.dir > 0 ? (fin ? j.bL : j.aL) : fin ? j.aR : j.bR;
  }
  // contour d'une boucle par les faces des murs, sans point en double
  function loopCorners(loop, joints) {
    const out = [];
    for (const h of loop) for (const e of [0, 1]) {
      const c = coin(joints, h, e), l = out[out.length - 1];
      if (!l || U.dist(l, c) > 0.001) out.push(c);
    }
    if (out.length > 1 && U.dist(out[0], out[out.length - 1]) <= 0.001) out.pop();
    return out;
  }
  // point dans une pièce (hors îlots fermés)
  M.inRoom = (p, r) => U.inPoly(p, r.poly) && !r.holes.some((h) => h.closed && U.inPoly(p, h.poly));

  // côtés d'une pièce, de coin à coin : des murs alignés bout à bout n'en font qu'un
  function cotes(loop, joints) {
    const n = loop.length;
    let start = 0;
    for (let i = 0; i < n; i++) if (U.angDiff(loop[i].ang, loop[(i - 1 + n) % n].ang) > 0.01) {
      start = i;
      break;
    }
    const groups = [];
    let cur = null;
    for (let k = 0; k < n; k++) {
      const h = loop[(start + k) % n];
      if (cur && U.angDiff(h.ang, cur.ang) <= 0.01) cur.hes.push(h);
      else {
        cur = { ang: h.ang, hes: [h] };
        groups.push(cur);
      }
    }
    return groups.map((r) => {
      const f = r.hes[0], l = r.hes[r.hes.length - 1];
      const p0 = coin(joints, f, 0), p1 = coin(joints, l, 1), dir = { x: Math.cos(r.ang), y: Math.sin(r.ang) };
      return { p0, p1, len: U.dist(p0, p1), dir, n: { x: -dir.y, y: dir.x }, kStart: f.from, kEnd: l.to, wallIds: r.hes.map((h) => h.wall.id) };
    });
  }
  // une pièce, depuis sa boucle de murs : contour à l'axe (poly), contour intérieur (inner), surface, cotes, hauteur sous plafond
  function makeRoom(loop, poly, joints) {
    let inner = loopCorners(loop, joints), area = U.area(inner);
    if (!(area > 0.01) || inner.length < 3) {
      inner = poly;
      area = U.area(poly);
    }
    return {
      poly, inner, area, rawArea: area, holes: [], keys: loop.map((h) => h.from), label: U.labelPoint(inner), runs: cotes(loop, joints), seed: null,
      edges: loop.map((h) => ({ wall: h.wall.id, side: h.dir > 0 ? 'L' : 'R' })),
      ceil: loop.reduce((m, h) => Math.max(m, h.wall.h), 0),
    };
  }

  /**
   * Surfaces des pièces. `area` : le plancher entre les murs, sans les trémies.
   * `carrez` : la même sans les marches ni ce qui a moins de 1,80 m de plafond.
   */
  function mesurer(lv, rooms) {
    const C = S3D.Catalog, trous = [], bas = [];
    for (const f of C ? lv.furniture : []) {
      const d = C.get(f.type);
      if (!d) continue;
      if (d.hole) trous.push(...U.triangles(d.contourPlan(f)));
      else if (d.bas) bas.push(...d.bas(f, M.CARREZ).map((p) => p.map((q) => U.add(f, U.rot(q, U.rad(f.rot || 0))))));
    }
    const reste = (r, moins) => Math.max(0, U.aireSans(r.inner, moins) - r.holes.reduce((s, h) => s + U.aireSans(h.inner, moins), 0));
    for (const r of rooms) {
      if (trous.length) r.area = reste(r, trous);
      r.carrez = r.ceil < M.CARREZ ? 0 : bas.length ? reste(r, trous.concat(bas)) : r.area;
    }
  }

  // tout ce qui se déduit d'un niveau : raccords de murs, pièces (chacune avec son nom et son sol retrouvés), pièce de chaque face de mur
  function computeLevel(lv, shrink) {
    const joints = computeJoints(lv.walls);
    clampOpenings(lv, joints, shrink);
    const rooms = detectRooms(lv, joints);
    for (const seed of lv.rooms) {
      const r = rooms.find((x) => !x.seed && M.inRoom(seed, x));
      if (r) r.seed = seed;
    }
    mesurer(lv, rooms);
    const wallRooms = new Map();
    for (const r of rooms) for (const e of r.edges) {
      if (!wallRooms.has(e.wall)) wallRooms.set(e.wall, {});
      wallRooms.get(e.wall)[e.side] = r;
    }
    return { joints, rooms, wallRooms };
  }

  M.base.computeLevel = computeLevel;
})();
