/* Vue 3D : met la scène à jour d'après le plan. Ce qui n'a pas changé (même signature) n'est pas reconstruit */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, X = S3D.Tex, V = S3D.View3D, T = window.THREE, mat = S3D.mat;
  const { etat, disposeTree, sceneBox, polyGeometry, buildWall, wallFills } = V.base;
  let levelGroups = []; // un par niveau : ses groupes three.js, et les murs et meubles déjà construits, par identifiant

  const r3 = (p) => [Math.round(p.x * 1000), Math.round(p.y * 1000)];
  function levelVisible(i) {
    if (V.mode === 'walk' || V.levelMode === 'all') return true;
    if (V.levelMode === 'only') return i === M.state.cur;
    return i <= M.state.cur;
  }
  function sync() {
    const st = M.state, byId = new Map(levelGroups.map((l) => [l.id, l])), next = [];
    st.levels.forEach((lv, i) => {
      let L = byId.get(lv.id);
      if (!L) {
        L = { id: lv.id, group: new T.Group(), gWalls: new T.Group(), gFurn: new T.Group(), gFloors: new T.Group(), gCeil: new T.Group(), walls: new Map(), furn: new Map(), roomsSig: null };
        L.group.add(L.gFloors, L.gCeil, L.gWalls, L.gFurn);
        etat.root.add(L.group);
      }
      byId.delete(lv.id);
      next.push(L);
      L.group.position.y = M.levelBase(i);
      L.group.visible = levelVisible(i);
      L.gCeil.visible = V.mode === 'walk';
      syncLevel(L, lv, i);
    });
    byId.forEach((L) => {
      disposeTree(L.group);
      etat.root.remove(L.group);
    });
    levelGroups = next;
    fitSun();
    updateHelper();
    if (!etat.fitted && st.levels.some((l) => l.walls.length)) {
      etat.fitted = true;
      V.fit();
    }
    if (V.mode === 'walk') V.base.applyWalk();
  }
  function syncLevel(L, lv, i) {
    syncWalls(L, lv, i);
    syncFurniture(L, lv, i);
    syncRooms(L, lv, i);
  }
  // objet construit pour `id` : celui d'avant si sa signature n'a pas changé, sinon un nouveau
  function garder(connus, groupe, id, sig, construire) {
    let c = connus.get(id);
    if (c && c.sig === sig) return c;
    if (c) retirer(connus, groupe, id);
    c = { sig, group: construire() };
    groupe.add(c.group);
    connus.set(id, c);
    return c;
  }
  function retirer(connus, groupe, id) {
    const c = connus.get(id);
    disposeTree(c.group);
    groupe.remove(c.group);
    connus.delete(id);
  }
  const oublier = (connus, groupe, vus) => {
    for (const id of [...connus.keys()]) if (!vus.has(id)) retirer(connus, groupe, id);
  };

  function syncWalls(L, lv, i) {
    const d = M.derivedOf(i), low = V.mode !== 'walk' && V.wallMode === 'low', slab = i > 0 ? M.state.settings.slab : 0;
    const vus = new Set(), fills = wallFills(lv, d.joints, low), mm = (v) => Math.round(v * 1000);
    for (const w of lv.walls) {
      const j = d.joints.get(w.id);
      if (!j) continue;
      vus.add(w.id);
      const ops = lv.openings.filter((o) => o.wall === w.id), fl = fills.get(w.id) || [];
      const spans = { L: M.wallFace(w.id, 'L', i), R: M.wallFace(w.id, 'R', i) };
      const parts = ['L', 'R'].map((s) => w['zones' + s] && [w['zones' + s], mm(spans[s].x0), mm(spans[s].len)]);
      const sig = JSON.stringify([
        w.t, w.h, w.colorL, w.colorR, parts, low, slab, r3(w.a), r3(w.b), r3(j.aL), r3(j.aR), r3(j.bL), r3(j.bR), j.aN >= 2, j.bN >= 2,
        ops.map((o) => [o.kind, o.pos, o.w, o.h, o.sill, o.hinge, o.swing, !!o.glass, o.frame, o.open]),
        fl.map((f) => [r3(f.c1), r3(f.c2), mm(f.y0), mm(f.y1), f.side]),
      ]);
      const c = garder(L.walls, L.gWalls, w.id, sig, () => buildWall(w, j, { openings: ops, low, slab, fills: fl, spans }));
      c.group.userData = { kind: 'wall', id: w.id, level: i };
      // mur extérieur : de quel côté est le dehors (±1), pour le masquer quand la caméra y est
      const wr = d.wallRooms.get(w.id) || {}, m = U.mid(w.a, w.b);
      Object.assign(c, { ext: wr.L && !wr.R ? -1 : wr.R && !wr.L ? 1 : 0, mx: m.x, mz: m.y, nx: j.n.x, nz: j.n.y });
    }
    oublier(L.walls, L.gWalls, vus);
  }

  function syncFurniture(L, lv, i) {
    for (const f of lv.furniture) {
      const def = C.get(f.type);
      const sig = [f.type, f.w, f.d, f.h, f.color, f.color2, def ? def.base || def.id : '', def && def.pieces ? 'pieces' : '', JSON.stringify([f.cells || (def && def.cells), C.opt(f, def)])].join('|');
      const { group } = garder(L.furn, L.gFurn, f.id, sig, () => C.build(f, def));
      group.userData = { kind: 'furniture', id: f.id, level: i };
      group.position.set(f.x, f.elev || 0, f.y);
      group.rotation.y = -U.rad(f.rot || 0);
    }
    oublier(L.furn, L.gFurn, new Set(lv.furniture.map((f) => f.id)));
  }

  // trous laissés dans un sol par les trémies de ce niveau
  const tremies = (lv) => (lv ? lv.furniture : []).map((f) => [f, C.get(f.type) || {}]).filter(([, d]) => d.hole).map(([f, d]) => (d.contourPlan ? d.contourPlan(f) : M.furnCorners(f)));
  // sols et plafonds : refaits ensemble dès que l'un d'eux change
  function syncRooms(L, lv, i) {
    const { rooms } = M.derivedOf(i), hF = tremies(lv), hC = tremies(M.state.levels[i + 1]), iles = (r) => r.holes.filter((h) => h.closed).map((h) => h.poly);
    const sig = JSON.stringify([rooms.map((r) => {
      const s = M.roomStyle(r);
      return [r.poly.map(r3), iles(r).map((h) => h.map(r3)), s.floor, s.floorColor, !!s.floorRot, r.ceil, !!s.ext, s.ceilColor];
    }), hF.map((h) => h.map(r3)), hC.map((h) => h.map(r3))]);
    if (sig === L.roomsSig) return;
    L.roomsSig = sig;
    for (const grp of [L.gFloors, L.gCeil]) {
      disposeTree(grp);
      grp.clear();
    }
    for (const r of rooms) {
      const s = M.roomStyle(r);
      let fl, ce = null;
      try {
        fl = new T.Mesh(polyGeometry(r.poly, hF.concat(iles(r)), 0, true, !!s.floorRot), X.material(s.floor, s.floorColor));
        if (!s.ext) ce = new T.Mesh(polyGeometry(r.poly, hC.concat(iles(r)), r.ceil, false, false), mat(s.ceilColor || M.DEFAULT_CEIL, 0.95));
      } catch (e) {
        continue; // contour impossible à trianguler, le temps d'un glisser
      }
      fl.receiveShadow = true;
      fl.userData = { kind: 'room', level: i };
      L.gFloors.add(fl);
      if (!ce) continue;
      ce.userData = { kind: 'ceiling', level: i };
      L.gCeil.add(ce);
    }
  }

  function fitSun() {
    const b = sceneBox(), n = M.state.levels.length, cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2;
    const top = M.levelBase(n - 1) + M.state.levels[n - 1].height, r = Math.max(b.w, b.h) / 2 + 4;
    etat.sun.position.set(cx + r * 0.85, top + r * 1.15 + 2, cz + r * 0.55);
    etat.sun.target.position.set(cx, 0, cz);
    const sc = etat.sun.shadow.camera;
    sc.left = sc.bottom = -r * 1.35;
    sc.right = sc.top = r * 1.35;
    sc.near = 0.5;
    sc.far = (top + r * 1.15 + 2) * 2 + r * 3;
    sc.updateProjectionMatrix();
  }

  // murs extérieurs situés entre la caméra et l'intérieur : masqués en mode « auto »
  function autoHide() {
    const auto = V.mode === 'orbit' && V.wallMode === 'auto', cx = etat.camera.position.x, cz = etat.camera.position.z;
    for (const L of levelGroups) for (const c of L.walls.values()) {
      c.group.visible = !(auto && c.ext && ((cx - c.mx) * c.nx + (cz - c.mz) * c.nz) * c.ext > 0.05);
    }
  }

  function updateHelper() {
    if (etat.helper) {
      if (etat.helper.parent) etat.helper.parent.remove(etat.helper);
      etat.helper.geometry.dispose();
      etat.helper = null;
    }
    const sel = M.sel, L = levelGroups[M.state.cur];
    if (!sel || !L) return;
    const pts = [];
    const seg = (a, b) => pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
    let parent = L.group;
    if (sel.kind === 'furniture') {
      const f = M.furnById(sel.id), c = L.furn.get(sel.id);
      if (!f || !c) return;
      const h = Math.max(f.h, 0.02);
      etat.helper = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(f.w + 0.03, h + 0.03, f.d + 0.03)), etat.lineMat);
      etat.helper.position.y = h / 2;
      parent = c.group;
    } else if (sel.kind === 'multi') {
      for (const f of M.selFurn()) {
        const cs = M.furnCorners(f), y0 = f.elev || 0, at = (i, y) => new T.Vector3(cs[i % 4].x, y, cs[i % 4].y);
        for (let i = 0; i < 4; i++) {
          seg(at(i, y0 + 0.01), at(i + 1, y0 + 0.01));
          seg(at(i, y0 + f.h), at(i + 1, y0 + f.h));
          seg(at(i, y0 + 0.01), at(i, y0 + f.h));
        }
      }
    } else if (sel.kind === 'wall') {
      const w = M.wallById(sel.id), j = M.derived.joints.get(sel.id);
      if (!w || !j) return;
      const H = w.h, v = (p, y) => new T.Vector3(p.x, y, p.y);
      const rect = (a, b) => {
        seg(v(a, 0), v(b, 0));
        seg(v(b, 0), v(b, H));
        seg(v(b, H), v(a, H));
        seg(v(a, H), v(a, 0));
      };
      if (sel.side === 'L' || !sel.side) rect(j.aL, j.bL);
      if (sel.side === 'R' || !sel.side) rect(j.aR, j.bR);
    } else if (sel.kind === 'room') {
      const r = M.selRoom();
      if (!r) return;
      for (let i = 0; i < r.inner.length; i++) {
        const a = r.inner[i], b = r.inner[(i + 1) % r.inner.length];
        seg(new T.Vector3(a.x, 0.03, a.y), new T.Vector3(b.x, 0.03, b.y));
      }
    } else return;
    if (!etat.helper) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      etat.helper = new T.LineSegments(g, etat.lineMat);
    }
    etat.helper.renderOrder = 999;
    etat.helper.raycast = () => {};
    parent.add(etat.helper);
  }

  Object.assign(V.base, { sync, autoHide });
})();
