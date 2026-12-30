/* Vue 3D : met la scène à jour d'après le plan. Ce qui n'a pas changé (même signature) n'est pas reconstruit */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, X = S3D.Tex, V = S3D.View3D, T = window.THREE, mat = S3D.mat;
  const { etat, disposeTree, polyGeometry, buildWall, wallFills, etendues, montrer, construireToit, eclairer } = V.base;
  // etat.niveaux : un par niveau, avec ses groupes three.js, et les murs et meubles déjà construits, par identifiant

  const r3 = (p) => [Math.round(p.x * 1000), Math.round(p.y * 1000)];
  // ce niveau se voit-il, d'après le choix « niveaux affichés » ? En visite, tous
  function levelVisible(i) {
    if (V.mode === 'walk' || V.levelMode === 'all') return true;
    if (V.levelMode === 'only') return i === M.state.cur;
    return i <= M.state.cur;
  }
  // met toute la scène à jour : un groupe par niveau, créé, gardé ou retiré
  function sync() {
    const st = M.state, byId = new Map(etat.niveaux.map((l) => [l.id, l])), next = [];
    st.levels.forEach((lv, i) => {
      let L = byId.get(lv.id);
      if (!L) {
        L = { id: lv.id, vu: true, group: new T.Group(), gToit: new T.Group(), gWalls: new T.Group(), gFurn: new T.Group(), gFloors: new T.Group(), gCeil: new T.Group(), walls: new Map(), furn: new Map(), roomsSig: null };
        L.group.add(L.gFloors, L.gCeil, L.gWalls, L.gFurn, L.gToit);
        etat.root.add(L.group);
      }
      byId.delete(lv.id);
      next.push(L);
      L.group.position.y = M.levelBase(i);
      L.vu = levelVisible(i);
      L.group.visible = L.vu || V.soleil.actif;
      L.gFloors.visible = L.vu;
      L.gCeil.visible = V.mode === 'walk';
      syncLevel(L, lv, i);
    });
    byId.forEach((L) => {
      disposeTree(L.group);
      etat.root.remove(L.group);
    });
    etat.niveaux = next;
    eclairer();
    updateHelper();
    if (!etat.fitted && st.levels.some((l) => l.walls.length)) {
      etat.fitted = true;
      V.fit();
    }
    if (V.mode === 'walk') V.base.applyWalk();
  }
  // murs, meubles, sols et toit d'un niveau
  function syncLevel(L, lv, i) {
    syncWalls(L, lv, i);
    syncFurniture(L, lv, i);
    syncRooms(L, lv, i);
    for (const m of L.furn.values()) montrer(m.group, L.vu);
    disposeTree(L.gToit);
    L.gToit.clear();
    if (V.soleil.actif) L.gToit.add(construireToit(i));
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
  // retire de la scène l'objet construit pour `id`
  function retirer(connus, groupe, id) {
    const c = connus.get(id);
    disposeTree(c.group);
    groupe.remove(c.group);
    connus.delete(id);
  }
  // retire les objets dont le plan ne parle plus
  const oublier = (connus, groupe, vus) => {
    for (const id of [...connus.keys()]) if (!vus.has(id)) retirer(connus, groupe, id);
  };

  // murs : la signature d'un mur dit tout ce qui change sa forme ou ses couleurs
  function syncWalls(L, lv, i) {
    const d = M.derivedOf(i), low = V.mode !== 'walk' && V.wallMode === 'low', slab = i > 0 ? M.state.settings.slab : 0;
    const vus = new Set(), fills = wallFills(lv, d.joints, low), mm = (v) => Math.round(v * 1000);
    for (const w of lv.walls) {
      const j = d.joints.get(w.id);
      if (!j) continue;
      vus.add(w.id);
      const ops = lv.openings.filter((o) => o.wall === w.id), fl = fills.get(w.id) || [];
      const spans = etendues(w, i);
      const parts = ['L', 'R'].map((s) => M.HABILLAGE.some((k) => w[k + s]) && [M.HABILLAGE.map((k) => w[k + s]), mm(spans[s].x0), mm(spans[s].len), spans[s].trous]);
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

  // meubles : un déplacement ou une rotation ne reconstruit rien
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

  // murs extérieurs situés entre la caméra et l'intérieur : masqués en mode « auto », comme ceux des étages qu'on ne montre pas
  function autoHide() {
    const auto = V.mode === 'orbit' && V.wallMode === 'auto', cx = etat.camera.position.x, cz = etat.camera.position.z;
    for (const L of etat.niveaux) for (const c of L.walls.values()) {
      montrer(c.group, L.vu && !(auto && c.ext && ((cx - c.mx) * c.nx + (cz - c.mz) * c.nz) * c.ext > 0.05));
    }
  }

  // ------------------------------------------------------------------ contour de la sélection
  // boîte autour d'un meuble : accrochée au meuble, elle le suit
  function contourMeuble(sel, L) {
    const f = M.furnById(sel.id), c = L.furn.get(sel.id);
    if (!f || !c) return null;
    const h = Math.max(f.h, 0.02), ligne = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(f.w + 0.03, h + 0.03, f.d + 0.03)), etat.lineMat);
    ligne.position.y = h / 2;
    return { ligne, parent: c.group };
  }
  // Les autres contours sont des segments tracés dans le niveau. Chacun rend ses points, [x, y, z, x, y, z…], ou null s'il n'y a rien à entourer.
  // seg(a, ha, b, hb) : du point a du plan, à la hauteur ha, au point b à la hauteur hb
  const TRAITS = {
    // arêtes de la boîte de chaque meuble
    multi(seg) {
      for (const f of M.selFurn()) {
        const cs = M.furnCorners(f), bas = (f.elev || 0) + 0.01, haut = (f.elev || 0) + f.h;
        for (let i = 0; i < 4; i++) {
          const a = cs[i], b = cs[(i + 1) % 4];
          seg(a, bas, b, bas);
          seg(a, haut, b, haut);
          seg(a, bas, a, haut);
        }
      }
      return true;
    },
    // rectangle de la face choisie, ou des deux
    wall(seg, sel) {
      const w = M.wallById(sel.id), j = M.derived.joints.get(sel.id);
      if (!w || !j) return false;
      // le rectangle d'une face, du sol au haut du mur
      const face = (a, b) => {
        seg(a, 0, b, 0);
        seg(b, 0, b, w.h);
        seg(b, w.h, a, w.h);
        seg(a, w.h, a, 0);
      };
      if (sel.side === 'L' || !sel.side) face(j.aL, j.bL);
      if (sel.side === 'R' || !sel.side) face(j.aR, j.bR);
      return true;
    },
    // tour de la pièce, au ras du sol
    room(seg) {
      const r = M.selRoom();
      if (!r) return false;
      r.inner.forEach((a, i) => seg(a, 0.03, r.inner[(i + 1) % r.inner.length], 0.03));
      return true;
    },
  };
  // le contour de ce qui est sélectionné, en traits 3D ; null s'il n'y a rien à entourer
  function contour(sel, L) {
    if (sel.kind === 'furniture') return contourMeuble(sel, L);
    const pts = [], tracer = TRAITS[sel.kind];
    if (!tracer || !tracer((a, ha, b, hb) => pts.push(a.x, ha, a.y, b.x, hb, b.y), sel)) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    return { ligne: new T.LineSegments(g, etat.lineMat), parent: L.group };
  }
  // refait le contour de ce qui est sélectionné dans le niveau courant
  function updateHelper() {
    if (etat.helper) {
      if (etat.helper.parent) etat.helper.parent.remove(etat.helper);
      etat.helper.geometry.dispose();
      etat.helper = null;
    }
    const sel = M.sel, L = etat.niveaux[M.state.cur], c = sel && L && contour(sel, L);
    if (!c) return;
    etat.helper = c.ligne;
    etat.helper.renderOrder = 999;
    etat.helper.raycast = () => {};
    c.parent.add(etat.helper);
  }

  Object.assign(V.base, { sync, autoHide });
})();
