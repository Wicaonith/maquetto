/* Modèle, murs : bouts soudés, murs coupés à chaque jonction, raccords d'onglet, place des ouvertures dans leur mur */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model;

  // ------------------------------------------------------------------
  // Normalisation : fusion des extrémités, découpe aux jonctions en T / X
  // ------------------------------------------------------------------
  // coupe un mur en deux au point sp de son axe ; la seconde moitié garde les ouvertures qui s'y trouvent
  function couper(lv, w, sp) {
    const L1 = U.dist(w.a, sp), nw = JSON.parse(JSON.stringify(w));
    nw.id = U.uid();
    nw.a = { x: sp.x, y: sp.y };
    w.b = { x: sp.x, y: sp.y };
    lv.walls.splice(lv.walls.indexOf(w) + 1, 0, nw);
    for (const o of lv.openings) if (o.wall === w.id && o.pos > L1) {
      o.wall = nw.id;
      o.pos -= L1;
    }
    return nw;
  }
  const EPS = 0.015, BOUTS = ['a', 'b']; // deux bouts de mur plus proches que EPS n'en font qu'un

  // arrondit les bouts au millimètre, puis réunit ceux qui se touchent presque
  function souderBouts(walls) {
    for (const w of walls) for (const e of BOUTS) {
      w[e].x = U.r3(w[e].x);
      w[e].y = U.r3(w[e].y);
    }
    const pts = [];
    for (const w of walls) for (const e of BOUTS) {
      const p = w[e], q = pts.find((c) => Math.abs(c.x - p.x) < EPS && Math.abs(c.y - p.y) < EPS);
      if (q) Object.assign(p, q);
      else pts.push({ x: p.x, y: p.y });
    }
  }
  // retire les murs de moins de 2 cm, avec leurs ouvertures
  function retirerCourts(lv) {
    for (let i = lv.walls.length - 1; i >= 0; i--) if (U.dist(lv.walls[i].a, lv.walls[i].b) < 0.02) {
      const id = lv.walls[i].id;
      lv.walls.splice(i, 1);
      lv.openings = lv.openings.filter((o) => o.wall !== id);
    }
  }
  // bout d'un autre mur posé sur w, ailleurs qu'à ses bouts : { p, sp }, sp étant le point de l'axe de w ; null s'il n'y en a pas
  function boutPoseSur(w, walls) {
    const L = U.dist(w.a, w.b);
    for (const o of walls) if (o !== w) for (const e of BOUTS) {
      const pr = U.projSeg(o[e], w.a, w.b);
      if (pr.d < EPS && pr.t * L > EPS && (1 - pr.t) * L > EPS) return { p: o[e], sp: { x: U.r3(pr.pt.x), y: U.r3(pr.pt.y) } };
    }
    return null;
  }
  // jonction en T : un mur est coupé là où un autre vient buter, et tous les bouts qui étaient là viennent sur son axe.
  // Vrai si un mur a été coupé.
  function couperEnT(lv) {
    for (const w of lv.walls) {
      const pose = boutPoseSur(w, lv.walls);
      if (!pose) continue;
      const k = U.key(pose.p);
      for (const x of lv.walls) for (const e of BOUTS) if (U.key(x[e]) === k) Object.assign(x[e], pose.sp);
      couper(lv, w, pose.sp);
      return true;
    }
    return false;
  }
  // jonction en X : deux murs qui se croisent sont coupés tous les deux au croisement. Vrai si c'est arrivé.
  function couperEnX(lv) {
    const walls = lv.walls;
    for (let i = 0; i < walls.length; i++) for (let j = i + 1; j < walls.length; j++) {
      const a = walls[i], b = walls[j], r = U.segInter(a.a, a.b, b.a, b.b);
      if (!r) continue;
      const La = U.dist(a.a, a.b), Lb = U.dist(b.a, b.b);
      if (r.t * La > EPS && (1 - r.t) * La > EPS && r.u * Lb > EPS && (1 - r.u) * Lb > EPS) {
        const sp = { x: U.r3(r.pt.x), y: U.r3(r.pt.y) };
        couper(lv, a, sp);
        couper(lv, b, sp);
        return true;
      }
    }
    return false;
  }
  // de deux murs qui ont les mêmes bouts, le premier reste et reprend les ouvertures du second
  function retirerDoublons(lv) {
    const walls = lv.walls, seen = new Map();
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i], k1 = U.key(w.a), k2 = U.key(w.b), k = k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1;
      const first = seen.get(k);
      if (!first) {
        seen.set(k, w);
        continue;
      }
      const same = U.key(first.a) === k1, L = U.dist(w.a, w.b);
      for (const o of lv.openings) if (o.wall === w.id) {
        o.wall = first.id;
        if (!same) o.pos = L - o.pos;
      }
      walls.splice(i--, 1);
    }
    const ids = new Set(walls.map((w) => w.id));
    lv.openings = lv.openings.filter((o) => ids.has(o.wall));
  }
  /** Remet les murs d'un niveau d'aplomb : bouts soudés, murs coupés à chaque jonction, sans doublon. */
  function normalizeLevel(lv) {
    souderBouts(lv.walls);
    // une coupe peut en appeler d'autres : on recommence tant qu'il y en a
    for (let tours = 0, encore = true; encore && tours < 300; tours++) {
      retirerCourts(lv);
      encore = couperEnT(lv) || couperEnX(lv);
    }
    retirerDoublons(lv);
  }

  // ------------------------------------------------------------------
  // Raccords d'onglet entre murs → emprise polygonale de chaque mur
  // ------------------------------------------------------------------
  function computeJoints(walls) {
    const joints = new Map(), nodes = new Map(), byId = new Map();
    const push = (k, v) => {
      if (!nodes.has(k)) nodes.set(k, []);
      nodes.get(k).push(v);
    };
    for (const w of walls) {
      const L = U.dist(w.a, w.b);
      if (L < 1e-6) continue;
      byId.set(w.id, w);
      const d = { x: (w.b.x - w.a.x) / L, y: (w.b.y - w.a.y) / L }, n = { x: -d.y, y: d.x }, h = w.t / 2;
      joints.set(w.id, {
        d, n, L,
        aL: { x: w.a.x + n.x * h, y: w.a.y + n.y * h },
        aR: { x: w.a.x - n.x * h, y: w.a.y - n.y * h },
        bL: { x: w.b.x + n.x * h, y: w.b.y + n.y * h },
        bR: { x: w.b.x - n.x * h, y: w.b.y - n.y * h },
        aN: 1, bN: 1, poly: null,
      });
      const ka = U.key(w.a), kb = U.key(w.b);
      if (ka === kb) continue;
      push(ka, { w, end: 'a', d, ang: Math.atan2(d.y, d.x), p: w.a });
      push(kb, { w, end: 'b', d: { x: -d.x, y: -d.y }, ang: Math.atan2(-d.y, -d.x), p: w.b });
    }
    nodes.forEach((list) => {
      const n = list.length;
      for (const it of list) joints.get(it.w.id)[it.end + 'N'] = n;
      if (n < 2) return;
      list.sort((x, y) => x.ang - y.ang);
      for (let i = 0; i < n; i++) {
        const cur = list[i], nxt = list[(i + 1) % n];
        let delta = nxt.ang - cur.ang;
        if (delta <= 0) delta += Math.PI * 2;
        if (delta < 0.12 || Math.abs(delta - Math.PI) < 0.02 || delta > Math.PI * 2 - 0.12) continue;
        const p = cur.p;
        const nc = { x: -cur.d.y, y: cur.d.x }, nn = { x: -nxt.d.y, y: nxt.d.x };
        const p1 = { x: p.x + (nc.x * cur.w.t) / 2, y: p.y + (nc.y * cur.w.t) / 2 };
        const p2 = { x: p.x - (nn.x * nxt.w.t) / 2, y: p.y - (nn.y * nxt.w.t) / 2 };
        const hit = U.lineInter(p1, cur.d, p2, nxt.d);
        if (!hit) continue;
        if (U.dist(hit, p) > Math.max(cur.w.t, nxt.w.t) * 3) continue;
        const P = { x: hit.x, y: hit.y };
        const jc = joints.get(cur.w.id), jn = joints.get(nxt.w.id);
        if (cur.end === 'a') jc.aL = P;
        else jc.bR = P;
        if (nxt.end === 'a') jn.aR = P;
        else jn.bL = P;
      }
    });
    joints.forEach((j, id) => {
      const w = byId.get(id);
      j.poly = [j.aR, j.bR];
      if (j.bN >= 2) j.poly.push(w.b);
      j.poly.push(j.bL, j.aL);
      if (j.aN >= 2) j.poly.push(w.a);
    });
    return joints;
  }

  // plage autorisée pour le centre d'une ouverture de largeur donnée
  function openingRange(w, width, joints) {
    const j = joints.get(w.id), L = U.dist(w.a, w.b);
    let mA = 0.02, mB = 0.02;
    if (j) {
      mA += Math.max(0, U.dot(U.sub(j.aL, w.a), j.d), U.dot(U.sub(j.aR, w.a), j.d));
      mB += Math.max(0, L - U.dot(U.sub(j.bL, w.a), j.d), L - U.dot(U.sub(j.bR, w.a), j.d));
    }
    return { min: mA + width / 2, max: L - mB - width / 2, avail: L - mA - mB, L };
  }
  M.openingRange = (w, width) => openingRange(w, width, M.derived.joints);

  // remet chaque ouverture dans son mur : allège, hauteur, place le long du mur ; shrink : la rétrécit si le mur est devenu trop court
  function clampOpenings(lv, joints, shrink) {
    const byId = new Map(lv.walls.map((w) => [w.id, w]));
    for (const o of lv.openings) {
      const w = byId.get(o.wall);
      if (!w) continue;
      o.sill = U.clamp(o.sill || 0, 0, Math.max(0, w.h - 0.4));
      o.h = U.clamp(o.h, 0.2, Math.max(0.2, w.h - o.sill - 0.03));
      let r = openingRange(w, o.w, joints);
      if (shrink && r.avail < o.w) {
        o.w = Math.max(0.2, Math.floor(r.avail * 100) / 100);
        r = openingRange(w, o.w, joints);
      }
      o.pos = r.min <= r.max ? U.clamp(o.pos, r.min, r.max) : r.L / 2;
    }
  }

  Object.assign(M.base, { couper, normalizeLevel, computeJoints, clampOpenings });
})();
