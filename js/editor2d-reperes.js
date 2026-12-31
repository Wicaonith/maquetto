/* Éditeur 2D : dessin de la sélection et de l'outil en cours, par-dessus le plan */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, E = S3D.Editor;
  const { ACCENT, OPEN_TOOLS, canvas, ctx, etat, view, mouse, toS, effacer, furnHandles, polyPath, tag, readable, segments, drawFurn, drawOpening, drawPlan, drawMesures, drawNoteTool, centreSymbole } = E.base;
  const PAPER = '#fbfaf7', CLAIR = 'rgba(14,143,126,0.45)', ORANGE = '#e07b1a', ETIQUETTE = { bg: ACCENT, color: '#fff' };

  // une poignée, en pixels : un carré blanc cerné, ou un rond si round
  function handle(p, round) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (round) ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
    else ctx.rect(p.x - 4.5, p.y - 4.5, 9, 9);
    ctx.fill();
    ctx.stroke();
  }
  // le rond qui tourne le meuble, en pixels ; actif : sous le curseur ou en train de tourner, il montre ses crans de 15° et l'angle
  function rond({ c, rayon, p }, angle, actif) {
    ctx.save();
    ctx.strokeStyle = ACCENT;
    ctx.beginPath();
    ctx.arc(c.x, c.y, rayon, 0, Math.PI * 2);
    ctx.globalAlpha = actif ? 0.32 : 0.14;
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    if (actif) for (let a = 0; a < 360; a += 15) {
      const u = { x: Math.sin(U.rad(a)), y: -Math.cos(U.rad(a)) }, l = a % 90 ? 3 : 6;
      segments([c.x + u.x * (rayon - l), c.y + u.y * (rayon - l), c.x + u.x * (rayon + l), c.y + u.y * (rayon + l)]);
    }
    ctx.restore();
    handle(p, true);
    if (actif) tag(U.fmt(angle, angle % 1 ? 1 : 0) + '°', c.x, c.y, ETIQUETTE);
  }
  const point = (m) => !!(C.get(m.type) || {}).reseau; // prise, arrivée d'eau…
  const contourMeuble = (m) => {
    ctx.beginPath();
    if (point(m)) {
      const p = toS(centreSymbole(m));
      ctx.arc(p.x, p.y, C.rayonPoint(1 / view.scale) * view.scale * 1.6, 0, Math.PI * 2);
    } else polyPath(M.furnCorners(m));
    ctx.stroke();
  };
  // une prise se décrit par sa hauteur, un meuble par sa taille
  const taille = (m) => ((C.get(m.type) || {}).plafond ? 'au plafond' : (C.get(m.type) || {}).auSol ? 'au sol' : point(m) ? 'à ' + U.fmt(U.cm(m.elev + m.h / 2), 0) + ' cm du sol' : U.cm(m.w) + ' × ' + U.cm(m.d) + ' × ' + U.cm(m.h) + ' cm');

  // meubles qui se chevauchent ou entrent dans un mur ; attend la fin d'un glisser
  function drawChevauchements() {
    if (etat.drag || !M.state.settings.showClash) return;
    ctx.save();
    ctx.strokeStyle = ORANGE;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    for (const id of S3D.Chevauchements.actuels().keys()) contourMeuble(M.furnById(id));
    ctx.restore();
  }

  // ------------------------------------------------------------------ sélection
  function drawHover(sel) {
    const h = etat.hover;
    if (!h || h.kind !== 'furniture' || E.tool !== 'select' || etat.drag || (sel && sel.kind === 'furniture' && sel.id === h.id)) return;
    const m = M.furnById(h.id);
    if (!m) return;
    ctx.strokeStyle = 'rgba(14,143,126,0.55)';
    ctx.lineWidth = 1.5;
    contourMeuble(m);
    const def = C.get(m.type);
    tag((m.name || (def && def.name) || 'Meuble') + ' · ' + (point(m) ? taille(m) : U.cm(m.w) + ' × ' + U.cm(m.d) + ' cm'), mouse.sx, mouse.sy - 22, { bg: 'rgba(40,46,56,0.9)', color: '#fff' });
  }
  // une fonction par sorte d'objet sélectionné (M.sel.kind)
  const SELECTION = {
    wall(sel) {
      const w = M.wallById(sel.id), j = w && M.derived.joints.get(w.id);
      if (!j) return;
      handle(toS(w.a), true);
      handle(toS(w.b), true);
      const m = toS(U.mid(w.a, w.b)), off = (w.t / 2) * view.scale + 26;
      tag('axe ' + U.fmtM(j.L), m.x - j.n.x * off, m.y - j.n.y * off, { ...ETIQUETTE, angle: readable(Math.atan2(j.d.y, j.d.x)) });
    },
    furniture(sel) {
      const m = M.furnById(sel.id);
      if (!m) return;
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 1.6;
      contourMeuble(m);
      for (const h of furnHandles(m)) {
        if (h.type === 'rotate') rond(h, m.rot || 0, etat.anneau || (etat.drag && etat.drag.type === 'rotate'));
        else handle(h.p);
      }
      const cs = M.furnCorners(m).map(toS), by = Math.max(cs[0].y, cs[1].y, cs[2].y, cs[3].y), cx = (cs[0].x + cs[2].x) / 2, tour = furnHandles(m).find((h) => h.type === 'rotate');
      tag(taille(m), cx, tour ? tour.c.y + tour.rayon + 22 : by + 46, ETIQUETTE);
    },
    multi() {
      const liste = M.selFurn();
      if (!liste.length) return;
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 1.6;
      liste.forEach(contourMeuble);
      const b = M.furnBox(liste), p = toS({ x: b.x0, y: b.y0 }), q = toS({ x: b.x1, y: b.y1 });
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(p.x - 6, p.y - 6, q.x - p.x + 12, q.y - p.y + 12);
      ctx.setLineDash([]);
      tag((M.estGroupe(liste) ? 'Groupe · ' : '') + liste.length + ' meubles · ' + U.cm(b.w) + ' × ' + U.cm(b.h) + ' cm', (p.x + q.x) / 2, q.y + 22, ETIQUETTE);
    },
    note(sel) {
      const n = M.noteById(sel.id); // son cadre est déjà en couleur (editor2d-notes.js)
      if (n && n.fx != null) handle(toS({ x: n.fx, y: n.fy }), true);
    },
    // l'espace libre de chaque côté, jusqu'aux coins du mur
    opening(sel) {
      const o = M.openingById(sel.id), w = o && M.wallById(o.wall), j = w && M.derived.joints.get(w.id);
      if (!j) return;
      const r = M.openingRange(w, o.w), gA = o.pos - r.min + 0.02, gB = r.max - o.pos + 0.02;
      const at = (s) => toS({ x: w.a.x + j.d.x * s, y: w.a.y + j.d.y * s });
      const off = (w.t / 2) * view.scale + 14, a = readable(Math.atan2(j.d.y, j.d.x));
      const side = o.kind === 'door' ? -(o.swing < 0 ? -1 : 1) : 1;
      for (const [g, s] of [[gA, o.pos - o.w / 2 - gA / 2], [gB, o.pos + o.w / 2 + gB / 2]]) {
        if (g * view.scale < 30) continue;
        const p = at(s);
        tag(U.fmt(g, 2), p.x + j.n.x * off * side, p.y + j.n.y * off * side, { ...ETIQUETTE, angle: a, size: 10.5 });
      }
    },
    room() {
      const r = M.selRoom();
      if (!r) return;
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      polyPath(r.inner);
      ctx.stroke();
      ctx.setLineDash([]);
    },
  };

  // ------------------------------------------------------------------ outil en cours
  function drawGuides() {
    if (!etat.snapInfo || !etat.snapInfo.guides || !etat.snapInfo.guides.length) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(14,143,126,0.6)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    for (const [a, b] of etat.snapInfo.guides) {
      const A = toS(a), B = toS(b);
      segments([A.x, A.y, B.x, B.y]);
    }
    ctx.restore();
  }
  // l'outil Mur : le mur en cours et le repère du point qui attire (carré sur un bout de mur, grand rond sur un mur, petit rond ailleurs)
  function drawWallTool() {
    const { snapInfo, draft } = etat;
    if (!snapInfo) return;
    const p = toS(snapInfo);
    if (draft) drawWallDraft(toS(draft.from), p);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (snapInfo.node || snapInfo.below) ctx.rect(p.x - 6, p.y - 6, 12, 12);
    else ctx.arc(p.x, p.y, snapInfo.wall ? 7 : 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // le mur qu'on trace, de a à p (à l'écran), avec sa longueur ou celle qu'on tape
  function drawWallDraft(a, p) {
    const { snapInfo, draft, typed } = etat, t = M.state.settings.wallThickness * view.scale, len = U.dist(draft.from, snapInfo);
    ctx.strokeStyle = CLAIR;
    ctx.lineWidth = Math.max(2, t);
    ctx.lineCap = 'butt';
    segments([a.x, a.y, p.x, p.y]);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 1;
    segments([a.x, a.y, p.x, p.y]);
    handle(a, true);
    if (len <= 0.02) return;
    const d = U.norm(U.sub(snapInfo, draft.from)), n = U.perp(d), m = { x: (a.x + p.x) / 2, y: (a.y + p.y) / 2 }, off = t * 0.5 + 16;
    const txt = typed ? typed + (/[.,]/.test(typed) ? ' m' : ' cm') + (M.state.settings.wallLength === 'interieur' ? ' intérieur' : '') + ' ⏎' : U.fmtM(len);
    tag(txt, m.x + n.x * off, m.y + n.y * off, { ...ETIQUETTE, angle: readable(Math.atan2(d.y, d.x)) });
  }
  // l'outil Pièce : la pièce en cours, sinon une croix sous le curseur
  function drawRoomTool() {
    if (etat.roomDraft) return drawRoomDraft(etat.roomDraft);
    if (!etat.snapInfo) return;
    const p = toS(etat.snapInfo);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 1.5;
    segments([p.x - 8, p.y, p.x + 8, p.y], [p.x, p.y - 8, p.x, p.y + 8]);
  }
  // la pièce rectangulaire en cours de tracé : son sol, ses murs à leur épaisseur, ses deux côtés et sa surface
  function drawRoomDraft(r) {
    const a = toS(r.a), b = toS(r.b), t = M.state.settings.wallThickness * view.scale;
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(a.x - b.x), h = Math.abs(a.y - b.y);
    ctx.fillStyle = 'rgba(14,143,126,0.10)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = CLAIR;
    ctx.lineWidth = Math.max(2, t);
    ctx.strokeRect(x - t / 2, y - t / 2, w + t, h + t);
    const ww = Math.abs(r.a.x - r.b.x), hh = Math.abs(r.a.y - r.b.y);
    if (w > 40) tag(U.fmtM(ww), x + w / 2, y - t - 14, ETIQUETTE);
    if (h > 30) tag(U.fmtM(hh), x - t - 16, y + h / 2, { ...ETIQUETTE, angle: -Math.PI / 2 });
    if (w > 70 && h > 40) tag(U.fmtArea(ww * hh), x + w / 2, y + h / 2, { bold: true, color: ACCENT, size: 13 });
  }
  // le meuble ou le groupe qu'on glisse depuis le catalogue, estompé
  function drawDropGhost(g) {
    const def = C.get(g.type), groupe = S3D.Groupes.get(g.type);
    if (!def && !groupe) return;
    ctx.save();
    ctx.globalAlpha = 0.6;
    if (groupe) for (const f of groupe.meubles) drawFurn(Object.assign({}, f, { x: f.x + g.x, y: f.y + g.y }), C.get(f.type));
    else drawFurn({ type: g.type, x: g.x, y: g.y, rot: 0, w: def.w, d: def.d, h: def.h, color: def.c1 }, def);
    ctx.restore();
  }
  // les deux points de mise à l'échelle de l'image à décalquer, et le trait qui les joint
  function drawCalib(calib) {
    ctx.strokeStyle = '#d2452f';
    ctx.fillStyle = '#d2452f';
    ctx.lineWidth = 2;
    const pts = calib.pts.map(toS);
    if (pts.length === 1 && mouse.inside) pts.push({ x: mouse.sx, y: mouse.sy });
    if (pts.length === 2) segments([pts[0].x, pts[0].y, pts[1].x, pts[1].y]);
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // cadre de sélection qu'on tire
  function drawCadre({ a, b }) {
    const p = toS(a), q = toS(b), x = Math.min(p.x, q.x), y = Math.min(p.y, q.y), w = Math.abs(p.x - q.x), h = Math.abs(p.y - q.y);
    ctx.fillStyle = 'rgba(14,143,126,0.10)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  }
  // ce qui dépend de l'outil en cours, par-dessus le plan : guides, cadre de sélection, repères de l'outil, aperçu de ce qu'on pose
  function drawTool() {
    const { ghost, dropGhost, calib } = etat;
    drawGuides();
    if (etat.drag && etat.drag.type === 'cadre') drawCadre(etat.drag);
    if (E.tool === 'wall' && mouse.inside) drawWallTool();
    if (E.tool === 'room' && mouse.inside) drawRoomTool();
    if (ghost && OPEN_TOOLS[E.tool]) drawOpening({ pos: ghost.pos, w: ghost.w, kind: ghost.kind, hinge: 'a', swing: ghost.swing }, ghost.wall, false, true);
    if (dropGhost) drawDropGhost(dropGhost);
    if (E.tool === 'measure') drawMesures();
    if (E.tool === 'note') drawNoteTool();
    if (E.tool === 'calib' && calib) drawCalib(calib);
  }

  // ------------------------------------------------------------------ tout dessiner
  E.draw = function () {
    if (!effacer(PAPER)) return;
    drawPlan();
    if (!etat.export) drawChevauchements();
    drawHover(M.sel);
    if (M.sel) SELECTION[M.sel.kind](M.sel);
    drawTool();
  };

  // export PNG du plan (sans les poignées de sélection ni les chevauchements)
  E.toPNG = function () {
    const sel = M.sel, hv = etat.hover;
    M.sel = null;
    etat.hover = null;
    etat.export = true;
    E.draw();
    const url = canvas.toDataURL('image/png');
    etat.export = false;
    M.sel = sel;
    etat.hover = hv;
    E.draw();
    return url;
  };
})();
