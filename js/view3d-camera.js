/* Vue 3D : cadrage, visite à pied, choix des murs et des niveaux affichés */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, V = S3D.View3D, T = window.THREE;
  const { etat, sceneBox } = V.base, EYE = 1.62; // EYE : hauteur des yeux en visite
  const walk = { x: 0, z: 0, yaw: 0, pitch: 0, keys: new Set(), saved: null, dirty: false };

  // ------------------------------------------------------------------ maquette
  // hauteur visible selon le mode d'affichage des niveaux → point visé et rayon à cadrer
  function viewRange() {
    const n = M.state.levels.length, cur = Math.min(M.state.cur, n - 1), b = sceneBox();
    const lo = V.levelMode === 'only' ? M.levelBase(cur) : 0, top = V.levelMode === 'all' ? n - 1 : cur;
    const hi = M.levelBase(top) + M.state.levels[top].height;
    return { b, lo, hi, y: lo + (hi - lo) * 0.32, r: Math.hypot(Math.max(b.w, 3), Math.max(b.h, 3), hi - lo) };
  }
  // cadrage exact : on recule le long d'une direction fixe jusqu'à voir les 8 coins du volume
  V.fit = function () {
    if (V.mode === 'walk') return;
    const v = viewRange(), b = v.b, cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2;
    const hw = Math.max(b.w, 3) / 2 + 0.3, hd = Math.max(b.h, 3) / 2 + 0.3;
    const dir = new T.Vector3(0.42, 0.82, 0.74).normalize();
    const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), dir).normalize(), up = new T.Vector3().crossVectors(dir, right);
    const tanV = Math.tan(U.rad(etat.camera.fov / 2)), tanH = tanV * (etat.camera.aspect || 1), p = new T.Vector3();
    let dist = 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [v.lo, v.hi]) {
      p.set(sx * hw, y - v.y, sz * hd);
      const z = p.dot(dir);
      dist = Math.max(dist, z + Math.abs(p.dot(right)) / tanH, z + Math.abs(p.dot(up)) / tanV);
    }
    etat.controls.target.set(cx, v.y, cz);
    etat.camera.position.copy(etat.controls.target).addScaledVector(dir, dist * 1.04);
    etat.lastR = v.r;
    etat.controls.update();
    etat.needRender = true;
  };
  // changement de niveau ou de mode : on garde l'orientation, on suit la hauteur et on recule si besoin
  function reframe() {
    if (!etat.controls || V.mode === 'walk') return;
    const v = viewRange(), dy = v.y - etat.controls.target.y;
    etat.controls.target.y += dy;
    etat.camera.position.y += dy;
    if (etat.lastR > 0 && Math.abs(v.r - etat.lastR) > 0.01) {
      const off = etat.camera.position.clone().sub(etat.controls.target).multiplyScalar(v.r / etat.lastR);
      etat.camera.position.copy(etat.controls.target).add(off);
    }
    etat.lastR = v.r;
    etat.controls.update();
    etat.needRender = true;
  }

  // ------------------------------------------------------------------ visite à pied
  // les plafonds coupent le soleil : on remonte la lumière d'ambiance pour ne pas avoir des pièces grises
  function applyLight() {
    const w = V.mode === 'walk';
    etat.hemi.intensity = w ? 0.62 : 0.32;
    etat.scene.environmentIntensity = w ? 0.72 : 0.42;
  }
  function applyWalk() {
    etat.camera.position.set(walk.x, M.levelBase(M.state.cur) + EYE, walk.z);
    etat.camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
  }
  function updateWalk(dt) {
    const k = walk.keys;
    if (!k.size && !walk.dirty) return false;
    walk.dirty = false;
    const sp = 2.4 * dt, fx = -Math.sin(walk.yaw), fz = -Math.cos(walk.yaw), rx = Math.cos(walk.yaw), rz = -Math.sin(walk.yaw);
    if (k.has('f')) {
      walk.x += fx * sp;
      walk.z += fz * sp;
    }
    if (k.has('b')) {
      walk.x -= fx * sp;
      walk.z -= fz * sp;
    }
    if (k.has('r')) {
      walk.x += rx * sp;
      walk.z += rz * sp;
    }
    if (k.has('l')) {
      walk.x -= rx * sp;
      walk.z -= rz * sp;
    }
    if (k.has('tl')) walk.yaw += 1.7 * dt;
    if (k.has('tr')) walk.yaw -= 1.7 * dt;
    applyWalk();
    return true;
  }
  const CODES = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr' };
  V.handleKey = function (e, isDown) {
    if (V.mode !== 'walk') return false;
    if (e.key === 'Escape') {
      if (isDown) V.setMode('orbit');
      return true;
    }
    const a = CODES[e.code];
    if (!a || e.ctrlKey || e.metaKey) return false;
    if (isDown) walk.keys.add(a);
    else walk.keys.delete(a);
    e.preventDefault();
    return true;
  };
  V.setMode = function (m, at) {
    if (m === 'walk') {
      if (V.mode !== 'walk') {
        walk.saved = { pos: etat.camera.position.clone(), target: etat.controls.target.clone() };
        walk.yaw = Math.atan2(etat.camera.position.x - etat.controls.target.x, etat.camera.position.z - etat.controls.target.z);
        walk.pitch = 0;
      }
      let p = at;
      if (!p) {
        const rooms = M.derived.rooms, r = M.selRoom() || rooms.slice().sort((a, b) => b.area - a.area)[0];
        if (r) p = r.label;
        else {
          const b = sceneBox();
          p = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
        }
      }
      walk.x = p.x;
      walk.z = p.y;
      walk.keys.clear();
      etat.controls.enabled = false;
      etat.camera.fov = 68;
      V.mode = 'walk';
      applyLight();
      applyWalk();
    } else {
      if (V.mode === 'walk' && walk.saved) {
        etat.camera.position.copy(walk.saved.pos);
        etat.controls.target.copy(walk.saved.target);
      }
      etat.controls.enabled = true;
      etat.camera.fov = 45;
      V.mode = 'orbit';
      applyLight();
      etat.camera.up.set(0, 1, 0);
      etat.controls.update();
    }
    etat.camera.updateProjectionMatrix();
    etat.dirty = true;
    M.emit('viewmode');
  };
  V.setWallMode = function (m) {
    V.wallMode = m;
    etat.dirty = true;
  };
  V.setLevelMode = function (m) {
    V.levelMode = m;
    etat.dirty = true;
    reframe();
  };
  function onLevel() {
    etat.dirty = true;
    if (V.mode === 'walk') {
      walk.dirty = true;
      return;
    }
    reframe();
  }

  Object.assign(V.base, { walk, applyWalk, updateWalk, onLevel });
})();
