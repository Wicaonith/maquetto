/* Vue 3D : deux plans vus par la même caméra. Le moteur dessine l'un, puis l'autre, et chaque image est recopiée dans son volet */
(function () {
  'use strict';
  const S3D = window.S3D, M = S3D.Model, V = S3D.View3D, T = window.THREE;
  const { etat, disposeTree, sync, autoHide, eclairer, resize } = V.base;

  // un meuble en couleur dans une boîte transparente
  function marque({ place: p, couleur, choisi }, sol) {
    const g = new T.Group(), AIR = 0.03, boite = new T.BoxGeometry(p.l + AIR, p.y1 - p.y0 + AIR, p.p + AIR);
    g.add(new T.Mesh(boite, new T.MeshBasicMaterial({ color: couleur, transparent: true, opacity: choisi ? 0.6 : 0.28, depthWrite: false })), new T.LineSegments(new T.EdgesGeometry(boite), new T.LineBasicMaterial({ color: couleur })));
    g.position.set(p.x, sol + (p.y0 + p.y1) / 2, p.y);
    g.rotation.y = -p.angle;
    return g;
  }

  // caméra et orbite de la comparaison : au départ celles de la vue 3D, mais sans élan
  function vueJumelle(zone) {
    const camera = etat.camera.clone(), controls = new T.OrbitControls(camera, zone);
    controls.enableDamping = false;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 0.8;
    controls.maxDistance = 150;
    controls.target.copy(etat.controls.target);
    controls.update();
    return { camera, controls };
  }
  // fait travailler la vue 3D sur un autre plan (s : sa scène), avec la caméra de la comparaison, puis lui rend les siens
  function emprunter(s, plan, vue, fn) {
    const { root, niveaux, helper, lastR, fitted } = etat, principal = { root, niveaux, helper, lastR, fitted, camera: etat.camera, controls: etat.controls };
    Object.assign(etat, { root: s.root, niveaux: s.niveaux, camera: vue.camera, controls: vue.controls, helper: null, fitted: true });
    etat.scene.remove(principal.root);
    etat.scene.add(s.root);
    try {
      M.avecPlan(plan, fn);
    } finally {
      s.niveaux = etat.niveaux;
      etat.scene.remove(s.root);
      etat.scene.add(principal.root);
      Object.assign(etat, principal);
    }
  }
  // les marques du niveau affiché
  function marquer(s, marques) {
    disposeTree(s.marques);
    s.marques.clear();
    for (const m of marques) if (m.i === M.state.cur) s.marques.add(marque(m, M.levelBase(m.i)));
  }
  // dessine le plan ouvert par `emprunter` et recopie l'image dans son canvas
  function peindre(cv, camera) {
    eclairer();
    autoHide();
    etat.renderer.render(etat.scene, camera);
    cv.width = etat.dom.width;
    cv.height = etat.dom.height;
    cv.getContext('2d').drawImage(etat.dom, 0, 0);
  }

  /**
   * Ouvre la comparaison en 3D. Rend de quoi la construire, la dessiner, la cadrer et la fermer.
   * @param {{plan: Object, marques: {place: Object, couleur: string, i: number, choisi: boolean}[]}[]} cotes les deux plans (M.lirePlan) et ce qu'on y montre ;
   *   place : voir S3D.Comparaison.place
   * @param {HTMLElement} zone où la souris fait tourner la vue
   */
  V.ouvrirComparaison = function (cotes, zone) {
    if (V.mode === 'walk') V.setMode('orbit');
    const vue = vueJumelle(zone), { camera, controls } = vue, scenes = cotes.map(() => ({ root: new T.Group(), niveaux: [], marques: new T.Group() }));
    for (const s of scenes) s.root.add(s.marques);
    const sur = (k, fn) => emprunter(scenes[k], cotes[k].plan, vue, fn);
    let W = 0, H = 0;
    return {
      controls,
      /** À refaire quand le niveau affiché change. */
      construire() {
        scenes.forEach((s, k) => sur(k, () => {
          sync();
          marquer(s, cotes[k].marques);
        }));
      },
      /** Dessine les deux plans dans leurs canvas, tous deux de w × h pixels d'écran. */
      dessiner(toiles, w, h, densite) {
        if (w !== W || h !== H) {
          [W, H] = [w, h];
          etat.renderer.setPixelRatio(densite);
          etat.renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        }
        toiles.forEach((cv, k) => sur(k, () => peindre(cv, camera)));
      },
      /** Recule jusqu'à voir tout le premier plan. */
      cadrer: () => sur(0, V.fit),
      /** Amène un point du plan au milieu s'il est hors de l'image, sans changer d'angle. */
      viser(p, y) {
        const v = new T.Vector3(p.x, y, p.y), e = v.clone().project(camera), d = v.sub(controls.target);
        if (Math.max(Math.abs(e.x), Math.abs(e.y)) < 0.9) return;
        controls.target.add(d);
        camera.position.add(d);
        controls.update();
      },
      /** Rend le moteur à la vue 3D. */
      fermer() {
        controls.dispose();
        for (const s of scenes) disposeTree(s.root);
        etat.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        resize();
        etat.dirty = true;
      },
    };
  };
})();
