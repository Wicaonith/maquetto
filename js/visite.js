/* Visite à pied : où l'on peut marcher. Les murs arrêtent, les escaliers se montent, les meubles se traversent */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog;
  const Vi = (S3D.Visite = {});
  // en mètres. RAYON : place prise par le visiteur ; MARCHE : ce qu'il enjambe ; CHUTE : au-delà, il s'arrête au bord
  const RAYON = 0.2, MARCHE = 0.4, CHUTE = 0.6, TETE = 1.6, PAS = 0.05, YEUX = 1.62, SOUS_PLAFOND = 0.12;

  // murs, sols, marches et pentes de tous les niveaux, refaits quand le plan change
  let garde = null;
  M.on('change', () => {
    garde = null;
  });
  const dansLePlan = (f, poly) => poly.map((q) => U.add(f, U.rot(q, U.rad(f.rot || 0))));
  // relève ce qui compte pour marcher dans la maquette, niveau par niveau : murs, trémies, marches d'escalier et dessous en pente
  function lire() {
    const niveaux = M.state.levels.map((lv, i) => {
      const d = M.derivedOf(i), base = M.levelBase(i), n = { base, rooms: d.rooms, murs: [], trous: [], marches: [], pentes: [] };
      for (const w of lv.walls) {
        const j = d.joints.get(w.id);
        if (j) for (const b of S3D.Chevauchements.blocs(w, j, lv.openings)) n.murs.push({ poly: b.poly, y0: base + b.y0, y1: base + b.y1 });
      }
      for (const f of lv.furniture) {
        const def = C.get(f.type) || {};
        if (def.hole) n.trous.push(def.contourPlan(f));
        if (def.dessous) n.pentes.push({ poly: M.furnCorners(f), y: (p) => base + def.dessous(f, U.rot(U.sub(p, f), -U.rad(f.rot || 0))) });
        if (def.sym !== 'escalier') continue;
        const p = def.plan(C.opt(f), f), y0 = base + (f.elev || 0);
        for (const m of p.marches) n.marches.push({ poly: dansLePlan(f, m.poly.map(([x, y]) => ({ x, y }))), y: y0 + m.y, pas: f.h / p.n });
      }
      return n;
    });
    // le haut d'un escalier traverse le plancher du dessus, même si la trémie n'est pas posée
    niveaux.forEach((n, i) => {
      if (i) n.trous.push(...niveaux[i - 1].marches.map((m) => m.poly));
    });
    return niveaux;
  }
  const plan = () => (garde = garde || lire());

  /** Hauteur du sol sous les pieds, au point p, pour quelqu'un dont les pieds sont à la hauteur h. null : le vide, ou une marche en travers. */
  Vi.sol = function (p, h) {
    let y = null, barre = false;
    const garderSi = (v, pas) => {
      if (v <= h + pas && v >= h - CHUTE && (y == null || v > y)) y = v;
    };
    plan().forEach((n, i) => {
      for (const m of n.marches) if (U.inPoly(p, m.poly)) {
        const pas = Math.max(MARCHE, m.pas + 0.01);
        garderSi(m.y, pas);
        barre = barre || (m.y > h + pas && m.y < h + TETE);
      }
      // au rez-de-chaussée on peut sortir ; à l'étage, il n'y a de sol que dans les pièces
      const dedans = !i || !n.rooms.length || n.rooms.some((r) => U.inPoly(p, r.poly));
      if (dedans && !(i && n.trous.some((t) => U.inPoly(p, t)))) garderSi(n.base, MARCHE);
    });
    return barre ? null : y;
  };

  // bord d'un polygone le plus proche de p, et de combien il faut s'en écarter pour laisser passer le visiteur
  function gene(p, poly) {
    let d = Infinity, pt = null;
    poly.forEach((a, i) => {
      const q = U.projSeg(p, a, poly[(i + 1) % poly.length]);
      if (q.d < d) [d, pt] = [q.d, q.pt];
    });
    const dedans = U.inPoly(p, poly), manque = dedans ? RAYON + d : RAYON - d;
    if (manque <= 1e-6 || d < 1e-9) return null;
    return U.mul(U.norm(dedans ? U.sub(pt, p) : U.sub(p, pt)), manque);
  }
  const murs = (h) => plan().flatMap((n) => n.murs).filter((m) => m.y1 > h + MARCHE && m.y0 < h + TETE);
  const gener = (p, h) => murs(h).map((m) => gene(p, m.poly)).filter(Boolean);
  // écarte le point des murs : on glisse le long au lieu de rester collé. null s'il n'y a pas la place
  function degager(p, h) {
    for (let k = 0; k < 6; k++) {
      const g = gener(p, h);
      if (!g.length) return p;
      p = U.add(p, g.reduce((a, b) => (Math.hypot(b.x, b.y) > Math.hypot(a.x, a.y) ? b : a)));
    }
    return gener(p, h).some((g) => Math.hypot(g.x, g.y) > 0.02) ? null : p;
  }

  /**
   * Avance de (dx, dy) sur le plan depuis p, où h est la hauteur des pieds.
   * Parti d'un endroit impossible (dans un mur, au-dessus d'un trou), on peut toujours en sortir.
   * @returns {{x: number, y: number, h: number}}
   */
  Vi.avancer = function (p, dx, dy) {
    const n = Math.ceil(Math.hypot(dx, dy) / PAS);
    let q = { x: p.x, y: p.y, h: p.h };
    for (let i = 0; i < n; i++) {
      const coince = gener(q, q.h).some((g) => Math.hypot(g.x, g.y) > 0.03), vide = Vi.sol(q, q.h) == null;
      // un pas de (ex, ey) : la place atteinte et la hauteur du sol, ou null si quelque chose l'empêche
      const essai = (ex, ey) => {
        const brut = U.add(q, { x: ex / n, y: ey / n }), r = coince ? brut : degager(brut, q.h);
        if (!r) return null;
        const h = Vi.sol(r, q.h);
        return h == null && !vide && !coince ? null : { x: r.x, y: r.y, h: h == null ? q.h : h };
      };
      const suite = essai(dx, dy) || essai(dx, 0) || essai(0, dy);
      if (!suite) break;
      q = suite;
    }
    return q;
  };
  /** Hauteur des yeux : on se baisse sous une pente. */
  Vi.yeux = function (p) {
    let y = p.h + YEUX;
    for (const n of plan()) for (const s of n.pentes) if (U.inPoly(p, s.poly) && s.y(p) > p.h) y = Math.min(y, s.y(p) - SOUS_PLAFOND);
    return Math.max(y, p.h + 0.5);
  };
  /** Niveau où l'on se trouve : on en change au milieu de l'escalier. */
  Vi.niveau = function (h) {
    const b = plan().map((n) => n.base);
    return b.reduce((k, y, i) => (i && h > (b[i - 1] + y) / 2 ? i : k), 0);
  };
})();
