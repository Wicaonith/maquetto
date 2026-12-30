/* Éditeur 2D : dessin du plan (fond, pièces, meubles, murs, ouvertures, cotes) */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, X = S3D.Tex, E = S3D.Editor;
  const { ctx, etat, view, toS, toW, visible, sortedFurniture } = E.base;
  const ACCENT = '#0e8f7e', WALL = '#3c4452', WALL_HOVER = '#5a6578', INK = '#5a6270';

  // ajoute au tracé en cours le contour fermé d'un polygone donné en mètres
  function polyPath(poly) {
    for (let i = 0; i < poly.length; i++) {
      const s = toS(poly[i]);
      if (i) ctx.lineTo(s.x, s.y);
      else ctx.moveTo(s.x, s.y);
    }
    ctx.closePath();
  }
  const rrect = (x, y, w, h, r) => U.rectArrondi(ctx, x, y, w, h, r);
  // étiquette centrée sur (sx, sy) ; o : bg, color, size, bold, angle. Rend sa taille à l'écran
  function tag(text, sx, sy, o) {
    o = o || {};
    const size = o.size || 11;
    ctx.save();
    ctx.translate(sx, sy);
    if (o.angle) ctx.rotate(o.angle);
    ctx.font = (o.bold ? '600 ' : '') + size + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(text).width, pad = 5, h = size + 6;
    if (o.bg) {
      ctx.fillStyle = o.bg;
      rrect(-tw / 2 - pad, -h / 2, tw + pad * 2, h, 4);
      ctx.fill();
    } else {
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(251,250,247,0.92)';
      ctx.lineJoin = 'round';
      ctx.strokeText(text, 0, 0.5);
    }
    ctx.fillStyle = o.color || INK;
    ctx.fillText(text, 0, 0.5);
    ctx.restore();
    return { w: tw + pad * 2, h };
  }
  const readable = (a) => {
    while (a > Math.PI / 2 + 0.001) a -= Math.PI;
    while (a <= -Math.PI / 2 + 0.001) a += Math.PI;
    return a;
  };

  // ------------------------------------------------------------------ le plan, du fond vers le dessus
  function drawBg() {
    const bg = M.bg, img = M.bgImg;
    if (!bg || !img) return;
    ctx.save();
    ctx.globalAlpha = bg.opacity == null ? 0.5 : bg.opacity;
    const p = toS(bg);
    ctx.drawImage(img, p.x, p.y, img.width * bg.mpp * view.scale, img.height * bg.mpp * view.scale);
    ctx.restore();
  }
  // la grille : un trait tous les 10 cm, tous les 50 cm, puis tous les mètres, selon ce que le zoom laisse lire (5 m vu de loin)
  function drawGrid() {
    const s = view.scale, tl = toW(0, 0), br = toW(etat.W, etat.H), steps = [];
    if (s * 0.1 >= 9) steps.push([0.1, 'rgba(60,70,90,0.05)']);
    if (s * 0.5 >= 9) steps.push([0.5, 'rgba(60,70,90,0.08)']);
    steps.push([s >= 9 ? 1 : 5, 'rgba(60,70,90,0.15)']);
    ctx.lineWidth = 1;
    for (const [st, col] of steps) {
      ctx.strokeStyle = col;
      ctx.beginPath();
      for (let i = Math.ceil(tl.x / st); i <= Math.floor(br.x / st); i++) {
        const x = Math.round(i * st * s + view.ox) + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, etat.H);
      }
      for (let i = Math.ceil(tl.y / st); i <= Math.floor(br.y / st); i++) {
        const y = Math.round(i * st * s + view.oy) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(etat.W, y);
      }
      ctx.stroke();
    }
  }
  // niveau inférieur en filigrane (repère pour aligner l'étage)
  function drawBelow() {
    const i = M.state.cur;
    if (i < 1) return;
    const lv = M.state.levels[i - 1], d = M.derivedOf(i - 1);
    ctx.fillStyle = 'rgba(64,92,150,0.26)';
    ctx.beginPath();
    for (const w of lv.walls) {
      const j = d.joints.get(w.id);
      if (j) polyPath(j.poly);
    }
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.4;
    for (const f of lv.furniture) {
      const def = C.get(f.type);
      if (!def || !def.fitLevel) continue;
      drawFurn(f, def);
    }
    ctx.restore();
  }
  // le sol de chaque pièce, avec son revêtement ; les îlots fermés y font des trous
  function drawRooms() {
    for (const r of M.derived.rooms) {
      const st = M.roomStyle(r);
      ctx.beginPath();
      polyPath(r.poly);
      for (const h of r.holes) if (h.closed) polyPath(h.poly);
      ctx.save();
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = X.pattern(ctx, st.floor, st.floorColor, view.scale, view.ox, view.oy, st.floorRot);
      ctx.fill('evenodd');
      ctx.restore();
    }
  }
  // le symbole d'un meuble, à sa place et à son angle
  function drawFurn(f, def) {
    const p = toS(f);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(U.rad(f.rot));
    ctx.scale(view.scale, view.scale);
    C.draw2d(ctx, f, 1 / view.scale, def);
    ctx.restore();
  }
  // les meubles visibles, du plus bas au plus haut ; au-dessus de 1,20 m ils sont estompés. Les réseaux se dessinent après les murs
  function drawFurniture() {
    for (const f of sortedFurniture()) {
      const def = C.get(f.type);
      if (def && (def.reseau || def.enterre || (!def.arch && !visible(def.tuyau || 'meubles')))) continue;
      ctx.save();
      if (f.elev > 1.2) ctx.globalAlpha = 0.7;
      drawFurn(f, def);
      ctx.restore();
    }
  }
  // par-dessus les murs et les meubles, sinon une prise derrière un canapé ne se verrait pas
  let symboles = []; // milieux des symboles à l'écran : les cotes et les noms de pièce s'en écartent
  function drawReseaux() {
    symboles = [];
    for (const f of M.furniture) {
      const def = C.get(f.type);
      if (def && def.enterre && visible(def.tuyau)) drawFurn(f, def);
    }
    for (const f of M.furniture) {
      const def = C.get(f.type);
      if (!def || !def.reseau || !visible(def.reseau)) continue;
      drawFurn(f, def);
      symboles.push(toS(E.base.centreSymbole(f)));
    }
  }
  const gene = (x, y, w, h) => symboles.some((s) => Math.abs(s.x - x) < w && Math.abs(s.y - y) < h);
  // première place sans symbole parmi des décalages, le long de u ; à défaut, la place d'origine
  const ecarter = (p, u, pas, w, h) => [0, pas, -pas, 2 * pas, -2 * pas].map((k) => U.add(p, U.mul(u, k))).find((q) => !gene(q.x, q.y, w, h)) || p;
  // les murs d'un seul aplat ; le mur survolé puis le mur choisi sont repeints par-dessus
  function drawWalls() {
    const joints = M.derived.joints, sel = M.sel;
    ctx.fillStyle = WALL;
    ctx.beginPath();
    for (const w of M.walls) {
      const j = joints.get(w.id);
      if (j) polyPath(j.poly);
    }
    ctx.fill();
    // repeint un mur d'une couleur
    const one = (id, col) => {
      const j = joints.get(id);
      if (!j) return;
      ctx.fillStyle = col;
      ctx.beginPath();
      polyPath(j.poly);
      ctx.fill();
    };
    if (etat.hover && etat.hover.kind === 'wall' && E.tool === 'select' && !etat.drag) one(etat.hover.id, WALL_HOVER);
    if (sel && sel.kind === 'wall') one(sel.id, ACCENT);
  }
  // une ouverture dans son mur : un blanc sur le mur, puis le dessin de son genre ; isGhost : aperçu avant la pose
  function drawOpening(o, w, isSel, isGhost) {
    const j = M.derived.joints.get(w.id);
    if (!j) return;
    const c = toS({ x: w.a.x + j.d.x * o.pos, y: w.a.y + j.d.y * o.pos }), px = 1 / view.scale, t = w.t, hw = o.w / 2;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(Math.atan2(j.d.y, j.d.x));
    ctx.scale(view.scale, view.scale);
    ctx.fillStyle = isGhost ? 'rgba(255,255,255,0.92)' : '#ffffff';
    ctx.fillRect(-hw, -t / 2 - px, o.w, t + 2 * px);
    ctx.strokeStyle = isSel ? ACCENT : isGhost ? 'rgba(14,143,126,0.75)' : '#4d5868';
    ctx.lineWidth = 1.3 * px;
    if (o.kind === 'window' || o.kind === 'bay') vitrage(hw, t, px, isSel);
    else if (o.kind === 'passage') passage(hw, t, px);
    else porte(o, t, px);
    ctx.restore();
  }
  // les trois se dessinent dans le repère de l'ouverture : centre en (0, 0), mur à l'horizontale, en mètres
  function vitrage(hw, t, px, isSel) {
    ctx.strokeRect(-hw, -t / 2, 2 * hw, t);
    ctx.strokeStyle = isSel ? ACCENT : '#5b8fb9';
    ctx.lineWidth = 2 * px;
    segments([-hw, 0, hw, 0]);
  }
  function passage(hw, t, px) {
    ctx.setLineDash([4 * px, 3 * px]);
    segments([-hw, -t / 2, hw, -t / 2], [-hw, t / 2, hw, t / 2]);
  }
  // une porte : ses deux montants, le battant à son angle d'ouverture et l'arc de son débattement en tirets
  function porte(o, t, px) {
    const hw = o.w / 2, fr = o.frame > 0 ? Math.min(o.frame, o.w / 4) : 0, lw = o.w - 2 * fr; // battant = largeur hors tout moins l'encadrement
    const hs = o.hinge === 'b' ? 1 : -1, sg = o.swing < 0 ? -1 : 1, hx = hs * (hw - fr);
    segments([-hw, -t / 2, -hw, t / 2], [hw, -t / 2, hw, t / 2]);
    ctx.lineWidth = 2 * px;
    const th = U.rad(o.open != null ? U.clamp(o.open, 0, 180) : 90), sweep = Math.max(th, Math.PI / 2); // battant dessiné à son angle d'ouverture
    segments([hx, 0, hx - hs * lw * Math.cos(th), sg * lw * Math.sin(th)]);
    ctx.lineWidth = 1 * px;
    ctx.setLineDash([3 * px, 3 * px]);
    ctx.beginPath();
    ctx.arc(hx, 0, lw, hs < 0 ? 0 : Math.PI, hs < 0 ? sg * sweep : Math.PI - sg * sweep, hs < 0 ? sg < 0 : sg > 0);
    ctx.stroke();
  }
  // un seul trait fait de segments [x1, y1, x2, y2]
  function segments(...liste) {
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of liste) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
  }
  // toutes les ouvertures du niveau
  function drawOpenings() {
    const sel = M.sel;
    for (const o of M.openings) {
      const w = M.wallById(o.wall);
      if (w) drawOpening(o, w, sel && sel.kind === 'opening' && sel.id === o.id, false);
    }
  }
  // les cotes des pièces et des murs isolés ; leur place est gardée (etat.dimHits) pour le double-clic qui en change une
  function drawDims() {
    etat.dimHits = [];
    if (etat.export === 'vue' ? !etat.montrer.cotes : !M.state.settings.showDims && etat.export !== 'feuille') return;
    const s = view.scale, d = M.derived;
    // la cote d'une longueur de mur, écrite à 13 px du mur ; rien si la longueur est trop courte à l'écran
    const coter = (run) => {
      if (run.len * s < 38) return;
      const m = toS(U.mid(run.p0, run.p1)), n = run.n, a = readable(Math.atan2(run.dir.y, run.dir.x));
      const p = ecarter({ x: m.x + n.x * 13, y: m.y + n.y * 13 }, { x: Math.cos(a), y: Math.sin(a) }, 30, 24, 24), cx = p.x, cy = p.y;
      const box = tag(U.fmt(run.len, 2), cx, cy, { angle: a, size: 10.5 });
      etat.dimHits.push({ cx, cy, w: box.w, h: box.h, angle: a, run });
    };
    for (const r of d.rooms) for (const run of r.runs) coter(run);
    // murs qui ne ferment pas de pièce : la face la plus courte, celle de l'intérieur d'un U, de mur à mur
    const vus = new Set();
    for (const w of M.walls) {
      if (d.wallRooms.has(w.id) || vus.has(w.id)) continue;
      const cotes = ['L', 'R'].map((side) => M.faceRun(w.id, side)).filter(Boolean);
      if (!cotes.length) continue;
      cotes[0].wallIds.forEach((id) => vus.add(id));
      coter(cotes[1] && cotes[1].len < cotes[0].len - 0.0005 ? cotes[1] : cotes[0]);
    }
  }
  // le nom et la surface de chaque pièce assez grande à l'écran ; la surface Carrez en plus quand elle diffère
  function drawRoomLabels() {
    for (const r of M.derived.rooms) {
      const b = U.bbox(r.inner);
      if (b.w * view.scale < 54 || b.h * view.scale < 34) continue;
      const st = M.roomStyle(r), p = ecarter(toS(r.label), { x: 0, y: 1 }, 32, 48, 26), y = st.name ? p.y + 9 : p.y;
      if (st.name) tag(st.name, p.x, p.y - 8, { bold: true, size: 12.5, color: '#2c333d' });
      tag(U.fmtArea(r.area), p.x, y, { size: 11 });
      // seulement si elle change quelque chose, et si la pièce est assez haute pour une ligne de plus
      if (!M.isExt(r) && r.area - r.carrez > 0.05 && b.w * view.scale > 90 && b.h * view.scale > 64) tag('Carrez ' + U.fmtArea(r.carrez), p.x, y + 16, { size: 10 });
    }
  }

  // flèche du nord, une fois qu'on l'a donné (panneau du soleil) ; en pixels
  function drawNord(x, y) {
    if (M.state.settings.nord == null) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(U.rad(M.state.settings.nord));
    ctx.beginPath();
    for (const [px, py] of [[0, -9], [6, 11], [0, 7], [-6, 11]]) ctx.lineTo(px, py);
    ctx.closePath();
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.restore();
    const a = U.rad(M.state.settings.nord);
    tag('N', x + 17 * Math.sin(a), y - 17 * Math.cos(a), { bold: true });
  }

  // le plan du niveau, du fond vers le dessus ; une vignette s'arrête aux ouvertures, une feuille n'a ni fond ni grille
  const drawPlan = () => {
    const vignette = etat.export === 'vignette', feuille = vignette || etat.export === 'feuille' || etat.export === 'vue';
    if (!feuille) {
      drawBg();
      drawGrid();
    }
    drawRooms();
    if (!feuille) drawBelow();
    drawFurniture();
    drawWalls();
    drawOpenings();
    if (vignette) return;
    drawReseaux();
    drawDims();
    drawRoomLabels();
    E.base.drawNotes();
    if (!feuille) drawNord(30, etat.H - 34);
  };
  Object.assign(E.base, { ACCENT, polyPath, tag, readable, segments, drawFurn, drawOpening, drawPlan, drawNord });
})();
