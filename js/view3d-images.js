/* Vue 3D : image de la vue et vignettes du catalogue */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, V = S3D.View3D, T = window.THREE;
  const { etat, disposeTree, resize, sync, autoHide } = V.base;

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

  // plusieurs meubles à leur place, dans un seul objet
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

  // vignettes du catalogue, rendues avec le moteur principal puis recopiées
  V.thumbs = function (items, S) {
    const out = {}, pr = etat.renderer.getPixelRatio();
    const cw = etat.container.clientWidth, ch = etat.container.clientHeight;
    if (cw * pr < S || ch * pr < S) etat.renderer.setSize(Math.max(cw, S), Math.max(ch, S), false);
    const sc = new T.Scene();
    sc.background = new T.Color('#f3f1ec');
    sc.environment = etat.scene.environment;
    sc.environmentIntensity = 0.7;
    sc.add(new T.HemisphereLight(0xffffff, 0xd8d0c4, 0.9));
    const dl = new T.DirectionalLight(0xffffff, 2.2);
    dl.position.set(2, 4, 3);
    sc.add(dl);
    const cam = new T.PerspectiveCamera(28, 1, 0.01, 100);
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c2 = cv.getContext('2d'), size = new T.Vector2();
    etat.renderer.getDrawingBufferSize(size);
    etat.renderer.setViewport(0, 0, S / pr, S / pr);
    etat.renderer.setScissor(0, 0, S / pr, S / pr);
    etat.renderer.setScissorTest(true);
    const box = new T.Box3(), ctr = new T.Vector3(), ext = new T.Vector3(), dir = new T.Vector3(0.85, 0.72, 1.25).normalize();
    for (const it of items) {
      const g = it.construire ? it.construire() : C.build(it.f, it.def);
      let meshes = 0;
      g.traverse((m) => {
        if (m.isMesh) meshes++;
      });
      if (!meshes) continue;
      sc.add(g);
      box.setFromObject(g);
      box.getCenter(ctr);
      box.getSize(ext);
      const rad = Math.max(ext.length() / 2, 0.05), dist = (rad / Math.sin(U.rad(14))) * 0.98;
      cam.position.copy(ctr).addScaledVector(dir, dist);
      cam.near = dist / 50;
      cam.far = dist * 4;
      cam.lookAt(ctr);
      cam.updateProjectionMatrix();
      etat.renderer.render(sc, cam);
      c2.clearRect(0, 0, S, S);
      c2.drawImage(etat.dom, 0, size.y - S, S, S, 0, 0, S, S);
      out[it.key] = cv.toDataURL('image/png');
      sc.remove(g);
      disposeTree(g);
    }
    etat.renderer.setScissorTest(false);
    resize();
    if (cw && ch) {
      etat.renderer.setViewport(0, 0, cw, ch);
      etat.renderer.setScissor(0, 0, cw, ch);
    }
    if (etat.visible) etat.renderer.render(etat.scene, etat.camera); // les vignettes ont servi de brouillon sur la même toile : on remet la vue aussitôt
    etat.needRender = true;
    return out;
  };
})();
