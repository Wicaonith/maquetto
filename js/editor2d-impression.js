/* Éditeur 2D : dessine le plan à l'échelle sur une feuille, avec son bas de page, et en fait un PDF */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor, C = S3D.Catalog, P = S3D.Impression, F = S3D.Face, V = () => S3D.View3D;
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
  const date = () => new Date().toLocaleDateString('fr-FR');
  const surfaces = () => M.level.name + ' · ' + U.fmtArea(M.totalArea()) + ' (loi Carrez : ' + U.fmtArea(M.totalCarrez()) + ')';
  // le pied de page : nom du plan, sous-titre et date à gauche, échelle et flèche du nord à droite, règle graduée au milieu
  function piedDePage(f, echelle, sousTitre, nord) {
    const g = P.MARGE * PX, d = (f.w - P.MARGE) * PX, bas = (f.h - P.MARGE) * PX, haut = bas - P.PIED * PX;
    ctx.strokeStyle = ENCRE;
    ctx.lineWidth = 1;
    segments([g, haut, d, haut]);
    const l1 = haut + 6 * PX, l2 = haut + 13 * PX;
    ecrit(M.state.name, g, l1, 15, 'left', true);
    const gauche = ecrit(sousTitre + ' · ' + date(), g, l2, 11, 'left');
    const titre = ecrit('Échelle 1/' + echelle, d, l1, 15, 'right', true);
    if (nord) drawNord(d - titre - 28, l1 + 2);
    const droite = ecrit('Imprimer à 100 %, sans ajuster à la page', d, l2, 11, 'right');
    // règle : un nombre rond de mètres, d'environ 5 cm sur la feuille, entre les deux textes
    const m = [1, 2, 5, 10].find((x) => (x * 1000) / echelle >= 40) || 10, l = ((m * 1000) / echelle) * PX, x0 = (g + gauche + d - droite - l) / 2;
    ctx.fillRect(x0, l2 - 3, l / 2, 5);
    ctx.strokeRect(x0, l2 - 3, l, 5);
    ecrit('0', x0, l1 + 6, 10, 'center');
    ecrit(m + ' m', x0 + l, l1 + 6, 10, 'center');
  }
  // la page du niveau i : son titre en haut, le plan centré, à l'échelle, puis le pied de page
  function page(i, format, echelle, titre) {
    const b = cadre(i), f = P.feuille(format, echelle, b.w, b.h), scale = (1000 / echelle) * PX;
    M.state.cur = i;
    const vue = { scale, ox: (f.w * PX) / 2 - ((b.x0 + b.x1) / 2) * scale, oy: ((f.h - P.PIED) * PX) / 2 - ((b.y0 + b.y1) / 2) * scale };
    const m = P.MARGE * PX;
    etat.zone = { x0: m, y0: m, x1: f.w * PX - m, y1: (f.h - P.PIED) * PX - m - 6 };
    const url = surFeuille(f.w * PX, f.h * PX, DPI / 96, vue, () => {
      drawPlan();
      ecrit(M.level.name + ' · ' + titre, m, 8 * PX, 15, 'left', true);
      piedDePage(f, echelle, surfaces(), true);
    });
    return enPage(url, f);
  }
  const enPage = (img, f) => ({ jpeg: Uint8Array.from(atob(img.data.split(',')[1]), (c) => c.charCodeAt(0)), px: img.px, py: img.py, w: f.w, h: f.h });
  const RESEAUX = { elec: 'Électricité', eau: 'Plomberie' };
  // légende et quantités de l'électricité ou de la plomberie, en A4 debout
  function pagesReseau(quoi, niveaux) {
    const PAR_PAGE = 24, LIGNE = 9.5 * PX, f = { w: 210, h: 297 }, m = 18 * PX, d = f.w * PX - m, lignes = S3D.Inventaire.reseau(quoi, niveaux), pages = [];
    const col = { symbole: m + 6 * PX, nom: m + 18 * PX, hauteur: d - 26 * PX, n: d };
    for (let i = 0; i < lignes.length; i += PAR_PAGE) pages.push(enPage(surFeuille(f.w * PX, f.h * PX, DPI / 96, {}, () => {
      ecrit(RESEAUX[quoi], m, m, 18, 'left', true);
      ecrit(M.state.name + (niveaux.length > 1 ? '' : ' · ' + M.state.levels[niveaux[0]].name) + ' · ' + date(), m, m + 7 * PX, 11, 'left');
      let y = m + 18 * PX;
      for (const [s, x, align] of [['Symbole', m, 'left'], ['Hauteur du sol', col.hauteur, 'right'], ['Quantité', col.n, 'right']]) ecrit(s, x, y, 10, align, true);
      for (const l of lignes.slice(i, i + PAR_PAGE)) {
        ctx.strokeStyle = '#d9d6cf';
        ctx.lineWidth = 0.8;
        segments([m, y + LIGNE / 2, d, y + LIGNE / 2]);
        y += LIGNE;
        const def = C.get(l.type), g = { type: l.type, w: Math.min(def.w, 0.2), d: def.d, h: def.h, rot: 0, color: def.c1, ...(def.tuyau && { w: 0.14, opt: { trace: 'droit' } }) }, k = 100;
        ctx.save();
        ctx.translate(col.symbole, y);
        ctx.scale(k, k);
        if (def.reseau) ctx.translate(0, -C.centrePoint(g, 1 / k).y);
        C.draw2d(ctx, g, 1 / k, def);
        ctx.restore();
        ecrit(l.nom, col.nom, y, 12, 'left');
        if (!def.tuyau) ecrit(def.plafond ? 'Plafond' : def.auSol ? 'Sol' : l.hauteur + ' cm', col.hauteur, y, 12, 'right');
        ecrit(def.tuyau ? U.fmtM(l.long) : String(l.n), col.n, y, 12, 'right', true);
      }
    }), f));
    return pages;
  }
  // murs vus de face, à la plus grande échelle où chacun tient sur une feuille couchée ; null si l'un d'eux est trop grand
  function pagesFaces(faces, format) {
    const [w, h] = P.FORMATS[format], f = { w, h }, m = P.MARGE * PX, W = w * PX - 2 * m, H = (h - P.PIED) * PX - 2 * m - 8;
    for (const echelle of P.ECHELLES) {
      const ech = (1000 / echelle) * PX, rangees = F.ranger(faces.map((x) => E.tailleFace(x, ech)), W, H, 24);
      if (rangees) return rangees.map((r) => enPage(surFeuille(w * PX, h * PX, DPI / 96, {}, () => {
        for (const { k, x, y } of r) E.dessinerFace(ctx, faces[k], m + x, m + y, ech, V().ok ? V().face(faces[k], (ech * DPI) / 96) : null);
        piedDePage(f, echelle, 'Murs vus de face, cotes en cm');
      }), f));
    }
    return null;
  }
  /** PDF de murs vus de face (S3D.Face.lire) ; null si l'un d'eux ne tient pas sur la feuille. */
  E.facesPDF = function (faces, format) {
    const pages = pagesFaces(faces, format);
    return pages && P.pdf(pages);
  };
  // les pages de chaque plan, suivies de ses quantités ; celles d'un plan qui mêle les réseaux viennent à la fin
  function pagesPlans(plans, format, echelle, notes) {
    const vus = Object.keys(RESEAUX).filter((k) => plans.some((p) => p.quoi.includes(k))), faits = new Set();
    const quantites = (k) => {
      faits.add(k);
      return pagesReseau(k, [...new Set(plans.filter((p) => p.quoi.includes(k)).flatMap((p) => p.niveaux))].sort((a, b) => a - b));
    };
    const pages = plans.flatMap((p) => {
      etat.montrer = voir(p.quoi, notes);
      return p.niveaux.map((i) => page(i, format, echelle, p.nom)).concat(RESEAUX[p.id] ? quantites(p.id) : []);
    });
    return pages.concat(vus.filter((k) => !faits.has(k)).flatMap(quantites));
  }
  const voir = (quoi, notes) => ({ meubles: quoi.includes('meubles'), elec: quoi.includes('elec'), eau: quoi.includes('eau'), notes });
  /**
   * Les plans à l'échelle, une page par niveau, avec les quantités de l'électricité et de la plomberie, puis les murs demandés. Tout se dessine dans le canvas du plan, remis en état avant de rendre la main.
   * @param {{id: string, nom: string, quoi: string[], niveaux: number[]}[]} plans choisis dans S3D.Impression.plans
   * @param {string} format 'A4' ou 'A3' @param {number} echelle 50 pour 1/50
   * @param {{notes?: boolean, faces?: Object[]}} [options] notes montrées, sauf avis contraire ; murs vus de face à ajouter
   * @returns {Uint8Array} fichier PDF
   */
  E.toPDF = function (plans, format, echelle, { notes = true, faces = [] } = {}) {
    const cur = M.state.cur, sel = M.sel, hover = etat.hover;
    M.sel = etat.hover = null;
    etat.export = 'feuille';
    try {
      const pages = pagesPlans(plans, format, echelle, notes), tout = voir(plans.flatMap((p) => p.quoi), notes);
      return P.pdf(pages.concat(pagesFaces(faces.map((x) => F.filtrer(x, tout)), format) || []));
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
