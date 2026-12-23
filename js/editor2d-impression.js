/* Éditeur 2D : dessine le plan à l'échelle sur une feuille, avec son bas de page, et en fait un PDF */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor, C = S3D.Catalog, P = S3D.Impression;
  const { ctx, etat, segments, drawPlan, drawNord, surFeuille } = E.base;
  const PX = 96 / 25.4, DPI = 220, ENCRE = '#2c333d'; // PX : pixels par mm de feuille

  // cadre d'un niveau : murs avec leur épaisseur, meubles, et milieu des notes
  function cadre(i) {
    const lv = M.state.levels[i], pts = [...M.derivedOf(i).joints.values()].flatMap((j) => j.poly).concat(lv.furniture.flatMap((f) => M.furnCorners(f)), lv.notes);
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

  // rend la largeur du texte
  const ecrit = (s, x, y, taille, align, gras) => {
    ctx.font = (gras ? '600 ' : '') + taille + 'px system-ui, "Segoe UI", sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ENCRE;
    ctx.fillText(s, x, y);
    return ctx.measureText(s).width;
  };
  function piedDePage(f, echelle) {
    const g = P.MARGE * PX, d = (f.w - P.MARGE) * PX, bas = (f.h - P.MARGE) * PX, haut = bas - P.PIED * PX;
    ctx.strokeStyle = ENCRE;
    ctx.lineWidth = 1;
    segments([g, haut, d, haut]);
    const l1 = haut + 6 * PX, l2 = haut + 13 * PX;
    ecrit(M.state.name, g, l1, 15, 'left', true);
    const gauche = ecrit(M.level.name + ' · ' + U.fmtArea(M.totalArea()) + ' (loi Carrez : ' + U.fmtArea(M.totalCarrez()) + ') · ' + new Date().toLocaleDateString('fr-FR'), g, l2, 11, 'left');
    drawNord(d - ecrit('Échelle 1/' + echelle, d, l1, 15, 'right', true) - 28, l1 + 2);
    const droite = ecrit('Imprimer à 100 %, sans ajuster à la page', d, l2, 11, 'right');
    // règle : un nombre rond de mètres, d'environ 5 cm sur la feuille, entre les deux textes
    const m = [1, 2, 5, 10].find((x) => (x * 1000) / echelle >= 40) || 10, l = ((m * 1000) / echelle) * PX, x0 = (g + gauche + d - droite - l) / 2;
    ctx.fillRect(x0, l2 - 3, l / 2, 5);
    ctx.strokeRect(x0, l2 - 3, l, 5);
    ecrit('0', x0, l1 + 6, 10, 'center');
    ecrit(m + ' m', x0 + l, l1 + 6, 10, 'center');
  }
  function page(i, format, echelle) {
    const b = cadre(i), f = P.feuille(format, echelle, b.w, b.h), scale = (1000 / echelle) * PX;
    M.state.cur = i;
    const vue = { scale, ox: (f.w * PX) / 2 - ((b.x0 + b.x1) / 2) * scale, oy: ((f.h - P.PIED) * PX) / 2 - ((b.y0 + b.y1) / 2) * scale };
    const m = P.MARGE * PX;
    etat.zone = { x0: m, y0: m, x1: f.w * PX - m, y1: (f.h - P.PIED) * PX - m - 6 };
    const url = surFeuille(f.w * PX, f.h * PX, DPI / 96, vue, () => {
      drawPlan();
      piedDePage(f, echelle);
    });
    return enPage(url, f);
  }
  const enPage = (img, f) => ({ jpeg: Uint8Array.from(atob(img.data.split(',')[1]), (c) => c.charCodeAt(0)), px: img.px, py: img.py, w: f.w, h: f.h });
  // légende et quantités de l'électricité, en A4 debout
  function pagesElec(niveaux) {
    const PAR_PAGE = 24, LIGNE = 9.5 * PX, f = { w: 210, h: 297 }, m = 18 * PX, d = f.w * PX - m, lignes = S3D.Inventaire.electricite(niveaux), pages = [];
    const col = { symbole: m + 6 * PX, nom: m + 18 * PX, hauteur: d - 26 * PX, n: d };
    for (let i = 0; i < lignes.length; i += PAR_PAGE) pages.push(enPage(surFeuille(f.w * PX, f.h * PX, DPI / 96, {}, () => {
      ecrit('Électricité', m, m, 18, 'left', true);
      ecrit(M.state.name + (niveaux.length > 1 ? '' : ' · ' + M.state.levels[niveaux[0]].name) + ' · ' + new Date().toLocaleDateString('fr-FR'), m, m + 7 * PX, 11, 'left');
      let y = m + 18 * PX;
      for (const [s, x, align] of [['Symbole', m, 'left'], ['Hauteur du sol', col.hauteur, 'right'], ['Quantité', col.n, 'right']]) ecrit(s, x, y, 10, align, true);
      for (const l of lignes.slice(i, i + PAR_PAGE)) {
        ctx.strokeStyle = '#d9d6cf';
        ctx.lineWidth = 0.8;
        segments([m, y + LIGNE / 2, d, y + LIGNE / 2]);
        y += LIGNE;
        const def = C.get(l.type), g = { type: l.type, w: def.w, d: def.d, h: def.h, rot: 0, color: def.c1 }, k = 100;
        ctx.save();
        ctx.translate(col.symbole, y);
        ctx.scale(k, k);
        ctx.translate(0, -C.centreElec(g, 1 / k).y);
        C.draw2d(ctx, g, 1 / k, def);
        ctx.restore();
        ecrit(l.nom, col.nom, y, 12, 'left');
        ecrit(def.plafond ? 'Plafond' : l.hauteur + ' cm', col.hauteur, y, 12, 'right');
        ecrit(String(l.n), col.n, y, 12, 'right', true);
      }
    }), f));
    return pages;
  }
  /**
   * Le plan à l'échelle, une page par niveau, puis les quantités de l'électricité s'il y en a. Tout se dessine dans le canvas du plan, remis en état avant de rendre la main.
   * @param {number[]} niveaux @param {string} format 'A4' ou 'A3' @param {number} echelle 50 pour 1/50
   * @param {{meubles: boolean, elec: boolean, notes: boolean}} [montrer] tout par défaut
   * @returns {Uint8Array} fichier PDF
   */
  E.toPDF = function (niveaux, format, echelle, montrer) {
    const cur = M.state.cur, sel = M.sel, hover = etat.hover;
    M.sel = etat.hover = null;
    etat.montrer = Object.assign({ meubles: true, elec: true, notes: true }, montrer);
    etat.export = 'feuille';
    try {
      const pages = niveaux.map((i) => page(i, format, echelle));
      return P.pdf(etat.montrer.elec ? pages.concat(pagesElec(niveaux)) : pages);
    } finally {
      M.state.cur = cur;
      etat.montrer = etat.zone = null;
      M.sel = sel;
      etat.hover = hover;
      etat.export = false;
      E.draw();
    }
  };
})();
