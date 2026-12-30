/* Éditeur 2D : outil Mesurer. Deux clics donnent une distance ; les mesures restent affichées jusqu'à Échap ou au changement d'outil */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor;
  const { ACCENT, ctx, etat, view, mouse, keys, toS, tag, readable, segments } = E.base;

  // côtés des murs et des meubles, en segments [a, b] ; leurs bouts sont les coins
  function bords() {
    const polys = [...M.derived.joints.values()].map((j) => j.poly).concat(M.furniture.map((f) => M.furnCorners(f)));
    return polys.flatMap((p) => p.map((a, i) => [a, p[(i + 1) % p.length]]));
  }
  // ouvertures : leurs deux montants, sur chaque face du mur
  function montants() {
    const pts = [];
    for (const o of M.openings) {
      const w = M.wallById(o.wall), j = w && M.derived.joints.get(w.id);
      if (j) for (const s of [-1, 1]) for (const c of [-1, 1]) pts.push(U.add(w.a, U.add(U.mul(j.d, o.pos + (s * o.w) / 2), U.mul(j.n, (c * w.t) / 2))));
    }
    return pts;
  }
  // ce qui attire le point p : un coin, sinon un bord, sinon rien ; `de` : le premier point de la mesure, s'il est posé
  function aimant(p, de) {
    const tol = 11 / view.scale, cotes = bords();
    let best = null, bd = tol;
    // retient q s'il est plus près du curseur que le meilleur point trouvé
    const essaie = (q, genre) => {
      const d = U.dist(p, q);
      if (d < bd) {
        bd = d;
        best = { x: q.x, y: q.y, genre };
      }
    };
    for (const [a] of cotes) essaie(a, 'coin');
    for (const q of montants()) essaie(q, 'coin');
    if (!best && de) for (const [a, b] of cotes) {
      const pr = U.projSeg(de, a, b);
      if (pr.tRaw >= 0 && pr.tRaw <= 1 && pr.d > 0.001) essaie(pr.pt, 'bord');
    }
    if (!best) for (const [a, b] of cotes) essaie(U.projSeg(p, a, b).pt, 'bord');
    return best;
  }
  /**
   * Aimante un point de mesure : coin, sinon bord, sinon tel quel. Alt coupe l'aimantation.
   * Depuis un premier point, un bord attire d'abord à l'endroit le plus proche de ce point : la mesure est alors d'équerre.
   */
  function snapMesure(p, de) {
    if (keys.alt) return { x: p.x, y: p.y };
    const best = aimant(p, de);
    if (best) return best;
    if (!de) return { x: p.x, y: p.y };
    // dans le vide, un trait presque droit est tenu droit
    const a = U.deg(Math.atan2(Math.abs(p.y - de.y), Math.abs(p.x - de.x)));
    return { x: a > 86 ? de.x : p.x, y: a < 4 ? de.y : p.y };
  }
  function mesureBouge(p) {
    etat.snapInfo = snapMesure(p, etat.mesureDe);
  }
  // un clic de l'outil Mesurer : pose le premier point, puis le second, ce qui garde la mesure
  function mesureClic(p) {
    const s = snapMesure(p, etat.mesureDe);
    if (!etat.mesureDe) etat.mesureDe = s;
    else if (U.dist(etat.mesureDe, s) > 0.002) {
      etat.mesures.push([etat.mesureDe, s]);
      etat.mesureDe = null;
    }
    M.emit('tool');
  }

  // une mesure : le trait, ses deux butées et la distance écrite au milieu
  function trait(a, b) {
    const A = toS(a), B = toS(b), d = U.norm(U.sub(B, A)), n = U.perp(d);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 1.6;
    segments([A.x, A.y, B.x, B.y], ...[A, B].map((q) => [q.x - n.x * 6, q.y - n.y * 6, q.x + n.x * 6, q.y + n.y * 6]));
    tag(U.fmtM(U.dist(a, b)), (A.x + B.x) / 2, (A.y + B.y) / 2, { bg: ACCENT, color: '#fff', bold: true, angle: readable(Math.atan2(d.y, d.x)) });
  }
  // les mesures gardées, celle en cours, et le repère du point qui attire (carré sur un coin, rond sur un bord)
  function drawMesures() {
    for (const [a, b] of etat.mesures) trait(a, b);
    const s = etat.snapInfo;
    if (!s || !mouse.inside) return;
    if (etat.mesureDe && U.dist(etat.mesureDe, s) > 0.002) trait(etat.mesureDe, s);
    const p = toS(s);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (s.genre === 'coin') ctx.rect(p.x - 5, p.y - 5, 10, 10);
    else ctx.arc(p.x, p.y, s.genre ? 5 : 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  Object.assign(E.base, { mesureBouge, mesureClic, drawMesures });
})();
