/* Modèle, éditions : mise à l'échelle, ajouts, longueurs, coupes et jonctions de murs, murs vus de face, habillage */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model;
  const { couper } = M.base;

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
