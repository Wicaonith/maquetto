/* Vue 3D : lumière. Un éclairage de maquette d'ordinaire ; avec V.soleil, celui du soleil au jour et à l'heure choisis */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, So = S3D.Soleil, V = S3D.View3D, T = window.THREE;
  const { etat, sceneBox } = V.base;
  // jour : 'AAAA-MM-JJ' ; heure : en minutes depuis minuit
  V.soleil = { actif: false, jour: '', heure: 780 };

  // ------------------------------------------------------------------ murs et étages cachés
  // Le soleil doit être arrêté par ce qu'on ne montre pas (mur masqué, plafond, étage du dessus) : on le rend transparent au lieu de le retirer.
  const fantomes = new WeakMap(); // objet caché → les vraies matières de ses morceaux
  const TRANSPARENT = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide });
  // montre ou cache un objet ; sous le soleil, caché veut dire transparent
  function montrer(o, vu) {
    const cache = !vu && V.soleil.actif, vraies = fantomes.get(o);
    o.visible = vu || cache;
    if (cache === !!vraies) return;
    if (vraies) {
      vraies.forEach((m, piece) => {
        piece.material = m;
      });
      fantomes.delete(o);
      return;
    }
    const gardees = new Map();
    o.traverse((piece) => {
      if (!piece.isMesh) return;
      gardees.set(piece, piece.material);
      piece.material = TRANSPARENT;
    });
    fantomes.set(o, gardees);
  }
  const estCache = (o) => !o.visible || fantomes.has(o);

  // toit et plancher d'un niveau : ils ne se voient pas, ils font seulement de l'ombre
  function construireToit(i) {
    const g = new T.BufferGeometry(), m = new T.Mesh(g, TRANSPARENT);
    g.setAttribute('position', new T.Float32BufferAttribute(So.toit(i).flatMap((t) => t.flatMap((p) => [p.x, p.y, p.z])), 3));
    m.castShadow = true;
    m.raycast = () => {};
    return m;
  }

  // ------------------------------------------------------------------ lumière
  const teinte = (a, b, t) => new T.Color(a).lerp(new T.Color(b), U.clamp(t, 0, 1)), entre = (a, b, t) => a + (b - a) * U.clamp(t, 0, 1);
  // règle le soleil, son ombre, la lumière d'ambiance et le ciel
  function lumiere({ position, cible, rayon, fin, force, couleur, ambiance, reflets, ciel, finesse }) {
    const { sun, hemi, scene } = etat, ombre = sun.shadow, c = ombre.camera;
    sun.position.copy(position);
    sun.target.position.copy(cible);
    sun.intensity = force;
    sun.color.set(couleur);
    hemi.intensity = ambiance;
    scene.environmentIntensity = reflets;
    scene.background.set(ciel);
    c.left = c.bottom = -rayon;
    c.right = c.top = rayon;
    c.near = 0.5;
    c.far = fin;
    c.updateProjectionMatrix();
    if (ombre.mapSize.x !== finesse) {
      ombre.mapSize.set(finesse, finesse);
      if (ombre.map) ombre.map.dispose();
      ombre.map = null;
    }
  }
  // éclaire la scène selon sa taille : éclairage de maquette, ou soleil du jour et de l'heure choisis
  function eclairer() {
    const b = sceneBox(), n = M.state.levels.length, cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2, visite = V.mode === 'walk';
    const top = M.levelBase(n - 1) + M.state.levels[n - 1].height;
    if (!V.soleil.actif) {
      // en visite les plafonds se voient : plus de lumière d'ambiance, pour ne pas avoir des pièces grises
      const r = Math.max(b.w, b.h) / 2 + 4;
      return lumiere({
        position: new T.Vector3(cx + r * 0.85, top + r * 1.15 + 2, cz + r * 0.55), cible: new T.Vector3(cx, 0, cz), rayon: r * 1.35, fin: (top + r * 1.15 + 2) * 2 + r * 3,
        force: 1.9, couleur: '#fff1dc', ambiance: visite ? 0.62 : 0.32, reflets: visite ? 0.72 : 0.42, ciel: '#e3e9ee', finesse: 2048,
      });
    }
    const p = So.position(V.soleil.jour, V.soleil.heure), d = So.direction(p), r = Math.hypot(b.w, b.h, top) / 2 + 1.5, h = p.hauteur, cible = new T.Vector3(cx, top / 2, cz);
    const jour = (h + 6) / 14; // de la nuit au plein jour
    lumiere({
      position: cible.clone().addScaledVector(new T.Vector3(d.x, d.y, d.z), r * 2), cible, rayon: r, fin: r * 4,
      force: h > 0 ? entre(1.2, 4, h / 15) : 0, couleur: teinte('#ff9a52', '#fff1dc', h / 25),
      ambiance: entre(0.1, visite ? 0.5 : 0.26, jour), reflets: entre(0.12, visite ? 0.5 : 0.3, jour),
      ciel: h < 0 ? teinte('#28303f', '#e9c3a0', 1 + h / 6) : teinte('#e9c3a0', '#cfe1ee', h / 12), finesse: Math.min(4096, etat.renderer.capabilities.maxTextureSize),
    });
  }
  /** Allume le vrai soleil, l'éteint, ou le déplace : { actif, jour, heure }. */
  V.setSoleil = function (plus) {
    const avant = V.soleil.actif;
    Object.assign(V.soleil, plus);
    if (V.soleil.actif !== avant) etat.dirty = true;
    else eclairer();
    etat.needRender = true;
    M.emit('soleil');
  };

  Object.assign(V.base, { montrer, estCache, construireToit, eclairer });
})();
