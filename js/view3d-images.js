/* Vue 3D : image de la vue et vignettes du catalogue */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, V = S3D.View3D, T = window.THREE;
  const { etat, disposeTree, resize, sync, autoHide } = V.base;

  /** Image PNG de la vue 3D, sans le contour de la sélection. */
  V.capture = function () {
    if (etat.dirty) {
      etat.dirty = false;
      sync();
    }
    const h = etat.helper && etat.helper.visible;
    if (etat.helper) etat.helper.visible = false;
    autoHide();
    etat.renderer.render(etat.scene, etat.camera);
    const url = etat.dom.toDataURL('image/png');
    if (etat.helper) etat.helper.visible = h;
    etat.needRender = true;
    return url;
  };

  /** Plusieurs meubles à leur place, dans un seul objet 3D. */
  V.ensemble = function (meubles) {
    const g = new T.Group();
    for (const f of meubles) {
      const m = C.build(f);
      m.position.set(f.x, f.elev || 0, f.y);
      m.rotation.y = -U.rad(f.rot || 0);
      g.add(m);
    }
    return g;
  };

  // ------------------------------------------------------------------ vignettes
  const VUE = new T.Vector3(0.85, 0.72, 1.25).normalize(); // d'où l'on regarde chaque objet
  // scène des vignettes : fond clair, lumière d'ambiance et une lampe de côté
  function sceneVignettes() {
    const sc = new T.Scene(), lampe = new T.DirectionalLight(0xffffff, 2.2);
    sc.background = new T.Color('#f3f1ec');
    sc.environment = etat.scene.environment;
    sc.environmentIntensity = 0.7;
    sc.add(new T.HemisphereLight(0xffffff, 0xd8d0c4, 0.9));
    lampe.position.set(2, 4, 3);
    sc.add(lampe);
    return sc;
  }
  // vrai si le groupe 3D contient au moins une pièce à dessiner
  const aDesFormes = (g) => {
    let n = 0;
    g.traverse((m) => {
      if (m.isMesh) n++;
    });
    return n > 0;
  };
  // recule la caméra jusqu'à voir tout l'objet
  function cadrerObjet(cam, g) {
    const box = new T.Box3().setFromObject(g), ctr = box.getCenter(new T.Vector3()), ext = box.getSize(new T.Vector3());
    const rad = Math.max(ext.length() / 2, 0.05), dist = (rad / Math.sin(U.rad(14))) * 0.98;
    cam.position.copy(ctr).addScaledVector(VUE, dist);
    cam.near = dist / 50;
    cam.far = dist * 4;
    cam.lookAt(ctr);
    cam.updateProjectionMatrix();
  }
  /**
   * Vignettes de S pixels de côté, dessinées dans un coin de la toile du moteur puis recopiées.
   * @param {{key: string, def?: Object, f?: Object, construire?: function(): Object}[]} items un meuble (f, et son modèle def) ou de quoi construire l'objet
   * @returns {Object<string, string>} clé → image PNG ; rien pour un objet sans forme
   */
  V.thumbs = function (items, S) {
    const out = {}, r = etat.renderer, pr = r.getPixelRatio(), cw = etat.container.clientWidth, ch = etat.container.clientHeight;
    if (cw * pr < S || ch * pr < S) r.setSize(Math.max(cw, S), Math.max(ch, S), false);
    const sc = sceneVignettes(), cam = new T.PerspectiveCamera(28, 1, 0.01, 100), cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c2 = cv.getContext('2d'), size = r.getDrawingBufferSize(new T.Vector2());
    r.setViewport(0, 0, S / pr, S / pr);
    r.setScissor(0, 0, S / pr, S / pr);
    r.setScissorTest(true);
    for (const it of items) {
      const g = it.construire ? it.construire() : C.build(it.f, it.def);
      if (!aDesFormes(g)) continue;
      sc.add(g);
      cadrerObjet(cam, g);
      r.render(sc, cam);
      c2.clearRect(0, 0, S, S);
      c2.drawImage(etat.dom, 0, size.y - S, S, S, 0, 0, S, S);
      out[it.key] = cv.toDataURL('image/png');
      sc.remove(g);
      disposeTree(g);
    }
    r.setScissorTest(false);
    resize();
    if (cw && ch) {
      r.setViewport(0, 0, cw, ch);
      r.setScissor(0, 0, cw, ch);
    }
    if (etat.visible) r.render(etat.scene, etat.camera); // les vignettes ont servi de brouillon sur la même toile : on remet la vue aussitôt
    etat.needRender = true;
    return out;
  };
})();
