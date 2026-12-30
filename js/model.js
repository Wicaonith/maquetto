/* Modèle de données : niveaux, murs, ouvertures, meubles, pièces, historique */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U;
  const M = (S3D.Model = {});
  const LS_KEY = 'simu3d.projet.v1';

  // Signaux : ce qui affiche le plan écoute 'change' ({ transient: true } pendant un glisser), 'select', 'level', 'load', 'history'…
  // La liste est dans docs/architecture.md.
  const listeners = {};
  M.on = (e, f) => {
    (listeners[e] = listeners[e] || []).push(f);
  };
  M.emit = (e, d) => {
    (listeners[e] || []).forEach((f) => f(d));
  };

  // sortes d'ouvertures, avec leurs dimensions de départ
  M.OPENINGS = {
    // w = largeur hors tout, encadrement compris ; frame = largeur d'un montant de l'encadrement (porte de 83 dans 87)
    door: { name: 'Porte', w: 0.87, h: 2.04, sill: 0, frame: 0.02 },
    passage: { name: 'Passage libre', w: 0.9, h: 2.1, sill: 0 },
    window: { name: 'Fenêtre', w: 1.2, h: 1.25, sill: 0.9 },
    bay: { name: 'Baie vitrée', w: 1.8, h: 2.15, sill: 0 },
  };
  M.CARREZ = 1.8; // hauteur de plafond à partir de laquelle le sol compte dans la surface loi Carrez
  // plafond et sol d'une pièce qui n'a pas encore son style
  M.DEFAULT_CEIL = '#f6f5f2';
  M.DEFAULT_ROOM = { name: '', floor: 'parquet', floorColor: '#c49a6c', floorRot: false };

  const newLevel = (name, height) => ({ id: U.uid(), name, height, walls: [], openings: [], furniture: [], rooms: [], notes: [] });
  const defSettings = () => ({ wallHeight: 2.5, wallThickness: 0.15, wallLength: 'axe', wallColor: '#f4f1ea', slab: 0.2, grid: 0.05, snap: true, showDims: true, showClash: true, showElec: true, showEau: true, showNotes: true });
  /** Plan vide : un rez-de-chaussée et les réglages de départ. */
  M.blank = () => ({ app: 'simu3d', version: 1, name: 'Mon appartement', settings: defSettings(), levels: [newLevel('Rez-de-chaussée', 2.5)], cur: 0, custom: [] });

  M.state = M.blank(); // le plan ouvert : tout ce qui s'enregistre
  M.sel = null; // la sélection : { kind, id }, { kind: 'multi', ids } (selection.js), { kind: 'room', x, y } ou null
  M.bgs = {}; // images à décalquer, par niveau : { src, x, y, mpp (mètres par pixel), opacity }. Hors historique
  M.bgImgs = {}; // les mêmes, une fois chargées

  /**
   * Ce qui se déduit des murs d'un niveau (M.derived, M.derivedOf). Recalculé à chaque changement, jamais enregistré.
   * @typedef {Object} Derive
   * @property {Map<string, Jonction>} joints par identifiant de mur
   * @property {Piece[]} rooms
   * @property {Map<string, {L: Piece, R: Piece}>} wallRooms pièce de chaque côté d'un mur, quand il y en a une
   */
  /**
   * Emprise d'un mur une fois raccordé à ses voisins.
   * @typedef {Object} Jonction
   * @property {{x: number, y: number}} d direction, du bout a vers le bout b
   * @property {{x: number, y: number}} n normale, tournée vers le côté L
   * @property {number} L longueur d'axe
   * @property {{x: number, y: number}} aL coin du bout a, côté L ; de même aR, bL et bR
   * @property {number} aN nombre de murs qui se touchent au bout a ; de même bN
   * @property {{x: number, y: number}[]} poly contour du mur
   */
  /**
   * @typedef {Object} Piece
   * @property {{x: number, y: number}[]} poly contour par l'axe des murs
   * @property {{x: number, y: number}[]} inner contour par leurs faces
   * @property {number} area surface en m², sans les îlots ni les trémies ; rawArea : îlots et trémies compris
   * @property {number} carrez surface loi Carrez
   * @property {number} ceil hauteur sous plafond : celle du plus haut de ses murs
   * @property {Object[]} holes îlots : murs ou pièces isolés au milieu
   * @property {Object[]} runs côtés, de coin à coin : { p0, p1, len, dir, n, kStart, kEnd, wallIds }
   * @property {{wall: string, side: string}[]} edges faces de murs qui la bordent
   * @property {{x: number, y: number}} label où écrire son nom
   * @property {?Object} seed son nom et son style, gardés dans level.rooms
   */
  const EMPTY = { joints: new Map(), rooms: [], wallRooms: new Map() };
  let derivedAll = [];

  // raccourcis vers le niveau affiché
  Object.defineProperties(M, {
    level: { get: () => M.state.levels[M.state.cur] },
    walls: { get: () => M.level.walls },
    openings: { get: () => M.level.openings },
    furniture: { get: () => M.level.furniture },
    derived: { get: () => derivedAll[M.state.cur] || EMPTY },
    bg: { get: () => M.bgs[M.level.id] || null },
    bgImg: { get: () => M.bgImgs[M.level.id] || null },
  });
  /** @returns {Derive} ce qui se déduit des murs du niveau i */
  M.derivedOf = (i) => derivedAll[i] || EMPTY;
  /** Hauteur du sol du niveau i, dalles comprises. */
  M.levelBase = (i) => {
    let y = 0;
    for (let j = 0; j < i; j++) y += M.state.levels[j].height + M.state.settings.slab;
    return y;
  };

  // recherche par identifiant, dans le niveau affiché ou dans lv
  M.wallById = (id, lv) => (lv || M.level).walls.find((w) => w.id === id);
  M.openingById = (id, lv) => (lv || M.level).openings.find((o) => o.id === id);
  M.furnById = (id, lv) => (lv || M.level).furniture.find((f) => f.id === id);
  // direction d'un mur (de longueur 1, du bout a vers le bout b) et longueur de son axe
  M.wallDir = (w) => U.norm(U.sub(w.b, w.a));
  M.wallLen = (w) => U.dist(w.a, w.b);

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

  // ------------------------------------------------------------------
  // Détection des pièces (faces du graphe planaire des murs)
  // ------------------------------------------------------------------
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

  /** Recalcule ce qui se déduit des murs, pour tous les niveaux. @param {boolean} shrink rétrécir les ouvertures qui ne tiennent plus dans leur mur */
  M.recompute = function (shrink) {
    derivedAll = M.state.levels.map((lv) => computeLevel(lv, shrink));
  };

  // ------------------------------------------------------------------
  // Historique / persistance
  // ------------------------------------------------------------------
  let hist = [], hi = -1; // états du plan, en texte, et place de celui qui est affiché ; 150 au plus
  function syncSeeds() {
    M.state.levels.forEach((lv, i) => {
      const keep = [];
      for (const r of derivedAll[i].rooms) if (r.seed) {
        r.seed.x = U.r3(r.label.x);
        r.seed.y = U.r3(r.label.y);
        keep.push(r.seed);
      }
      lv.rooms = keep;
    });
  }
  // oublie une sélection qui n'existe plus ; une pièce sélectionnée suit sa pièce
  function checkSel() {
    const s = M.sel;
    if (!s) return;
    let ok = true;
    if (s.kind === 'wall') ok = !!M.wallById(s.id);
    else if (s.kind === 'opening') ok = !!M.openingById(s.id);
    else if (s.kind === 'furniture' || s.kind === 'multi') {
      if (M.nettoieSel()) M.emit('select');
    }
    else if (s.kind === 'note') ok = !!M.noteById(s.id);
    else if (s.kind === 'room') {
      const r = M.roomAt(s);
      ok = !!r;
      if (r) {
        s.x = r.label.x;
        s.y = r.label.y;
      }
    }
    if (!ok) {
      M.sel = null;
      M.emit('select');
    }
  }
  M.planId = null; // identifiant du plan ouvert dans « Mes plans » (plans.js) ; il n'est pas dans le fichier du plan
  M.garde = 'tout'; // ce que la dernière écriture a pu garder : 'tout', 'sansImages' (à décalquer), ou '' si le stockage refuse
  M.gardeLe = 0;
  M.imagesManquantes = false; // vrai tant que des images laissées de côté n'ont pas été retrouvées
  // écrit le plan ouvert dans localStorage, avec ses images à décalquer s'il y a la place
  function persist() {
    const o = { id: M.planId, date: (M.gardeLe = Date.now()), state: M.state };
    // tente une écriture ; false si le stockage est plein ou bloqué
    const ecrire = (plus) => {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(Object.assign({}, o, plus)));
        return true;
      } catch (e) {
        return false; // stockage plein ou bloqué
      }
    };
    M.garde = !M.imagesManquantes && ecrire({ bgs: M.bgs }) ? 'tout' : ecrire({ sansImages: true }) ? 'sansImages' : '';
    M.emit('garde');
  }
  M.persist = persist;

  // changement transitoire (pendant un glisser) : pas d'entrée d'historique
  M.touch = function () {
    M.recompute(false);
    M.emit('change', { transient: true });
  };
  // changement validé
  M.commit = function () {
    M.state.levels.forEach(normalizeLevel);
    M.recompute(true);
    syncSeeds();
    const j = JSON.stringify(M.state);
    if (hist[hi] !== j) {
      hist.length = hi + 1;
      hist.push(j);
      if (hist.length > 150) hist.shift();
      hi = hist.length - 1;
    }
    persist();
    checkSel();
    M.emit('change', {});
    M.emit('history');
  };
  // revient à l'état i de l'historique et prévient tout le monde
  function restoreAt(i) {
    hi = i;
    const before = M.state.cur;
    M.state = JSON.parse(hist[hi]);
    M.recompute(false);
    persist();
    checkSel();
    if (M.state.cur !== before) M.emit('level');
    M.emit('change', {});
    M.emit('select');
    M.emit('history');
  }
  // annuler, rétablir
  M.undo = () => {
    if (hi > 0) restoreAt(hi - 1);
  };
  M.redo = () => {
    if (hi < hist.length - 1) restoreAt(hi + 1);
  };
  M.canUndo = () => hi > 0;
  M.canRedo = () => hi < hist.length - 1;

  /** Change la sélection et prévient. @param {?Object} sel voir M.sel */
  M.select = function (sel) {
    M.sel = sel || null;
    M.emit('select');
  };

  // complète un plan venu d'un fichier : ce qui manque prend sa valeur de départ
  function sanitize(st) {
    const b = M.blank();
    st.settings = Object.assign(b.settings, st.settings || {});
    st.name = st.name || b.name;
    st.custom = Array.isArray(st.custom) ? st.custom : [];
    if (!Array.isArray(st.levels) || !st.levels.length) st.levels = b.levels;
    for (const lv of st.levels) {
      lv.id = lv.id || U.uid();
      lv.name = lv.name || 'Niveau';
      lv.height = lv.height || st.settings.wallHeight;
      for (const k of ['walls', 'openings', 'furniture', 'rooms']) if (!Array.isArray(lv[k])) lv[k] = [];
      lv.notes = M.lireNotes(lv.notes);
    }
    st.cur = U.clamp(st.cur | 0, 0, st.levels.length - 1);
    return st;
  }
  // ------------------------------------------------------------------
  // Un autre plan que celui qui est ouvert, pour le montrer sans l'ouvrir
  // ------------------------------------------------------------------
  /**
   * Fait tout ce que fait fn comme si ce plan était ouvert : lecture, dessin, 3D. fn ne doit ni attendre, ni modifier le plan.
   * @param {{state: Object, derives: Object[]}} plan lu par M.lirePlan
   */
  M.avecPlan = function (plan, fn) {
    const avant = [M.state, derivedAll, M.sel, M.bgs];
    [M.state, derivedAll, M.sel, M.bgs] = [plan.state, plan.derives, null, {}];
    try {
      return fn();
    } finally {
      [M.state, derivedAll, M.sel, M.bgs] = avant;
    }
  };
  /** Lit le texte d'un fichier de plan sans l'ouvrir. */
  M.lirePlan = function (texte) {
    const plan = { state: sanitize(JSON.parse(texte).state), derives: [] };
    M.avecPlan(plan, () => {
      M.state.levels.forEach(normalizeLevel);
      M.recompute(true);
      plan.derives = derivedAll;
    });
    return plan;
  };
  /**
   * Ouvre un plan à la place du plan ouvert, avec un historique neuf. Un plan abîmé lève une erreur et laisse l'autre en place.
   * @param {Object} state @param {Object} [bgs] images à décalquer, par niveau
   */
  M.load = function (state, bgs) {
    const before = M.state;
    if (!M.planId) M.planId = U.uid();
    M.state = sanitize(state);
    try {
      M.state.levels.forEach(normalizeLevel);
      M.recompute(true);
    } catch (e) { // plan abîmé : le plan ouvert reste en place
      M.state = before;
      M.recompute(false);
      throw e;
    }
    M.bgs = bgs || {};
    M.bgImgs = {};
    for (const id in M.bgs) loadBgImg(id);
    M.sel = null;
    hist = [];
    hi = -1;
    M.commit();
    M.emit('load');
    M.emit('level');
    M.emit('select');
  };
  /** Reprend le plan gardé dans localStorage. @returns {boolean} faux s'il n'y en a pas, ou s'il est illisible */
  M.restore = function () {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return false;
      const o = JSON.parse(raw);
      if (!o || !o.state || !Array.isArray(o.state.levels)) return false;
      M.planId = o.id || null;
      M.repriseDu = o.date || 0;
      M.imagesManquantes = !!o.sansImages;
      M.load(o.state, o.bgs);
      return true;
    } catch (e) {
      return false;
    }
  };
  /** Texte du fichier d'un plan, images à décalquer comprises. */
  M.exportJSON = () => JSON.stringify({ app: 'simu3d', version: 1, state: M.state, bgs: M.bgs });
  /** Ouvre le texte d'un fichier de plan. Lève « Fichier non reconnu » si ce n'en est pas un. */
  M.importJSON = function (text) {
    const o = JSON.parse(text);
    const st = o && o.state ? o.state : o;
    if (!st || !Array.isArray(st.levels)) throw new Error('Fichier non reconnu');
    M.load(st, o.bgs);
  };

  // charge l'image à décalquer gardée sous cet identifiant, puis fait redessiner
  function loadBgImg(id) {
    const bg = M.bgs[id];
    if (!bg) return;
    const img = new Image();
    img.onload = () => {
      M.bgImgs[id] = img;
      M.emit('change', { transient: true });
    };
    img.src = bg.src;
  }
  /** Pose l'image à décalquer du niveau affiché, ou la retire (null). */
  M.setBg = function (bg) {
    const id = M.level.id;
    if (bg) {
      M.bgs[id] = bg;
      loadBgImg(id);
    } else {
      delete M.bgs[id];
      delete M.bgImgs[id];
    }
    persist();
    M.emit('change', { transient: true });
    M.emit('select');
  };

  // ------------------------------------------------------------------
  // Niveaux (étages)
  // ------------------------------------------------------------------
  M.setLevel = function (i) {
    i = U.clamp(i, 0, M.state.levels.length - 1);
    if (i === M.state.cur) return;
    M.state.cur = i;
    M.sel = null;
    persist();
    M.emit('level');
    M.emit('change', {});
    M.emit('select');
  };
  /** Ajoute un étage et l'affiche. @param {string} mode 'empty' : vide ; 'all' : avec tous les murs du niveau affiché ; sinon ses seuls murs extérieurs */
  M.addLevel = function (mode) {
    const s = M.state, src = M.level, d = M.derived;
    const lv = newLevel('Étage ' + s.levels.length, s.settings.wallHeight);
    if (mode !== 'empty') for (const w of src.walls) {
      const wr = d.wallRooms.get(w.id) || {};
      const ext = !!wr.L !== !!wr.R;
      if (mode !== 'all' && !ext) continue;
      const nw = Object.assign(JSON.parse(JSON.stringify(w)), { id: U.uid(), h: lv.height, colorL: s.settings.wallColor, colorR: s.settings.wallColor });
      for (const k of M.HABILLAGE) for (const c of 'LR') delete nw[k + c];
      lv.walls.push(nw);
    }
    s.levels.push(lv);
    s.cur = s.levels.length - 1;
    M.sel = null;
    M.commit();
    M.emit('level');
    M.emit('select');
  };
  /** Retire le niveau i. Il en reste toujours un. */
  M.removeLevel = function (i) {
    const s = M.state;
    if (s.levels.length < 2) return;
    const lv = s.levels[i];
    delete M.bgs[lv.id];
    delete M.bgImgs[lv.id];
    s.levels.splice(i, 1);
    s.cur = U.clamp(s.cur > i ? s.cur - 1 : s.cur, 0, s.levels.length - 1);
    M.sel = null;
    M.commit();
    M.emit('level');
    M.emit('select');
  };
  /** Change la hauteur sous plafond du niveau affiché. Les murs qui avaient l'ancienne hauteur suivent. */
  M.setLevelHeight = function (h) {
    const lv = M.level, old = lv.height;
    lv.height = h;
    for (const w of lv.walls) if (Math.abs(w.h - old) < 0.001) w.h = h;
    // ce qui est fixé au plafond le suit
    for (const f of lv.furniture) if ((S3D.Catalog.get(f.type) || {}).plafond && Math.abs(f.elev + f.h - old) < 0.01) f.elev = U.r3(h - f.h);
  };

  // ------------------------------------------------------------------
  // Requêtes
  // ------------------------------------------------------------------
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

  // ------------------------------------------------------------------
  // Éditions
  // ------------------------------------------------------------------
  // met tout le plan à l'échelle, tous niveaux confondus : murs, positions, escaliers et blocs de structure.
  // Les meubles et les ouvertures gardent leurs dimensions, seule leur position suit.
  M.rescale = function (k) {
    if (!(k > 0) || !isFinite(k) || Math.abs(k - 1) < 1e-6) return false;
    for (const lv of M.state.levels) echelleDuNiveau(lv, k);
    M.commit();
    return true;
  };
  // met un niveau à l'échelle k : murs, positions, notes et plan à décalquer
  function echelleDuNiveau(lv, k) {
    const C = S3D.Catalog;
    for (const w of lv.walls) for (const e of ['a', 'b']) {
      w[e].x *= k;
      w[e].y *= k;
    }
    for (const o of lv.openings) o.pos *= k;
    for (const f of lv.furniture) {
      const d = C.get(f.type);
      f.x = U.r3(f.x * k);
      f.y = U.r3(f.y * k);
      if (d && (d.arch || d.tuyau)) {
        f.w = U.r3(f.w * k);
        f.d = U.r3(f.d * k);
      }
    }
    for (const s of lv.rooms) {
      s.x *= k;
      s.y *= k;
    }
    for (const n of lv.notes) for (const c of ['x', 'y', 'fx', 'fy']) if (n[c] != null) n[c] = U.r3(n[c] * k);
    const bg = M.bgs[lv.id];
    if (bg) {
      bg.x *= k;
      bg.y *= k;
      bg.mpp *= k;
    }
  }
  /** Ajoute un mur au niveau affiché, sans valider : appeler M.commit ensuite. De même pour les ajouts qui suivent. */
  M.addWall = function (a, b, opts) {
    const s = M.state.settings;
    const w = Object.assign({ id: U.uid(), a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, t: s.wallThickness, h: M.level.height, colorL: s.wallColor, colorR: s.wallColor }, opts || {});
    M.walls.push(w);
    return w;
  };
  /** @param {Object} wall @param {string} kind clé de M.OPENINGS @param {number} pos du bout a du mur au milieu de l'ouverture, en mètres */
  M.addOpening = function (wall, kind, pos, opts) {
    const d = M.OPENINGS[kind] || M.OPENINGS.door;
    const o = Object.assign({ id: U.uid(), wall: wall.id, kind, pos, w: d.w, h: d.h, sill: d.sill, hinge: 'a', swing: 1 }, kind === 'door' && d.frame ? { frame: d.frame } : null, opts || {});
    M.openings.push(o);
    return o;
  };
  /** Ouverture posée sur le mur le plus proche de p ; null s'il n'y en a pas à moins de 60 cm. */
  M.addOpeningAt = function (p, kind, opts) {
    const w = M.nearestWall(p, 0.6);
    if (!w) return null;
    return M.addOpening(w, kind, U.dot(U.sub(p, w.a), M.wallDir(w)), opts);
  };
  /** Pose un meuble du catalogue, à la taille et aux couleurs de son modèle. @returns {?Object} null si le modèle est inconnu */
  M.addFurniture = function (type, x, y, opts) {
    const def = S3D.Catalog.get(type);
    if (!def) return null;
    // un modèle de la bibliothèque est copié dans le plan : son fichier reste complet
    if (def.custom && !M.state.custom.some((c) => c.id === type)) M.state.custom.push(Object.assign({}, S3D.Catalog.customModel(type)));
    const f = Object.assign({ id: U.uid(), type, x: U.r3(x), y: U.r3(y), rot: 0, w: def.w, d: def.d, h: def.h, elev: def.plafond ? U.r3(M.level.height - def.h) : def.elev || 0, color: def.c1, color2: def.c2 }, opts || {});
    if (def.fitLevel && !(opts && opts.h)) f.h = U.r3(M.level.height + M.state.settings.slab);
    M.furniture.push(f);
    return f;
  };
  /** Peint toutes les faces de murs qui donnent sur la pièce. */
  M.paintRoom = function (room, color) {
    for (const e of room.edges) {
      const w = M.wallById(e.wall);
      if (w) w['color' + e.side] = color;
    }
  };
  // ---- longueurs saisies au clavier
  // Un bout de mur glisse le long de sa direction ; les murs qui en partent dans une autre direction suivent
  // en bloc (avec leur prolongement), si bien qu'un plan d'équerre le reste.
  function slideNode(key, dir, delta) {
    const keys = new Set([key]);
    for (const w of M.walls) {
      if (U.key(w.a) !== key && U.key(w.b) !== key) continue;
      if (Math.abs(U.cross(M.wallDir(w), dir)) < 0.05) continue;
      M.chainKeys(w).forEach((k) => keys.add(k));
    }
    for (const p of M.endpointsAt(keys)) {
      p.x += dir.x * delta;
      p.y += dir.y * delta;
    }
  }
  // le bout qui bouge est celui de droite / du bas ; « other » choisit l'autre
  const movesStart = (dir, other) => dir.x + dir.y < -1e-6 !== !!other;

  // longueur d'axe d'un mur (d'un nœud à l'autre, au milieu de l'épaisseur)
  M.setWallLength = function (w, len, other) {
    const delta = len - M.wallLen(w), d = M.wallDir(w);
    if (Math.abs(delta) < 0.0005) return;
    if (movesStart(d, other)) slideNode(U.key(w.a), U.mul(d, -1), delta);
    else slideNode(U.key(w.b), d, delta);
  };
  // cote intérieure d'un côté de pièce, de face de mur à face de mur
  M.setRunLength = function (run, newLen, other) {
    const delta = newLen - run.len;
    if (Math.abs(delta) < 0.0005) return;
    if (movesStart(run.dir, other)) slideNode(run.kStart, U.mul(run.dir, -1), delta);
    else slideNode(run.kEnd, run.dir, delta);
  };
  const sensDe = (side) => (side === 'L' ? 1 : -1);
  // le côté de pièce auquel appartient une face de mur (null côté extérieur)
  M.wallRun = function (wallId, side, i) {
    if (i == null) i = M.state.cur;
    const r = (M.derivedOf(i).wallRooms.get(wallId) || {})[side], w = M.wallById(wallId, M.state.levels[i]);
    if (!r || !w) return null;
    const d = M.wallDir(w);
    return r.runs.find((run) => run.wallIds.includes(wallId) && U.dot(run.dir, d) * sensDe(side) > 0) || null;
  };
  /**
   * Côté d'un mur qui ne ferme pas de pièce, de face à face, le long des murs alignés qui le prolongent (un U ouvert, une niche…).
   * Même forme qu'un côté de pièce : M.setRunLength le change.
   * @param {string} wallId @param {string} side 'L' ou 'R', vu depuis le bout « a » du mur
   * @returns {?{len: number, dir: Object, n: Object, p0: Object, p1: Object, kStart: string, kEnd: string, wallIds: string[]}}
   */
  M.faceRun = function (wallId, side) {
    const w = M.wallById(wallId), d = M.derived, j0 = w && d.joints.get(wallId);
    if (!j0) return null;
    const dir = j0.d, file = [w];
    // un nœud où ne passent que deux murs alignés, sans pièce, prolonge la file
    const suivant = (cur, k) => {
      const autres = M.walls.filter((o) => o !== cur && (U.key(o.a) === k || U.key(o.b) === k));
      const o = autres[0];
      return autres.length === 1 && d.joints.has(o.id) && !d.wallRooms.has(o.id) && !file.includes(o) && Math.abs(U.cross(M.wallDir(o), dir)) < 0.02 ? o : null;
    };
    const bout = (x, avant) => (U.dot(M.wallDir(x), dir) > 0 === avant ? 'b' : 'a');
    for (let x = w, o; (o = suivant(x, U.key(x[bout(x, true)]))); x = o) file.push(o);
    for (let x = w, o; (o = suivant(x, U.key(x[bout(x, false)]))); x = o) file.unshift(o);
    // coin d'un bout de la file, du côté demandé
    const coin = (x, avant) => {
      const sens = U.dot(M.wallDir(x), dir) > 0;
      return d.joints.get(x.id)[bout(x, avant) + (sens === (side === 'L') ? 'L' : 'R')];
    };
    const p0 = coin(file[0], false), p1 = coin(file[file.length - 1], true), n = side === 'L' ? j0.n : U.mul(j0.n, -1);
    return {
      len: U.dot(U.sub(p1, p0), dir), dir, n, p0, p1, wallIds: file.map((x) => x.id),
      kStart: U.key(file[0][bout(file[0], false)]), kEnd: U.key(file[file.length - 1][bout(file[file.length - 1], true)]),
    };
  };
  /**
   * Ajoute un nœud sur un mur : le coupe en deux au point de son axe le plus proche de p.
   * @returns {?Object} la seconde moitié ; null trop près d'un bout
   */
  M.splitWall = function (w, p) {
    const L = M.wallLen(w), pr = U.projSeg(p, w.a, w.b);
    if (pr.t * L < 0.05 || (1 - pr.t) * L < 0.05) return null;
    return couper(M.level, w, { x: U.r3(pr.pt.x), y: U.r3(pr.pt.y) });
  };
  /**
   * Bout de mur que rien ne touche : le recule de delta vers l'autre bout.
   * Sert au tracé en cote intérieure, qui compte d'avance un mur voisin à chaque bout.
   * @returns {boolean} faux si un autre mur touche ce point
   */
  M.trimFreeEnd = function (p, delta) {
    const k = U.key(p), touche = M.walls.filter((w) => U.projSeg(p, w.a, w.b).d < 0.002), w = touche[0];
    if (touche.length !== 1 || (U.key(w.a) !== k && U.key(w.b) !== k)) return false;
    const bout = U.key(w.a) === k ? 'a' : 'b', d = U.mul(M.wallDir(w), bout === 'a' ? delta : -delta);
    w[bout] = { x: U.r3(w[bout].x + d.x), y: U.r3(w[bout].y + d.y) };
    if (bout === 'a') for (const o of M.openings) if (o.wall === w.id) o.pos = U.r3(o.pos - delta);
    return true;
  };
  // retourne un mur bout pour bout ; ses faces, ses ouvertures et leurs gonds restent où ils sont
  function retourner(w) {
    const L = M.wallLen(w);
    [w.a, w.b] = [w.b, w.a];
    for (const k of ['color', ...M.HABILLAGE]) {
      const [l, r] = [w[k + 'L'], w[k + 'R']];
      poserHabit(w, k + 'L', r);
      poserHabit(w, k + 'R', l);
    }
    for (const o of M.openings) if (o.wall === w.id) {
      o.pos = U.r3(L - o.pos);
      o.hinge = o.hinge === 'b' ? 'a' : 'b';
      o.swing = -(o.swing || 1);
    }
  }
  /**
   * Les deux murs qu'on peut recoller en ce nœud : seuls à s'y toucher, alignés de part et d'autre, de même épaisseur et hauteur.
   * @returns {?Object[]} null sinon
   */
  M.joinable = function (p) {
    const k = U.key(p), deux = M.walls.filter((w) => U.key(w.a) === k || U.key(w.b) === k);
    if (deux.length !== 2 || M.walls.some((w) => !deux.includes(w) && U.projSeg(p, w.a, w.b).d < 0.002)) return null;
    const [w1, w2] = deux, loin = (w) => (U.key(w.a) === k ? w.b : w.a);
    const alignes = Math.abs(U.cross(M.wallDir(w1), M.wallDir(w2))) < 0.002 && U.dot(U.sub(loin(w1), p), U.sub(loin(w2), p)) < 0;
    return alignes && Math.abs(w1.t - w2.t) < 0.001 && Math.abs(w1.h - w2.h) < 0.001 ? deux : null;
  };
  /**
   * Retire un nœud : recolle les deux murs alignés qui s'y touchent. Le premier garde ses couleurs, il reprend les ouvertures du second.
   * @returns {?Object} le mur qui reste
   */
  M.joinAt = function (p) {
    const deux = M.joinable(p);
    if (!deux) return null;
    const k = U.key(p);
    let [w1, w2] = deux;
    if (U.key(w1.b) !== k && U.key(w2.b) === k) [w1, w2] = [w2, w1];
    if (U.key(w1.b) !== k) retourner(w1);
    if (U.key(w2.a) !== k) retourner(w2);
    const L1 = M.wallLen(w1);
    for (const o of M.openings) if (o.wall === w2.id) {
      o.wall = w1.id;
      o.pos = U.r3(o.pos + L1);
    }
    w1.b = w2.b;
    M.level.walls.splice(M.level.walls.indexOf(w2), 1);
    if (M.sel && M.sel.id === w2.id) M.sel = { kind: 'wall', id: w1.id };
    return w1;
  };
  // le pan de mur qu'on voit : le côté de pièce, prolongé au-dessus des murs bas (murets) qui butent dessus
  function wallPan(wallId, side, i) {
    const run = M.wallRun(wallId, side, i);
    if (!run) return [];
    const lv = M.state.levels[i], room = M.derivedOf(i).wallRooms.get(wallId)[side], h = M.wallById(wallId, lv).h;
    const suite = (a, b) => a.kEnd === b.kStart && U.dot(a.dir, b.dir) > 0.9999 && lv.walls.every((w) => a.wallIds.includes(w.id) || b.wallIds.includes(w.id) || (U.key(w.a) !== a.kEnd && U.key(w.b) !== a.kEnd) || w.h < h - 0.01);
    const pan = [run];
    for (let r; (r = room.runs.find((x) => !pan.includes(x) && suite(x, pan[0]))); ) pan.unshift(r);
    for (let r; (r = room.runs.find((x) => !pan.includes(x) && suite(pan[pan.length - 1], x))); ) pan.push(r);
    return pan;
  }
  M.wallPan = wallPan;
  // étendue du mur vu de face, de coin à coin : x0 = son coin gauche, compté depuis le bout « a » de ce mur vers la droite
  M.wallFace = function (wallId, side, i) {
    if (i == null) i = M.state.cur;
    const w = M.wallById(wallId, M.state.levels[i]), j = M.derivedOf(i).joints.get(wallId), pan = wallPan(wallId, side, i);
    const d = M.wallDir(w), [p, q] = pan.length ? [pan[0].p0, pan[pan.length - 1].p1] : [j['a' + side], j['b' + side]];
    const xs = [p, q].map((c) => U.dot(U.sub(c, w.a), d) * sensDe(side));
    return { x0: Math.min(...xs), len: Math.abs(xs[1] - xs[0]) };
  };
  /** Portes et fenêtres du mur vu de face : { x0, x1, y0, y1 }, comptées depuis son coin gauche et depuis le sol. */
  M.wallTrous = function (wallId, side, i) {
    const lv = M.state.levels[i], w = M.wallById(wallId, lv), d = M.wallDir(w), pan = wallPan(wallId, side, i), { x0 } = M.wallFace(wallId, side, i);
    const murs = new Set(pan.length ? pan.flatMap((r) => r.wallIds) : [wallId]);
    return lv.openings.filter((o) => murs.has(o.wall)).map((o) => {
      const m = M.wallById(o.wall, lv), x = U.dot(U.sub(U.add(m.a, U.mul(M.wallDir(m), o.pos)), w.a), d) * sensDe(side) - x0;
      return { x0: x - o.w / 2, x1: x + o.w / 2, y0: o.sill, y1: o.sill + o.h };
    });
  };
  // Habillage d'une face : parties peintes, papier peint et soubassement. Le même sur tous les murs alignés du même côté de la pièce.
  M.HABILLAGE = ['zones', 'papier', 'soubas'];
  function poserHabit(w, cle, v) {
    if (v && v.length !== 0) w[cle] = JSON.parse(JSON.stringify(v));
    else delete w[cle];
  }
  /** @param {string} quoi une clé de M.HABILLAGE @param {?Object} v null ou [] pour retirer */
  M.setWallHabit = function (wallId, side, quoi, v) {
    const pan = wallPan(wallId, side, M.state.cur);
    if (!pan.length) return poserHabit(M.wallById(wallId), quoi + side, v);
    for (const run of pan) for (const id of run.wallIds) {
      const w = M.wallById(id);
      poserHabit(w, quoi + (U.dot(run.dir, M.wallDir(w)) > 0 ? 'L' : 'R'), v);
    }
  };
  /** Le même habillage sur toutes les faces qui donnent sur la pièce. */
  M.setRoomHabit = function (room, quoi, v) {
    for (const e of room.edges) poserHabit(M.wallById(e.wall), quoi + e.side, v);
  };
  // écart d'un mur à l'horizontale ou à la verticale la plus proche, en mètres sur sa longueur
  M.wallSkew = function (w) {
    return Math.min(Math.abs(w.b.x - w.a.x), Math.abs(w.b.y - w.a.y));
  };
  // remet un mur à l'horizontale ou à la verticale en déplaçant un seul de ses bouts
  M.squareWall = function (w, other) {
    const d = M.wallDir(w), mv = movesStart(d, other) ? w.a : w.b, fix = mv === w.a ? w.b : w.a;
    const horiz = Math.abs(d.x) >= Math.abs(d.y), x = fix.x, y = fix.y;
    for (const p of M.endpointsAt(new Set([U.key(mv)]))) {
      if (horiz) p.y = y;
      else p.x = x;
    }
  };
})();
