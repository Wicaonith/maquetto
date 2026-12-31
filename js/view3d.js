/* Vue 3D (three.js) : état commun, démarrage et boucle d'affichage. Le reste est dans :
   view3d-soleil.js (lumière), view3d-murs.js (géométrie des sols et des murs), view3d-scene.js (le plan devient une scène), view3d-camera.js (cadrage, visite à pied, modes),
   view3d-souris.js (souris), view3d-hauteur.js (flèche de hauteur), view3d-images.js (exports et vignettes), view3d-face.js (mur vu de face), view3d-comparer.js (deux plans). */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, T = window.THREE;
  const V = (S3D.View3D = {});
  const ACCENT = 0x0e8f7e;

  V.mode = 'orbit'; // orbit | walk
  V.wallMode = 'auto'; // auto | full | low
  V.levelMode = 'upto'; // upto | all | only
  // three.js crée ces objets au démarrage (V.init)
  const etat = {
    container: null, dom: null, // le volet, et le canvas dedans
    renderer: null, scene: null, camera: null, controls: null,
    sun: null, hemi: null, // soleil et lumière d'ambiance
    root: null, niveaux: [], // groupe qui contient les niveaux, et ce qu'on sait de chacun (view3d-scene.js)
    helper: null, lineMat: null, // contour de la sélection
    dirty: true, needRender: true, // le plan a changé : refaire la scène ; la vue a changé : redessiner
    visible: false,
    fitted: false, lastR: 0, // déjà cadré une fois ; rayon du dernier cadrage
  };

  // ------------------------------------------------------------------ démarrage
  function creerRendu() {
    const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFShadowMap;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.92;
    r.domElement.className = 'view3d-canvas';
    return r;
  }
  // ciel, sol, lumières, et le groupe qui recevra les niveaux
  function creerScene() {
    const scene = new T.Scene(), hemi = new T.HemisphereLight(0xffffff, 0xcfc6b8, 0.32), sun = new T.DirectionalLight(0xfff1dc, 1.9);
    scene.background = new T.Color('#e3e9ee');
    scene.environment = new T.PMREMGenerator(etat.renderer).fromScene(new T.RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.42;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    const ground = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ color: '#c9cfd5', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.03;
    ground.receiveShadow = true;
    const root = new T.Group();
    scene.add(hemi, sun, sun.target, ground, root);
    Object.assign(etat, { scene, hemi, sun, root });
  }
  // la souris fait tourner la maquette, avec un peu d'élan
  function creerOrbite() {
    const c = new T.OrbitControls(etat.camera, etat.dom);
    c.enableDamping = true;
    c.dampingFactor = 0.12;
    c.maxPolarAngle = Math.PI / 2 - 0.03;
    c.minDistance = 0.8;
    c.maxDistance = 150;
    c.addEventListener('change', () => {
      etat.needRender = true;
    });
    return c;
  }
  /** Installe la vue 3D dans `el`. Lève une erreur si WebGL n'est pas disponible. */
  V.init = function (el) {
    etat.container = el;
    etat.renderer = creerRendu();
    etat.dom = etat.renderer.domElement;
    el.appendChild(etat.dom);
    creerScene();
    etat.camera = new T.PerspectiveCamera(45, 1, 0.05, 400);
    etat.camera.position.set(8, 9, 12);
    etat.lineMat = new T.LineBasicMaterial({ color: ACCENT, depthTest: false, transparent: true });
    V.base.ecouter(); // avant OrbitControls, pour pouvoir le désactiver
    etat.controls = creerOrbite();
    V.base.creerHauteur();

    new ResizeObserver(resize).observe(el);
    const refaire = () => {
      etat.dirty = true;
    };
    M.on('change', refaire);
    M.on('select', refaire);
    M.on('level', V.base.onLevel);
    M.on('load', () => {
      etat.fitted = false;
      etat.dirty = true;
    });
    requestAnimationFrame(tick);
  };

  // le volet a changé de taille
  function resize() {
    const { container, renderer, camera, controls } = etat, w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    // la maquette garde le même cadrage quand le volet 3D change de proportions
    const halfOf = (asp) => Math.min(U.rad(camera.fov / 2), Math.atan(Math.tan(U.rad(camera.fov / 2)) * asp));
    const before = camera.aspect, after = w / h;
    camera.aspect = after;
    camera.updateProjectionMatrix();
    if (etat.fitted && controls && V.mode === 'orbit' && Math.abs(before - after) > 0.01) {
      const k = Math.sin(halfOf(before)) / Math.sin(halfOf(after));
      const off = camera.position.clone().sub(controls.target).multiplyScalar(k);
      camera.position.copy(controls.target).add(off);
      controls.update();
    }
    etat.needRender = true;
  }
  /** La vue 3D est montrée ou cachée : cachée, elle ne dessine plus rien. */
  V.setVisible = function (v) {
    etat.visible = v;
    if (v) {
      resize();
      etat.needRender = true;
    }
  };

  // ------------------------------------------------------------------ boucle d'affichage : rien n'est redessiné si rien n'a bougé
  let last = 0;
  function tick(t) {
    requestAnimationFrame(tick);
    if (!etat.visible || !etat.container.clientWidth) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    if (etat.dirty) {
      etat.dirty = false;
      V.base.sync();
      etat.needRender = true;
    }
    if (V.mode === 'walk') {
      if (V.base.updateWalk(dt)) etat.needRender = true;
    } else etat.controls.update();
    if (etat.needRender) {
      etat.needRender = false;
      V.base.autoHide();
      etat.renderer.render(etat.scene, etat.camera);
      V.base.placerHauteur();
    }
  }

  // ------------------------------------------------------------------ outils communs
  function disposeTree(o) {
    o.traverse((m) => {
      if (m.geometry) m.geometry.dispose();
    });
  }
  // cadre de tout le plan, tous niveaux compris
  function sceneBox() {
    const pts = [];
    for (const lv of M.state.levels) {
      for (const w of lv.walls) pts.push(w.a, w.b);
      for (const f of lv.furniture) pts.push(f);
    }
    return pts.length ? U.bbox(pts) : { x0: 0, y0: 0, x1: 6, y1: 5, w: 6, h: 5 };
  }

  // ce que partagent les fichiers view3d-*.js ; chacun y ajoute ses fonctions
  V.base = { etat, resize, disposeTree, sceneBox };
})();
