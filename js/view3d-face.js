/* Vue 3D : un mur vu de face, sans perspective, avec ce qui est contre lui */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, V = S3D.View3D, T = window.THREE;
  const { etat, disposeTree, buildWall, wallFills, etendues, resize } = V.base;
  const VERRE = new T.LineBasicMaterial({ color: '#8a939e' }), FONCE = 0.42; // FONCE : ce qui reste de la couleur sous un trait

  // scène d'une face : ses murs, portes fermées, et les meubles qui sont contre elle. Le verre y est cerné d'un trait
  function scene(f) {
    const s = new T.Scene(), { joints } = M.derivedOf(f.i), lv = M.state.levels[f.i], fills = wallFills(lv, joints, false);
    for (const { w } of f.murs) {
      // portes fermées : ouvertes, on ne verrait que leur tranche
      const openings = lv.openings.filter((o) => o.wall === w.id).map((o) => Object.assign({}, o, { open: 0 }));
      const g = buildWall(w, joints.get(w.id), { openings, low: false, slab: 0, fills: fills.get(w.id) || [], spans: etendues(w, f.i) });
      g.userData.mur = true;
      s.add(g);
    }
    for (const { f: m } of f.meubles) {
      const g = C.build(m);
      g.position.set(m.x, m.elev || 0, m.y);
      g.rotation.y = -U.rad(m.rot || 0);
      s.add(g);
    }
    const verres = [];
    s.traverse((x) => x.isMesh && x.material.transparent && verres.push(x));
    for (const x of verres) x.add(new T.LineSegments(new T.EdgesGeometry(x.geometry, 30), VERRE));
    return s;
  }
  // Un trait entre deux morceaux qui se touchent à l'image : un premier rendu donne une couleur à chacun, on noircit là où elle change.
  function tracer(s, cam, ctx, W, H) {
    const cible = new T.WebGLRenderTarget(W, H), r = etat.renderer, vus = new Uint8Array(W * H * 4), fond = s.background, vitres = [], autres = [];
    let n = 0;
    s.traverse((x) => x.isMesh && (x.material.transparent ? vitres : autres).push(x));
    // les vitres laissent voir ce qui est derrière
    for (const x of vitres) x.visible = false;
    for (const x of autres) {
      // un mur entier, avec toutes ses faces, ne compte que pour un
      const k = x.parent.parent === s && x.parent.userData.mur ? 1 : ++n + 1;
      x.material = new T.MeshBasicMaterial({ color: new T.Color().setRGB((k & 255) / 255, ((k >> 8) & 255) / 255, 0), side: x.material.side });
    }
    s.background = null;
    r.setRenderTarget(cible);
    r.clear();
    r.render(s, cam);
    r.readRenderTargetPixels(cible, 0, 0, W, H, vus);
    r.setRenderTarget(null);
    cible.dispose();
    s.background = fond;
    for (const x of autres) x.material.dispose();
    const image = ctx.getImageData(0, 0, W, H), p = image.data, change = (a, b) => vus[a] !== vus[b] || vus[a + 1] !== vus[b + 1];
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const a = (y * W + x) * 4; // l'image du moteur commence par le bas
      if (!change(a, a + 4) && !change(a, a + W * 4)) continue;
      const b = ((H - 1 - y) * W + x) * 4;
      for (let k = 0; k < 3; k++) p[b + k] *= FONCE;
    }
    ctx.putImageData(image, 0, 0);
  }
  /**
   * Image d'un mur vu de face, rendue avec le moteur de la vue 3D.
   * @param {Object} f face lue par S3D.Face.lire @param {number} echelle pixels par mètre
   * @returns {HTMLCanvasElement} le mur entier, de coin à coin et du sol au plafond
   */
  V.face = function (f, echelle) {
    const r = etat.renderer, max = Math.min(4096, r.capabilities.maxTextureSize), k = Math.min(echelle, max / f.len, max / f.h);
    const W = Math.max(1, Math.round(f.len * k)), H = Math.max(1, Math.round(f.h * k)), s = scene(f);
    s.background = new T.Color('#ffffff');
    s.environment = etat.scene.environment;
    s.environmentIntensity = 0.6;
    s.add(new T.HemisphereLight(0xffffff, 0xe6e0d6, 0.6));
    // lumière de face, un peu à gauche et d'en haut
    const n = new T.Vector3(f.n.x, 0, f.n.y), u = new T.Vector3(f.u.x, 0, f.u.y), milieu = new T.Vector3(f.o.x, f.h / 2, f.o.y).addScaledVector(u, f.len / 2);
    const l = new T.DirectionalLight(0xffffff, 1.6);
    l.position.copy(milieu).addScaledVector(n, 5).addScaledVector(u, -2).add(new T.Vector3(0, 3, 0));
    l.target.position.copy(milieu);
    s.add(l, l.target);
    const cam = new T.OrthographicCamera(-f.len / 2, f.len / 2, f.h / 2, -f.h / 2, 0.1, 40);
    cam.position.copy(milieu).addScaledVector(n, 20);
    cam.lookAt(milieu);
    const cv = U.el('canvas');
    cv.width = W;
    cv.height = H;
    const pr = r.getPixelRatio(), ctx = cv.getContext('2d', { willReadFrequently: true });
    try {
      r.setPixelRatio(1);
      r.setSize(W, H, false);
      r.render(s, cam);
      ctx.drawImage(etat.dom, 0, 0);
      tracer(s, cam, ctx, W, H);
    } finally {
      // le moteur est celui de la vue 3D : on lui rend sa taille et son image
      disposeTree(s);
      r.setPixelRatio(pr);
      resize();
      if (etat.visible) r.render(etat.scene, etat.camera);
    }
    return cv;
  };
})();
