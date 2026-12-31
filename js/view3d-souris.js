/* Vue 3D : souris (sélection, glisser d'un meuble, regard en visite, dépôt depuis le catalogue) */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, V = S3D.View3D, T = window.THREE;
  const { etat, walk } = V.base;
  const raycaster = new T.Raycaster(), ndc = new T.Vector2();
  let down = null, dragF = null, look = null; // appui en cours, meuble qu'on glisse, regard en visite

  // rayon qui part de la caméra et passe sous la souris
  function setRay(e) {
    const r = etat.dom.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, etat.camera);
  }
  // premier parent qui dit ce qu'est l'objet (meuble, mur, sol…) ; rien si l'objet est caché
  function porteur(o) {
    let trouve = null;
    for (let p = o; p; p = p.parent) {
      if (V.base.estCache(p)) return null;
      if (!trouve && p.userData && p.userData.kind) trouve = p;
    }
    return trouve;
  }
  // ce qui se trouve sous la souris : { kind, id, level, side, point }, ou null
  function pick(e) {
    setRay(e);
    for (const h of raycaster.intersectObject(etat.root, true)) {
      const t = porteur(h.object);
      if (t) return { kind: t.userData.kind, id: t.userData.id, level: t.userData.level, side: h.object.userData.side, point: h.point };
    }
    return null;
  }
  // point où le rayon de la souris traverse le plan horizontal de hauteur y
  function rayPlane(y) {
    const o = raycaster.ray.origin, d = raycaster.ray.direction;
    if (Math.abs(d.y) < 1e-6) return null;
    const t = (y - o.y) / d.y;
    if (t <= 0 || t > 500) return null;
    return { x: o.x + d.x * t, z: o.z + d.z * t };
  }
  // ------------------------------------------------------------------ gestes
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
  // la souris bouge, bouton enfoncé : le meuble saisi suit, ou le regard tourne pendant la visite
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
  // fin d'un glisser : le déplacement est gardé. Sans déplacement, c'était un clic dans une sélection de plusieurs meubles : il ne garde que celui-là
  function finGlisser() {
    const moved = dragF.moved, id = dragF.prise.f.id;
    dragF = null;
    etat.controls.enabled = V.mode !== 'walk';
    if (moved) M.commit();
    else if (M.sel && M.sel.kind === 'multi') M.selectFurn(M.groupe(id));
  }
  const choisirPiece = (h) => {
    const r = M.roomAt({ x: h.point.x, y: h.point.z });
    M.select(r ? { kind: 'room', x: r.label.x, y: r.label.y } : null);
  };
  // ce qu'un clic sélectionne, selon ce qu'il touche : les quatre sortes d'objets que la scène étiquette (view3d-scene.js)
  const CLIC = {
    furniture: (h, e) => (e.shiftKey || e.ctrlKey || e.metaKey ? M.toggleFurn(h.id) : M.selectFurn(M.groupe(h.id))),
    wall: (h) => M.select({ kind: 'wall', id: h.id, side: h.side }),
    room: choisirPiece,
    ceiling: choisirPiece,
  };
  function clic(h, e) {
    if (!h) return M.select(null);
    if (h.level != null && h.level !== M.state.cur) M.setLevel(h.level);
    CLIC[h.kind](h, e);
  }
  // bouton relâché : fin du glisser, ou clic sur ce qui était sous le curseur si la souris n'a pas bougé
  function onUp(e) {
    if (etat.dom.hasPointerCapture(e.pointerId)) etat.dom.releasePointerCapture(e.pointerId);
    const d = down;
    down = null;
    look = null;
    if (dragF) finGlisser();
    else if (d && !d.moved && d.button === 0) clic(d.hit, e);
  }
  // double-clic : sur un meuble d'un groupe, ce meuble seul ; sur un sol, la visite à pied part de là
  function onDbl(e) {
    const h = pick(e);
    if (h && h.kind === 'furniture' && h.level === M.state.cur && M.groupe(h.id).length > 1) return M.select({ kind: 'furniture', id: h.id }); // dans un groupe : ce meuble seul
    if (!h || h.kind !== 'room') return;
    if (h.level !== M.state.cur) M.setLevel(h.level);
    V.setMode('walk', { x: h.point.x, y: h.point.z });
  }
  // en visite, la molette fait avancer ou reculer
  function onWheel(e) {
    if (V.mode !== 'walk') return;
    e.preventDefault();
    e.stopPropagation();
    V.base.marcher(-Math.sign(e.deltaY) * 0.35, 0);
  }
  // un meuble du catalogue lâché sur la vue : il est posé sur le sol du niveau courant
  function onDrop(e) {
    if (!S3D.dragType) return;
    e.preventDefault();
    setRay(e);
    const p = rayPlane(M.levelBase(M.state.cur));
    if (p) S3D.Editor.place(S3D.dragType, { x: p.x, y: p.z });
    S3D.dragType = null;
  }

  /** Rayon qui part de la caméra et passe sous la souris. */
  V.base.rayon = (e) => {
    setRay(e);
    return raycaster.ray;
  };
  /** Branche la souris sur le canvas de la vue 3D. */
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
