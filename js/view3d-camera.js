/* Vue 3D : cadrage, visite à pied, choix des murs et des niveaux affichés */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, V = S3D.View3D, Vi = S3D.Visite, T = window.THREE;
  const { etat, sceneBox } = V.base;
  // h : hauteur des pieds ; yeux : hauteur de la caméra, qui suit les pieds en douceur dans un escalier
  const walk = { x: 0, z: 0, h: 0, yeux: 0, yaw: 0, pitch: 0, keys: new Set(), saved: null, dirty: false, enMarche: false };

  // ------------------------------------------------------------------ maquette
  // hauteur visible selon le mode d'affichage des niveaux → point visé et rayon à cadrer
  function viewRange() {
    const n = M.state.levels.length, cur = Math.min(M.state.cur, n - 1), b = sceneBox();
    const lo = V.levelMode === 'only' ? M.levelBase(cur) : 0, top = V.levelMode === 'all' ? n - 1 : cur;
    const hi = M.levelBase(top) + M.state.levels[top].height;
    return { b, lo, hi, y: lo + (hi - lo) * 0.32, r: Math.hypot(Math.max(b.w, 3), Math.max(b.h, 3), hi - lo) };
  }
  /** Recadre la maquette : on recule le long d'une direction fixe jusqu'à voir les 8 coins du volume. */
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
  // place la caméra aux yeux du visiteur
  function applyWalk() {
    etat.camera.position.set(walk.x, walk.yeux, walk.z);
    etat.camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
  }
  const visiteur = () => ({ x: walk.x, y: walk.z, h: walk.h });
  /** Avance de `devant` mètres et de `cote` mètres vers la droite, sans traverser les murs. */
  function marcher(devant, cote) {
    const s = Math.sin(walk.yaw), c = Math.cos(walk.yaw), p = Vi.avancer(visiteur(), cote * c - devant * s, -cote * s - devant * c), n = Vi.niveau(p.h);
    [walk.x, walk.z, walk.h] = [p.x, p.y, p.h];
    walk.dirty = true;
    if (n === M.state.cur) return;
    // l'étage affiché suit le visiteur
    walk.enMarche = true;
    M.setLevel(n);
    walk.enMarche = false;
  }
  // pose le visiteur au point p du niveau courant ; sans p, il garde sa place et change seulement de niveau
  function poserVisiteur(p) {
    if (p) [walk.x, walk.z] = [p.x, p.y];
    walk.h = M.levelBase(M.state.cur);
    walk.yeux = Vi.yeux(visiteur());
    walk.dirty = true;
  }
  // un pas de temps de la visite : touches tenues, et yeux qui suivent les pieds. Rend true si la vue a changé
  function updateWalk(dt) {
    const k = walk.keys, sens = (a, b) => (k.has(a) ? 1 : 0) - (k.has(b) ? 1 : 0), devant = sens('f', 'b'), cote = sens('r', 'l');
    if (devant || cote) marcher(devant * 2.4 * dt, cote * 2.4 * dt);
    walk.yaw += sens('tl', 'tr') * 1.7 * dt;
    const ecart = Vi.yeux(visiteur()) - walk.yeux, bouge = Math.abs(ecart) > 0.002;
    if (!k.size && !walk.dirty && !bouge) return false;
    walk.dirty = false;
    walk.yeux += bouge ? ecart * (1 - Math.exp(-10 * dt)) : ecart;
    applyWalk();
    return true;
  }
  const CODES = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr' };
  /** Touches de la visite à pied. Rend true si la touche était pour elle. */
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
  // d'où part la visite : la pièce choisie, sinon la plus grande, sinon le milieu du plan
  function depart() {
    const r = M.selRoom() || M.derived.rooms.slice().sort((a, b) => b.area - a.area)[0];
    if (r) return r.label;
    const b = sceneBox();
    return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
  }
  // passe en visite à pied, au point at ou au point de départ ; la vue de la maquette est gardée pour le retour
  function entrerVisite(at) {
    if (V.mode !== 'walk') {
      // la maquette retrouvera sa vue, et le visiteur regarde d'abord dans le même sens qu'elle
      walk.saved = { pos: etat.camera.position.clone(), target: etat.controls.target.clone() };
      walk.yaw = Math.atan2(etat.camera.position.x - etat.controls.target.x, etat.camera.position.z - etat.controls.target.z);
      walk.pitch = 0;
    }
    poserVisiteur(at || depart());
    walk.keys.clear();
    etat.controls.enabled = false;
    etat.camera.fov = 68;
    V.mode = 'walk';
    applyWalk();
  }
  // revient à la maquette, avec la vue qu'elle avait avant la visite
  function quitterVisite() {
    if (V.mode === 'walk' && walk.saved) {
      etat.camera.position.copy(walk.saved.pos);
      etat.controls.target.copy(walk.saved.target);
    }
    etat.controls.enabled = true;
    etat.camera.fov = 45;
    V.mode = 'orbit';
    etat.camera.up.set(0, 1, 0);
    etat.controls.update();
  }
  /** Passe en visite à pied ('walk') ou revient à la maquette ('orbit'). at : point du plan où poser le visiteur. */
  V.setMode = function (m, at) {
    if (m === 'walk') entrerVisite(at);
    else quitterVisite();
    etat.camera.updateProjectionMatrix();
    etat.dirty = true;
    M.emit('viewmode');
  };
  /** Murs en coupe ('auto'), entiers ('full') ou bas ('low'). */
  V.setWallMode = function (m) {
    V.wallMode = m;
    etat.dirty = true;
  };
  /** Niveaux montrés : jusqu'au niveau courant ('upto'), tous ('all') ou lui seul ('only'). */
  V.setLevelMode = function (m) {
    V.levelMode = m;
    etat.dirty = true;
    reframe();
  };
  // le niveau courant a changé
  function onLevel() {
    etat.dirty = true;
    if (V.mode !== 'walk') reframe();
    else if (!walk.enMarche) poserVisiteur();
  }

  Object.assign(V.base, { walk, applyWalk, updateWalk, marcher, onLevel });
})();
