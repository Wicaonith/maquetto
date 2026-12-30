/* Éditeur 2D : dessine un plan qui n'est pas ouvert, avec ses différences en couleur */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor;
  const { ctx, etat, toS, polyPath, segments, drawPlan, versCanvas } = E.base;

  const coins = (p) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => U.add(p, U.rot({ x: (i * p.l) / 2, y: (j * p.p) / 2 }, p.angle)));
  // marque un meuble qui diffère d'un plan à l'autre : son ancienne place en tirets s'il a bougé, puis son contour à sa place ; choisi : trait plus fort
  function marquer({ place, avant, couleur, choisi }) {
    ctx.strokeStyle = couleur;
    ctx.fillStyle = couleur;
    // d'où il vient : son ancienne place en tirets, et un trait jusqu'à la nouvelle
    if (avant) {
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      polyPath(coins(avant));
      ctx.stroke();
      const a = toS(avant), b = toS(place);
      segments([a.x, a.y, b.x, b.y]);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = choisi ? 4 : 2;
    ctx.beginPath();
    polyPath(coins(place));
    ctx.globalAlpha = choisi ? 0.4 : 0.2;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
  }
  /** Cadre d'un niveau du plan, null s'il est vide ou s'il n'existe pas. */
  E.cadrePlan = (plan, i) => M.avecPlan(plan, () => {
    const lv = M.state.levels[i], pts = lv ? lv.walls.flatMap((w) => [w.a, w.b]).concat(lv.furniture.flatMap((f) => M.furnCorners(f))) : [];
    return pts.length ? U.bbox(pts) : null;
  });
  /**
   * @param {HTMLCanvasElement} cible @param {number} W @param {number} H taille à l'écran @param {number} densite
   * @param {{scale: number, ox: number, oy: number}} vue @param {Object} plan lu par M.lirePlan, à son niveau `cur`
   * @param {{place: Object, avant: ?Object, couleur: string, choisi: boolean}[]} marques @param {boolean} cotes
   */
  E.dessinerPlan = function (cible, W, H, densite, vue, plan, marques, cotes) {
    const { hover } = etat;
    Object.assign(etat, { hover: null, export: 'vue', montrer: { meubles: true, elec: true, eau: true, notes: true, cotes } });
    try {
      M.avecPlan(plan, () => versCanvas(cible, W, H, densite, vue, () => {
        drawPlan();
        marques.forEach(marquer);
      }));
    } finally {
      Object.assign(etat, { hover, export: false, montrer: null });
    }
  };
})();
