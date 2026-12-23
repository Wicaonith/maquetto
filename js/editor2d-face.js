/* Éditeur 2D : dessine un mur vu de face, avec ses cotes en centimètres. Sert à la fenêtre « Vue de face » et au PDF */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, E = S3D.Editor, F = S3D.Face;
  const ENCRES = { elec: '#1d4f91', eau: '#7a4a12' };
  const ENCRE = '#2c333d', COTE = '#5a6270', LIGNE = 20, TITRE = 24, AIR = 8; // en pixels de feuille ; LIGNE : entre deux lignes de cotes
  const police = (taille, gras) => (gras ? '600 ' : '') + taille + 'px system-ui, "Segoe UI", sans-serif';
  const cm = (m) => String(U.cm(m)).replace('.', ',');

  /** Place prise autour du mur par le titre et les cotes, en pixels. */
  E.margesFace = function (f) {
    const c = F.cotes(f);
    return { c, haut: TITRE + (c.haut ? LIGNE + 6 : 0) + AIR, bas: AIR + LIGNE * (1 + !!c.sol + !!c.elec + !!c.eau) + 6, gauche: AIR + LIGNE * (1 + !!c.baies) + 6, droite: AIR + (c.meubles ? LIGNE + 6 : 0) };
  };
  /** Taille du dessin entier. @param {number} echelle pixels par mètre */
  E.tailleFace = function (f, echelle) {
    const m = E.margesFace(f), { ctx } = E.base;
    ctx.save();
    ctx.font = police(13, true);
    const titre = ctx.measureText(f.nom).width;
    ctx.restore();
    return { w: m.gauche + Math.max(f.len * echelle + m.droite, titre + 4), h: m.haut + f.h * echelle + m.bas };
  };

  // ligne de cotes : un trait, une barre oblique à chaque point, et la mesure entre deux. debout : de bas en haut ;
  // autre : où vont les mesures trop larges pour leur place
  function ligneDeCotes(ctx, points, ech, x, y, debout, autre = 11) {
    ctx.save();
    ctx.translate(x, y);
    if (debout) ctx.rotate(-Math.PI / 2);
    ctx.strokeStyle = COTE;
    ctx.fillStyle = COTE;
    ctx.lineWidth = 0.8;
    ctx.font = police(10);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.beginPath();
    ctx.moveTo(points[0] * ech, 0);
    ctx.lineTo(points[points.length - 1] * ech, 0);
    for (const p of points) {
      ctx.moveTo(p * ech - 3, 3);
      ctx.lineTo(p * ech + 3, -3);
    }
    ctx.stroke();
    // celles qui se suivent alternent
    let ailleurs = false;
    points.slice(1).forEach((b, k) => {
      const a = points[k], texte = cm(b - a), serre = ctx.measureText(texte).width > (b - a) * ech - 3;
      ailleurs = serre && !ailleurs;
      ctx.fillText(texte, ((a + b) / 2) * ech, ailleurs ? autre : -4);
    });
    ctx.restore();
  }
  // sans la 3D : de simples cadres
  function cadres(ctx, f, X, Y, ech) {
    ctx.strokeStyle = COTE;
    ctx.lineWidth = 1;
    for (const m of f.ouvertures.concat(f.meubles)) {
      ctx.fillStyle = m.o ? '#ffffff' : '#ece8e0';
      ctx.fillRect(X(m.x0), Y(m.y1), (m.x1 - m.x0) * ech, (m.y1 - m.y0) * ech);
      ctx.strokeRect(X(m.x0), Y(m.y1), (m.x1 - m.x0) * ech, (m.y1 - m.y0) * ech);
    }
  }
  /**
   * @param {CanvasRenderingContext2D} ctx @param {Object} f face, déjà filtrée @param {number} x @param {number} y coin haut gauche du dessin
   * @param {number} echelle pixels par mètre @param {?HTMLCanvasElement} image rendue par V.face
   */
  E.dessinerFace = function (ctx, f, x, y, echelle, image) {
    const m = E.margesFace(f), { c } = m, X = (v) => x + m.gauche + v * echelle, Y = (v) => y + m.haut + (f.h - v) * echelle;
    ctx.save();
    ctx.fillStyle = ENCRE;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = police(13, true);
    ctx.fillText(f.nom, x + m.gauche, y + TITRE / 2);
    ctx.save();
    // le mur et ce qu'il porte ne dépassent ni des coins, ni du plafond
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0));
    for (const [x1, y1, x2, y2] of f.plafond) {
      ctx.lineTo(X(x1), Y(y1));
      ctx.lineTo(X(x2), Y(y2));
    }
    ctx.lineTo(X(f.len), Y(0));
    ctx.closePath();
    ctx.save();
    ctx.clip();
    if (image) {
      // au pixel près, sinon l'image est floue
      const k = ctx.getTransform().a, net = (v) => Math.round(v * k) / k;
      ctx.drawImage(image, net(X(0)), net(Y(f.h)), net(f.len * echelle), net(f.h * echelle));
    } else cadres(ctx, f, X, Y, echelle);
    ctx.restore();
    ctx.strokeStyle = ENCRE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
    if (c.haut) ligneDeCotes(ctx, c.haut, echelle, X(0), Y(f.h) - AIR, false, -14);
    let bas = Y(0) + LIGNE;
    for (const l of [c.sol, c.elec, c.eau, [0, f.len]]) if (l) {
      ligneDeCotes(ctx, l, echelle, X(0), bas);
      bas += LIGNE;
    }
    if (c.baies) ligneDeCotes(ctx, c.baies, echelle, X(0) - AIR, Y(0), true);
    ligneDeCotes(ctx, [0, f.h], echelle, X(0) - AIR - (c.baies ? LIGNE : 0), Y(0), true);
    if (c.meubles) ligneDeCotes(ctx, c.meubles, echelle, X(f.len) + LIGNE, Y(0), true);
    // hauteur de chaque prise ou arrivée d'eau, à son axe ; le point se voit même derrière un meuble
    ctx.font = police(10, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    const poses = [];
    for (const e of f.meubles.filter((q) => q.reseau).sort((a, b) => a.y1 - b.y1)) {
      const t = (e.sigle ? e.sigle + ' · ' : '') + (e.auSol ? 'sol' : 'h ' + cm((e.y0 + e.y1) / 2)), px = X((e.x0 + e.x1) / 2), l = ctx.measureText(t).width / 2 + 2;
      ctx.fillStyle = ENCRES[e.reseau];
      ctx.beginPath();
      ctx.arc(px, Y((e.y0 + e.y1) / 2), 2.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();
      // deux textes au même endroit : le plus haut monte
      let py = Y(e.y1) - 3;
      for (let q; (q = poses.find((p) => Math.abs(p.x - px) < p.l + l && Math.abs(p.y - py) < 12)); ) py = q.y - 12;
      poses.push({ x: px, y: py, l });
      ctx.strokeText(t, px, py);
      ctx.fillText(t, px, py);
    }
    ctx.restore();
  };
})();
