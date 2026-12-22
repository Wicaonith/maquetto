/* Vue 3D : souris (sélection, glisser d'un meuble, regard en visite, dépôt depuis le catalogue) */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, V = S3D.View3D, T = window.THREE;
  const { etat, walk } = V.base;
  const raycaster = new T.Raycaster(), ndc = new T.Vector2();
  let down = null, dragF = null, look = null; // appui en cours, meuble qu'on glisse, regard en visite

  function setRay(e) {
    const r = etat.dom.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, etat.camera);
  }
  function pick(e) {
    setRay(e);
    for (const h of raycaster.intersectObject(etat.root, true)) {
      let vis = true, tagged = null;
      for (let p = h.object; p; p = p.parent) {
        if (!p.visible) {
          vis = false;
          break;
        }
        if (!tagged && p.userData && p.userData.kind) tagged = p;
      }
      if (!vis || !tagged) continue;
      return { kind: tagged.userData.kind, id: tagged.userData.id, level: tagged.userData.level, side: h.object.userData.side, point: h.point };
    }
    return null;
  }
  function rayPlane(y) {
    const o = raycaster.ray.origin, d = raycaster.ray.direction;
    if (Math.abs(d.y) < 1e-6) return null;
    const t = (y - o.y) / d.y;
    if (t <= 0 || t > 500) return null;
    return { x: o.x + d.x * t, z: o.z + d.z * t };
  }
  function onDown(e) {
    S3D.activePane = '3d';
    down = { x: e.clientX, y: e.clientY, moved: false, button: e.button, hit: e.button === 0 ? pick(e) : null };
    const h = down.hit;
    // on ne déplace en 3D qu'un meuble déjà sélectionné : sinon, glisser fait tourner la vue
    const f = h && h.kind === 'furniture' && h.level === M.state.cur && !e.shiftKey && !e.ctrlKey && M.selFurn().find((x) => x.id === h.id);
    if (f) {
      dragF = { planeY: h.point.y, prise: M.prendre(f, { x: h.point.x, y: h.point.z }), moved: false };
      etat.controls.enabled = false;
      etat.dom.setPointerCapture(e.pointerId);
      return;
    }
    if (V.mode === 'walk') {
      look = { x: e.clientX, y: e.clientY };
      etat.dom.setPointerCapture(e.pointerId);
    }
  }
  function onMove(e) {
    if (!down) return;
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) down.moved = true;
    if (dragF) {
      if (!down.moved) return;
      setRay(e);
      const p = rayPlane(dragF.planeY);
      if (!p) return;
      M.tirer(dragF.prise, { x: p.x, y: p.z }, { tol: 0.12, free: e.altKey });
      dragF.moved = true;
      M.touch();
    } else if (look) {
      walk.yaw -= (e.clientX - look.x) * 0.0045;
      walk.pitch = U.clamp(walk.pitch - (e.clientY - look.y) * 0.0045, -1.35, 1.35);
      look.x = e.clientX;
      look.y = e.clientY;
      walk.dirty = true;
    }
  }
  function onUp(e) {
    if (etat.dom.hasPointerCapture(e.pointerId)) etat.dom.releasePointerCapture(e.pointerId);
    const d = down;
    down = null;
    look = null;
    if (dragF) {
      const moved = dragF.moved, id = dragF.prise.f.id;
      dragF = null;
      etat.controls.enabled = V.mode !== 'walk';
      if (moved) M.commit();
      else if (M.sel && M.sel.kind === 'multi') M.selectFurn(M.groupe(id));
      return;
    }
    if (!d || d.moved || d.button !== 0) return;
    const h = d.hit;
    if (!h) {
      M.select(null);
      return;
    }
    if (h.level != null && h.level !== M.state.cur) M.setLevel(h.level);
    if (h.kind === 'furniture') {
      if (e.shiftKey || e.ctrlKey || e.metaKey) M.toggleFurn(h.id);
      else M.selectFurn(M.groupe(h.id));
    }
    else if (h.kind === 'wall') M.select({ kind: 'wall', id: h.id, side: h.side });
    else if (h.kind === 'room' || h.kind === 'ceiling') {
      const r = M.roomAt({ x: h.point.x, y: h.point.z });
      M.select(r ? { kind: 'room', x: r.label.x, y: r.label.y } : null);
    }
  }
  function onDbl(e) {
    const h = pick(e);
    if (h && h.kind === 'furniture' && h.level === M.state.cur && M.groupe(h.id).length > 1) return M.select({ kind: 'furniture', id: h.id }); // dans un groupe : ce meuble seul
    if (!h || h.kind !== 'room') return;
    if (h.level !== M.state.cur) M.setLevel(h.level);
    V.setMode('walk', { x: h.point.x, y: h.point.z });
  }
  function onWheel(e) {
    if (V.mode !== 'walk') return;
    e.preventDefault();
    e.stopPropagation();
    const s = -Math.sign(e.deltaY) * 0.35;
    walk.x += -Math.sin(walk.yaw) * s;
    walk.z += -Math.cos(walk.yaw) * s;
    walk.dirty = true;
  }
  function onDrop(e) {
    if (!S3D.dragType) return;
    e.preventDefault();
    setRay(e);
    const p = rayPlane(M.levelBase(M.state.cur));
    if (p) S3D.Editor.place(S3D.dragType, { x: p.x, y: p.z });
    S3D.dragType = null;
  }

  V.base.ecouter = function () {
    const { dom } = etat;
    dom.addEventListener('pointerdown', onDown, true); // capture : avant OrbitControls
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('pointercancel', onUp);
    dom.addEventListener('dblclick', onDbl);
    dom.addEventListener('wheel', onWheel, { passive: false, capture: true });
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    dom.addEventListener('dragover', (e) => {
      if (S3D.dragType) e.preventDefault();
    });
    dom.addEventListener('drop', onDrop);
    window.addEventListener('blur', () => walk.keys.clear());
  };
})();
