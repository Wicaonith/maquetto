/* Maquetto — éditeur de plan 2D (canvas) */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, X = S3D.Tex;
  const E = (S3D.Editor = {});
  const ACCENT = '#0e8f7e', WALL = '#3c4452', WALL_HOVER = '#5a6578', PAPER = '#fbfaf7', INK = '#5a6270';
  const OPEN_TOOLS = { door: 1, window: 1, bay: 1, passage: 1 };

  let wrap, canvas, ctx, dpr = 1, W = 0, H = 0, raf = 0;
  const view = (E.view = { scale: 70, ox: 120, oy: 120 });
  E.tool = 'select';
  const mouse = { sx: 0, sy: 0, w: { x: 0, y: 0 }, inside: false };
  const keys = { space: false, alt: false };
  let drag = null, hover = null, draft = null, roomDraft = null, ghost = null, dropGhost = null;
  let snapInfo = null, typed = '', dimHits = [], calib = null, dimInput = null;

  const toS = (p) => ({ x: p.x * view.scale + view.ox, y: p.y * view.scale + view.oy });
  const toW = (sx, sy) => ({ x: (sx - view.ox) / view.scale, y: (sy - view.oy) / view.scale });
  E.requestDraw = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };

  // ------------------------------------------------------------------ init
  E.init = function (container) {
    wrap = container;
    canvas = U.el('canvas', { class: 'plan-canvas' });
    wrap.appendChild(canvas);
    ctx = canvas.getContext('2d');
    new ResizeObserver(resize).observe(wrap);
    resize();
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', () => {
      mouse.inside = false;
      hover = null;
      ghost = null;
      E.requestDraw();
    });
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('dblclick', onDbl);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('dragover', onDragOver);
    canvas.addEventListener('dragleave', () => {
      dropGhost = null;
      E.requestDraw();
    });
    canvas.addEventListener('drop', onDrop);
    M.on('change', E.requestDraw);
    M.on('select', E.requestDraw);
    M.on('level', () => {
      cancelTool();
      E.fit();
    });
    M.on('load', () => E.fit());
  };
  function resize() {
    W = wrap.clientWidth;
    H = wrap.clientHeight;
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    if (W && H && E._needFit) E.fit();
    draw();
  }

  function contentBox() {
    const pts = [];
    for (const w of M.walls) pts.push(w.a, w.b);
    for (const f of M.furniture) pts.push(...M.furnCorners(f));
    return pts.length ? U.bbox(pts) : null;
  }
  E.fit = function () {
    if (!W || !H) {
      E._needFit = true;
      return;
    }
    E._needFit = false;
    const b = contentBox();
    if (!b) {
      view.scale = 70;
      view.ox = W / 2 - 3 * 70;
      view.oy = H / 2 - 2.5 * 70;
    } else {
      const m = Math.min(70, W * 0.09, H * 0.09) + 14;
      view.scale = U.clamp(Math.min((W - 2 * m) / Math.max(b.w, 1), (H - 2 * m - 30) / Math.max(b.h, 1)), 12, 160);
      view.ox = W / 2 - ((b.x0 + b.x1) / 2) * view.scale;
      view.oy = H / 2 + 15 - ((b.y0 + b.y1) / 2) * view.scale;
    }
    E.requestDraw();
  };
  E.zoom = function (f, sx, sy) {
    if (sx == null) {
      sx = W / 2;
      sy = H / 2;
    }
    const p = toW(sx, sy), s = U.clamp(view.scale * f, 8, 700);
    view.scale = s;
    view.ox = sx - p.x * s;
    view.oy = sy - p.y * s;
    E.requestDraw();
  };
  E.centerWorld = function () {
    if (W && H) return toW(W / 2, H / 2);
    const b = contentBox();
    return b ? { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 } : { x: 2, y: 2 };
  };

  function cancelTool() {
    draft = null;
    roomDraft = null;
    ghost = null;
    calib = null;
    typed = '';
    snapInfo = null;
  }
  E.setTool = function (t) {
    cancelTool();
    E.tool = t;
    if (t === 'calib') calib = { pts: [] };
    canvas.style.cursor = t === 'select' ? 'default' : 'crosshair';
    M.emit('tool');
    E.requestDraw();
  };
  E.hint = function () {
    switch (E.tool) {
      case 'wall':
        return draft ? 'Cliquez pour poser le point suivant · tapez une longueur en cm puis Entrée · double-clic ou Échap pour terminer' : 'Cliquez pour commencer un mur (aimanté à la grille et aux murs existants)';
      case 'room':
        return 'Glissez pour tracer une pièce rectangulaire — les dimensions affichées sont intérieures';
      case 'door': case 'window': case 'bay': case 'passage':
        return 'Survolez un mur puis cliquez pour poser · Échap pour quitter';
      case 'calib':
        return 'Cliquez deux points du plan importé dont vous connaissez la distance réelle';
      default:
        return 'Cliquez pour sélectionner · glissez pour déplacer · molette = zoom · glisser dans le vide = déplacer la vue · double-clic sur une cote pour la modifier';
    }
  };

  // ------------------------------------------------------------------ aimantation
  function belowNodes() {
    const i = M.state.cur;
    if (i < 1) return [];
    const out = [];
    for (const w of M.state.levels[i - 1].walls) out.push(w.a, w.b);
    return out;
  }
  function snapPoint(p, o) {
    o = o || {};
    const st = M.state.settings, tol = 11 / view.scale;
    const res = { x: p.x, y: p.y, node: false, wall: null, guides: [] };
    if (keys.alt) return res;
    const nodes = [];
    for (const w of M.walls) for (const e of ['a', 'b']) if (!(o.skipPts && o.skipPts.has(w[e]))) nodes.push(w[e]);
    let best = null, bd = tol;
    for (const q of nodes) {
      const d = U.dist(p, q);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    if (best) {
      res.x = best.x;
      res.y = best.y;
      res.node = true;
      return res;
    }
    const below = belowNodes();
    for (const q of below) if (U.dist(p, q) < tol * 0.9) {
      res.x = q.x;
      res.y = q.y;
      res.below = true;
      return res;
    }
    let x = st.snap ? U.snap(p.x, st.grid) : p.x, y = st.snap ? U.snap(p.y, st.grid) : p.y;
    let ax = null, ay = null, dx = tol * 0.7, dy = tol * 0.7;
    for (const q of nodes.concat(below)) {
      const ex = Math.abs(p.x - q.x), ey = Math.abs(p.y - q.y);
      if (ex < dx) {
        dx = ex;
        ax = q;
      }
      if (ey < dy) {
        dy = ey;
        ay = q;
      }
    }
    if (ax) x = ax.x;
    if (ay) y = ay.y;
    let lock = null;
    if (o.from) {
      const a = U.deg(Math.atan2(Math.abs(y - o.from.y), Math.abs(x - o.from.x)));
      if (a < 8) {
        y = o.from.y;
        ay = null;
        lock = { x: 1, y: 0 };
      } else if (a > 82) {
        x = o.from.x;
        ax = null;
        lock = { x: 0, y: 1 };
      }
    }
    for (const w of M.walls) {
      if (o.skipWalls && o.skipWalls.has(w)) continue;
      const pr0 = U.projSeg(p, w.a, w.b);
      if (pr0.d < tol * 0.9 && pr0.tRaw > 0 && pr0.tRaw < 1) {
        let q = U.projSeg({ x, y }, w.a, w.b).pt;
        if (lock) {
          const hit = U.lineInter(o.from, lock, w.a, U.sub(w.b, w.a));
          if (hit && U.dist(hit, p) < tol * 3) q = hit;
        }
        x = q.x;
        y = q.y;
        res.wall = w;
        ax = ay = null;
        break;
      }
    }
    res.x = x;
    res.y = y;
    if (ax) res.guides.push([ax, { x, y }]);
    if (ay) res.guides.push([ay, { x, y }]);
    return res;
  }
  function snapRoomCorner(p) {
    const st = M.state.settings, tol = 11 / view.scale, joints = M.derived.joints;
    if (keys.alt) return { x: p.x, y: p.y };
    let best = null, bd = tol;
    joints.forEach((j) => {
      for (const c of [j.aL, j.aR, j.bL, j.bR]) {
        const d = U.dist(p, c);
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
    });
    if (best) return { x: best.x, y: best.y };
    let x = st.snap ? U.snap(p.x, st.grid) : p.x, y = st.snap ? U.snap(p.y, st.grid) : p.y;
    for (const w of M.walls) {
      const j = joints.get(w.id);
      if (!j) continue;
      for (const [a, b] of [[j.aL, j.bL], [j.aR, j.bR]]) {
        const pr = U.projSeg(p, a, b);
        if (pr.d < tol * 0.8 && pr.tRaw > 0 && pr.tRaw < 1) {
          const q = U.projSeg({ x, y }, a, b).pt;
          x = q.x;
          y = q.y;
        }
      }
    }
    return { x, y };
  }

  // ------------------------------------------------------------------ détection sous le curseur
  const sortedFurniture = () => M.furniture.slice().sort((a, b) => a.elev + a.h - (b.elev + b.h));
  function hitTest(p) {
    const tol = 6 / view.scale, joints = M.derived.joints;
    for (const o of M.openings) {
      const w = M.wallById(o.wall), j = w && joints.get(w.id);
      if (!j) continue;
      const v = U.sub(p, w.a), s = U.dot(v, j.d), t = U.dot(v, j.n);
      if (Math.abs(s - o.pos) <= o.w / 2 + tol && Math.abs(t) <= w.t / 2 + tol * 1.5) return { kind: 'opening', id: o.id };
    }
    for (const w of M.walls) {
      const j = joints.get(w.id);
      if (j && U.inPoly(p, j.poly)) return { kind: 'wall', id: w.id };
    }
    const fs = sortedFurniture().reverse();
    for (const f of fs) {
      const l = U.rot(U.sub(p, f), -U.rad(f.rot)), fd = C.get(f.type);
      if (fd && fd.edgeHit && Math.abs(l.x) < f.w / 2 - tol && Math.abs(l.y) < f.d / 2 - tol) continue; // sous-pente : on l'attrape par son bord, pour laisser cliquer ce qui est dessous
      if (fd && fd.creux && fd.creux(f, l.x, l.y, fd)) continue;
      if (Math.abs(l.x) <= f.w / 2 + tol * 0.6 && Math.abs(l.y) <= f.d / 2 + tol * 0.6) return { kind: 'furniture', id: f.id };
    }
    for (const w of M.walls) if (U.projSeg(p, w.a, w.b).d <= w.t / 2 + tol) return { kind: 'wall', id: w.id };
    const r = M.roomAt(p);
    if (r) return { kind: 'room', x: r.label.x, y: r.label.y };
    return null;
  }
  function furnHandles(f) {
    const r = U.rad(f.rot), out = [];
    const loc = (lx, ly) => toS(U.add(f, U.rot({ x: lx, y: ly }, r)));
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push({ type: 'resize', sx, sy, p: loc((sx * f.w) / 2, (sy * f.d) / 2) });
    const top = loc(0, -f.d / 2), up = U.rot({ x: 0, y: -1 }, r);
    out.push({ type: 'rotate', p: { x: top.x + up.x * 24, y: top.y + up.y * 24 }, from: top });
    return out;
  }

  // ------------------------------------------------------------------ pointeur
  function setMouse(e) {
    const r = canvas.getBoundingClientRect();
    mouse.sx = e.clientX - r.left;
    mouse.sy = e.clientY - r.top;
    mouse.w = toW(mouse.sx, mouse.sy);
    mouse.inside = true;
    keys.alt = e.altKey;
  }
  function startPan(e) {
    drag = { type: 'pan', sx: mouse.sx, sy: mouse.sy, ox: view.ox, oy: view.oy };
    canvas.style.cursor = 'grabbing';
  }
  function onDown(e) {
    S3D.activePane = '2d';
    closeDimInput();
    setMouse(e);
    canvas.setPointerCapture(e.pointerId);
    const p = mouse.w;
    if (e.button === 2 && draft) {
      endDraft();
      return;
    }
    if (e.button === 1 || e.button === 2 || keys.space) {
      startPan(e);
      return;
    }
    if (e.button !== 0) return;
    if (E.tool === 'select') selectDown(e, p);
    else if (E.tool === 'wall') wallClick(p);
    else if (E.tool === 'room') {
      if (roomDraft && roomDraft.click) finishRoom();
      else {
        const c = snapRoomCorner(p);
        roomDraft = { a: c, b: c, sx: mouse.sx, sy: mouse.sy, click: false };
      }
    } else if (OPEN_TOOLS[E.tool]) openingClick();
    else if (E.tool === 'calib') calibClick(p);
    E.requestDraw();
  }
  function selectDown(e, p) {
    const sel = M.sel, near = (q) => Math.hypot(q.x - mouse.sx, q.y - mouse.sy) < 9;
    if (sel && sel.kind === 'wall') {
      const w = M.wallById(sel.id);
      if (w) for (const end of ['a', 'b']) if (near(toS(w[end]))) {
        const k = U.key(w[end]), refs = M.endpointsAt(new Set([k]));
        const walls = new Set(M.walls.filter((x) => U.key(x.a) === k || U.key(x.b) === k));
        drag = { type: 'node', refs, skipPts: new Set(refs), skipWalls: walls, moved: false, sx: mouse.sx, sy: mouse.sy };
        return;
      }
    }
    if (sel && sel.kind === 'furniture') {
      const f = M.furnById(sel.id);
      if (f) for (const h of furnHandles(f)) if (near(h.p)) {
        if (h.type === 'rotate') drag = { type: 'rotate', id: f.id, moved: false, sx: mouse.sx, sy: mouse.sy };
        else {
          const r = U.rad(f.rot);
          const fix = U.add(f, U.rot({ x: (-h.sx * f.w) / 2, y: (-h.sy * f.d) / 2 }, r));
          drag = { type: 'resize', id: f.id, hx: h.sx, hy: h.sy, fix, moved: false, sx: mouse.sx, sy: mouse.sy, w0: f.w, d0: f.d, h0: f.h };
        }
        return;
      }
    }
    const hit = hitTest(p);
    if (!hit || hit.kind === 'room') {
      M.select(hit);
      startPan(e);
      return;
    }
    M.select(hit);
    const base = { moved: false, sx: mouse.sx, sy: mouse.sy };
    if (hit.kind === 'furniture') {
      const f = M.furnById(hit.id);
      drag = Object.assign(base, { type: 'furn', id: f.id, off: U.sub(f, p) });
    } else if (hit.kind === 'opening') drag = Object.assign(base, { type: 'opening', id: hit.id });
    else if (hit.kind === 'wall') {
      const w = M.wallById(hit.id), j = M.derived.joints.get(w.id);
      const refs = M.endpointsAt(M.chainKeys(w)).map((pt) => ({ pt, x: pt.x, y: pt.y }));
      drag = Object.assign(base, { type: 'wall', refs, n: j.n, p0: p, base: U.dot(w.a, j.n) });
    }
  }
  function onMove(e) {
    setMouse(e);
    const p = mouse.w;
    if (drag) {
      if (drag.type === 'pan') {
        view.ox = drag.ox + mouse.sx - drag.sx;
        view.oy = drag.oy + mouse.sy - drag.sy;
        E.requestDraw();
        return;
      }
      if (!drag.moved && Math.hypot(mouse.sx - drag.sx, mouse.sy - drag.sy) < 4) return;
      drag.moved = true;
      dragMove(p);
      M.touch();
      return;
    }
    if (E.tool === 'select') {
      hover = hitTest(p);
      canvas.style.cursor = hover && hover.kind !== 'room' ? 'move' : 'default';
    } else if (E.tool === 'wall') snapInfo = wallSnap(p);
    else if (E.tool === 'room') {
      if (roomDraft) roomDraft.b = snapRoomCorner(p);
      else snapInfo = snapRoomCorner(p);
    } else if (OPEN_TOOLS[E.tool]) updateGhost(p);
    else if (E.tool === 'calib') snapInfo = { x: p.x, y: p.y };
    M.emit('cursor', p);
    E.requestDraw();
  }
  function dragMove(p) {
    const st = M.state.settings, grid = st.snap && !keys.alt ? st.grid : 0;
    if (drag.type === 'node') {
      const s = snapPoint(p, { skipPts: drag.skipPts, skipWalls: drag.skipWalls });
      snapInfo = s;
      for (const pt of drag.refs) {
        pt.x = s.x;
        pt.y = s.y;
      }
    } else if (drag.type === 'wall') {
      let delta = U.dot(U.sub(p, drag.p0), drag.n);
      if (grid) delta = U.snap(drag.base + delta, grid) - drag.base;
      for (const r of drag.refs) {
        r.pt.x = r.x + drag.n.x * delta;
        r.pt.y = r.y + drag.n.y * delta;
      }
    } else if (drag.type === 'furn') {
      const f = M.furnById(drag.id);
      if (!f) return;
      const q = U.add(p, drag.off), s = M.snapFurniture(f, q.x, q.y, { tol: Math.min(0.15, 12 / view.scale), free: keys.alt });
      f.x = U.r3(s.x);
      f.y = U.r3(s.y);
      if (s.rot != null) f.rot = s.rot;
    } else if (drag.type === 'rotate') {
      const f = M.furnById(drag.id);
      if (!f) return;
      let a = U.deg(Math.atan2(p.y - f.y, p.x - f.x)) + 90;
      if (!keys.alt) a = U.snap(a, 15);
      f.rot = ((a % 360) + 360) % 360;
    } else if (drag.type === 'resize') {
      const f = M.furnById(drag.id);
      if (!f) return;
      const r = U.rad(f.rot), u = { x: Math.cos(r), y: Math.sin(r) }, v = { x: -Math.sin(r), y: Math.cos(r) }, q = U.sub(p, drag.fix);
      let nw = Math.max(0.05, drag.hx * U.dot(q, u)), nd = Math.max(0.02, drag.hy * U.dot(q, v));
      if (grid) {
        nw = Math.max(0.05, U.snap(nw, grid));
        nd = Math.max(0.02, U.snap(nd, grid));
      }
      if (f.lock && drag.w0 > 0 && drag.d0 > 0) {
        // proportions verrouillées : la poignée met tout le meuble à l'échelle, hauteur comprise
        const k = Math.max(nw / drag.w0, nd / drag.d0);
        nw = drag.w0 * k;
        nd = drag.d0 * k;
        f.h = U.r3(drag.h0 * k);
      }
      f.w = U.r3(nw);
      f.d = U.r3(nd);
      const c = U.add(drag.fix, U.add(U.mul(u, (drag.hx * nw) / 2), U.mul(v, (drag.hy * nd) / 2)));
      f.x = U.r3(c.x);
      f.y = U.r3(c.y);
    } else if (drag.type === 'opening') {
      const o = M.openingById(drag.id);
      if (!o) return;
      const w = M.nearestWall(p, 0.7) || M.wallById(o.wall);
      if (!w) return;
      o.wall = w.id;
      const d = M.wallDir(w), n = U.perp(d), v = U.sub(p, w.a);
      let pos = U.dot(v, d);
      if (grid) pos = U.snap(pos - o.w / 2, grid) + o.w / 2;
      o.pos = pos;
      const t = U.dot(v, n);
      if (o.kind === 'door' && Math.abs(t) > w.t / 2 + 0.08) o.swing = t > 0 ? 1 : -1;
    }
  }
  function onUp(e) {
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    if (E.tool === 'room' && roomDraft && !roomDraft.click) {
      if (Math.hypot(mouse.sx - roomDraft.sx, mouse.sy - roomDraft.sy) > 6) finishRoom();
      else roomDraft.click = true;
    }
    if (drag) {
      const d = drag;
      drag = null;
      snapInfo = null;
      canvas.style.cursor = E.tool === 'select' ? 'default' : 'crosshair';
      if (d.type !== 'pan' && d.moved) M.commit();
    }
    E.requestDraw();
  }
  function onWheel(e) {
    e.preventDefault();
    setMouse(e);
    const k = e.ctrlKey ? 0.012 : 0.0016;
    E.zoom(Math.exp(-e.deltaY * k), mouse.sx, mouse.sy);
  }
  function onDbl(e) {
    setMouse(e);
    if (E.tool !== 'select') return;
    const hit = dimHits.find((h) => {
      const l = U.rot({ x: mouse.sx - h.cx, y: mouse.sy - h.cy }, -h.angle);
      return Math.abs(l.x) <= h.w / 2 + 3 && Math.abs(l.y) <= h.h / 2 + 3;
    });
    if (hit) editDim(hit);
    else if (M.sel && M.sel.kind === 'room') M.emit('focusname');
  }

  // --- catalogue : glisser-déposer
  function onDragOver(e) {
    if (!S3D.dragType) return;
    e.preventDefault();
    setMouse(e);
    dropGhost = { type: S3D.dragType, x: mouse.w.x, y: mouse.w.y };
    E.requestDraw();
  }
  function onDrop(e) {
    if (!S3D.dragType) return;
    e.preventDefault();
    setMouse(e);
    dropGhost = null;
    E.place(S3D.dragType, mouse.w);
    S3D.dragType = null;
  }
  E.place = function (type, p) {
    const f = M.addFurniture(type, p.x, p.y);
    if (!f) return;
    const s = M.snapFurniture(f, p.x, p.y, { tol: 0.12 });
    f.x = U.r3(s.x);
    f.y = U.r3(s.y);
    if (s.rot != null) f.rot = s.rot;
    M.sel = { kind: 'furniture', id: f.id };
    M.commit();
    M.emit('select');
    if (E.tool !== 'select') E.setTool('select');
  };

  // --- outil mur
  function wallSnap(p) {
    const s = snapPoint(p, { from: draft && draft.from });
    if (draft && typed) {
      const len = typedLength();
      if (len > 0) {
        const d = U.norm(U.sub(s, draft.from));
        if (U.dist(s, draft.from) < 1e-6) return s;
        return { x: draft.from.x + d.x * len, y: draft.from.y + d.y * len, guides: [], typed: true };
      }
    }
    return s;
  }
  function typedLength() {
    if (!typed) return 0;
    const v = parseFloat(typed.replace(',', '.'));
    if (!(v > 0)) return 0;
    return /[.,]/.test(typed) ? v : v / 100; // « 3,5 » = mètres ; « 350 » = centimètres
  }
  function wallClick(p) {
    const s = wallSnap(p);
    if (!draft) {
      draft = { from: { x: s.x, y: s.y } };
      typed = '';
      M.emit('tool');
      return;
    }
    placeWallPoint(s);
  }
  function placeWallPoint(s) {
    if (U.dist(draft.from, s) < 0.03) {
      endDraft();
      return;
    }
    M.addWall(draft.from, s);
    const closing = s.node || s.wall;
    draft.from = { x: U.r3(s.x), y: U.r3(s.y) };
    typed = '';
    M.commit();
    if (closing) endDraft();
    else snapInfo = wallSnap(mouse.w);
  }
  function endDraft() {
    draft = null;
    typed = '';
    snapInfo = null;
    M.emit('tool');
    E.requestDraw();
  }

  // --- outil pièce
  function finishRoom() {
    const a = roomDraft.a, b = roomDraft.b;
    roomDraft = null;
    const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
    if (x1 - x0 < 0.3 || y1 - y0 < 0.3) return;
    const t = M.state.settings.wallThickness;
    // un côté plaqué sur la face d'un mur existant réutilise l'axe de ce mur
    const axis = (ax, v, lo, hi, sign) => {
      for (const w of M.walls) {
        if (ax === 'x' && Math.abs(w.a.x - w.b.x) < 0.002) {
          const s0 = Math.min(w.a.y, w.b.y), s1 = Math.max(w.a.y, w.b.y);
          if (Math.abs(w.a.x - (sign * w.t) / 2 - v) < 0.012 && s1 > lo + 0.05 && s0 < hi - 0.05) return w.a.x;
        }
        if (ax === 'y' && Math.abs(w.a.y - w.b.y) < 0.002) {
          const s0 = Math.min(w.a.x, w.b.x), s1 = Math.max(w.a.x, w.b.x);
          if (Math.abs(w.a.y - (sign * w.t) / 2 - v) < 0.012 && s1 > lo + 0.05 && s0 < hi - 0.05) return w.a.y;
        }
      }
      return v + (sign * t) / 2;
    };
    const X0 = axis('x', x0, y0, y1, -1), X1 = axis('x', x1, y0, y1, 1), Y0 = axis('y', y0, x0, x1, -1), Y1 = axis('y', y1, x0, x1, 1);
    M.addWall({ x: X0, y: Y0 }, { x: X1, y: Y0 });
    M.addWall({ x: X1, y: Y0 }, { x: X1, y: Y1 });
    M.addWall({ x: X1, y: Y1 }, { x: X0, y: Y1 });
    M.addWall({ x: X0, y: Y1 }, { x: X0, y: Y0 });
    M.commit();
  }

  // --- outils ouvertures
  function updateGhost(p) {
    const w = M.nearestWall(p, 0.6);
    ghost = null;
    if (!w) return;
    const d = M.OPENINGS[E.tool], st = M.state.settings;
    let width = d.w;
    let r = M.openingRange(w, width);
    if (r.avail < 0.4) return;
    if (r.avail < width) {
      width = Math.floor(r.avail * 100) / 100;
      r = M.openingRange(w, width);
    }
    const dir = M.wallDir(w), v = U.sub(p, w.a);
    let pos = U.dot(v, dir);
    if (st.snap && !keys.alt) pos = U.snap(pos - width / 2, st.grid) + width / 2;
    pos = U.clamp(pos, r.min, r.max);
    ghost = { wall: w, pos, w: width, kind: E.tool, swing: U.dot(v, U.perp(dir)) >= 0 ? 1 : -1 };
  }
  function openingClick() {
    updateGhost(mouse.w);
    if (!ghost) return;
    const o = M.addOpening(ghost.wall, ghost.kind, ghost.pos, { w: ghost.w, swing: ghost.swing });
    M.sel = { kind: 'opening', id: o.id };
    M.commit();
    M.emit('select');
  }

  // --- calibrage du plan importé
  function calibClick(p) {
    calib.pts.push({ x: p.x, y: p.y });
    if (calib.pts.length < 2) return;
    const [a, b] = calib.pts, bg = M.bg, cur = U.dist(a, b);
    E.setTool('select');
    if (!bg || cur < 1e-6) return;
    const apply = (txt) => {
      const real = parseFloat(String(txt || '').replace(',', '.'));
      if (!(real > 0)) return false;
      const k = real / cur;
      bg.x = a.x + (bg.x - a.x) * k;
      bg.y = a.y + (bg.y - a.y) * k;
      bg.mpp *= k;
      M.setBg(bg);
      return true;
    };
    const UI = S3D.UI;
    if (!UI || !UI.modal) {
      apply(window.prompt('Distance réelle entre ces deux points, en mètres ?', U.fmt(cur, 2)));
      return;
    }
    const inp = U.el('input', { type: 'text', inputmode: 'decimal', value: U.fmt(cur, 2), style: { width: '120px', marginRight: '6px' } });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && apply(inp.value)) UI.closeModal();
    });
    UI.modal('Calibrer le plan importé', 'Quelle est la distance réelle entre les deux points cliqués ?', U.el('div', { class: 'row' }, inp, 'mètres'), [
      { label: 'Annuler' },
      { label: 'Appliquer', primary: true, action: () => apply(inp.value) },
    ]);
    inp.select();
  }

  // --- édition d'une cote
  function closeDimInput() {
    const inp = dimInput;
    dimInput = null;
    if (inp && inp.parentNode) inp.parentNode.removeChild(inp);
  }
  function editDim(hit) {
    closeDimInput();
    const cur = hit.run ? hit.run.len : M.wallLen(hit.wall);
    const inp = U.el('input', { class: 'dim-input', type: 'text', value: String(U.cm(cur)).replace('.', ','), title: 'Longueur en cm' });
    inp.style.left = hit.cx + 'px';
    inp.style.top = hit.cy + 'px';
    wrap.appendChild(inp);
    dimInput = inp;
    inp.focus();
    inp.select();
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') closeDimInput();
      if (e.key !== 'Enter') return;
      const v = parseFloat(inp.value.replace(',', '.'));
      closeDimInput();
      if (!(v >= 5 && v < 20000)) return;
      if (hit.run) M.setRunLength(hit.run, v / 100);
      else M.setWallLength(hit.wall, v / 100);
      M.commit();
    });
    inp.addEventListener('blur', closeDimInput);
  }

  // ------------------------------------------------------------------ clavier
  E.handleKey = function (e) {
    const k = e.key;
    if (k === 'Alt') {
      keys.alt = true;
      return false;
    }
    if (k === ' ') {
      keys.space = true;
      e.preventDefault();
      return true;
    }
    if (E.tool === 'wall' && draft) {
      if (/^[0-9.,]$/.test(k)) {
        typed += k;
        snapInfo = wallSnap(mouse.w);
        E.requestDraw();
        return true;
      }
      if (k === 'Backspace' && typed) {
        typed = typed.slice(0, -1);
        snapInfo = wallSnap(mouse.w);
        E.requestDraw();
        return true;
      }
      if (k === 'Enter') {
        if (typed && typedLength() > 0) placeWallPoint(wallSnap(mouse.w));
        else endDraft();
        E.requestDraw();
        return true;
      }
    }
    if (k === 'Escape') {
      if (draft || roomDraft || (calib && calib.pts.length)) {
        cancelTool();
        if (E.tool === 'calib') E.setTool('select');
        M.emit('tool');
      } else if (E.tool !== 'select') E.setTool('select');
      else M.select(null);
      E.requestDraw();
      return true;
    }
    if (k === 'Delete' || k === 'Backspace') return M.removeSel();
    const sel = M.sel, f = sel && sel.kind === 'furniture' ? M.furnById(sel.id) : null;
    if ((k === 'r' || k === 'R') && f && !e.ctrlKey && !e.metaKey) {
      f.rot = (((f.rot + (e.shiftKey ? -90 : 90)) % 360) + 360) % 360;
      M.commit();
      return true;
    }
    if (f && k.startsWith('Arrow')) {
      const st = M.state.settings, s = (st.snap ? st.grid : 0.01) * (e.shiftKey ? 10 : 1);
      f.x = U.r3(f.x + (k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0));
      f.y = U.r3(f.y + (k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0));
      M.commit();
      e.preventDefault();
      return true;
    }
    if (!e.ctrlKey && !e.metaKey) {
      const t = { v: 'select', m: 'wall', p: 'room' }[k.toLowerCase()];
      if (t) {
        E.setTool(t);
        return true;
      }
    }
    return false;
  };
  E.handleKeyUp = function (e) {
    if (e.key === ' ') keys.space = false;
    if (e.key === 'Alt') keys.alt = false;
  };

  // ------------------------------------------------------------------ dessin
  function polyPath(poly) {
    for (let i = 0; i < poly.length; i++) {
      const s = toS(poly[i]);
      if (i) ctx.lineTo(s.x, s.y);
      else ctx.moveTo(s.x, s.y);
    }
    ctx.closePath();
  }
  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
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

  function draw() {
    raf = 0;
    if (!ctx || !W || !H) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    drawBg();
    drawGrid();
    drawRooms();
    drawBelow();
    drawFurniture();
    drawWalls();
    drawOpenings();
    drawDims();
    drawRoomLabels();
    drawSelection();
    drawTool();
  }
  E.draw = draw;

  function drawBg() {
    const bg = M.bg, img = M.bgImg;
    if (!bg || !img) return;
    ctx.save();
    ctx.globalAlpha = bg.opacity == null ? 0.5 : bg.opacity;
    const p = toS(bg);
    ctx.drawImage(img, p.x, p.y, img.width * bg.mpp * view.scale, img.height * bg.mpp * view.scale);
    ctx.restore();
  }
  function drawGrid() {
    const s = view.scale, tl = toW(0, 0), br = toW(W, H), steps = [];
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
        ctx.lineTo(x, H);
      }
      for (let i = Math.ceil(tl.y / st); i <= Math.floor(br.y / st); i++) {
        const y = Math.round(i * st * s + view.oy) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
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
  function drawFurn(f, def) {
    const p = toS(f);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(U.rad(f.rot));
    ctx.scale(view.scale, view.scale);
    C.draw2d(ctx, f, 1 / view.scale, def);
    ctx.restore();
  }
  function drawFurniture() {
    for (const f of sortedFurniture()) {
      const def = C.get(f.type);
      ctx.save();
      if (f.elev > 1.2) ctx.globalAlpha = 0.7;
      drawFurn(f, def);
      ctx.restore();
    }
  }
  function drawWalls() {
    const joints = M.derived.joints, sel = M.sel;
    ctx.fillStyle = WALL;
    ctx.beginPath();
    for (const w of M.walls) {
      const j = joints.get(w.id);
      if (j) polyPath(j.poly);
    }
    ctx.fill();
    const one = (id, col) => {
      const j = joints.get(id);
      if (!j) return;
      ctx.fillStyle = col;
      ctx.beginPath();
      polyPath(j.poly);
      ctx.fill();
    };
    if (hover && hover.kind === 'wall' && E.tool === 'select' && !drag) one(hover.id, WALL_HOVER);
    if (sel && sel.kind === 'wall') one(sel.id, ACCENT);
  }
  function drawOpening(o, w, isSel, isGhost) {
    const j = M.derived.joints.get(w.id);
    if (!j) return;
    const c = toS({ x: w.a.x + j.d.x * o.pos, y: w.a.y + j.d.y * o.pos }), px = 1 / view.scale, t = w.t, hw = o.w / 2;
    const col = isSel ? ACCENT : isGhost ? 'rgba(14,143,126,0.75)' : '#4d5868';
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(Math.atan2(j.d.y, j.d.x));
    ctx.scale(view.scale, view.scale);
    ctx.fillStyle = isGhost ? 'rgba(255,255,255,0.92)' : '#ffffff';
    ctx.fillRect(-hw, -t / 2 - px, o.w, t + 2 * px);
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.3 * px;
    if (o.kind === 'window' || o.kind === 'bay') {
      ctx.strokeRect(-hw, -t / 2, o.w, t);
      ctx.strokeStyle = isSel ? ACCENT : '#5b8fb9';
      ctx.lineWidth = 2 * px;
      ctx.beginPath();
      ctx.moveTo(-hw, 0);
      ctx.lineTo(hw, 0);
      ctx.stroke();
    } else if (o.kind === 'passage') {
      ctx.setLineDash([4 * px, 3 * px]);
      ctx.beginPath();
      ctx.moveTo(-hw, -t / 2);
      ctx.lineTo(hw, -t / 2);
      ctx.moveTo(-hw, t / 2);
      ctx.lineTo(hw, t / 2);
      ctx.stroke();
    } else {
      const fr = o.frame > 0 ? Math.min(o.frame, o.w / 4) : 0, lw = o.w - 2 * fr; // battant = largeur hors tout moins l'encadrement
      const hs = o.hinge === 'b' ? 1 : -1, sg = o.swing < 0 ? -1 : 1, hx = hs * (hw - fr);
      ctx.beginPath();
      ctx.moveTo(-hw, -t / 2);
      ctx.lineTo(-hw, t / 2);
      ctx.moveTo(hw, -t / 2);
      ctx.lineTo(hw, t / 2);
      ctx.stroke();
      ctx.lineWidth = 2 * px;
      ctx.beginPath();
      const th = U.rad(o.open != null ? U.clamp(o.open, 0, 180) : 90), sweep = Math.max(th, Math.PI / 2); // battant dessiné à son angle d'ouverture
      ctx.moveTo(hx, 0);
      ctx.lineTo(hx - hs * lw * Math.cos(th), sg * lw * Math.sin(th));
      ctx.stroke();
      ctx.lineWidth = 1 * px;
      ctx.setLineDash([3 * px, 3 * px]);
      ctx.beginPath();
      ctx.arc(hx, 0, lw, hs < 0 ? 0 : Math.PI, hs < 0 ? sg * sweep : Math.PI - sg * sweep, hs < 0 ? sg < 0 : sg > 0);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawOpenings() {
    const sel = M.sel;
    for (const o of M.openings) {
      const w = M.wallById(o.wall);
      if (w) drawOpening(o, w, sel && sel.kind === 'opening' && sel.id === o.id, false);
    }
  }
  function drawDims() {
    dimHits = [];
    if (!M.state.settings.showDims) return;
    const s = view.scale, d = M.derived;
    const put = (mid, n, dirAng, text, extra) => {
      const p = toS(mid), a = readable(dirAng), cx = p.x + n.x * 13, cy = p.y + n.y * 13;
      const box = tag(text, cx, cy, { angle: a, size: 10.5 });
      dimHits.push(Object.assign({ cx, cy, w: box.w, h: box.h, angle: a }, extra));
    };
    for (const r of d.rooms)
      for (const run of r.runs) {
        if (run.len * s < 38) continue;
        put(U.mid(run.p0, run.p1), run.n, Math.atan2(run.dir.y, run.dir.x), U.fmt(run.len, 2), { run });
      }
    for (const w of M.walls) {
      if (d.wallRooms.has(w.id)) continue;
      const j = d.joints.get(w.id);
      if (!j || j.L * s < 38) continue;
      const off = (w.t / 2) * s;
      put({ x: (w.a.x + w.b.x) / 2 + (j.n.x * off) / s, y: (w.a.y + w.b.y) / 2 + (j.n.y * off) / s }, j.n, Math.atan2(j.d.y, j.d.x), U.fmt(j.L, 2), { wall: w });
    }
  }
  function drawRoomLabels() {
    for (const r of M.derived.rooms) {
      const b = U.bbox(r.inner);
      if (b.w * view.scale < 54 || b.h * view.scale < 34) continue;
      const st = M.roomStyle(r), p = toS(r.label);
      if (st.name) {
        tag(st.name, p.x, p.y - 8, { bold: true, size: 12.5, color: '#2c333d' });
        tag(U.fmtArea(r.area), p.x, p.y + 9, { size: 11 });
      } else tag(U.fmtArea(r.area), p.x, p.y, { size: 11 });
    }
  }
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
  function drawSelection() {
    const sel = M.sel;
    if (hover && hover.kind === 'furniture' && E.tool === 'select' && !drag && !(sel && sel.kind === 'furniture' && sel.id === hover.id)) {
      const f = M.furnById(hover.id);
      if (f) {
        ctx.strokeStyle = 'rgba(14,143,126,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        polyPath(M.furnCorners(f));
        ctx.stroke();
        const def = C.get(f.type);
        tag((f.name || (def && def.name) || 'Meuble') + ' · ' + U.cm(f.w) + ' × ' + U.cm(f.d) + ' cm', mouse.sx, mouse.sy - 22, { bg: 'rgba(40,46,56,0.9)', color: '#fff' });
      }
    }
    if (!sel) return;
    if (sel.kind === 'wall') {
      const w = M.wallById(sel.id), j = w && M.derived.joints.get(w.id);
      if (!j) return;
      handle(toS(w.a), true);
      handle(toS(w.b), true);
      const m = toS(U.mid(w.a, w.b)), off = (w.t / 2) * view.scale + 26;
      tag('axe ' + U.fmtM(j.L), m.x - j.n.x * off, m.y - j.n.y * off, { bg: ACCENT, color: '#fff', angle: readable(Math.atan2(j.d.y, j.d.x)) });
    } else if (sel.kind === 'furniture') {
      const f = M.furnById(sel.id);
      if (!f) return;
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      polyPath(M.furnCorners(f));
      ctx.stroke();
      for (const h of furnHandles(f)) {
        if (h.type === 'rotate') {
          ctx.beginPath();
          ctx.moveTo(h.from.x, h.from.y);
          ctx.lineTo(h.p.x, h.p.y);
          ctx.stroke();
        }
        handle(h.p, h.type === 'rotate');
      }
      const cs = M.furnCorners(f).map(toS), by = Math.max(cs[0].y, cs[1].y, cs[2].y, cs[3].y), cx = (cs[0].x + cs[2].x) / 2;
      tag(U.cm(f.w) + ' × ' + U.cm(f.d) + ' × ' + U.cm(f.h) + ' cm', cx, by + 18, { bg: ACCENT, color: '#fff' });
    } else if (sel.kind === 'opening') {
      const o = M.openingById(sel.id), w = o && M.wallById(o.wall), j = w && M.derived.joints.get(w.id);
      if (!j) return;
      const r = M.openingRange(w, o.w), gA = o.pos - r.min + 0.02, gB = r.max - o.pos + 0.02;
      const at = (s) => toS({ x: w.a.x + j.d.x * s, y: w.a.y + j.d.y * s });
      const off = (w.t / 2) * view.scale + 14, a = readable(Math.atan2(j.d.y, j.d.x));
      const side = o.kind === 'door' ? -(o.swing < 0 ? -1 : 1) : 1;
      for (const [g, s] of [[gA, o.pos - o.w / 2 - gA / 2], [gB, o.pos + o.w / 2 + gB / 2]]) {
        if (g * view.scale < 30) continue;
        const p = at(s);
        tag(U.fmt(g, 2), p.x + j.n.x * off * side, p.y + j.n.y * off * side, { bg: ACCENT, color: '#fff', angle: a, size: 10.5 });
      }
    } else if (sel.kind === 'room') {
      const r = M.selRoom();
      if (!r) return;
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      polyPath(r.inner);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  function drawTool() {
    const s = view.scale;
    if (snapInfo && snapInfo.guides && snapInfo.guides.length) {
      ctx.save();
      ctx.strokeStyle = 'rgba(14,143,126,0.6)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 4]);
      for (const [a, b] of snapInfo.guides) {
        const A = toS(a), B = toS(b);
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (E.tool === 'wall' && snapInfo && mouse.inside) {
      const p = toS(snapInfo), t = M.state.settings.wallThickness;
      if (draft) {
        const a = toS(draft.from), len = U.dist(draft.from, snapInfo);
        ctx.strokeStyle = 'rgba(14,143,126,0.45)';
        ctx.lineWidth = Math.max(2, t * s);
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        handle(a, true);
        if (len > 0.02) {
          const d = U.norm(U.sub(snapInfo, draft.from)), n = U.perp(d), m = { x: (a.x + p.x) / 2, y: (a.y + p.y) / 2 };
          const txt = typed ? typed + (/[.,]/.test(typed) ? ' m ⏎' : ' cm ⏎') : U.fmtM(len);
          tag(txt, m.x + n.x * (t * s * 0.5 + 16), m.y + n.y * (t * s * 0.5 + 16), { bg: ACCENT, color: '#fff', angle: readable(Math.atan2(d.y, d.x)) });
        }
      }
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (snapInfo.node || snapInfo.below) ctx.rect(p.x - 6, p.y - 6, 12, 12);
      else ctx.arc(p.x, p.y, snapInfo.wall ? 7 : 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (E.tool === 'room' && mouse.inside) {
      if (roomDraft) {
        const a = toS(roomDraft.a), b = toS(roomDraft.b), t = M.state.settings.wallThickness * s;
        const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(a.x - b.x), h = Math.abs(a.y - b.y);
        ctx.fillStyle = 'rgba(14,143,126,0.10)';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = 'rgba(14,143,126,0.45)';
        ctx.lineWidth = Math.max(2, t);
        ctx.strokeRect(x - t / 2, y - t / 2, w + t, h + t);
        const ww = Math.abs(roomDraft.a.x - roomDraft.b.x), hh = Math.abs(roomDraft.a.y - roomDraft.b.y);
        if (w > 40) tag(U.fmtM(ww), x + w / 2, y - t - 14, { bg: ACCENT, color: '#fff' });
        if (h > 30) tag(U.fmtM(hh), x - t - 16, y + h / 2, { bg: ACCENT, color: '#fff', angle: -Math.PI / 2 });
        if (w > 70 && h > 40) tag(U.fmtArea(ww * hh), x + w / 2, y + h / 2, { bold: true, color: ACCENT, size: 13 });
      } else if (snapInfo) {
        const p = toS(snapInfo);
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x - 8, p.y);
        ctx.lineTo(p.x + 8, p.y);
        ctx.moveTo(p.x, p.y - 8);
        ctx.lineTo(p.x, p.y + 8);
        ctx.stroke();
      }
    }
    if (ghost && OPEN_TOOLS[E.tool]) drawOpening({ pos: ghost.pos, w: ghost.w, kind: ghost.kind, hinge: 'a', swing: ghost.swing }, ghost.wall, false, true);
    if (dropGhost) {
      const def = C.get(dropGhost.type);
      if (def) {
        ctx.save();
        ctx.globalAlpha = 0.6;
        drawFurn({ x: dropGhost.x, y: dropGhost.y, rot: 0, w: def.w, d: def.d, h: def.h, color: def.c1 }, def);
        ctx.restore();
      }
    }
    if (E.tool === 'calib' && calib) {
      ctx.strokeStyle = '#d2452f';
      ctx.fillStyle = '#d2452f';
      ctx.lineWidth = 2;
      const pts = calib.pts.map(toS);
      if (pts.length === 1 && mouse.inside) pts.push({ x: mouse.sx, y: mouse.sy });
      if (pts.length === 2) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.stroke();
      }
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // export PNG du plan (sans les poignées de sélection)
  E.toPNG = function () {
    const sel = M.sel, hv = hover;
    M.sel = null;
    hover = null;
    draw();
    const url = canvas.toDataURL('image/png');
    M.sel = sel;
    hover = hv;
    draw();
    return url;
  };
})();
