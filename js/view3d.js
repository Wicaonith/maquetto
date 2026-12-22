/* Vue 3D (three.js) : niveaux empilés, orbite, visite à pied, sélection, glisser de meubles */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, X = S3D.Tex, T = window.THREE;
  const V = (S3D.View3D = {});
  const mat = S3D.mat;
  const EYE = 1.62, LOW_H = 1.0, EDGE = '#e9e5de', ACCENT = 0x0e8f7e, EPS = 1e-4;

  let container, dom, renderer, scene, camera, controls, sun, root;
  const raycaster = new T.Raycaster(), ndc = new T.Vector2();
  let levelGroups = [], helper = null, lineMat = null;
  let dirty = true, needRender = true, visible = false, fitted = false, last = 0;
  let down = null, dragF = null, look = null;
  V.mode = 'orbit'; // orbit | walk
  V.wallMode = 'auto'; // auto | full | low
  V.levelMode = 'upto'; // upto | all | only
  const walk = { x: 0, z: 0, yaw: 0, pitch: 0, keys: new Set(), saved: null, dirty: false };
  let hemi = null;
  // en visite les plafonds coupent le soleil : on remonte la lumière d'ambiance pour ne pas avoir des pièces grises
  function applyLight() {
    const w = V.mode === 'walk';
    if (hemi) hemi.intensity = w ? 0.62 : 0.32;
    scene.environmentIntensity = w ? 0.72 : 0.42;
  }

  // ------------------------------------------------------------------ init
  V.init = function (el) {
    container = el;
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    dom = renderer.domElement;
    dom.className = 'view3d-canvas';
    el.appendChild(dom);

    scene = new T.Scene();
    scene.background = new T.Color('#e3e9ee');
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.42;

    camera = new T.PerspectiveCamera(45, 1, 0.05, 400);
    camera.position.set(8, 9, 12);
    hemi = new T.HemisphereLight(0xffffff, 0xcfc6b8, 0.32);
    scene.add(hemi);
    sun = new T.DirectionalLight(0xfff1dc, 1.9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target);

    const ground = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ color: '#c9cfd5', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.03;
    ground.receiveShadow = true;
    scene.add(ground);
    root = new T.Group();
    scene.add(root);
    lineMat = new T.LineBasicMaterial({ color: ACCENT, depthTest: false, transparent: true });

    // nos écouteurs passent avant ceux d'OrbitControls (capture) pour pouvoir le désactiver
    dom.addEventListener('pointerdown', onDown, true);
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

    controls = new T.OrbitControls(camera, dom);
    controls.enableDamping = true;
    controls.dampingFactor = 0.12;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 0.8;
    controls.maxDistance = 150;
    controls.addEventListener('change', () => {
      needRender = true;
    });

    new ResizeObserver(resize).observe(el);
    M.on('change', () => {
      dirty = true;
    });
    M.on('select', () => {
      dirty = true;
    });
    M.on('level', onLevel);
    M.on('load', () => {
      fitted = false;
      dirty = true;
    });
    window.addEventListener('blur', () => walk.keys.clear());
    requestAnimationFrame(tick);
  };
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    // la maquette garde le même cadrage quand le volet 3D change de proportions
    const halfOf = (asp) => Math.min(U.rad(camera.fov / 2), Math.atan(Math.tan(U.rad(camera.fov / 2)) * asp));
    const before = camera.aspect, after = w / h;
    camera.aspect = after;
    camera.updateProjectionMatrix();
    if (fitted && controls && V.mode === 'orbit' && Math.abs(before - after) > 0.01) {
      const k = Math.sin(halfOf(before)) / Math.sin(halfOf(after));
      const off = camera.position.clone().sub(controls.target).multiplyScalar(k);
      camera.position.copy(controls.target).add(off);
      controls.update();
    }
    needRender = true;
  }
  V.setVisible = function (v) {
    visible = v;
    if (v) {
      resize();
      needRender = true;
    }
  };
  V.invalidate = () => {
    dirty = true;
  };
  V.debug = () => ({ scene, camera, renderer, levelGroups, controls });

  function tick(t) {
    requestAnimationFrame(tick);
    if (!visible || !container.clientWidth) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    if (dirty) {
      dirty = false;
      sync();
      needRender = true;
    }
    if (V.mode === 'walk') {
      if (updateWalk(dt)) needRender = true;
    } else controls.update();
    if (needRender) {
      needRender = false;
      autoHide();
      renderer.render(scene, camera);
    }
  }

  // ------------------------------------------------------------------ géométrie
  function disposeTree(o) {
    o.traverse((m) => {
      if (m.geometry) m.geometry.dispose();
    });
  }

  // polygone horizontal (sol / plafond), avec trous éventuels
  function polyGeometry(poly, holes, y, up, rot) {
    const contour = poly.map((p) => new T.Vector2(p.x, p.y));
    const hs = holes.filter((h) => h.every((c) => U.inPoly(c, poly))).map((h) => h.map((p) => new T.Vector2(p.x, p.y)));
    const tris = T.ShapeUtils.triangulateShape(contour, hs);
    const all = contour.concat(...hs), pos = [], nor = [], uv = [];
    for (const t of tris) {
      const a = all[t[0]];
      let b = all[t[1]], c = all[t[2]];
      const cr = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      if (cr > 0 === up) {
        const tmp = b;
        b = c;
        c = tmp;
      }
      for (const p of [a, b, c]) {
        pos.push(p.x, y, p.y);
        nor.push(0, up ? 1 : -1, 0);
        uv.push(rot ? p.y : p.x, rot ? p.x : p.y);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return g;
  }

  // contour(s) d'une face de mur percée d'ouvertures (coordonnées : s le long du mur, y vertical)
  function faceShapes(s0, s1, Y0, H, ops) {
    const shapes = [], isFull = (o) => o.y0 <= Y0 + EPS && o.y1 >= H - EPS;
    const segs = [];
    let cur = s0;
    for (const o of ops) if (isFull(o)) {
      if (o.x0 > cur + 0.005) segs.push([cur, o.x0]);
      cur = Math.max(cur, o.x1);
    }
    if (s1 > cur + 0.005) segs.push([cur, s1]);
    for (const [u0, u1] of segs) {
      const inSeg = ops.filter((o) => !isFull(o) && o.x0 >= u0 - EPS && o.x1 <= u1 + EPS);
      const sh = new T.Shape();
      sh.moveTo(u0, Y0);
      for (const o of inSeg) if (o.y0 <= Y0 + EPS) {
        sh.lineTo(o.x0, Y0);
        sh.lineTo(o.x0, o.y1);
        sh.lineTo(o.x1, o.y1);
        sh.lineTo(o.x1, Y0);
      }
      sh.lineTo(u1, Y0);
      sh.lineTo(u1, H);
      for (let i = inSeg.length - 1; i >= 0; i--) {
        const o = inSeg[i];
        if (o.y0 > Y0 + EPS && o.y1 >= H - EPS) {
          sh.lineTo(o.x1, H);
          sh.lineTo(o.x1, o.y0);
          sh.lineTo(o.x0, o.y0);
          sh.lineTo(o.x0, H);
        }
      }
      sh.lineTo(u0, H);
      sh.closePath();
      for (const o of inSeg) if (o.y0 > Y0 + EPS && o.y1 < H - EPS) {
        const hp = new T.Path();
        hp.moveTo(o.x0, o.y0);
        hp.lineTo(o.x1, o.y0);
        hp.lineTo(o.x1, o.y1);
        hp.lineTo(o.x0, o.y1);
        hp.closePath();
        sh.holes.push(hp);
      }
      shapes.push(sh);
    }
    return shapes;
  }

  function buildOpening(o, w) {
    if (o.kind === 'passage') return null;
    const g = new T.Group(), t = w.t, hw = o.w / 2, y0 = o.sill < 0.011 ? 0 : o.sill, h = Math.min(o.h, w.h - y0 - 0.02);
    const B = (W, Hh, D, x, y, z, m) => {
      const mesh = new T.Mesh(new T.BoxGeometry(Math.max(W, 0.004), Math.max(Hh, 0.004), Math.max(D, 0.004)), m);
      mesh.position.set(x, y + Hh / 2, z);
      mesh.castShadow = mesh.receiveShadow = !m.transparent;
      g.add(mesh);
      return mesh;
    };
    if (o.kind === 'door') {
      const fm = mat(o.glass ? '#f4f3f0' : '#f1efea', 0.6), fw = o.frame > 0 ? Math.min(o.frame, o.w / 4) : 0.045, fd = t + 0.03;
      B(fw, h, fd, -hw + fw / 2, y0, 0, fm);
      B(fw, h, fd, hw - fw / 2, y0, 0, fm);
      B(o.w, fw, fd, 0, y0 + h - fw, 0, fm);
      const lw = o.w - 2 * fw - (o.frame > 0 ? 0.002 : 0.006), lh = h - fw - 0.012, hs = o.hinge === 'b' ? 1 : -1, sg = o.swing < 0 ? -1 : 1;
      const pivot = new T.Group();
      pivot.position.set(hs * (hw - fw), y0, sg * (t / 2 - 0.02));
      let leaf;
      if (o.glass) {
        // porte-fenêtre : quatre montants blancs autour d'un vitrage
        leaf = new T.Group();
        const lm = mat('#f4f3f0', 0.5), bw = 0.075;
        const bar = (W, Hh, x, y) => {
          const b = new T.Mesh(new T.BoxGeometry(W, Hh, 0.045), lm);
          b.position.set(x, y, 0);
          b.castShadow = b.receiveShadow = true;
          leaf.add(b);
        };
        bar(bw, lh, -lw / 2 + bw / 2, 0);
        bar(bw, lh, lw / 2 - bw / 2, 0);
        bar(lw - 2 * bw, bw, 0, -lh / 2 + bw / 2);
        bar(lw - 2 * bw, bw, 0, lh / 2 - bw / 2);
        leaf.add(new T.Mesh(new T.BoxGeometry(lw - 2 * bw, lh - 2 * bw, 0.012), S3D.glassMat()));
      } else {
        leaf = new T.Mesh(new T.BoxGeometry(lw, lh, 0.04), mat('#e9e4da', 0.6));
        leaf.castShadow = leaf.receiveShadow = true;
      }
      leaf.position.set((-hs * lw) / 2, lh / 2 + 0.006, 0);
      const knob = new T.Mesh(new T.BoxGeometry(0.12, 0.02, 0.075), mat('#b9bdc2', 0.3, 0.9));
      knob.position.set(-hs * (lw - 0.08), Math.min(1.0, lh * 0.5), 0);
      pivot.add(leaf, knob);
      pivot.rotation.y = hs * sg * U.rad(o.open != null ? U.clamp(o.open, 0, 180) : 90); // angle d'ouverture du battant
      g.add(pivot);
      return g;
    }
    const fm = mat('#f4f3f0', 0.5), fw = 0.05, fd = Math.min(0.08, t);
    B(fw, h, fd, -hw + fw / 2, y0, 0, fm);
    B(fw, h, fd, hw - fw / 2, y0, 0, fm);
    B(o.w, fw, fd, 0, y0 + h - fw, 0, fm);
    B(o.w, fw, fd, 0, y0, 0, fm);
    const panes = o.w > 2.4 ? 3 : o.w > 0.95 ? 2 : 1;
    for (let i = 1; i < panes; i++) B(fw, h - 2 * fw, fd, -hw + (i * o.w) / panes, y0 + fw, 0, fm);
    B(o.w - 2 * fw, h - 2 * fw, 0.012, 0, y0 + fw, 0, S3D.glassMat());
    if (o.kind === 'window') B(o.w + 0.06, 0.03, t + 0.08, 0, y0 - 0.03, 0, fm);
    return g;
  }

  function buildWall(w, j, opsRaw, low, slab, fills, spans) {
    const g = new T.Group();
    const H = low ? Math.min(w.h, LOW_H) : w.h, Y0 = -slab, hT = w.t / 2, d = j.d, n = j.n;
    const sL0 = U.dot(U.sub(j.aL, w.a), d), sL1 = U.dot(U.sub(j.bL, w.a), d);
    const sR0 = U.dot(U.sub(j.aR, w.a), d), sR1 = U.dot(U.sub(j.bR, w.a), d);
    const lo = Math.max(sL0, sR0) + 0.01, hi = Math.min(sL1, sR1) - 0.01;
    const ops = [];
    for (const o of opsRaw.slice().sort((a, b) => a.pos - b.pos)) {
      const x0 = o.pos - o.w / 2, x1 = o.pos + o.w / 2, floor = o.sill < 0.011;
      const y0 = floor ? (slab ? 0 : Y0) : o.sill, y1 = Math.min(o.sill + o.h, H);
      if (y0 >= H - 0.02 || x0 < lo || x1 > hi) continue;
      if (ops.length && x0 < ops[ops.length - 1].x1 + 0.01) continue;
      ops.push({ o, x0, x1, y0, y1, floor });
    }
    const a3 = new T.Vector3(w.a.x, 0, w.a.y), d3 = new T.Vector3(d.x, 0, d.y), n3 = new T.Vector3(n.x, 0, n.y);
    const up = new T.Vector3(0, 1, 0), dn = new T.Vector3(0, -1, 0), d3n = d3.clone().negate();

    // une face : ses triangles, répartis entre la couleur du mur et celles de ses parties peintes
    const face = (side, s0, s1, list) => {
      const tris = [], shapes = s1 - s0 < 0.01 ? [] : faceShapes(s0, s1, Y0, H, list), span = spans[side], m4 = new T.Matrix4();
      if (shapes.length) {
        const sg = new T.ShapeGeometry(shapes), ps = sg.getAttribute('position'), ix = sg.getIndex().array;
        for (let i = 0; i < ix.length; i += 3) tris.push([0, 1, 2].map((k) => [ps.getX(ix[i + k]), ps.getY(ix[i + k])]));
        sg.dispose();
      }
      // au-dessus d'un mur bas qui bute sur ce mur : on rebouche l'entaille que la jonction y a creusée
      for (const f of fills || []) if (f.side === side) {
        const [u, v] = [f.c1, f.c2].map((c) => U.dot(U.sub(c, w.a), d) * (side === 'L' ? 1 : -1)).sort((a, b) => a - b);
        tris.push([[u, f.y0], [v, f.y0], [v, f.y1]], [[u, f.y0], [v, f.y1], [u, f.y1]]);
      }
      if (side === 'L') m4.makeBasis(d3, up, n3).setPosition(a3.clone().addScaledVector(n3, hT));
      else m4.makeBasis(d3n, up, n3.clone().negate()).setPosition(a3.clone().addScaledVector(n3, -hT));
      const locaux = tris.map((t) => t.map(([x, y]) => [x - span.x0, y]));
      S3D.Peinture.repartir(locaux, w['color' + side], w['zones' + side], span.len, w.h).forEach((polys, color) => {
        const pos = [];
        for (const p of polys) for (let i = 2; i < p.length; i++) for (const [x, y] of [p[0], p[i - 1], p[i]]) pos.push(x + span.x0, y, 0);
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        geo.applyMatrix4(m4);
        geo.computeVertexNormals();
        const mesh = new T.Mesh(geo, mat(color, 0.92));
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.userData.side = side;
        g.add(mesh);
      });
    };
    face('L', sL0, sL1, ops);
    face('R', -sR1, -sR0, ops.map((o) => ({ x0: -o.x1, x1: -o.x0, y0: o.y0, y1: o.y1 })).reverse());

    // tranches : dessus, abouts, tableaux des ouvertures
    const P = [];
    const v3 = (s, y, side) => new T.Vector3(w.a.x + d.x * s + n.x * hT * side, y, w.a.y + d.y * s + n.y * hT * side);
    const p3 = (p, y) => new T.Vector3(p.x, y, p.y);
    const tri = (a, b, c, want) => {
      const nn = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a));
      if (nn.dot(want) < 0) {
        const tmp = b;
        b = c;
        c = tmp;
      }
      P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    };
    const quad = (a, b, c, e, want) => {
      tri(a, b, c, want);
      tri(a, c, e, want);
    };
    for (const f of fills || []) tri(p3(f.c1, f.y1), p3(f.p, f.y1), p3(f.c2, f.y1), up);
    const pans = [];
    let start = null;
    for (const o of ops) if (o.y1 >= H - EPS) {
      pans.push([start, o.x0]);
      start = o.x1;
    }
    pans.push([start, null]);
    const pt = (s, side) => ({ x: w.a.x + d.x * s + n.x * hT * side, y: w.a.y + d.y * s + n.y * hT * side });
    for (const [u0, u1] of pans) {
      const poly = [u0 == null ? j.aR : pt(u0, -1), u1 == null ? j.bR : pt(u1, -1)];
      if (u1 == null && j.bN >= 2) poly.push(w.b);
      poly.push(u1 == null ? j.bL : pt(u1, 1), u0 == null ? j.aL : pt(u0, 1));
      if (u0 == null && j.aN >= 2) poly.push(w.a);
      const tr = T.ShapeUtils.triangulateShape(poly.map((p) => new T.Vector2(p.x, p.y)), []);
      for (const t of tr) tri(p3(poly[t[0]], H), p3(poly[t[1]], H), p3(poly[t[2]], H), up);
    }
    const cap = (L, mid, R, joint, want) => {
      if (joint) {
        quad(p3(L, Y0), p3(mid, Y0), p3(mid, H), p3(L, H), want);
        quad(p3(mid, Y0), p3(R, Y0), p3(R, H), p3(mid, H), want);
      } else quad(p3(L, Y0), p3(R, Y0), p3(R, H), p3(L, H), want);
    };
    cap(j.aL, w.a, j.aR, j.aN >= 2, d3n);
    cap(j.bL, w.b, j.bR, j.bN >= 2, d3);
    for (const o of ops) {
      quad(v3(o.x0, o.y0, 1), v3(o.x0, o.y0, -1), v3(o.x0, o.y1, -1), v3(o.x0, o.y1, 1), d3);
      quad(v3(o.x1, o.y0, 1), v3(o.x1, o.y0, -1), v3(o.x1, o.y1, -1), v3(o.x1, o.y1, 1), d3n);
      if (o.y1 < H - EPS) quad(v3(o.x0, o.y1, 1), v3(o.x1, o.y1, 1), v3(o.x1, o.y1, -1), v3(o.x0, o.y1, -1), dn);
      if (!o.floor) quad(v3(o.x0, o.y0, 1), v3(o.x1, o.y0, 1), v3(o.x1, o.y0, -1), v3(o.x0, o.y0, -1), up);
    }
    const eg = new T.BufferGeometry();
    eg.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    eg.computeVertexNormals();
    const edges = new T.Mesh(eg, mat(EDGE, 0.9));
    edges.castShadow = edges.receiveShadow = true;
    g.add(edges);

    if (!low) for (const o of ops) {
      const og = buildOpening(o.o, w);
      if (!og) continue;
      og.position.set(w.a.x + d.x * o.o.pos, 0, w.a.y + d.y * o.o.pos);
      og.rotation.y = -Math.atan2(d.y, d.x);
      g.add(og);
    }
    return g;
  }

  // Un mur bas (muret, garde-corps) qui bute sur un mur filant plus haut : la jonction entaille le mur haut sur toute
  // sa hauteur pour y loger le muret. Renvoie, par mur haut, les morceaux à reboucher au-dessus du muret.
  function wallFills(lv, joints, low) {
    const out = new Map(), nodes = new Map();
    const hOf = (w) => (low ? Math.min(w.h, LOW_H) : w.h);
    for (const w of lv.walls) {
      if (!joints.has(w.id)) continue;
      for (const e of ['a', 'b']) {
        const k = U.key(w[e]);
        if (!nodes.has(k)) nodes.set(k, []);
        nodes.get(k).push({ w, e });
      }
    }
    nodes.forEach((list) => {
      if (list.length !== 3) return;
      for (const st of list) {
        const [A, B] = list.filter((x) => x !== st), jA = joints.get(A.w.id), jB = joints.get(B.w.id), jS = joints.get(st.w.id);
        // A et B doivent filer dans le prolongement l'un de l'autre, de part et d'autre du nœud
        const away = (x) => (x.e === 'a' ? 1 : -1);
        if (Math.abs(U.cross(jA.d, jB.d)) > 0.02 || U.dot(jA.d, jB.d) * away(A) * away(B) > 0) continue;
        if (Math.abs(A.w.t - B.w.t) > 0.001) continue;
        const y0 = hOf(st.w), y1 = Math.min(hOf(A.w), hOf(B.w));
        if (y1 - y0 < 0.01) continue;
        const p = st.w[st.e], far = st.w[st.e === 'a' ? 'b' : 'a'], c1 = jS[st.e + 'L'], c2 = jS[st.e + 'R'];
        const sg = U.dot(U.sub(far, p), jA.n) > 0 ? 1 : -1, onFace = (c) => Math.abs(U.dot(U.sub(c, p), jA.n) * sg - A.w.t / 2) < 0.002;
        if (!onFace(c1) || !onFace(c2)) continue;
        if (!out.has(A.w.id)) out.set(A.w.id, []);
        out.get(A.w.id).push({ c1, c2, p, y0, y1, side: sg > 0 ? 'L' : 'R' });
      }
    });
    return out;
  }

  // ------------------------------------------------------------------ synchronisation modèle → scène
  const r3 = (p) => [Math.round(p.x * 1000), Math.round(p.y * 1000)];
  function levelVisible(i) {
    if (V.mode === 'walk' || V.levelMode === 'all') return true;
    if (V.levelMode === 'only') return i === M.state.cur;
    return i <= M.state.cur;
  }
  function sync() {
    const st = M.state, byId = new Map(levelGroups.map((l) => [l.id, l])), next = [];
    st.levels.forEach((lv, i) => {
      let L = byId.get(lv.id);
      if (!L) {
        L = { id: lv.id, group: new T.Group(), gWalls: new T.Group(), gFurn: new T.Group(), gFloors: new T.Group(), gCeil: new T.Group(), walls: new Map(), furn: new Map(), roomsSig: null };
        L.group.add(L.gFloors, L.gCeil, L.gWalls, L.gFurn);
        root.add(L.group);
      }
      byId.delete(lv.id);
      next.push(L);
      L.group.position.y = M.levelBase(i);
      L.group.visible = levelVisible(i);
      L.gCeil.visible = V.mode === 'walk';
      syncLevel(L, lv, i);
    });
    byId.forEach((L) => {
      disposeTree(L.group);
      root.remove(L.group);
    });
    levelGroups = next;
    fitSun();
    updateHelper();
    if (!fitted && st.levels.some((l) => l.walls.length)) {
      fitted = true;
      V.fit();
    }
    if (V.mode === 'walk') applyWalk();
  }
  function syncLevel(L, lv, i) {
    const st = M.state, d = M.derivedOf(i), low = V.mode !== 'walk' && V.wallMode === 'low', slab = i > 0 ? st.settings.slab : 0;
    const opsByWall = new Map();
    for (const o of lv.openings) {
      if (!opsByWall.has(o.wall)) opsByWall.set(o.wall, []);
      opsByWall.get(o.wall).push(o);
    }
    const seen = new Set(), fills = wallFills(lv, d.joints, low), mm = (v) => Math.round(v * 1000);
    for (const w of lv.walls) {
      const j = d.joints.get(w.id);
      if (!j) continue;
      seen.add(w.id);
      const ops = opsByWall.get(w.id) || [], fl = fills.get(w.id);
      const spans = { L: M.wallFace(w.id, 'L', i), R: M.wallFace(w.id, 'R', i) };
      const parts = ['L', 'R'].map((s) => w['zones' + s] && [w['zones' + s], mm(spans[s].x0), mm(spans[s].len)]);
      const sig = JSON.stringify([w.t, w.h, w.colorL, w.colorR, parts, low, slab, r3(w.a), r3(w.b), r3(j.aL), r3(j.aR), r3(j.bL), r3(j.bR), j.aN >= 2, j.bN >= 2, ops.map((o) => [o.kind, o.pos, o.w, o.h, o.sill, o.hinge, o.swing, !!o.glass, o.frame, o.open]), (fl || []).map((f) => [r3(f.c1), r3(f.c2), mm(f.y0), mm(f.y1), f.side])]);
      let c = L.walls.get(w.id);
      if (!c || c.sig !== sig) {
        if (c) {
          disposeTree(c.group);
          L.gWalls.remove(c.group);
        }
        c = { sig, group: buildWall(w, j, ops, low, slab, fl, spans) };
        L.gWalls.add(c.group);
        L.walls.set(w.id, c);
      }
      c.group.userData = { kind: 'wall', id: w.id, level: i };
      const wr = d.wallRooms.get(w.id) || {};
      c.ext = wr.L && !wr.R ? -1 : wr.R && !wr.L ? 1 : 0;
      c.mx = (w.a.x + w.b.x) / 2;
      c.mz = (w.a.y + w.b.y) / 2;
      c.nx = j.n.x;
      c.nz = j.n.y;
    }
    for (const [id, c] of L.walls) if (!seen.has(id)) {
      disposeTree(c.group);
      L.gWalls.remove(c.group);
      L.walls.delete(id);
    }

    const seenF = new Set();
    for (const f of lv.furniture) {
      seenF.add(f.id);
      const def = C.get(f.type);
      const sig = [f.type, f.w, f.d, f.h, f.color, f.color2, def ? def.base || def.id : '', def && def.pieces ? 'pieces' : '', JSON.stringify([f.cells || (def && def.cells), C.opt(f, def)])].join('|');
      let c = L.furn.get(f.id);
      if (!c || c.sig !== sig) {
        if (c) {
          disposeTree(c.group);
          L.gFurn.remove(c.group);
        }
        c = { sig, group: C.build(f, def) };
        L.gFurn.add(c.group);
        L.furn.set(f.id, c);
      }
      c.group.userData = { kind: 'furniture', id: f.id, level: i };
      c.group.position.set(f.x, f.elev || 0, f.y);
      c.group.rotation.y = -U.rad(f.rot || 0);
    }
    for (const [id, c] of L.furn) if (!seenF.has(id)) {
      disposeTree(c.group);
      L.gFurn.remove(c.group);
      L.furn.delete(id);
    }

    const tremies = (l) => (l ? l.furniture.filter((f) => (C.get(f.type) || {}).hole).map((f) => (C.get(f.type).contourPlan ? C.get(f.type).contourPlan(f) : M.furnCorners(f))) : []);
    const hF = tremies(lv), hC = tremies(st.levels[i + 1]);
    const sig = JSON.stringify([d.rooms.map((r) => {
      const s = M.roomStyle(r);
      return [r.poly.map(r3), r.holes.filter((h) => h.closed).map((h) => h.poly.map(r3)), s.floor, s.floorColor, !!s.floorRot, r.ceil, !!s.ext, s.ceilColor];
    }), hF.map((h) => h.map(r3)), hC.map((h) => h.map(r3))]);
    if (sig !== L.roomsSig) {
      L.roomsSig = sig;
      for (const grp of [L.gFloors, L.gCeil]) {
        disposeTree(grp);
        grp.clear();
      }
      for (const r of d.rooms) {
        const s = M.roomStyle(r), isl = r.holes.filter((h) => h.closed).map((h) => h.poly);
        let fl, ce = null;
        try {
          fl = new T.Mesh(polyGeometry(r.poly, hF.concat(isl), 0, true, !!s.floorRot), X.material(s.floor, s.floorColor));
          if (!s.ext) ce = new T.Mesh(polyGeometry(r.poly, hC.concat(isl), r.ceil, false, false), mat(s.ceilColor || M.DEFAULT_CEIL, 0.95));
        } catch (e) {
          continue;
        }
        fl.receiveShadow = true;
        fl.userData = { kind: 'room', level: i };
        L.gFloors.add(fl);
        if (ce) {
          ce.userData = { kind: 'ceiling', level: i };
          L.gCeil.add(ce);
        }
      }
    }
  }

  function sceneBox() {
    const pts = [];
    for (const lv of M.state.levels) {
      for (const w of lv.walls) pts.push(w.a, w.b);
      for (const f of lv.furniture) pts.push(f);
    }
    return pts.length ? U.bbox(pts) : { x0: 0, y0: 0, x1: 6, y1: 5, w: 6, h: 5 };
  }
  function fitSun() {
    const b = sceneBox(), n = M.state.levels.length, cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2;
    const top = M.levelBase(n - 1) + M.state.levels[n - 1].height, r = Math.max(b.w, b.h) / 2 + 4;
    sun.position.set(cx + r * 0.85, top + r * 1.15 + 2, cz + r * 0.55);
    sun.target.position.set(cx, 0, cz);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -r * 1.35;
    sc.right = sc.top = r * 1.35;
    sc.near = 0.5;
    sc.far = (top + r * 1.15 + 2) * 2 + r * 3;
    sc.updateProjectionMatrix();
  }
  // hauteur visible selon le mode d'affichage des niveaux → point visé et rayon à cadrer
  function viewRange() {
    const n = M.state.levels.length, cur = Math.min(M.state.cur, n - 1), b = sceneBox();
    const lo = V.levelMode === 'only' ? M.levelBase(cur) : 0, top = V.levelMode === 'all' ? n - 1 : cur;
    const hi = M.levelBase(top) + M.state.levels[top].height;
    return { b, lo, hi, y: lo + (hi - lo) * 0.32, r: Math.hypot(Math.max(b.w, 3), Math.max(b.h, 3), hi - lo) };
  }
  let lastR = 0;
  // cadrage exact : on recule le long d'une direction fixe jusqu'à voir les 8 coins du volume
  V.fit = function () {
    if (V.mode === 'walk') return;
    const v = viewRange(), b = v.b, cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2;
    const hw = Math.max(b.w, 3) / 2 + 0.3, hd = Math.max(b.h, 3) / 2 + 0.3;
    const dir = new T.Vector3(0.42, 0.82, 0.74).normalize();
    const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), dir).normalize(), up = new T.Vector3().crossVectors(dir, right);
    const tanV = Math.tan(U.rad(camera.fov / 2)), tanH = tanV * (camera.aspect || 1), p = new T.Vector3();
    let dist = 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [v.lo, v.hi]) {
      p.set(sx * hw, y - v.y, sz * hd);
      const z = p.dot(dir);
      dist = Math.max(dist, z + Math.abs(p.dot(right)) / tanH, z + Math.abs(p.dot(up)) / tanV);
    }
    controls.target.set(cx, v.y, cz);
    camera.position.copy(controls.target).addScaledVector(dir, dist * 1.04);
    lastR = v.r;
    controls.update();
    needRender = true;
  };
  // changement de niveau ou de mode : on garde l'orientation, on suit la hauteur et on recule si besoin
  function reframe() {
    if (!controls || V.mode === 'walk') return;
    const v = viewRange(), dy = v.y - controls.target.y;
    controls.target.y += dy;
    camera.position.y += dy;
    if (lastR > 0 && Math.abs(v.r - lastR) > 0.01) {
      const off = camera.position.clone().sub(controls.target).multiplyScalar(v.r / lastR);
      camera.position.copy(controls.target).add(off);
    }
    lastR = v.r;
    controls.update();
    needRender = true;
  }

  // murs extérieurs situés entre la caméra et l'intérieur : masqués en mode « auto »
  function autoHide() {
    const auto = V.mode === 'orbit' && V.wallMode === 'auto', cx = camera.position.x, cz = camera.position.z;
    for (const L of levelGroups) for (const c of L.walls.values()) {
      c.group.visible = !(auto && c.ext && ((cx - c.mx) * c.nx + (cz - c.mz) * c.nz) * c.ext > 0.05);
    }
  }

  function updateHelper() {
    if (helper) {
      if (helper.parent) helper.parent.remove(helper);
      helper.geometry.dispose();
      helper = null;
    }
    const sel = M.sel, L = levelGroups[M.state.cur];
    if (!sel || !L) return;
    const pts = [];
    const seg = (a, b) => pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
    let parent = L.group;
    if (sel.kind === 'furniture') {
      const f = M.furnById(sel.id), c = L.furn.get(sel.id);
      if (!f || !c) return;
      const h = Math.max(f.h, 0.02);
      helper = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(f.w + 0.03, h + 0.03, f.d + 0.03)), lineMat);
      helper.position.y = h / 2;
      parent = c.group;
    } else if (sel.kind === 'wall') {
      const w = M.wallById(sel.id), j = M.derived.joints.get(sel.id);
      if (!w || !j) return;
      const H = w.h, v = (p, y) => new T.Vector3(p.x, y, p.y);
      const rect = (a, b) => {
        seg(v(a, 0), v(b, 0));
        seg(v(b, 0), v(b, H));
        seg(v(b, H), v(a, H));
        seg(v(a, H), v(a, 0));
      };
      if (sel.side === 'L' || !sel.side) rect(j.aL, j.bL);
      if (sel.side === 'R' || !sel.side) rect(j.aR, j.bR);
    } else if (sel.kind === 'room') {
      const r = M.selRoom();
      if (!r) return;
      for (let i = 0; i < r.inner.length; i++) {
        const a = r.inner[i], b = r.inner[(i + 1) % r.inner.length];
        seg(new T.Vector3(a.x, 0.03, a.y), new T.Vector3(b.x, 0.03, b.y));
      }
    } else return;
    if (!helper) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      helper = new T.LineSegments(g, lineMat);
    }
    helper.renderOrder = 999;
    helper.raycast = () => {};
    parent.add(helper);
  }

  // ------------------------------------------------------------------ pointeur
  function setRay(e) {
    const r = dom.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
  }
  function pick(e) {
    setRay(e);
    for (const h of raycaster.intersectObject(root, true)) {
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
    const sel = M.sel;
    if (h && h.kind === 'furniture' && h.level === M.state.cur && sel && sel.kind === 'furniture' && sel.id === h.id) {
      const f = M.furnById(h.id);
      if (f) {
        dragF = { id: f.id, planeY: h.point.y, off: { x: f.x - h.point.x, y: f.y - h.point.z }, moved: false };
        controls.enabled = false;
        dom.setPointerCapture(e.pointerId);
        return;
      }
    }
    if (V.mode === 'walk') {
      look = { x: e.clientX, y: e.clientY };
      dom.setPointerCapture(e.pointerId);
    }
  }
  function onMove(e) {
    if (!down) return;
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) down.moved = true;
    if (dragF) {
      if (!down.moved) return;
      setRay(e);
      const p = rayPlane(dragF.planeY), f = M.furnById(dragF.id);
      if (!p || !f) return;
      const s = M.snapFurniture(f, p.x + dragF.off.x, p.z + dragF.off.y, { tol: 0.12, free: e.altKey });
      f.x = U.r3(s.x);
      f.y = U.r3(s.y);
      if (s.rot != null) f.rot = s.rot;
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
    if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
    const d = down;
    down = null;
    look = null;
    if (dragF) {
      const moved = dragF.moved;
      dragF = null;
      controls.enabled = V.mode !== 'walk';
      if (moved) M.commit();
      return;
    }
    if (!d || d.moved || d.button !== 0) return;
    const h = d.hit;
    if (!h) {
      M.select(null);
      return;
    }
    if (h.level != null && h.level !== M.state.cur) M.setLevel(h.level);
    if (h.kind === 'furniture') M.select({ kind: 'furniture', id: h.id });
    else if (h.kind === 'wall') M.select({ kind: 'wall', id: h.id, side: h.side });
    else if (h.kind === 'room' || h.kind === 'ceiling') {
      const r = M.roomAt({ x: h.point.x, y: h.point.z });
      M.select(r ? { kind: 'room', x: r.label.x, y: r.label.y } : null);
    }
  }
  function onDbl(e) {
    const h = pick(e);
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

  // ------------------------------------------------------------------ visite à pied
  function applyWalk() {
    camera.position.set(walk.x, M.levelBase(M.state.cur) + EYE, walk.z);
    camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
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
        walk.saved = { pos: camera.position.clone(), target: controls.target.clone() };
        walk.yaw = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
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
      controls.enabled = false;
      camera.fov = 68;
      V.mode = 'walk';
      applyLight();
      applyWalk();
    } else {
      if (V.mode === 'walk' && walk.saved) {
        camera.position.copy(walk.saved.pos);
        controls.target.copy(walk.saved.target);
      }
      controls.enabled = true;
      camera.fov = 45;
      V.mode = 'orbit';
      applyLight();
      camera.up.set(0, 1, 0);
      controls.update();
    }
    camera.updateProjectionMatrix();
    dirty = true;
    M.emit('viewmode');
  };
  V.setWallMode = function (m) {
    V.wallMode = m;
    dirty = true;
  };
  V.setLevelMode = function (m) {
    V.levelMode = m;
    dirty = true;
    reframe();
  };
  function onLevel() {
    dirty = true;
    if (V.mode === 'walk') {
      walk.dirty = true;
      return;
    }
    reframe();
  }

  // ------------------------------------------------------------------ images
  V.capture = function () {
    if (dirty) {
      dirty = false;
      sync();
    }
    const h = helper && helper.visible;
    if (helper) helper.visible = false;
    autoHide();
    renderer.render(scene, camera);
    const url = dom.toDataURL('image/png');
    if (helper) helper.visible = h;
    needRender = true;
    return url;
  };

  // vignettes du catalogue, rendues avec le moteur principal puis recopiées
  V.thumbs = function (items, S) {
    const out = {}, pr = renderer.getPixelRatio();
    const cw = container.clientWidth, ch = container.clientHeight;
    if (cw * pr < S || ch * pr < S) renderer.setSize(Math.max(cw, S), Math.max(ch, S), false);
    const sc = new T.Scene();
    sc.background = new T.Color('#f3f1ec');
    sc.environment = scene.environment;
    sc.environmentIntensity = 0.7;
    sc.add(new T.HemisphereLight(0xffffff, 0xd8d0c4, 0.9));
    const dl = new T.DirectionalLight(0xffffff, 2.2);
    dl.position.set(2, 4, 3);
    sc.add(dl);
    const cam = new T.PerspectiveCamera(28, 1, 0.01, 100);
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c2 = cv.getContext('2d'), size = new T.Vector2();
    renderer.getDrawingBufferSize(size);
    renderer.setViewport(0, 0, S / pr, S / pr);
    renderer.setScissor(0, 0, S / pr, S / pr);
    renderer.setScissorTest(true);
    const box = new T.Box3(), ctr = new T.Vector3(), ext = new T.Vector3(), dir = new T.Vector3(0.85, 0.72, 1.25).normalize();
    for (const it of items) {
      const g = C.build(it.f, it.def);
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
      renderer.render(sc, cam);
      c2.clearRect(0, 0, S, S);
      c2.drawImage(dom, 0, size.y - S, S, S, 0, 0, S, S);
      out[it.key] = cv.toDataURL('image/png');
      sc.remove(g);
      disposeTree(g);
    }
    renderer.setScissorTest(false);
    resize();
    if (cw && ch) {
      renderer.setViewport(0, 0, cw, ch);
      renderer.setScissor(0, 0, cw, ch);
    }
    if (visible) renderer.render(scene, camera); // les vignettes ont servi de brouillon sur la même toile : on remet la vue aussitôt
    needRender = true;
    return out;
  };
})();
