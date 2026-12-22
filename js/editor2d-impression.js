/* Éditeur 2D : dessine le plan à l'échelle sur une feuille, avec son bas de page, et en fait un PDF */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor, P = S3D.Impression;
  const { ctx, etat, segments, drawPlan, surFeuille } = E.base;
  const PX = 96 / 25.4, DPI = 220, ENCRE = '#2c333d'; // PX : pixels par mm de feuille

  // cadre d'un niveau : murs avec leur épaisseur, et meubles
  function cadre(i) {
    const pts = [...M.derivedOf(i).joints.values()].flatMap((j) => j.poly).concat(M.state.levels[i].furniture.flatMap((f) => M.furnCorners(f)));
    return pts.length ? U.bbox(pts) : null;
  }
  /** Niveaux qui ont quelque chose à imprimer : { i, w, h } en mètres. */
  E.aImprimer = () => M.state.levels.map((lv, i) => ({ i, b: cadre(i) })).filter((x) => x.b).map(({ i, b }) => ({ i, w: b.w, h: b.h }));

  /** Petite image du niveau affiché, pour « Mes plans » ; '' s'il est vide. */
  E.apercu = function (W = 320, H = 200) {
    const b = cadre(M.state.cur), sel = M.sel, hover = etat.hover;
    if (!b) return '';
    const scale = Math.min((W - 16) / b.w, (H - 16) / b.h, 80);
    M.sel = etat.hover = null;
    etat.export = 'vignette';
    try {
      return surFeuille(W, H, 1, { scale, ox: W / 2 - ((b.x0 + b.x1) / 2) * scale, oy: H / 2 - ((b.y0 + b.y1) / 2) * scale }, drawPlan).data;
    } finally {
      M.sel = sel;
      etat.hover = hover;
      etat.export = false;
      E.draw();
    }
  };

  function piedDePage(f, echelle) {
    const g = P.MARGE * PX, d = (f.w - P.MARGE) * PX, bas = (f.h - P.MARGE) * PX, haut = bas - P.PIED * PX;
    ctx.strokeStyle = ENCRE;
    ctx.lineWidth = 1;
    segments([g, haut, d, haut]);
    const ecrit = (s, x, y, taille, align, gras) => {
      ctx.font = (gras ? '600 ' : '') + taille + 'px system-ui, "Segoe UI", sans-serif';
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ENCRE;
      ctx.fillText(s, x, y);
    };
    const l1 = haut + 6 * PX, l2 = haut + 13 * PX, milieu = (g + d) / 2;
    ecrit(M.state.name, g, l1, 15, 'left', true);
    ecrit(M.level.name + ' · ' + U.fmtArea(M.totalArea()) + ' · ' + new Date().toLocaleDateString('fr-FR'), g, l2, 11, 'left');
    ecrit('Échelle 1/' + echelle, d, l1, 15, 'right', true);
    ecrit('Imprimer à 100 %, sans ajuster à la page', d, l2, 11, 'right');
    // règle : un nombre rond de mètres, d'environ 5 cm sur la feuille
    const m = [1, 2, 5, 10].find((x) => (x * 1000) / echelle >= 40) || 10, l = ((m * 1000) / echelle) * PX, x0 = milieu - l / 2;
    ctx.fillRect(x0, l2 - 3, l / 2, 5);
    ctx.strokeRect(x0, l2 - 3, l, 5);
    ecrit('0', x0, l1 + 6, 10, 'center');
    ecrit(m + ' m', x0 + l, l1 + 6, 10, 'center');
  }
  function page(i, format, echelle) {
    const b = cadre(i), f = P.feuille(format, echelle, b.w, b.h), scale = (1000 / echelle) * PX;
    M.state.cur = i;
    const vue = { scale, ox: (f.w * PX) / 2 - ((b.x0 + b.x1) / 2) * scale, oy: ((f.h - P.PIED) * PX) / 2 - ((b.y0 + b.y1) / 2) * scale };
    const url = surFeuille(f.w * PX, f.h * PX, DPI / 96, vue, () => {
      drawPlan();
      piedDePage(f, echelle);
    });
    return { jpeg: Uint8Array.from(atob(url.data.split(',')[1]), (c) => c.charCodeAt(0)), px: url.px, py: url.py, w: f.w, h: f.h };
  }
  /**
   * Le plan à l'échelle, une page par niveau. Tout se dessine dans le canvas du plan, remis en état avant de rendre la main.
   * @param {number[]} niveaux @param {string} format 'A4' ou 'A3' @param {number} echelle 50 pour 1/50
   * @returns {Uint8Array} fichier PDF
   */
  E.toPDF = function (niveaux, format, echelle) {
    const cur = M.state.cur, sel = M.sel, hover = etat.hover;
    M.sel = etat.hover = null;
    etat.export = 'feuille';
    try {
      return P.pdf(niveaux.map((i) => page(i, format, echelle)));
    } finally {
      M.state.cur = cur;
      M.sel = sel;
      etat.hover = hover;
      etat.export = false;
      E.draw();
    }
  };
})();
