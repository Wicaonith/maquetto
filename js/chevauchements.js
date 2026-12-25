/* Meubles qui se chevauchent ou entrent dans un mur.
   On compare les pièces du dessin 3D, pas l'encombrement : une chaise sous une table ou une table basse dans l'angle d'un canapé ne gênent pas. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, T = window.THREE;
  const Ch = (S3D.Chevauchements = {});
  // tapis, escaliers, trémies et formes de construction ne comptent pas ; un meuble sur mesure fait d'un bloc, si
  const compte = (d) => d && !d.hole && !d.flat && !d.reseau && !d.tuyau && (!d.arch || (d.custom && !d.fitLevel));
  // en mètres. TOLERANCE : ce que l'on accepte entre deux meubles entiers ; CONTACT : entre deux de leurs pièces
  const TOLERANCE = 0.03, CONTACT = 0.01, CACHE_MAX = 400;

  /** De combien deux polygones convexes s'enfoncent l'un dans l'autre ; 0 s'ils ne se touchent pas. */
  Ch.enfoncement = function (A, B) {
    let min = Infinity;
    for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
      const n = U.norm(U.perp(U.sub(P[(i + 1) % P.length], P[i])));
      const a = A.map((p) => U.dot(p, n)), b = B.map((p) => U.dot(p, n));
      const q = Math.min(Math.max(...a) - Math.min(...b), Math.max(...b) - Math.min(...a));
      if (q <= 0) return 0;
      min = Math.min(min, q);
    }
    return min;
  };
  // contour convexe d'un nuage de points
  function enveloppe(points) {
    const tri = points.slice().sort((a, b) => a.x - b.x || a.y - b.y), out = [];
    for (const suite of [tri, tri.slice().reverse()]) {
      const l = [];
      for (const q of suite) {
        while (l.length > 1 && U.cross(U.sub(l[l.length - 1], l[l.length - 2]), U.sub(q, l[l.length - 2])) <= 1e-9) l.pop();
        l.push(q);
      }
      l.pop();
      out.push(...l);
    }
    return out;
  }
  // pièces d'un meuble dans son repère : { poly, y0, y1 } ; gardées, car il faut construire le meuble en 3D pour les connaître
  const cache = new Map();
  function pieces(f, def) {
    const k = JSON.stringify([f.type, f.w, f.d, f.h, f.opt, f.cells, def.custom ? C.customModel(f.type) : 0]);
    if (cache.has(k)) return cache.get(k);
    const g = C.build(f, def), out = [], v = new T.Vector3();
    g.updateMatrixWorld(true);
    g.traverse((m) => {
      if (!m.isMesh) return;
      const pos = m.geometry.attributes.position, vus = new Map();
      let y0 = Infinity, y1 = -Infinity;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        y0 = Math.min(y0, v.y);
        y1 = Math.max(y1, v.y);
        const p = { x: U.r3(v.x), y: U.r3(v.z) };
        vus.set(p.x + ',' + p.y, p);
      }
      const poly = enveloppe([...vus.values()]);
      if (poly.length > 2) out.push({ poly, y0, y1 });
      m.geometry.dispose();
    });
    if (cache.size >= CACHE_MAX) cache.clear();
    cache.set(k, out);
    return out;
  }
  // un meuble posé dans le plan : son emprise, et ses pièces calculées à la demande
  function pose(f) {
    const def = C.get(f.type), bas = f.elev || 0, a = U.rad(f.rot || 0);
    let p = null;
    return {
      f, emprise: M.furnCorners(f), y0: bas, y1: bas + f.h,
      get pieces() {
        return (p = p || pieces(f, def).map((x) => ({ poly: x.poly.map((q) => U.add(f, U.rot(q, a))), y0: x.y0 + bas, y1: x.y1 + bas })));
      },
    };
  }
  const enHauteur = (a, b) => Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  const seTouchent = (A, B) => A.some((p) => B.some((q) => enHauteur(p, q) > CONTACT && Ch.enfoncement(p.poly, q.poly) > CONTACT));

  /** Un mur en blocs pleins : ses parties entre les ouvertures, et ce qui reste au-dessus et au-dessous d'elles. */
  Ch.blocs = function (w, j, openings) {
    const L = Math.max(U.dot(U.sub(j.bL, w.a), j.d), U.dot(U.sub(j.bR, w.a), j.d)), out = [];
    const bloc = (s0, s1, y0, y1) => {
      if (s1 - s0 < 0.001 || y1 - y0 < 0.001) return;
      const at = (s, c) => U.add(w.a, U.add(U.mul(j.d, s), U.mul(j.n, (c * w.t) / 2)));
      out.push({ poly: [at(s0, -1), at(s1, -1), at(s1, 1), at(s0, 1)], y0, y1 });
    };
    let s = Math.min(U.dot(U.sub(j.aL, w.a), j.d), U.dot(U.sub(j.aR, w.a), j.d));
    for (const o of openings.filter((x) => x.wall === w.id).sort((a, b) => a.pos - b.pos)) {
      const a = o.pos - o.w / 2, b = o.pos + o.w / 2;
      bloc(s, a, 0, w.h);
      bloc(a, b, 0, o.sill || 0);
      bloc(a, b, (o.sill || 0) + o.h, w.h);
      s = b;
    }
    bloc(s, L, 0, w.h);
    return out;
  };

  /**
   * Meubles d'un niveau qui se gênent.
   * @param {number} [i] niveau, celui qui est affiché par défaut
   * @returns {Map<string, {avec: string[], mur: boolean}>} par meuble : ceux qu'il chevauche, et s'il entre dans un mur
   */
  Ch.chercher = function (i) {
    if (i == null) i = M.state.cur;
    const lv = M.state.levels[i], joints = M.derivedOf(i).joints, out = new Map();
    const note = (id) => out.get(id) || out.set(id, { avec: [], mur: false }).get(id);
    const poses = lv.furniture.filter((f) => compte(C.get(f.type))).map(pose);
    poses.forEach((A, n) => {
      for (const B of poses.slice(n + 1)) {
        if (enHauteur(A, B) < TOLERANCE || Ch.enfoncement(A.emprise, B.emprise) < TOLERANCE || !seTouchent(A.pieces, B.pieces)) continue;
        note(A.f.id).avec.push(B.f.id);
        note(B.f.id).avec.push(A.f.id);
      }
      for (const w of lv.walls) {
        const j = joints.get(w.id);
        if (!j || enHauteur(A, { y0: 0, y1: w.h }) < TOLERANCE || Ch.enfoncement(A.emprise, j.poly) < TOLERANCE) continue;
        const mur = Ch.blocs(w, j, lv.openings).filter((b) => Ch.enfoncement(A.emprise, b.poly) >= TOLERANCE);
        if (seTouchent(A.pieces, mur)) note(A.f.id).mur = true;
      }
    });
    return out;
  };

  // résultat du niveau affiché, refait après chaque changement
  let garde = null;
  M.on('change', () => {
    garde = null;
  });
  Ch.actuels = () => (garde = garde || Ch.chercher());
})();
