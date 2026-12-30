/* Vue 3D : géométrie des sols, des murs, des portes et des fenêtres. Ne dépend que de ce qu'on lui donne */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, V = S3D.View3D, T = window.THREE, mat = S3D.mat, Ha = S3D.Habillage, PE = S3D.Peinture;
  const LOW_H = 1.0, EDGE = '#e9e5de', EPS = 1e-4; // LOW_H : hauteur des murs en vue « murs bas »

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

  // ------------------------------------------------------------------ contour d'une face percée d'ouvertures (s le long du mur, y vertical)
  // un trou qui va du bas de la face jusqu'en haut la coupe en deux pans
  const traverse = (o, Y0, H) => o.y0 <= Y0 + EPS && o.y1 >= H - EPS;
  // pans de mur entre ces trous : [[début, fin]…]
  function pansDeFace(s0, s1, Y0, H, ops) {
    const pans = [];
    let cur = s0;
    for (const o of ops) if (traverse(o, Y0, H)) {
      if (o.x0 > cur + 0.005) pans.push([cur, o.x0]);
      cur = Math.max(cur, o.x1);
    }
    if (s1 > cur + 0.005) pans.push([cur, s1]);
    return pans;
  }
  // Contour d'un pan. On le suit par le bas, où les trous posés au sol font des créneaux, puis on revient par le haut, où ceux qui touchent
  // le plafond en font aussi. Les trous qui ne touchent ni l'un ni l'autre sont percés dans la forme.
  function contourPan(u0, u1, Y0, H, trous) {
    const sh = new T.Shape();
    sh.moveTo(u0, Y0);
    for (const o of trous) if (o.y0 <= Y0 + EPS) {
      sh.lineTo(o.x0, Y0);
      sh.lineTo(o.x0, o.y1);
      sh.lineTo(o.x1, o.y1);
      sh.lineTo(o.x1, Y0);
    }
    sh.lineTo(u1, Y0);
    sh.lineTo(u1, H);
    for (let i = trous.length - 1; i >= 0; i--) {
      const o = trous[i];
      if (o.y0 > Y0 + EPS && o.y1 >= H - EPS) {
        sh.lineTo(o.x1, H);
        sh.lineTo(o.x1, o.y0);
        sh.lineTo(o.x0, o.y0);
        sh.lineTo(o.x0, H);
      }
    }
    sh.lineTo(u0, H);
    sh.closePath();
    for (const o of trous) if (o.y0 > Y0 + EPS && o.y1 < H - EPS) {
      const hp = new T.Path();
      hp.moveTo(o.x0, o.y0);
      hp.lineTo(o.x1, o.y0);
      hp.lineTo(o.x1, o.y1);
      hp.lineTo(o.x0, o.y1);
      hp.closePath();
      sh.holes.push(hp);
    }
    return sh;
  }
  const faceShapes = (s0, s1, Y0, H, ops) => pansDeFace(s0, s1, Y0, H, ops).map(([u0, u1]) => contourPan(u0, u1, Y0, H, ops.filter((o) => !traverse(o, Y0, H) && o.x0 >= u0 - EPS && o.x1 <= u1 + EPS)));

  // ------------------------------------------------------------------ portes et fenêtres, dans le repère de l'ouverture : centre en 0, sol en bas
  function bloc(g, w, h, d, x, y, z, m) {
    const mesh = new T.Mesh(new T.BoxGeometry(Math.max(w, 0.004), Math.max(h, 0.004), Math.max(d, 0.004)), m);
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = mesh.receiveShadow = !m.transparent;
    g.add(mesh);
  }
  // encadrement : deux montants et une traverse en haut, de largeur fw et de profondeur fd
  function encadrement(g, o, y0, h, fw, fd, m) {
    const hw = o.w / 2;
    bloc(g, fw, h, fd, -hw + fw / 2, y0, 0, m);
    bloc(g, fw, h, fd, hw - fw / 2, y0, 0, m);
    bloc(g, o.w, fw, fd, 0, y0 + h - fw, 0, m);
  }
  // porte-fenêtre : quatre montants blancs autour d'un vitrage
  function battantVitre(lw, lh) {
    const g = new T.Group(), m = mat('#f4f3f0', 0.5), bw = 0.075;
    const bar = (w, h, x, y) => bloc(g, w, h, 0.045, x, y - h / 2, 0, m);
    bar(bw, lh, -lw / 2 + bw / 2, 0);
    bar(bw, lh, lw / 2 - bw / 2, 0);
    bar(lw - 2 * bw, bw, 0, -lh / 2 + bw / 2);
    bar(lw - 2 * bw, bw, 0, lh / 2 - bw / 2);
    g.add(new T.Mesh(new T.BoxGeometry(lw - 2 * bw, lh - 2 * bw, 0.012), S3D.glassMat()));
    return g;
  }
  // porte pleine : un simple panneau
  function battantPlein(lw, lh) {
    const m = new T.Mesh(new T.BoxGeometry(lw, lh, 0.04), mat('#e9e4da', 0.6));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  // porte : son encadrement, son battant ouvert de l'angle voulu, sa poignée
  function porte(g, o, t, y0, h) {
    const fw = o.frame > 0 ? Math.min(o.frame, o.w / 4) : 0.045;
    encadrement(g, o, y0, h, fw, t + 0.03, mat(o.glass ? '#f4f3f0' : '#f1efea', 0.6));
    const lw = o.w - 2 * fw - (o.frame > 0 ? 0.002 : 0.006), lh = h - fw - 0.012, hs = o.hinge === 'b' ? 1 : -1, sg = o.swing < 0 ? -1 : 1;
    const leaf = o.glass ? battantVitre(lw, lh) : battantPlein(lw, lh);
    leaf.position.set((-hs * lw) / 2, lh / 2 + 0.006, 0);
    const knob = new T.Mesh(new T.BoxGeometry(0.12, 0.02, 0.075), mat('#b9bdc2', 0.3, 0.9));
    knob.position.set(-hs * (lw - 0.08), Math.min(1.0, lh * 0.5), 0);
    const pivot = new T.Group();
    pivot.position.set(hs * (o.w / 2 - fw), y0, sg * (t / 2 - 0.02));
    pivot.add(leaf, knob);
    pivot.rotation.y = hs * sg * U.rad(o.open != null ? U.clamp(o.open, 0, 180) : 90); // angle d'ouverture du battant
    g.add(pivot);
  }
  // fenêtre ou baie : dormant, montants entre les vantaux, vitrage, et un appui pour la fenêtre
  function fenetre(g, o, t, y0, h) {
    const m = mat('#f4f3f0', 0.5), fw = 0.05, fd = Math.min(0.08, t), panes = o.w > 2.4 ? 3 : o.w > 0.95 ? 2 : 1;
    encadrement(g, o, y0, h, fw, fd, m);
    bloc(g, o.w, fw, fd, 0, y0, 0, m);
    for (let i = 1; i < panes; i++) bloc(g, fw, h - 2 * fw, fd, -o.w / 2 + (i * o.w) / panes, y0 + fw, 0, m);
    bloc(g, o.w - 2 * fw, h - 2 * fw, 0.012, 0, y0 + fw, 0, S3D.glassMat());
    if (o.kind === 'window') bloc(g, o.w + 0.06, 0.03, t + 0.08, 0, y0 - 0.03, 0, m);
  }
  // porte ou fenêtre du mur w ; rien pour un simple passage
  function buildOpening(o, w) {
    if (o.kind === 'passage') return null;
    const g = new T.Group(), y0 = o.sill < 0.011 ? 0 : o.sill, h = Math.min(o.h, w.h - y0 - 0.02);
    (o.kind === 'door' ? porte : fenetre)(g, o, w.t, y0, h);
    return g;
  }

  // ------------------------------------------------------------------ murs
  // trous à percer dans un mur : { o, x0, x1, y0, y1, floor }, de gauche à droite ; ceux qui débordent ou se recouvrent sont laissés de côté
  function percements(w, j, openings, H, Y0) {
    const s = (p) => U.dot(U.sub(p, w.a), j.d), lo = Math.max(s(j.aL), s(j.aR)) + 0.01, hi = Math.min(s(j.bL), s(j.bR)) - 0.01, ops = [];
    for (const o of openings.slice().sort((a, b) => a.pos - b.pos)) {
      const x0 = o.pos - o.w / 2, x1 = o.pos + o.w / 2, floor = o.sill < 0.011;
      const y0 = floor ? (Y0 ? 0 : Y0) : o.sill, y1 = Math.min(o.sill + o.h, H);
      if (y0 >= H - 0.02 || x0 < lo || x1 > hi) continue;
      if (ops.length && x0 < ops[ops.length - 1].x1 + 0.01) continue;
      ops.push({ o, x0, x1, y0, y1, floor });
    }
    return ops;
  }

  // triangles d'une face dans son plan, [[x, y] × 3] : le mur percé, puis ce qu'il faut reboucher. s : abscisse d'un point le long du mur
  function trianglesFace(s, side, s0, s1, ops, H, Y0, fills) {
    const tris = [];
    // vue de face, la droite se lit à l'envers
    const list = side === 'L' ? ops : ops.map((o) => ({ x0: -o.x1, x1: -o.x0, y0: o.y0, y1: o.y1 })).reverse();
    const shapes = s1 - s0 < 0.01 ? [] : faceShapes(s0, s1, Y0, H, list);
    if (shapes.length) {
      const sg = new T.ShapeGeometry(shapes), ps = sg.getAttribute('position'), ix = sg.getIndex().array;
      for (let i = 0; i < ix.length; i += 3) tris.push([0, 1, 2].map((k) => [ps.getX(ix[i + k]), ps.getY(ix[i + k])]));
      sg.dispose();
    }
    // au-dessus d'un mur bas qui bute sur ce mur : on rebouche l'entaille que la jonction y a creusée
    for (const f of fills) if (f.side === side) {
      const [u, v] = [f.c1, f.c2].map((c) => s(c) * (side === 'L' ? 1 : -1)).sort((a, b) => a - b);
      tris.push([[u, f.y0], [v, f.y0], [v, f.y1]], [[u, f.y0], [v, f.y1], [u, f.y1]]);
    }
    return tris;
  }
  // repère d'une face : x le long du mur, y vers le haut, z vers la pièce
  function repereFace(w, j, side) {
    const k = side === 'L' ? 1 : -1, x = new T.Vector3(j.d.x * k, 0, j.d.y * k), z = new T.Vector3(j.n.x * k, 0, j.n.y * k);
    return new T.Matrix4().makeBasis(x, new T.Vector3(0, 1, 0), z).setPosition(new T.Vector3(w.a.x, 0, w.a.y).addScaledVector(z, w.t / 2));
  }
  // reliefs du soubassement d'une face, entre s0 et s1 : couleur → sommets
  function reliefsFace(w, side, bas, span, s0, s1, H) {
    // à un angle saillant, les reliefs débordent de leur épaisseur pour rejoindre ceux de l'autre mur
    const L = U.dist(w.a, w.b), [g0, g1] = side === 'L' ? [0, L] : [-L, 0], bouts = [s0 - span.x0, s1 - span.x0], saillants = [s0 < g0 - 0.001, s1 > g1 + 0.001];
    const parCouleur = new Map();
    for (const { c, ep, poly } of Ha.reliefs(bas, span.len, span.trous)) {
      const p = PE.garder(poly, bouts[0], bouts[1], H);
      if (!p) continue;
      if (!parCouleur.has(c)) parCouleur.set(c, []);
      relief(parCouleur.get(c), p.map(([x, y]) => [x + span.x0 + (saillants[0] && x < bouts[0] + EPS ? -ep : saillants[1] && x > bouts[1] - EPS ? ep : 0), y]), ep);
    }
    return parCouleur;
  }
  // une face : ses triangles, répartis entre le revêtement du mur et ceux de ses parties peintes, puis les reliefs du soubassement
  function buildFace(g, w, j, side, ops, H, Y0, fills, span) {
    const s = (p) => U.dot(U.sub(p, w.a), j.d), [s0, s1] = side === 'L' ? [s(j.aL), s(j.bL)] : [-s(j.bR), -s(j.aR)];
    const tris = trianglesFace(s, side, s0, s1, ops, H, Y0, fills), m4 = repereFace(w, j, side);
    // ajoute à la face un morceau fait de ces triangles, dans le repère du mur
    const ajouter = (pos, uv, matiere) => {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      if (uv) geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geo.applyMatrix4(m4);
      geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, matiere);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.side = side;
      g.add(mesh);
    };
    const locaux = tris.map((t) => t.map(([x, y]) => [x - span.x0, y])), bas = Ha.lireSoubassement(w['soubas' + side]);
    PE.repartir(locaux, Ha.revetement(w['color' + side], w['papier' + side]), w['zones' + side], span.len, w.h, Ha.fond(bas, span.len)).forEach((polys, revetement) => {
      const pos = [], uv = [];
      for (const p of polys) for (let i = 2; i < p.length; i++) for (const [x, y] of [p[0], p[i - 1], p[i]]) {
        pos.push(x + span.x0, y, 0);
        uv.push(x, y);
      }
      const motif = revetement.includes('|');
      ajouter(pos, motif && uv, motif ? S3D.Tex.papier(revetement) : mat(revetement, 0.92));
    });
    if (bas) reliefsFace(w, side, bas, span, s0, s1, H).forEach((pos, c) => ajouter(pos, null, mat(c, 0.7)));
  }
  // polygone convexe en relief : sa face avant et ses côtés, ajoutés à la liste de sommets pos
  function relief(pos, poly, ep) {
    for (let i = 0; i < poly.length; i++) {
      const [a, b] = [poly[i], poly[(i + 1) % poly.length]];
      if (i > 1) pos.push(...poly[0], ep, ...poly[i - 1], ep, ...a, ep);
      pos.push(...a, 0, ...b, 0, ...b, ep, ...a, 0, ...b, ep, ...a, ep);
    }
  }

  // ------------------------------------------------------------------ tranches d'un mur : dessus, abouts, tableaux des ouvertures
  const HAUT = new T.Vector3(0, 1, 0), BAS = new T.Vector3(0, -1, 0), p3 = (p, y) => new T.Vector3(p.x, y, p.y);
  // liste de triangles, chacun tourné du côté de `want`
  function maillage() {
    const P = [];
    const tri = (a, b, c, want) => {
      if (new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)).dot(want) < 0) [b, c] = [c, b];
      P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    };
    const quad = (a, b, c, e, want) => {
      tri(a, b, c, want);
      tri(a, c, e, want);
    };
    return { P, tri, quad };
  }
  // tour du dessus entre les abscisses u0 et u1. null : le bout du mur, où le tour suit la jonction
  function tourDessus(w, j, u0, u1, pt) {
    const poly = [u0 == null ? j.aR : pt(u0, -1), u1 == null ? j.bR : pt(u1, -1)];
    if (u1 == null && j.bN >= 2) poly.push(w.b);
    poly.push(u1 == null ? j.bL : pt(u1, 1), u0 == null ? j.aL : pt(u0, 1));
    if (u0 == null && j.aN >= 2) poly.push(w.a);
    return poly;
  }
  // dessus du mur : un pan entre deux ouvertures qui montent jusqu'en haut. pt(s, côté) : point du bord du mur à l'abscisse s
  function dessus(m, w, j, ops, H, pt) {
    const pans = [];
    let start = null;
    for (const o of ops) if (o.y1 >= H - EPS) {
      pans.push([start, o.x0]);
      start = o.x1;
    }
    pans.push([start, null]);
    for (const [u0, u1] of pans) {
      const poly = tourDessus(w, j, u0, u1, pt), tr = T.ShapeUtils.triangulateShape(poly.map((p) => new T.Vector2(p.x, p.y)), []);
      for (const t of tr) m.tri(p3(poly[t[0]], H), p3(poly[t[1]], H), p3(poly[t[2]], H), HAUT);
    }
  }
  // about d'un mur, entre ses deux coins L et R ; à une jonction il passe par le nœud (mid)
  function about(m, L, mid, R, joint, Y0, H, want) {
    const pts = joint ? [L, mid, R] : [L, R];
    for (let i = 1; i < pts.length; i++) m.quad(p3(pts[i - 1], Y0), p3(pts[i], Y0), p3(pts[i], H), p3(pts[i - 1], H), want);
  }
  // tableaux d'une ouverture : ses deux côtés, son dessus s'il reste du mur au-dessus, son appui si elle ne descend pas au sol
  function tableaux(m, o, H, v3, d3, d3n) {
    m.quad(v3(o.x0, o.y0, 1), v3(o.x0, o.y0, -1), v3(o.x0, o.y1, -1), v3(o.x0, o.y1, 1), d3);
    m.quad(v3(o.x1, o.y0, 1), v3(o.x1, o.y0, -1), v3(o.x1, o.y1, -1), v3(o.x1, o.y1, 1), d3n);
    if (o.y1 < H - EPS) m.quad(v3(o.x0, o.y1, 1), v3(o.x1, o.y1, 1), v3(o.x1, o.y1, -1), v3(o.x0, o.y1, -1), BAS);
    if (!o.floor) m.quad(v3(o.x0, o.y0, 1), v3(o.x1, o.y0, 1), v3(o.x1, o.y0, -1), v3(o.x0, o.y0, -1), HAUT);
  }
  // les tranches d'un mur : le dessus, les deux abouts, les tableaux des ouvertures et le comblement des angles
  function buildEdges(w, j, ops, H, Y0, fills) {
    const m = maillage(), { d, n } = j, hT = w.t / 2, d3 = new T.Vector3(d.x, 0, d.y), d3n = d3.clone().negate();
    const pt = (s, side) => ({ x: w.a.x + d.x * s + n.x * hT * side, y: w.a.y + d.y * s + n.y * hT * side }), v3 = (s, y, side) => p3(pt(s, side), y);
    for (const f of fills) m.tri(p3(f.c1, f.y1), p3(f.p, f.y1), p3(f.c2, f.y1), HAUT);
    dessus(m, w, j, ops, H, pt);
    about(m, j.aL, w.a, j.aR, j.aN >= 2, Y0, H, d3n);
    about(m, j.bL, w.b, j.bR, j.bN >= 2, Y0, H, d3);
    for (const o of ops) tableaux(m, o, H, v3, d3, d3n);
    const eg = new T.BufferGeometry();
    eg.setAttribute('position', new T.Float32BufferAttribute(m.P, 3));
    eg.computeVertexNormals();
    const mesh = new T.Mesh(eg, mat(EDGE, 0.9));
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  /**
   * Un mur en 3D : ses deux faces, ses tranches, ses portes et ses fenêtres.
   * @param {Object} w mur du plan @param {Object} j sa jonction (M.derived.joints)
   * @param {{openings: Object[], low: boolean, slab: number, fills: Object[], spans: Object}} o low : murs bas ; slab : épaisseur de plancher
   *   à couvrir sous le mur ; fills : entailles à reboucher (wallFills) ; spans : étendue de chaque face pour la peinture (etendues)
   */
  function buildWall(w, j, { openings, low, slab, fills, spans }) {
    const g = new T.Group(), H = low ? Math.min(w.h, LOW_H) : w.h, Y0 = -slab, ops = percements(w, j, openings, H, Y0);
    for (const side of ['L', 'R']) buildFace(g, w, j, side, ops, H, Y0, fills, spans[side]);
    g.add(buildEdges(w, j, ops, H, Y0, fills));
    if (!low) for (const { o } of ops) {
      const og = buildOpening(o, w);
      if (!og) continue;
      og.position.set(w.a.x + j.d.x * o.pos, 0, w.a.y + j.d.y * o.pos);
      og.rotation.y = -Math.atan2(j.d.y, j.d.x);
      g.add(og);
    }
    return g;
  }

  // ------------------------------------------------------------------ murets
  // Un mur bas (muret, garde-corps) qui bute sur un mur filant plus haut : la jonction entaille le mur haut sur toute
  // sa hauteur pour y loger le muret. st bute sur A et B : rend le morceau de A à reboucher au-dessus de st, ou null.
  function entaille(st, A, B, joints, hOf) {
    const jA = joints.get(A.w.id), jB = joints.get(B.w.id), jS = joints.get(st.w.id);
    // A et B doivent filer dans le prolongement l'un de l'autre, de part et d'autre du nœud
    const away = (x) => (x.e === 'a' ? 1 : -1);
    if (Math.abs(U.cross(jA.d, jB.d)) > 0.02 || U.dot(jA.d, jB.d) * away(A) * away(B) > 0) return null;
    if (Math.abs(A.w.t - B.w.t) > 0.001) return null;
    const y0 = hOf(st.w), y1 = Math.min(hOf(A.w), hOf(B.w));
    if (y1 - y0 < 0.01) return null;
    const p = st.w[st.e], far = st.w[st.e === 'a' ? 'b' : 'a'], c1 = jS[st.e + 'L'], c2 = jS[st.e + 'R'];
    const sg = U.dot(U.sub(far, p), jA.n) > 0 ? 1 : -1, onFace = (c) => Math.abs(U.dot(U.sub(c, p), jA.n) * sg - A.w.t / 2) < 0.002;
    if (!onFace(c1) || !onFace(c2)) return null;
    return { c1, c2, p, y0, y1, side: sg > 0 ? 'L' : 'R' };
  }
  // Renvoie, par mur haut, les morceaux à reboucher au-dessus des murets qui butent sur lui.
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
        const [A, B] = list.filter((x) => x !== st), f = entaille(st, A, B, joints, hOf);
        if (!f) continue;
        if (!out.has(A.w.id)) out.set(A.w.id, []);
        out.get(A.w.id).push(f);
      }
    });
    return out;
  }

  // étendue des deux faces d'un mur du niveau i, avec leurs portes et fenêtres si un soubassement doit les contourner
  const etendues = (w, i) => Object.fromEntries(['L', 'R'].map((s) => [s, Object.assign(M.wallFace(w.id, s, i), w['soubas' + s] && { trous: M.wallTrous(w.id, s, i) })]));

  Object.assign(V.base, { polyGeometry, buildWall, wallFills, etendues });
})();
