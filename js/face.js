/* Un mur vu de face : ce qui est dessus ou contre, et ses cotes. Le dessin est dans editor2d-face.js.
   Tout se compte en mètres depuis le coin bas gauche du mur, tel qu'on le voit depuis la pièce : x vers la droite, y vers le haut. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog;
  const F = (S3D.Face = {});
  const PRES = 0.2, HAUT = 1; // PRES : un meuble à moins de 20 cm du mur est « contre » lui ; HAUT : au-dessus, il se cote en haut

  // repère d'une face : o son coin bas gauche dans le plan, u vers la droite, n vers celui qui regarde.
  // le(p) : distance de p au coin, le long du mur ; devant(p) : distance au mur ; point(x, e) : le point du plan à x du coin et à e devant le mur
  function repere(wallId, side, i) {
    const w = M.wallById(wallId, M.state.levels[i]), sens = side === 'L' ? 1 : -1, { x0, len } = M.wallFace(wallId, side, i);
    const u = U.mul(M.wallDir(w), sens), n = U.mul(M.derivedOf(i).joints.get(wallId).n, sens), o = U.add(w.a, U.add(U.mul(n, w.t / 2), U.mul(u, x0)));
    return { o, u, n, len, le: (p) => U.dot(U.sub(p, o), u), devant: (p) => U.dot(U.sub(p, o), n), point: (x, e) => U.add(o, U.add(U.mul(u, x), U.mul(n, e))) };
  }
  // les murs alignés qui font la face, et leurs ouvertures
  function mursEtBaies(ids, lv, joints, r) {
    const murs = [], ouvertures = [];
    for (const id of ids) {
      const w = M.wallById(id, lv), j = joints.get(id), s = U.dot(M.wallDir(w), r.u) > 0 ? 'L' : 'R', xs = [r.le(j['a' + s]), r.le(j['b' + s])];
      murs.push({ w, x0: Math.max(0, Math.min(...xs)), x1: Math.min(r.len, Math.max(...xs)) });
      for (const x of lv.openings.filter((q) => q.wall === id)) {
        const c = r.le(U.add(w.a, U.mul(M.wallDir(w), x.pos)));
        ouvertures.push({ o: x, x0: c - x.w / 2, x1: c + x.w / 2, y0: x.sill || 0, y1: (x.sill || 0) + x.h });
      }
    }
    return { murs, ouvertures };
  }
  // ce que la face retient d'un meuble : sa place le long du mur, de x0 à x1, et en hauteur, de y0 à y1
  const meubleDeFace = (f, def, x0, x1) => ({ f, reseau: def.reseau || null, tuyau: def.tuyau || null, auSol: !!def.auSol, sigle: def.sigle || '', x0, x1, y0: f.elev || 0, y1: (f.elev || 0) + f.h });
  // les meubles contre la face, et les toits en pente, qui abaissent le plafond
  function contre(lv, r) {
    const meubles = [], pentes = [];
    for (const f of lv.furniture) {
      const def = C.get(f.type);
      if (!def || def.hole || def.flat || def.toiture || def.enterre) continue;
      if (def.dessous) {
        pentes.push({ f, def });
        continue;
      }
      const coins = M.furnCorners(f), xs = coins.map((p) => r.le(p)), es = coins.map((p) => r.devant(p)), a = Math.min(...xs), b = Math.max(...xs);
      if (Math.min(...es) <= PRES && Math.max(...es) > 0.005 && Math.min(b, r.len) - Math.max(a, 0) > 0.02) meubles.push(meubleDeFace(f, def, a, b));
    }
    return { meubles, pentes };
  }
  // nom d'une face : sa pièce, et le côté du plan où est le mur
  function nomDe(piece, n) {
    const cote = Math.abs(n.y) >= Math.abs(n.x) ? (n.y > 0 ? 'en haut' : 'en bas') : n.x > 0 ? 'à gauche' : 'à droite';
    return (piece ? (piece.seed && piece.seed.name) || 'Pièce sans nom' : 'Dehors') + ', mur ' + cote + ' du plan';
  }
  /**
   * @param {string} wallId @param {string} side 'L' ou 'R' @param {number} [i] niveau
   * @returns {{i: number, nom: string, len: number, h: number, u: Object, n: Object, o: Object, murs: Object[], ouvertures: Object[], meubles: Object[], plafond: number[][]}}
   *   o : coin bas gauche dans le plan ; u : vers la droite ; n : vers celui qui regarde ; plafond : traits [x1, y1, x2, y2]
   */
  F.lire = function (wallId, side, i = M.state.cur) {
    const lv = M.state.levels[i], { joints, wallRooms } = M.derivedOf(i), r = repere(wallId, side, i);
    const pan = M.wallPan(wallId, side, i).flatMap((x) => x.wallIds);
    const { murs, ouvertures } = mursEtBaies(pan.length ? pan : [wallId], lv, joints, r), { meubles, pentes } = contre(lv, r);
    const piece = (wallRooms.get(wallId) || {})[side], plafond = profil(murs, piece ? piece.ceil : 0, pentes, r.point, r.len);
    return { i, nom: nomDe(piece, r.n), len: r.len, h: Math.max(...plafond.flatMap(([, y1, , y2]) => [y1, y2])), u: r.u, n: r.n, o: r.o, murs, ouvertures, meubles, plafond };
  };
  // plafond le long du mur, abaissé là où un toit en pente le coupe ; sans pièce, le haut du mur. Un muret laisse voir au-dessus de lui
  // point(x, e) : à x du coin et à e devant le mur
  function profil(murs, ceil, pentes, point, len) {
    const BORD = 0.02; // une pente posée à deux centimètres du mur le touche
    const bornes = [0, len, ...murs.flatMap((m) => [m.x0, m.x1])], sous = ({ f, def }, p) => {
      const q = U.rot(U.sub(p, f), -U.rad(f.rot || 0));
      return Math.abs(q.x) <= f.w / 2 + BORD && Math.abs(q.y) <= f.d / 2 + BORD ? def.dessous(f, q) : Infinity;
    };
    for (const { f } of pentes) {
      const c = M.furnCorners(f);
      c.forEach((p, k) => {
        const r = U.segInter(point(0, 0.01), point(len, 0.01), p, c[(k + 1) % 4]);
        if (r) bornes.push(r.t * len);
      });
    }
    const b = [...new Set(bornes.map(U.r3))].sort((x, y) => x - y), haut = (x) => {
      const m = murs.find((q) => x >= q.x0 - 0.001 && x <= q.x1 + 0.001);
      return Math.min(ceil || (m ? m.w.h : 0), ...pentes.map((q) => sous(q, point(x, 0))));
    };
    return b.slice(1).map((x1, k) => [b[k], haut(b[k] + 0.001), x1, haut(x1 - 0.001)]).filter(([a, , x]) => x - a > 0.002);
  }

  /** Les murs d'un niveau vus de l'intérieur, pièce par pièce. Un mur nu est laissé de côté. */
  F.pieces = (i = M.state.cur) => M.derivedOf(i).rooms.filter((r) => !M.isExt(r)).map((r) => {
    const vus = new Set(), faces = [], noms = new Map();
    for (const run of r.runs) {
      const id = run.wallIds[0], side = U.dot(run.dir, M.wallDir(M.wallById(id, M.state.levels[i]))) > 0 ? 'L' : 'R';
      if (vus.has(run)) continue;
      M.wallPan(id, side, i).forEach((x) => vus.add(x));
      const f = F.lire(id, side, i);
      if (f.len < 0.2 || !(f.ouvertures.length + f.meubles.length)) continue;
      noms.set(f.nom, (noms.get(f.nom) || 0) + 1);
      if (noms.get(f.nom) > 1) f.nom += ' (' + noms.get(f.nom) + ')';
      faces.push(f);
    }
    return { nom: M.roomStyle(r).name || 'Pièce de ' + U.fmtArea(r.area), faces };
  }).filter((p) => p.faces.length);
  /** La même face, avec seulement ce qu'on veut voir : { meubles, elec, eau }, tout par défaut. */
  F.filtrer = (f, voir) => Object.assign({}, f, { meubles: f.meubles.filter((m) => voir[m.reseau || m.tuyau || 'meubles'] !== false) });

  // ------------------------------------------------------------------ cotes
  // points d'une ligne de cotes : bornés, dans l'ordre, sans deux points à moins de 1,5 cm
  function chaine(points, fin) {
    const out = [0];
    for (const p of points.filter((x) => x > 0.015 && x < fin - 0.015).sort((a, b) => a - b)) if (p - out[out.length - 1] > 0.015) out.push(p);
    return out.concat(fin);
  }
  const bords = (l, a, b) => l.flatMap((m) => [m[a], m[b]]);
  /**
   * Lignes de cotes, null quand il n'y a rien à y mettre. sol, haut, elec et eau se lisent de gauche à droite, baies et meubles de bas en haut.
   * L'électricité et la plomberie se cotent à l'axe.
   * @returns {{sol: ?number[], haut: ?number[], elec: ?number[], eau: ?number[], baies: ?number[], meubles: ?number[]}}
   */
  F.cotes = function (f) {
    const gros = f.meubles.filter((m) => !m.reseau && !m.tuyau), axes = (quoi) => f.meubles.filter((m) => m.reseau === quoi).map((m) => (m.x0 + m.x1) / 2), tout = gros.concat(f.ouvertures);
    const ligne = (points, fin) => {
      const l = chaine(points, fin);
      return l.length > 2 ? l : null;
    };
    return {
      sol: ligne(bords(tout.filter((m) => m.y0 < HAUT && m.y1 <= f.h + 0.5 && !(m.o && m.y0 > 0.02)), 'x0', 'x1'), f.len),
      haut: ligne(bords(tout.filter((m) => m.y0 >= HAUT || (m.o && m.y0 > 0.02)), 'x0', 'x1'), f.len),
      elec: ligne(axes('elec'), f.len), eau: ligne(axes('eau'), f.len),
      baies: ligne(bords(f.ouvertures, 'y0', 'y1'), f.h), meubles: ligne(bords(gros, 'y0', 'y1'), f.h),
    };
  };

  /**
   * Répartit des dessins sur des feuilles, par rangées. Un petit dessin va dans la première rangée où il reste de la place.
   * @param {{w: number, h: number}[]} boites @param {number} W @param {number} H place sur une feuille @param {number} [ecart] entre deux dessins
   * @returns {?{k: number, x: number, y: number}[][]} par feuille : numéro du dessin et place ; null si l'un d'eux est trop grand
   */
  F.ranger = function (boites, W, H, ecart = 0) {
    const pages = [], rangees = []; // rangee : { page, x, y, h }
    for (const [k, b] of boites.entries()) {
      if (b.w > W || b.h > H) return null;
      let r = rangees.find((q) => q.x + b.w <= W && b.h <= q.h);
      if (!r) {
        const d = rangees[rangees.length - 1], y = d ? d.y + d.h + ecart : 0;
        if (d && y + b.h <= H) r = { page: d.page, x: 0, y, h: b.h };
        else pages.push((r = { page: [], x: 0, y: 0, h: b.h }).page);
        rangees.push(r);
      }
      r.page.push({ k, x: r.x, y: r.y });
      r.x += b.w + ecart;
    }
    return pages;
  };
})();
