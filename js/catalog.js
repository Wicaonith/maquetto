/* Maquetto — catalogue de meubles : modèles 3D paramétriques + symboles de plan */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, T = window.THREE;
  const C = (S3D.Catalog = {});

  // ---------------------------------------------------------------- matériaux
  const mats = new Map();
  const mat = (S3D.mat = function (color, rough, metal, extra) {
    rough = rough == null ? 0.8 : rough;
    metal = metal || 0;
    const k = color + '|' + rough + '|' + metal + '|' + (extra ? JSON.stringify(extra) : '');
    let m = mats.get(k);
    if (!m) {
      m = new T.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra || {}));
      mats.set(k, m);
    }
    return m;
  });
  const glass = (S3D.glassMat = () => mat('#cfe4ee', 0.05, 0, { transparent: true, opacity: 0.26, depthWrite: false }));
  const chrome = () => mat('#c3c7cc', 0.25, 0.9);
  const WHITE = '#f3f1ec', WOOD = '#c19a6b', DARK = '#33363b';

  // ---------------------------------------------------------------- primitives
  // origine d'un meuble : centre de l'emprise, au sol ; x = largeur, z = profondeur (dos en -z), y = haut
  function box(g, w, h, d, x, y, z, m, r) {
    w = Math.max(w, 0.004);
    h = Math.max(h, 0.004);
    d = Math.max(d, 0.004);
    const rr = r ? Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002) : 0;
    const geo = rr > 0.004 ? new T.RoundedBoxGeometry(w, h, d, 3, rr) : new T.BoxGeometry(w, h, d);
    const mesh = new T.Mesh(geo, m);
    mesh.position.set(x, y + h / 2, z);
    g.add(mesh);
    return mesh;
  }
  function cyl(g, r1, r2, h, x, y, z, m, seg) {
    const mesh = new T.Mesh(new T.CylinderGeometry(Math.max(r1, 0.001), Math.max(r2, 0.001), Math.max(h, 0.002), seg || 28), m);
    mesh.position.set(x, y + h / 2, z);
    g.add(mesh);
    return mesh;
  }
  function ball(g, r, x, y, z, m) {
    const mesh = new T.Mesh(new T.IcosahedronGeometry(r, 1), m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  }
  function legs(g, w, d, h, m, inset, r) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, r || 0.02, (r || 0.02) * 0.8, h, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), m, 12);
  }
  function seeded(n) {
    let s = n | 0;
    return () => {
      s = (s * 1664525 + 1013904223) | 0;
      return ((s >>> 8) & 0xffff) / 0xffff;
    };
  }

  // ---------------------------------------------------------------- constructeurs
  const B = {};

  B.box = (g, o) => {
    box(g, o.w, o.h, o.d, 0, 0, 0, mat(o.c1, 0.8));
  };
  B.cylinder = (g, o) => {
    const m = cyl(g, 0.5, 0.5, o.h, 0, 0, 0, mat(o.c1, 0.8), 40);
    m.scale.set(o.w, 1, o.d);
  };

  B.sofa = (g, o, seats) => {
    const { w, d, h } = o, k = h / 0.8;
    const leg = 0.07 * k, baseH = 0.2 * k, cushH = 0.14 * k;
    const arm = Math.min(0.17, w * 0.14), back = Math.min(0.2, d * 0.24);
    const fab = mat(o.c1, 0.95), fab2 = mat(U.shade(o.c1, 0.07), 0.95), lm = mat(o.c2, 0.5);
    const inner = w - 2 * arm, sd = d - back, seatY = leg + baseH;
    box(g, w, baseH, d, 0, leg, 0, fab, 0.03);
    const n = seats || Math.max(1, Math.round(inner / 0.75));
    for (let i = 0; i < n; i++) {
      const cx = -inner / 2 + ((i + 0.5) * inner) / n;
      box(g, inner / n - 0.012, cushH, sd - 0.01, cx, seatY, -d / 2 + back + sd / 2, fab2, 0.04);
      box(g, inner / n - 0.03, Math.max(0.05, h - seatY - cushH - 0.02), 0.14, cx, seatY + cushH, -d / 2 + back + 0.06, fab2, 0.05);
    }
    box(g, w, h - leg - 0.04, back, 0, leg, -d / 2 + back / 2, fab, 0.04);
    for (const s of [-1, 1]) box(g, arm, 0.6 * k - leg, d, s * (w / 2 - arm / 2), leg, 0, fab, 0.04);
    legs(g, w, d, leg, lm, 0.07);
  };

  B.sofaL = (g, o) => {
    const { w, d, h } = o, k = h / 0.8, leg = 0.07 * k, baseH = 0.2 * k, cushH = 0.14 * k;
    const arm = Math.min(0.17, w * 0.1), back = Math.min(0.2, d * 0.2), cw = Math.min(1.0, w * 0.42), dm = Math.min(0.95, d * 0.6);
    const fab = mat(o.c1, 0.95), fab2 = mat(U.shade(o.c1, 0.07), 0.95), lm = mat(o.c2, 0.5);
    const seatY = leg + baseH, bh = Math.max(0.05, h - seatY - cushH - 0.02);
    box(g, w, baseH, dm, 0, leg, -d / 2 + dm / 2, fab, 0.03);
    box(g, cw, baseH, d - dm + 0.04, w / 2 - cw / 2, leg, -d / 2 + dm + (d - dm) / 2 - 0.02, fab, 0.03);
    box(g, w, h - leg - 0.04, back, 0, leg, -d / 2 + back / 2, fab, 0.04);
    box(g, arm, 0.6 * k - leg, dm, -w / 2 + arm / 2, leg, -d / 2 + dm / 2, fab, 0.04);
    const inner = w - arm - cw, n = Math.max(1, Math.round(inner / 0.75));
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + arm + ((i + 0.5) * inner) / n;
      box(g, inner / n - 0.012, cushH, dm - back - 0.01, cx, seatY, -d / 2 + back + (dm - back) / 2, fab2, 0.04);
      box(g, inner / n - 0.03, bh, 0.14, cx, seatY + cushH, -d / 2 + back + 0.06, fab2, 0.05);
    }
    box(g, cw - 0.012, cushH, d - back - 0.02, w / 2 - cw / 2, seatY, -d / 2 + back + (d - back) / 2, fab2, 0.04);
    box(g, cw - 0.03, bh, 0.14, w / 2 - cw / 2, seatY + cushH, -d / 2 + back + 0.06, fab2, 0.05);
    for (const [x, z] of [[-w / 2 + 0.07, -d / 2 + 0.07], [w / 2 - 0.07, -d / 2 + 0.07], [-w / 2 + 0.07, -d / 2 + dm - 0.07], [w / 2 - 0.07, d / 2 - 0.07], [w / 2 - cw + 0.07, d / 2 - 0.07]])
      cyl(g, 0.022, 0.018, leg, x, 0, z, lm, 12);
  };

  // même canapé d'angle, méridienne de l'autre côté (construit en miroir)
  B.sofaLg = (g, o) => {
    const s = new T.Group();
    B.sofaL(s, o);
    s.scale.x = -1;
    g.add(s);
  };

  B.pouf = (g, o) => {
    const m = box(g, 1, o.h, 1, 0, 0, 0, mat(o.c1, 0.95), 0.12);
    m.geometry.dispose();
    m.geometry = new T.CylinderGeometry(0.5, 0.48, o.h, 36);
    m.scale.set(o.w, 1, o.d);
  };

  B.table = (g, o) => {
    const { w, d, h } = o, th = Math.min(0.04, h * 0.3), lg = Math.min(0.06, w * 0.12, d * 0.12);
    box(g, w, th, d, 0, h - th, 0, mat(o.c1, 0.5), 0.006);
    const lm = mat(o.c2, 0.5);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, lg, h - th, lg, sx * (w / 2 - lg / 2 - 0.03), 0, sz * (d / 2 - lg / 2 - 0.03), lm);
  };
  B.tableRound = (g, o) => {
    const { w, d, h } = o, lm = mat(o.c2, 0.5);
    const top = cyl(g, 0.5, 0.5, 0.035, 0, h - 0.035, 0, mat(o.c1, 0.5), 48);
    top.scale.set(w, 1, d);
    cyl(g, 0.04, 0.05, h - 0.06, 0, 0.025, 0, lm, 20);
    const base = cyl(g, 0.5, 0.5, 0.025, 0, 0, 0, lm, 36);
    base.scale.set(Math.min(w, d) * 0.5, 1, Math.min(w, d) * 0.5);
  };
  B.desk = (g, o) => {
    const { w, d, h } = o, m1 = mat(o.c1, 0.5), m2 = mat(o.c2, 0.6);
    box(g, w, 0.035, d, 0, h - 0.035, 0, m1, 0.006);
    box(g, 0.03, h - 0.035, d - 0.06, -w / 2 + 0.03, 0, 0, m2);
    const bw = Math.min(0.42, w * 0.34);
    box(g, bw, h - 0.035 - 0.1, d - 0.06, w / 2 - bw / 2 - 0.015, 0.1, 0, m2);
    for (let i = 0; i < 3; i++) {
      const fh = (h - 0.135) / 3;
      box(g, bw - 0.012, fh - 0.01, 0.016, w / 2 - bw / 2 - 0.015, 0.1 + i * fh + 0.005, d / 2 - 0.03, m1);
      box(g, 0.1, 0.01, 0.018, w / 2 - bw / 2 - 0.015, 0.1 + (i + 0.72) * fh, d / 2 - 0.016, chrome());
    }
  };

  // rangement générique : corps + façades (portes ou tiroirs) + poignées
  B.cabinet = (g, o, p) => {
    p = p || {};
    const { w, d, h } = o, leg = p.legs || 0, plinth = p.plinth || 0, top = p.top || 0, over = p.over || 0;
    const y0 = leg + plinth, bh = Math.max(0.05, h - y0 - top);
    const body = mat(o.c1, 0.7), front = mat(U.shade(o.c1, -0.035), 0.62), hm = chrome();
    if (plinth) box(g, w - 0.02, plinth, d - 0.09, 0, 0, -0.025, mat('#2b2d30', 0.8));
    if (leg) legs(g, w, d, leg, p.chromeLegs ? chrome() : mat(o.c2, 0.5), 0.05, 0.02);
    box(g, w, bh, d - 0.018, 0, y0, -0.009, body);
    if (top) box(g, w + over * 2, top, d + over, 0, h - top, over / 2, mat(o.c2, 0.35), 0.004);
    const cols = p.cols || Math.max(1, Math.round(w / (p.colW || 0.55))), rows = p.rows || 1, gap = 0.006;
    const fw = (w - gap) / cols, fh = (bh - gap) / rows;
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++) {
        const fx = -w / 2 + gap / 2 + (c + 0.5) * fw, fy = y0 + gap / 2 + r * fh;
        box(g, fw - gap, fh - gap, 0.018, fx, fy, d / 2 - 0.009, front);
        if (p.handle === false) continue;
        if (rows > 1) box(g, Math.min(0.16, fw * 0.4), 0.012, 0.022, fx, fy + fh - gap - Math.min(0.06, fh * 0.3), d / 2 + 0.008, hm);
        else {
          const hl = Math.min(0.16, fh * 0.3);
          const hx = fx + (cols === 1 ? 1 : c % 2 === 0 ? 1 : -1) * (fw / 2 - 0.04);
          const hy = p.handleAt === 'mid' ? fy + fh / 2 - hl / 2 : p.handleAt === 'bottom' ? fy + 0.05 : fy + fh - gap - 0.05 - hl;
          if (p.knob) {
            const k = cyl(g, 0.014, 0.014, 0.024, 0, 0, 0, hm, 14);
            k.rotation.x = Math.PI / 2;
            k.position.set(hx, p.handleAt === 'bottom' ? fy + 0.065 : fy + fh - gap - 0.065, d / 2 + 0.012);
          } else box(g, 0.012, hl, 0.022, hx, hy, d / 2 + 0.008, hm);
        }
      }
  };

  const BOOKS = ['#8c3b2e', '#2f4858', '#c9a063', '#e8e2d6', '#5c7a5f', '#33363b', '#b85c38', '#d8a7a0', '#486d8a', '#f3e3a8'];
  B.shelves = (g, o, p) => {
    const { w, d, h } = o, t = 0.02, m = mat(o.c1, 0.7);
    box(g, t, h, d, -w / 2 + t / 2, 0, 0, m);
    box(g, t, h, d, w / 2 - t / 2, 0, 0, m);
    box(g, w - 2 * t, h, 0.006, 0, 0, -d / 2 + 0.003, mat(U.shade(o.c1, -0.1), 0.8));
    const n = Math.max(1, Math.round(h / 0.36)), step = (h - t) / n, cols = Math.max(1, Math.round(w / 0.8)), cw = (w - t) / cols;
    for (let c = 1; c < cols; c++) box(g, t, h, d - 0.006, -w / 2 + t / 2 + c * cw, 0, 0.003, m);
    for (let i = 0; i <= n; i++) box(g, w - 2 * t, t, d - 0.006, 0, i * step, 0.003, m);
    if (!p || !p.books) return;
    const rnd = seeded(Math.round(w * 100) * 31 + Math.round(h * 100));
    for (let i = 0; i < n; i++)
      for (let c = 0; c < cols; c++) {
        const x0 = -w / 2 + t + c * cw, maxH = step - t - 0.025;
        if (maxH < 0.1 || rnd() < 0.12) continue;
        let x = x0 + 0.015;
        const end = x0 + (cw - t) * (0.4 + rnd() * 0.55);
        let guard = 0;
        while (x < end && guard++ < 40) {
          const bw = 0.022 + rnd() * 0.03, bh = Math.min(maxH, 0.18 + rnd() * 0.09), bd = Math.max(0.05, Math.min(d - 0.05, 0.13 + rnd() * 0.06));
          box(g, bw, bh, bd, x + bw / 2, i * step + t, -d / 2 + 0.012 + bd / 2, mat(BOOKS[(rnd() * BOOKS.length) | 0], 0.9));
          x += bw + 0.002;
        }
      }
  };

  B.bed = (g, o, pillows) => {
    const { w, d, h } = o, fr = mat(o.c2, 0.6), white = mat(WHITE, 0.95), hb = 0.07;
    box(g, w, h, hb, 0, 0, -d / 2 + hb / 2, fr, 0.02);
    box(g, w, 0.2, d - hb, 0, 0.1, hb / 2, fr, 0.012);
    legs(g, w, d, 0.1, fr, 0.06, 0.03);
    const mw = w - 0.06, md = d - hb - 0.04, zm0 = -d / 2 + hb + 0.02;
    box(g, mw, 0.2, md, 0, 0.3, zm0 + md / 2, white, 0.05);
    box(g, mw + 0.03, 0.09, md * 0.68, 0, 0.44, zm0 + md * 0.32 + (md * 0.68) / 2, mat(o.c1, 0.98), 0.04);
    const n = pillows || (w > 1.2 ? 2 : 1), pw = mw / n;
    for (let i = 0; i < n; i++) box(g, pw - 0.1, 0.11, 0.36, -mw / 2 + (i + 0.5) * pw, 0.5, zm0 + 0.04 + 0.18, white, 0.05);
  };

  B.chair = (g, o) => {
    const { w, d, h } = o, sh = Math.min(0.46, h * 0.52), m1 = mat(o.c1, 0.8), m2 = mat(o.c2, 0.5), lg = 0.034;
    box(g, w, 0.045, d * 0.92, 0, sh - 0.045, d * 0.04, m1, 0.014);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, lg, sh - 0.045, lg, sx * (w / 2 - lg / 2 - 0.01), 0, sz * (d / 2 - lg / 2 - 0.01), m2);
    for (const sx of [-1, 1]) box(g, lg, h - sh, lg, sx * (w / 2 - lg / 2 - 0.01), sh, -d / 2 + lg / 2 + 0.01, m2);
    box(g, w - 0.03, (h - sh) * 0.5, 0.025, 0, sh + (h - sh) * 0.45, -d / 2 + 0.024, m1, 0.01);
  };
  B.officeChair = (g, o) => {
    const { w, d, h } = o, m1 = mat(o.c1, 0.9), m2 = mat(o.c2, 0.4, 0.3), sh = Math.min(0.48, h * 0.5);
    for (let i = 0; i < 5; i++) {
      const b = box(g, Math.min(w, d) * 0.48, 0.03, 0.045, 0, 0.04, 0, m2);
      b.geometry.translate(Math.min(w, d) * 0.24, 0, 0);
      b.rotation.y = (i * Math.PI * 2) / 5;
    }
    cyl(g, 0.025, 0.025, sh - 0.1, 0, 0.06, 0, m2, 14);
    box(g, w * 0.82, 0.08, d * 0.78, 0, sh - 0.08, d * 0.04, m1, 0.035);
    box(g, 0.05, (h - sh) * 0.5, 0.03, 0, sh - 0.04, -d / 2 + 0.1, m2);
    box(g, w * 0.74, (h - sh) * 0.72, 0.06, 0, sh + (h - sh) * 0.26, -d / 2 + 0.12, m1, 0.028);
  };
  B.stool = (g, o) => {
    const { w, d, h } = o, m2 = mat(o.c2, 0.4, 0.4);
    const seat = cyl(g, 0.5, 0.46, 0.05, 0, h - 0.05, 0, mat(o.c1, 0.7), 32);
    seat.scale.set(w * 0.86, 1, d * 0.86);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.014, 0.014, h - 0.05, sx * w * 0.3, 0, sz * d * 0.3, m2, 10);
    const ring = new T.Mesh(new T.TorusGeometry(Math.min(w, d) * 0.42, 0.01, 8, 28), m2);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = h * 0.32;
    g.add(ring);
  };

  B.kbase = (g, o, rows) => B.cabinet(g, o, { plinth: 0.1, top: 0.04, colW: 0.6, rows: rows || 1, handleAt: 'top' });
  B.ksink = (g, o) => {
    B.kbase(g, o);
    const { w, d, h } = o, st = mat('#b9bec3', 0.3, 0.85);
    const bw = Math.min(0.56, w - 0.16), bd = Math.min(0.4, d - 0.18);
    box(g, bw + 0.04, 0.006, bd + 0.04, 0, h, 0.02, st);
    box(g, bw, 0.004, bd, 0, h + 0.005, 0.02, mat('#6f757b', 0.4, 0.7));
    cyl(g, 0.014, 0.018, 0.24, 0, h, -d / 2 + 0.07, chrome(), 12);
    box(g, 0.022, 0.018, 0.17, 0, h + 0.225, -d / 2 + 0.07 + 0.075, chrome(), 0.008);
  };
  B.khob = (g, o) => {
    B.cabinet(g, o, { plinth: 0.1, top: 0.04, cols: 1, handle: false });
    const { w, d, h } = o, blk = mat('#17181a', 0.15, 0.2);
    box(g, Math.min(0.58, w - 0.03), 0.008, Math.min(0.5, d - 0.08), 0, h, 0, blk);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const r = new T.Mesh(new T.RingGeometry(0.06, 0.075, 28), mat('#5a5d61', 0.4));
      r.rotation.x = -Math.PI / 2;
      r.position.set(sx * Math.min(0.14, w * 0.22), h + 0.009, sz * 0.11);
      g.add(r);
    }
    box(g, w - 0.03, 0.46, 0.012, 0, 0.3, d / 2 + 0.004, blk);
    box(g, w - 0.14, 0.016, 0.03, 0, 0.72, d / 2 + 0.024, chrome());
  };
  B.fridge = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.35, 0.55), split = h * 0.34;
    box(g, w, h - 0.03, d - 0.05, 0, 0.03, -0.025, m);
    box(g, w - 0.008, split - 0.045, 0.045, 0, 0.038, d / 2 - 0.0225, m, 0.008);
    box(g, w - 0.008, h - split - 0.008, 0.045, 0, split, d / 2 - 0.0225, m, 0.008);
    box(g, 0.018, Math.min(0.5, h * 0.3), 0.03, -w / 2 + 0.05, split + 0.08, d / 2 + 0.012, chrome());
    box(g, 0.018, Math.min(0.3, split * 0.5), 0.03, -w / 2 + 0.05, split - 0.1 - Math.min(0.3, split * 0.5), d / 2 + 0.012, chrome());
  };

  B.bathtub = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.2), t = 0.06;
    box(g, w, 0.1, d, 0, 0, 0, m);
    box(g, w, h - 0.1, t, 0, 0.1, -d / 2 + t / 2, m, 0.02);
    box(g, w, h - 0.1, t, 0, 0.1, d / 2 - t / 2, m, 0.02);
    box(g, t, h - 0.1, d - t, -w / 2 + t / 2, 0.1, 0, m, 0.02);
    box(g, t, h - 0.1, d - t, w / 2 - t / 2, 0.1, 0, m, 0.02);
    cyl(g, 0.014, 0.016, 0.16, -w / 2 + 0.09, h, 0, chrome(), 12);
    box(g, 0.14, 0.018, 0.022, -w / 2 + 0.15, h + 0.14, 0, chrome(), 0.008);
  };
  B.shower = (g, o) => {
    const { w, d, h } = o, gl = glass();
    box(g, w, 0.06, d, 0, 0, 0, mat(o.c1, 0.3), 0.01);
    const a = box(g, 0.012, h - 0.06, d, w / 2 - 0.006, 0.06, 0, gl);
    const b = box(g, w * 0.55, h - 0.06, 0.012, w / 2 - w * 0.275, 0.06, d / 2 - 0.006, gl);
    a.userData.noShadow = b.userData.noShadow = true;
    cyl(g, 0.012, 0.012, h - 0.1, -w / 2 + 0.11, 0.06, -d / 2 + 0.06, chrome(), 10);
    box(g, 0.03, 0.02, 0.3, -w / 2 + 0.11, h - 0.07, -d / 2 + 0.2, chrome());
    cyl(g, 0.1, 0.1, 0.015, -w / 2 + 0.11, h - 0.09, -d / 2 + 0.34, chrome(), 24);
    cyl(g, 0.04, 0.04, 0.004, 0, 0.06, 0, chrome(), 20);
  };
  B.vanity = (g, o) => {
    const { w, d, h } = o;
    B.cabinet(g, { w, d, h: h - 0.02, c1: o.c1, c2: o.c2 }, { legs: 0.18, colW: 0.45, handleAt: 'top' });
    box(g, w + 0.01, 0.02, d + 0.01, 0, h - 0.02, 0, mat(WHITE, 0.25));
    const bowl = cyl(g, 0.5, 0.42, 0.12, 0, h, 0.01, mat(WHITE, 0.15), 36);
    bowl.scale.set(Math.min(0.5, w * 0.6), 1, Math.min(0.36, d * 0.72));
    cyl(g, 0.012, 0.014, 0.22, 0, h, -d / 2 + 0.045, chrome(), 12);
    box(g, 0.02, 0.016, 0.11, 0, h + 0.2, -d / 2 + 0.09, chrome(), 0.006);
  };
  B.toilet = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.15);
    box(g, w, h - 0.4, 0.18, 0, 0.4, -d / 2 + 0.09, m, 0.02);
    const bowl = cyl(g, 0.5, 0.36, 0.4, 0, 0, d * 0.09, m, 36);
    bowl.scale.set(w * 0.96, 1, d * 0.74);
    const lid = cyl(g, 0.5, 0.5, 0.03, 0, 0.4, d * 0.09, m, 36);
    lid.scale.set(w * 0.98, 1, d * 0.76);
    cyl(g, 0.02, 0.02, 0.012, 0, h, -d / 2 + 0.09, chrome(), 16);
  };
  B.washer = (g, o) => {
    const { w, d, h } = o;
    box(g, w, h, d - 0.02, 0, 0, -0.01, mat(o.c1, 0.35), 0.012);
    const door = cyl(g, Math.min(w, h) * 0.3, Math.min(w, h) * 0.3, 0.03, 0, 0, 0, mat('#2a2d31', 0.2, 0.3), 36);
    door.rotation.x = Math.PI / 2;
    door.position.set(0, h * 0.46, d / 2 - 0.01);
    box(g, w - 0.04, 0.09, 0.012, 0, h - 0.12, d / 2 - 0.012, mat('#dfe2e4', 0.4));
  };

  B.rug = (g, o) => {
    box(g, o.w, o.h, o.d, 0, 0, 0, mat(o.c2, 1));
    box(g, o.w - 0.16, 0.002, o.d - 0.16, 0, o.h, 0, mat(o.c1, 1));
  };
  B.rugRound = (g, o) => {
    const a = cyl(g, 0.5, 0.5, o.h, 0, 0, 0, mat(o.c2, 1), 56);
    a.scale.set(o.w, 1, o.d);
    const b = cyl(g, 0.5, 0.5, 0.002, 0, o.h, 0, mat(o.c1, 1), 56);
    b.scale.set(o.w - 0.16, 1, o.d - 0.16);
  };
  B.plant = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, ph = Math.min(0.4, h * 0.3);
    cyl(g, r * 0.6, r * 0.45, ph, 0, 0, 0, mat(o.c2, 0.8), 24);
    cyl(g, r * 0.56, r * 0.56, 0.01, 0, ph - 0.012, 0, mat('#3b2a1e', 1), 24);
    const lm = mat(o.c1, 0.9, 0, { flatShading: true }), lm2 = mat(U.shade(o.c1, -0.18), 0.9, 0, { flatShading: true });
    cyl(g, 0.012, 0.016, h * 0.5, 0, ph, 0, mat('#6b4a2e', 0.9), 8);
    const rnd = seeded(7);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, rr = r * (0.3 + rnd() * 0.5), y = ph + (h - ph) * (0.3 + rnd() * 0.6);
      const b = ball(g, r * (0.45 + rnd() * 0.3), Math.cos(a) * rr, y, Math.sin(a) * rr, i % 2 ? lm : lm2);
      b.scale.y = 1.25;
    }
    ball(g, r * 0.6, 0, h - r * 0.6, 0, lm);
  };
  const BULB = { emissive: '#ffd9a0', emissiveIntensity: 0.9 };
  B.floorlamp = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, m2 = mat(o.c2, 0.4, 0.5);
    cyl(g, r * 0.6, r * 0.65, 0.025, 0, 0, 0, m2, 28);
    cyl(g, 0.012, 0.012, h - 0.3, 0, 0.025, 0, m2, 10);
    cyl(g, r * 0.75, r, 0.3, 0, h - 0.3, 0, mat(o.c1, 0.9, 0, Object.assign({ side: T.DoubleSide }, BULB, { emissiveIntensity: 0.35 })), 32).geometry = new T.CylinderGeometry(r * 0.75, r, 0.3, 32, 1, true);
    ball(g, 0.04, 0, h - 0.17, 0, mat('#fff3d6', 0.5, 0, BULB));
  };
  B.tablelamp = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, sh = h * 0.45;
    cyl(g, r * 0.35, r * 0.5, h - sh, 0, 0, 0, mat(o.c2, 0.5), 20);
    cyl(g, r * 0.7, r, sh, 0, h - sh, 0, mat(o.c1, 0.9, 0, Object.assign({ side: T.DoubleSide }, BULB, { emissiveIntensity: 0.35 })), 28).geometry = new T.CylinderGeometry(r * 0.7, r, sh, 28, 1, true);
  };
  B.pendant = (g, o) => {
    const { w, d, h } = o, r = Math.min(w, d) / 2, sh = Math.min(0.28, h * 0.5);
    cyl(g, 0.004, 0.004, h - sh, 0, sh, 0, mat('#222', 0.6), 6);
    cyl(g, r * 0.25, r, sh, 0, 0, 0, mat(o.c1, 0.6, 0.2, { side: T.DoubleSide }), 32).geometry = new T.CylinderGeometry(r * 0.25, r, sh, 32, 1, true);
    ball(g, 0.045, 0, sh * 0.45, 0, mat('#fff3d6', 0.5, 0, BULB));
  };

  B.tv = (g, o) => {
    const { w, d, h } = o;
    box(g, w, h - 0.07, Math.min(d, 0.04), 0, 0.07, 0, mat(o.c1, 0.3, 0.2), 0.006);
    box(g, w - 0.03, h - 0.1, 0.004, 0, 0.085, Math.min(d, 0.04) / 2, mat('#0c0d10', 0.08, 0.3));
    box(g, 0.06, 0.07, 0.03, 0, 0, 0, mat(DARK, 0.4));
    box(g, w * 0.32, 0.012, Math.max(d, 0.16), 0, 0, 0, mat(DARK, 0.4));
  };
  B.shelfWall = (g, o) => {
    box(g, o.w, o.h, o.d, 0, 0, 0, mat(o.c1, 0.6));
  };
  B.panel = (g, o) => {
    box(g, o.w, o.h, o.d, 0, 0, 0, mat(o.c1, 0.75));
  };
  B.painting = (g, o) => {
    const { w, d, h } = o, fr = 0.025;
    box(g, w, h, d, 0, 0, 0, mat(o.c2, 0.6));
    box(g, w - fr * 2, h - fr * 2, 0.004, 0, fr, d / 2, mat('#f4f2ec', 0.9));
    const mw = Math.min(0.06, w * 0.1);
    box(g, w - fr * 2 - mw * 2, h - fr * 2 - mw * 2, 0.004, 0, fr + mw, d / 2 + 0.002, mat(o.c1, 0.9));
    box(g, (w - fr * 2 - mw * 2) * 0.45, (h - fr * 2 - mw * 2) * 0.5, 0.004, -(w - fr * 2 - mw * 2) * 0.12, fr + mw + (h - fr * 2 - mw * 2) * 0.12, d / 2 + 0.004, mat(U.shade(o.c1, 0.45), 0.9));
  };
  B.mirror = (g, o) => {
    const { w, d, h } = o;
    box(g, w, h, d, 0, 0, 0, mat(o.c2, 0.5));
    box(g, w - 0.04, h - 0.04, 0.004, 0, 0.02, d / 2, mat('#e6eef2', 0.03, 1));
  };
  B.curtain = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 1), n = Math.max(3, Math.round(w / 0.075));
    for (let i = 0; i < n; i++) cyl(g, d * 0.42, d * 0.42, h - 0.04, -w / 2 + ((i + 0.5) * w) / n, 0, (i % 2 ? 1 : -1) * d * 0.08, m, 10);
    const rod = cyl(g, 0.012, 0.012, w + 0.12, 0, 0, 0, mat(o.c2, 0.4, 0.5), 10);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, h - 0.02, 0);
  };
  B.radiator = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.4), n = Math.max(2, Math.round(w / 0.075));
    for (let i = 0; i < n; i++) box(g, w / n - 0.014, h, d * 0.7, -w / 2 + ((i + 0.5) * w) / n, 0, d * 0.1, m, 0.012);
    box(g, w, 0.03, d * 0.4, 0, h * 0.1, -d * 0.2, m);
    box(g, w, 0.03, d * 0.4, 0, h * 0.85, -d * 0.2, m);
  };

  B.stairs = (g, o, open) => {
    const { w, d, h } = o, n = Math.max(2, Math.round(h / 0.18)), rise = h / n, run = d / n;
    const m1 = mat(o.c1, 0.6), m2 = mat(o.c2, 0.6);
    for (let i = 0; i < n; i++) {
      const z = d / 2 - (i + 0.5) * run;
      const tt = open ? 0.045 : 0.04;
      box(g, w, tt, run + 0.025, 0, (i + 1) * rise - tt, z, m1);
      if (!open) box(g, w - 0.08, rise - 0.039, 0.018, 0, i * rise, z + run / 2 - 0.009, m2);
    }
    const len = Math.hypot(d, h), ang = Math.atan2(h, d);
    for (const s of [-1, 1]) {
      const b = new T.Mesh(new T.BoxGeometry(open ? 0.05 : 0.04, open ? 0.28 : 0.24, len), m2);
      b.position.set(s * (w / 2 - 0.02), h / 2 - 0.1, 0);
      b.rotation.x = ang;
      g.add(b);
    }
  };
  B.railing = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.4, 0.6), n = Math.max(1, Math.round(w / 1.1));
    for (let i = 0; i <= n; i++) box(g, 0.035, h, 0.035, -w / 2 + 0.0175 + (i * (w - 0.035)) / n, 0, 0, m);
    box(g, w, 0.04, Math.max(d, 0.05), 0, h - 0.04, 0, m, 0.01);
    const gl = box(g, w - 0.06, h - 0.2, 0.01, 0, 0.1, 0, glass());
    gl.userData.noShadow = true;
  };
  B.none = () => {};

  // ---------------------------------------------------------------- meubles « Meubles Alex » (d'après photos)
  // Comme le reste du catalogue, tout est recalculé à partir de w / d / h : les panneaux, poignées et pieds
  // gardent une épaisseur réaliste, ce sont les vides et les façades qui s'étirent avec les dimensions.
  function rod(g, a, b, rA, rB, m, seg) {
    const va = new T.Vector3(a[0], a[1], a[2]), vb = new T.Vector3(b[0], b[1], b[2]), len = Math.max(va.distanceTo(vb), 0.002);
    const mesh = new T.Mesh(new T.CylinderGeometry(Math.max(rB, 0.001), Math.max(rA, 0.001), len, seg || 18), m);
    mesh.position.copy(va).add(vb).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vb.sub(va).normalize());
    g.add(mesh);
    return mesh;
  }

  // meuble à cases : cadre épais, séparations fines, rangée haute + rangée de cases (ouverte, porte, panier)
  B.cubby = (g, o, p) => {
    const { w, d, h } = o, m = mat(o.c1, 0.65), fm = mat(o.c2, 0.5);
    const to = Math.min(0.038, w * 0.12, h * 0.16), ti = Math.min(0.016, to), iw = w - 2 * to, ih = h - 2 * to;
    box(g, w, to, d, 0, 0, 0, m);
    box(g, w, to, d, 0, h - to, 0, m);
    for (const s of [-1, 1]) box(g, to, ih, d, s * (w / 2 - to / 2), to, 0, m);
    const fronts = p.fronts, n = fronts.length, hb = p.top ? (ih - ti) * 0.66 : ih, cw = (iw - (n - 1) * ti) / n;
    if (p.top) {
      box(g, iw, ti, d - 0.004, 0, to + hb, 0, m);
      for (let i = 1; i < p.top; i++) box(g, ti, ih - hb - ti, d - 0.004, -iw / 2 + (i * iw) / p.top, to + hb + ti, 0, m);
    }
    for (let i = 1; i < n; i++) box(g, ti, hb, d - 0.004, -iw / 2 + i * (cw + ti) - ti / 2, to, 0, m);
    for (let i = 0; i < n; i++) {
      const cx = -iw / 2 + i * (cw + ti) + cw / 2, kind = fronts[i];
      if (kind === 'door') {
        box(g, cw - 0.004, hb - 0.004, 0.016, cx, to + 0.002, d / 2 - 0.011, fm);
        // bouton côté jonction quand deux portes se suivent
        const side = fronts[i - 1] === 'door' && fronts[i + 1] !== 'door' ? -1 : 1;
        ball(g, 0.011, cx + side * (cw / 2 - Math.min(0.03, cw * 0.2)), to + hb / 2, d / 2 + 0.004, chrome());
      } else if (kind === 'basket') {
        const bw = cw - 0.012, bh = hb - 0.02, bd = d - 0.03, k = Math.max(3, Math.round(bh / 0.055));
        const b1 = mat(U.shade(o.c2, -0.03), 1), b2 = mat(U.shade(o.c2, -0.1), 1);
        for (let j = 0; j < k; j++) box(g, bw - (j % 2) * 0.005, bh / k, bd - (j % 2) * 0.005, cx, to + (j * bh) / k, 0, j % 2 ? b2 : b1);
        box(g, Math.min(0.08, bw * 0.3), 0.022, 0.004, cx, to + bh - 0.06, bd / 2 + 0.001, mat('#3a3a3a', 0.9));
      }
    }
  };

  // caisson ouvert : 4 panneaux + une tablette basse (petite niche en bas, grande en haut)
  B.nicheBox = (g, o) => {
    const { w, d, h } = o, t = Math.min(0.022, w * 0.15, h * 0.1), m = mat(o.c1, 0.7);
    box(g, w, t, d, 0, 0, 0, m);
    box(g, w, t, d, 0, h - t, 0, m);
    for (const s of [-1, 1]) box(g, t, h - 2 * t, d, s * (w / 2 - t / 2), t, 0, m);
    box(g, w - 2 * t, t, d - 0.006, 0, t + (h - 3 * t) * 0.3, 0, m);
  };

  // meuble tiroir + 2 portes : côtés jusqu'au sol, plateau en retrait bordé d'un rebord, poignées en barre
  B.trayCab = (g, o) => {
    const { w, d, h } = o, body = mat(o.c2, 0.6), front = mat(o.c1, 0.55), hm = mat(U.shade(o.c2, 0.05), 0.4);
    const t = Math.min(0.018, w * 0.1), ft = Math.min(0.018, d * 0.2), rim = Math.min(0.05, h * 0.1), base = Math.min(0.07, h * 0.12);
    const bd = d - ft, zb = -ft / 2, topY = h - rim - t, gap = 0.004;
    for (const s of [-1, 1]) box(g, t, h, bd, s * (w / 2 - t / 2), 0, zb, body);
    box(g, w - 2 * t, h - base, 0.008, 0, base, -d / 2 + 0.004, body);
    box(g, w - 2 * t, t, bd - 0.008, 0, topY, zb + 0.004, body);
    box(g, w - 2 * t, t, bd - 0.008, 0, base, zb + 0.004, body);
    const fy0 = Math.min(0.02, base), fh = topY + t - fy0, dh = U.clamp(fh * 0.22, Math.min(0.08, fh * 0.4), 0.22), zf = d / 2 - ft / 2;
    box(g, w - gap, dh - gap, ft, 0, fy0 + fh - dh + gap, zf, front);
    box(g, Math.min(0.6, w * 0.42), 0.024, 0.022, 0, fy0 + fh - dh / 2 - 0.012, d / 2 + 0.014, hm, 0.009);
    const dw = w / 2, ph = fh - dh;
    for (const s of [-1, 1]) {
      box(g, dw - gap, ph - gap, ft, (s * dw) / 2, fy0, zf, front);
      box(g, dw * 0.8, 0.024, 0.022, (s * dw) / 2, fy0 + ph - Math.min(0.09, ph * 0.14) - 0.012, d / 2 + 0.014, hm, 0.009);
    }
  };

  // bureau : plateau fin sur un cadre métal, 4 pieds tubulaires inclinés vers l'extérieur (réglables, patins noirs)
  B.deskA = (g, o) => {
    const { w, d, h } = o, top = mat(o.c1, 0.45), mm = mat(o.c2, 0.4, 0.55), blk = mat('#1d1e20', 0.7);
    const th = Math.min(0.025, h * 0.2), bs = Math.min(0.05, h * 0.12), yb = h - th - bs;
    box(g, w, th, d, 0, h - th, 0, top, 0.004);
    const xb = w / 2 - Math.min(0.16, w * 0.18), lb = d * 0.64, zt = lb / 2 - Math.min(0.035, lb * 0.2), zf = d / 2 - Math.min(0.05, d * 0.12);
    for (const q of [-1, 1]) box(g, 2 * xb, bs * 0.8, Math.min(0.04, d * 0.1), 0, yb + bs * 0.2, q * lb * 0.3, mm);
    for (const s of [-1, 1]) {
      box(g, bs, bs, lb, s * xb, yb, 0, mm);
      for (const q of [-1, 1]) {
        const F = [s * xb, 0.012, q * zf], K = [s * xb, 0.012 + (yb - 0.012) * 0.2, q * (zf + (zt - zf) * 0.2)];
        rod(g, F, K, 0.017, 0.017, mm, 14);
        rod(g, K, [s * xb, yb + bs / 2, q * zt], 0.023, 0.03, mm, 18);
        cyl(g, 0.036, 0.04, 0.012, F[0], 0, F[2], blk, 20);
      }
    }
  };

  // meuble TV : caisse basse sur 4 pieds, une porte de chaque côté, niche centrale avec tablette
  B.tvUnit = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.3), m2 = mat(U.shade(o.c1, -0.07), 0.45), hm = mat(o.c2, 0.35, 0.6);
    const foot = Math.min(0.05, h * 0.18), t = Math.min(0.02, h * 0.1), top = Math.min(0.03, h * 0.12), ft = Math.min(0.018, d * 0.2);
    const bh = h - foot - top, bd = d - ft, zc = -ft / 2, fs = Math.min(0.07, w * 0.12, d * 0.3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, fs, foot, fs, sx * (w / 2 - fs), 0, sz * (d / 2 - fs), hm);
    box(g, w, top, d, 0, h - top, 0, m, 0.003);
    box(g, w, t, bd, 0, foot, zc, m);
    for (const s of [-1, 1]) box(g, t, bh - t, bd, s * (w / 2 - t / 2), foot + t, zc, m);
    box(g, w - 2 * t, bh - t, 0.006, 0, foot + t, -d / 2 + 0.003, m2);
    const mw = w * 0.29, dw = (w - mw) / 2;
    for (const s of [-1, 1]) {
      box(g, t, bh - t, bd - 0.006, s * (mw / 2 + t / 2), foot + t, zc + 0.003, m);
      const cx = s * (mw / 2 + dw / 2);
      box(g, dw - 0.004, bh - 0.004, ft, cx, foot + 0.002, d / 2 - ft / 2, m);
      box(g, Math.min(0.13, dw * 0.3), 0.012, 0.02, cx, foot + bh - Math.min(0.055, bh * 0.25), d / 2 + 0.008, hm);
    }
    box(g, mw, t, bd - 0.03, 0, foot + t + (bh - 2 * t) * 0.5, zc - 0.012, m);
  };

  // ---------------------------------------------------------------- cuisine « Meubles Alex » (d'après photos)
  const inox = (c) => mat(c, 0.32, 0.8);
  // piano de cuisson : caisse inox sur pieds, tiroir bas, grand four vitré, bandeau à manettes, 5 feux gaz dont un central
  B.piano = (g, o) => {
    const { w, d, h } = o, st = inox(o.c1), blk = mat(o.c2, 0.45, 0.2), iron = mat('#1a1b1d', 0.7, 0.3);
    const foot = Math.min(0.12, h * 0.14), top = Math.min(0.03, h * 0.05), band = Math.min(0.12, h * 0.14), dr = Math.min(0.13, h * 0.15);
    legs(g, w, d, foot, st, 0.05, 0.022);
    box(g, w, h - foot - top, d - 0.03, 0, foot, -0.015, st);
    box(g, w - 0.01, dr - 0.008, 0.02, 0, foot + 0.004, d / 2 - 0.02, st);
    const oy = foot + dr, oh = h - top - band - oy;
    box(g, w - 0.01, oh - 0.008, 0.024, 0, oy + 0.004, d / 2 - 0.02, st);
    box(g, w - 0.2, oh * 0.52, 0.006, 0, oy + oh * 0.14, d / 2 - 0.006, mat('#101113', 0.1, 0.4));
    box(g, w - 0.1, 0.022, 0.022, 0, oy + oh - 0.075, d / 2 + 0.03, st, 0.009);
    for (const sx of [-1, 1]) box(g, 0.018, 0.018, 0.04, sx * (w / 2 - 0.08), oy + oh - 0.073, d / 2 + 0.004, st);
    box(g, w, band, 0.02, 0, h - top - band, d / 2 - 0.02, st);
    const nk = Math.max(3, Math.round(w / 0.11));
    for (let i = 0; i < nk; i++) {
      const k = cyl(g, 0.019, 0.022, 0.03, 0, 0, 0, blk, 16);
      k.rotation.x = Math.PI / 2;
      k.position.set(-w / 2 + ((i + 0.5) * w) / nk, h - top - band / 2, d / 2 + 0.005);
    }
    box(g, w, top, d, 0, h - top, 0, st, 0.004);
    box(g, w, 0.05, 0.03, 0, h, -d / 2 + 0.015, st);
    const zc = 0.01, zs = d * 0.19, bars = 0.012, gy = h + 0.028;
    for (const [bx, bz, br] of [[-0.33, -1, 0.04], [-0.33, 1, 0.034], [0.33, -1, 0.034], [0.33, 1, 0.04], [0, 0, 0.06]]) {
      cyl(g, br * 1.25, br * 1.35, 0.012, bx * w, h, zc + bz * zs, iron, 20);
      cyl(g, br, br, 0.01, bx * w, h + 0.012, zc + bz * zs, mat('#0e0e0f', 0.5, 0.2), 20);
    }
    // grilles en fonte : trois cadres
    for (const sx of [-1, 0, 1]) {
      const gw = w / 3 - 0.03, gd = d - 0.14, cx = (sx * w) / 3;
      for (const sz of [-1, 1]) box(g, gw, bars, bars, cx, gy, zc + (sz * gd) / 2, iron);
      for (const s2 of [-1, 1]) box(g, bars, bars, gd, cx + (s2 * gw) / 2, gy, zc, iron);
      box(g, gw, bars, bars, cx, gy, zc, iron);
      box(g, bars, bars, gd, cx, gy, zc, iron);
      for (const s2 of [-1, 1]) for (const sz of [-1, 1]) box(g, bars, 0.03, bars, cx + (s2 * gw) / 2, h, zc + (sz * gd) / 2, iron);
    }
  };
  // hotte : caisson plat et conduit jusqu'au plafond (la hauteur du meuble = caisson + conduit)
  B.hotte = (g, o) => {
    const { w, d, h } = o, st = inox(o.c1), can = Math.min(0.1, h * 0.5), cd = Math.min(0.26, d * 0.6);
    box(g, w, can, d, 0, 0, 0, st, 0.004);
    box(g, w - 0.08, 0.004, d - 0.1, 0, -0.003, 0.01, mat('#84898e', 0.5, 0.6));
    for (let i = 0; i < 5; i++) box(g, 0.016, 0.012, 0.006, -0.05 + i * 0.025, can * 0.4, d / 2, mat('#e3e5e6', 0.3, 0.5));
    if (h - can > 0.05) box(g, Math.min(0.32, w * 0.36), h - can, cd, 0, can, -d / 2 + cd / 2, st);
  };
  // chaudière murale : capot blanc, cache-tuyaux en dessous, tableau de bord, départ de ventouse
  B.chaudiere = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.4), low = Math.min(0.15, h * 0.2);
    box(g, w, h - low, d, 0, low, 0, m, 0.02);
    box(g, w * 0.84, low, d * 0.8, 0, 0, -d * 0.1, m, 0.01);
    box(g, w * 0.3, h * 0.12, 0.01, 0, low + h * 0.16, d / 2, mat('#d5d8da', 0.4));
    box(g, w * 0.17, h * 0.035, 0.012, 0, low + h * 0.235, d / 2 + 0.002, mat('#33423f', 0.3));
    cyl(g, 0.05, 0.05, 0.1, w * 0.1, h, -d * 0.12, mat('#e2e2df', 0.5), 16);
  };
  // lave-vaisselle inox avec son dessus inox
  B.laveVaisselle = (g, o) => {
    const { w, d, h } = o, st = inox(o.c1), top = Math.min(0.035, h * 0.05), pl = Math.min(0.1, h * 0.12);
    box(g, w - 0.02, pl, d - 0.09, 0, 0, -0.025, mat('#2b2d30', 0.8));
    box(g, w, h - pl - top, d - 0.03, 0, pl, -0.015, st);
    box(g, w - 0.008, h - pl - top - 0.008, 0.024, 0, pl + 0.004, d / 2 - 0.018, st);
    box(g, w - 0.008, 0.01, 0.026, 0, h - top - 0.11, d / 2 - 0.017, mat('#6d7176', 0.4, 0.6));
    box(g, w * 0.5, 0.02, 0.02, 0, h - top - 0.17, d / 2 + 0.008, st, 0.008);
    box(g, w, top, d, 0, h - top, 0, st, 0.004);
  };
  // meubles bas sur pieds ronds, boutons ronds, plan de travail
  B.kpieds = (g, o, p) => B.cabinet(g, o, Object.assign({ legs: Math.min(0.14, o.h * 0.16), chromeLegs: true, top: 0.04, colW: 0.45, handleAt: 'top', knob: true }, p));
  B.kevier = (g, o) => {
    B.kpieds(g, o);
    const { w, d, h } = o, st = inox('#b9bec3'), dk = mat('#6f757b', 0.4, 0.7);
    const sw = Math.min(0.82, w - 0.08), sd = Math.min(0.44, d - 0.14);
    box(g, sw, 0.006, sd, 0, h, 0.03, st);
    box(g, sw * 0.26, 0.004, sd - 0.12, -sw * 0.08, h + 0.005, 0.05, dk);
    box(g, sw * 0.4, 0.004, sd - 0.06, sw * 0.27, h + 0.005, 0.03, dk);
    cyl(g, 0.014, 0.018, 0.2, sw * 0.06, h, -d / 2 + 0.07, chrome(), 12);
    box(g, 0.022, 0.018, 0.16, sw * 0.06, h + 0.185, -d / 2 + 0.14, chrome(), 0.008);
  };
  // meuble haut : cadre alu, verre dépoli, une tablette en verre
  B.khautVitre = (g, o) => {
    const { w, d, h } = o, al = mat(o.c1, 0.35, 0.7), body = mat('#e9e8e4', 0.7), t = 0.016, fr = Math.min(0.045, w * 0.12, h * 0.12);
    const frosted = mat('#dfe9eb', 0.55, 0, { transparent: true, opacity: 0.6, depthWrite: false });
    box(g, w, t, d - 0.02, 0, 0, -0.01, body);
    box(g, w, t, d - 0.02, 0, h - t, -0.01, body);
    for (const sx of [-1, 1]) box(g, t, h - 2 * t, d - 0.02, sx * (w / 2 - t / 2), t, -0.01, body);
    box(g, w - 2 * t, h - 2 * t, 0.006, 0, t, -d / 2 + 0.003, body);
    box(g, w - 2 * t, 0.006, d - 0.06, 0, h * 0.5, -0.02, glass());
    const cols = Math.max(1, Math.round(w / 1.0)), fw = w / cols, z = d / 2 - 0.01;
    for (let c = 0; c < cols; c++) {
      const cx = -w / 2 + (c + 0.5) * fw;
      box(g, fw - 0.004, fr, 0.02, cx, 0, z, al);
      box(g, fw - 0.004, fr, 0.02, cx, h - fr, z, al);
      for (const sx of [-1, 1]) box(g, fr, h - 2 * fr, 0.02, cx + sx * (fw / 2 - fr / 2 - 0.002), fr, z, al);
      box(g, fw - 2 * fr, h - 2 * fr, 0.005, cx, fr, z, frosted);
    }
  };
  B.microondes = (g, o) => {
    const { w, d, h } = o, face = mat(o.c2, 0.35, 0.5);
    box(g, w, h, d - 0.02, 0, 0, -0.01, mat(o.c1, 0.4), 0.008);
    box(g, w * 0.7, h * 0.74, 0.012, -w * 0.13, h * 0.2, d / 2 - 0.012, mat('#0c0d0e', 0.1, 0.3));
    box(g, w * 0.2, h * 0.9, 0.012, w * 0.38, h * 0.05, d / 2 - 0.012, face);
    box(g, w * 0.72, h * 0.13, 0.014, -w * 0.13, h * 0.04, d / 2 - 0.011, face);
  };
  B.poubelle = (g, o) => {
    const { w, d, h } = o, lid = Math.min(0.07, h * 0.12), blk = mat(o.c2, 0.6);
    box(g, w, h - lid, d, 0, 0, 0, inox(o.c1), 0.015);
    box(g, w + 0.006, lid, d + 0.006, 0, h - lid, 0, blk, 0.015);
    box(g, w * 0.3, 0.02, 0.05, 0, 0.012, d / 2 + 0.02, blk);
  };

  // ---------------------------------------------------------------- salle de bains, séjour, armoire « Meubles Alex » (d'après photos)
  // douche à l'italienne : receveur surélevé, paroi fixe à cadre noir (ouverture à gauche), colonne noire sur le mur de droite
  B.doucheItal = (g, o) => {
    const { w, d, h } = o, blk = mat(o.c2, 0.5, 0.3), tray = Math.min(0.12, h * 0.1), open = Math.min(0.75, w * 0.42);
    box(g, w - 0.04, tray - 0.04, d - 0.04, 0, 0, -0.02, mat('#3a3330', 0.9));
    box(g, w, 0.04, d, 0, tray - 0.04, 0, mat(o.c1, 0.3), 0.006);
    box(g, 0.1, 0.003, 0.1, -w * 0.08, tray, d * 0.1, mat('#c9cccf', 0.3, 0.7));
    const gw = w - open, gx = w / 2 - gw / 2, z = d / 2 - 0.02;
    const pane = box(g, gw, h - tray, 0.008, gx, tray, z, glass());
    pane.userData.noShadow = true;
    box(g, 0.035, h - tray, 0.035, w / 2 - gw, tray, z, blk);
    box(g, 0.02, h - tray, 0.03, w / 2 - 0.01, tray, z, blk);
    box(g, gw, 0.02, 0.02, gx, h - 0.02, z, blk);
    const arm = Math.min(0.4, w * 0.3);
    box(g, 0.05, h * 0.62, 0.2, w / 2 - 0.03, tray + h * 0.26, -d * 0.05, blk, 0.01);
    box(g, arm, 0.03, 0.2, w / 2 - arm / 2, tray + h * 0.88, -d * 0.05, blk, 0.01);
  };
  // meuble vasque suspendu : deux tiroirs bois, plan gris, vasque noire à poser, mitigeur noir derrière la vasque
  B.vasqueSusp = (g, o) => {
    const { w, d, h } = o, blk = mat(o.c2, 0.45, 0.2), top = 0.03, bh = Math.min(0.52, h * 0.6), y0 = h - top - bh;
    box(g, w, bh, d - 0.02, 0, y0, -0.01, mat(o.c1, 0.7));
    for (let i = 0; i < 2; i++) {
      box(g, w - 0.006, bh / 2 - 0.006, 0.018, 0, y0 + (i * bh) / 2 + 0.003, d / 2 - 0.009, mat(U.shade(o.c1, -0.04), 0.65));
      box(g, w - 0.04, 0.008, 0.02, 0, y0 + ((i + 1) * bh) / 2 - 0.014, d / 2 + 0.002, mat('#8b8f93', 0.4, 0.7));
    }
    box(g, w, top, d, 0, h - top, 0, mat('#c9cacb', 0.5), 0.004);
    // vasque centrée, avancée vers le bord du plan ; le mitigeur est derrière elle, contre le mur, sous le miroir (précision de l'utilisateur)
    const bw = Math.min(0.5, w * 0.7), bd = Math.min(0.34, d * 0.74), bz = d / 2 - bd / 2 - 0.01, tz = (-d / 2 + bz - bd / 2) / 2;
    box(g, bw, 0.12, bd, 0, h, bz, blk, 0.04);
    box(g, bw - 0.05, 0.004, bd - 0.05, 0, h + 0.118, bz, mat('#0b0b0c', 0.3, 0.3));
    cyl(g, 0.018, 0.018, 0.27, 0, h, tz, blk, 12);
    box(g, 0.022, 0.02, 0.15, 0, h + 0.22, tz + 0.07, blk, 0.008);
  };
  B.secheServiettes = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.35), n = Math.max(4, Math.round(h / 0.075));
    for (const sx of [-1, 1]) cyl(g, 0.015, 0.015, h, sx * (w / 2 - 0.015), 0, d * 0.15, m, 10);
    for (let i = 0; i < n; i++) if (i % 6 !== 5) box(g, w - 0.03, 0.022, 0.022, 0, 0.02 + (i * (h - 0.06)) / (n - 1), d * 0.15, m, 0.01);
  };
  // armoire : deux portes bois de part et d'autre, deux portes blanches à miroir au centre, deux tiroirs blancs dessous
  B.armoireMiroir = (g, o) => {
    const { w, d, h } = o, blk = mat('#17181a', 0.5), wh = mat(o.c2, 0.55), ft = 0.018, base = Math.min(0.05, h * 0.03), cap = 0.02;
    box(g, w, h - cap, d - ft, 0, 0, -ft / 2, mat(o.c1, 0.7));
    box(g, w + 0.02, cap, d + 0.01, 0, h - cap, 0, mat(o.c1, 0.7));
    const cw = w / 4, fh = h - cap - base, zf = d / 2 - ft / 2, dr = Math.min(0.36, fh * 0.2);
    for (const sx of [-1, 1]) {
      const x = sx * cw * 1.5, xc = sx * cw * 0.5;
      box(g, cw - 0.004, fh - 0.004, ft, x, base, zf, mat(U.shade(o.c1, -0.03), 0.65));
      box(g, 0.012, 0.16, 0.022, x - sx * (cw / 2 - 0.04), base + fh * 0.5, d / 2 + 0.01, blk);
      box(g, cw - 0.004, fh - dr - 0.004, ft, xc, base + dr, zf, wh);
      box(g, cw - 0.1, fh - dr - 0.14, 0.004, xc, base + dr + 0.07, d / 2 + 0.001, mat('#dfe7ea', 0.05, 0.9));
      box(g, 0.012, 0.16, 0.022, xc - sx * (cw / 2 - 0.03), base + fh * 0.5, d / 2 + 0.012, blk);
    }
    for (let i = 0; i < 2; i++) {
      box(g, 2 * cw - 0.004, dr / 2 - 0.004, ft, 0, base + (i * dr) / 2, zf, wh);
      box(g, 0.16, 0.012, 0.022, 0, base + ((i + 0.5) * dr) / 2 + 0.03, d / 2 + 0.01, blk);
    }
  };
  // Billy à portes : bas plein, haut vitré
  B.billyVitre = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.6), t = 0.02, ft = 0.018, bd = d - ft, zc = -ft / 2, base = Math.min(0.06, h * 0.04);
    for (const sx of [-1, 1]) box(g, t, h, bd, sx * (w / 2 - t / 2), 0, zc, m);
    box(g, w - 2 * t, h, 0.006, 0, 0, -d / 2 + 0.003, mat(U.shade(o.c1, -0.08), 0.8));
    box(g, w, t, bd, 0, h - t, zc, m);
    box(g, w - 2 * t, base, bd - 0.02, 0, 0, zc, m);
    const n = Math.max(2, Math.round(h / 0.34));
    for (let i = 1; i < n; i++) box(g, w - 2 * t, t, bd - 0.01, 0, base + (i * (h - base - t)) / n, zc, m);
    const split = base + (h - base) * 0.48, cw = w / 2, zf = d / 2 - ft / 2, fr = Math.min(0.05, cw * 0.18), uh = h - split - 0.004;
    for (const sx of [-1, 1]) {
      const x = (sx * cw) / 2;
      box(g, cw - 0.004, split - base - 0.004, ft, x, base, zf, m);
      box(g, cw - 0.004, fr, ft, x, split, zf, m);
      box(g, cw - 0.004, fr, ft, x, h - fr - 0.004, zf, m);
      for (const s2 of [-1, 1]) box(g, fr, uh - 2 * fr, ft, x + s2 * (cw / 2 - fr / 2 - 0.002), split + fr, zf, m);
      const pane = box(g, cw - 2 * fr, uh - 2 * fr, 0.004, x, split + fr, zf, glass());
      pane.userData.noShadow = true;
      box(g, 0.014, 0.014, 0.02, x - sx * (cw / 2 - 0.03), split + 0.1, d / 2 + 0.008, mat(U.shade(o.c1, 0.12), 0.5));
    }
  };
  // bureau : plateau noir à liseré, deux pieds en T, écrans alignés
  B.bureauGamer = (g, o) => {
    const { w, d, h } = o, blk = mat(o.c1, 0.6), top = 0.025;
    box(g, w, top, d, 0, h - top, 0, blk, 0.006);
    box(g, w - 0.01, 0.008, 0.012, 0, h - top + 0.006, d / 2 - 0.004, mat(o.c2, 0.5));
    for (const sx of [-1, 1]) {
      box(g, 0.07, h - top, 0.05, sx * (w / 2 - 0.12), 0, 0, blk);
      box(g, 0.08, 0.03, d - 0.06, sx * (w / 2 - 0.12), 0, 0, blk);
    }
    box(g, w - 0.3, 0.06, 0.03, 0, h - top - 0.1, -d * 0.2, blk);
    const n = Math.max(1, Math.min(3, Math.round(w / 0.56))), sw = Math.min(0.56, (w - 0.04) / n - 0.01), sh = sw * 0.6, zs = -d / 2 + 0.13;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (sw + 0.01);
      box(g, 0.04, 0.1, 0.03, x, h, zs - 0.01, blk);
      box(g, 0.2, 0.01, 0.16, x, h, zs - 0.01, blk);
      box(g, sw, sh, 0.02, x, h + 0.09, zs, mat('#111214', 0.3));
      box(g, sw - 0.02, sh - 0.02, 0.004, x, h + 0.1, zs + 0.011, mat('#3f77a8', 0.2, 0, { emissive: 0x1b3852 }));
    }
  };
  B.arbreChat = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 1), rope = mat(o.c2, 0.95);
    box(g, w * 0.58, h * 0.36, d * 0.8, w * 0.14, 0, 0, m, 0.03);
    for (const sx of [-1, 1]) cyl(g, 0.045, 0.045, h * 0.56, w * 0.14 + sx * w * 0.16, h * 0.36, -d * 0.12, rope, 12);
    box(g, w * 0.62, h * 0.09, d * 0.8, w * 0.14, h * 0.91, 0, m, 0.03);
    cyl(g, 0.04, 0.04, h * 0.5, -w * 0.12, 0, d * 0.15, rope, 12);
    cyl(g, w * 0.24, w * 0.17, h * 0.1, -w * 0.26, h * 0.46, d * 0.15, m, 20);
  };

  // caisson de bureau : roulettes, petit tiroir en haut, grand tiroir dessous, poignées ovales, serrure
  B.caissonRoulettes = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.5), hm = mat(o.c2, 0.45, 0.3), wheel = Math.min(0.05, h * 0.09), ft = 0.018, gap = 0.006;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const c = cyl(g, wheel / 2, wheel / 2, 0.025, 0, 0, 0, mat('#1c1d1f', 0.6), 14);
      c.rotation.z = Math.PI / 2;
      c.position.set(sx * (w / 2 - 0.05), wheel / 2, sz * (d / 2 - 0.06));
    }
    box(g, w, h - wheel, d - ft, 0, wheel, -ft / 2, m, 0.004);
    const fh = h - wheel - gap, top = fh * 0.27, zf = d / 2 - ft / 2;
    for (const [y, hh] of [[wheel + gap / 2, fh - top - gap], [wheel + gap / 2 + fh - top, top - gap]]) {
      box(g, w - gap, hh, ft, 0, y, zf, m, 0.004);
      box(g, Math.min(0.16, w * 0.4), 0.034, 0.014, 0, y + hh - Math.min(0.1, hh * 0.45), d / 2 + 0.004, hm, 0.016);
    }
    const k = cyl(g, 0.011, 0.011, 0.012, 0, 0, 0, mat('#b9bec3', 0.3, 0.8), 12);
    k.rotation.x = Math.PI / 2;
    k.position.set(w / 2 - 0.045, wheel + fh - top - 0.05, d / 2 + 0.004);
  };

  // rampant (sous-pente) : le dessous du toit, du haut du mur bas (dos, en -z) jusqu'au plafond plat (devant)
  B.rampant = (g, o) => {
    const { w, d, h } = o, a = [-w / 2, 0, -d / 2], b = [w / 2, 0, -d / 2], c = [w / 2, h, d / 2], e = [-w / 2, h, d / 2];
    const face = (pts, m, pick) => {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3));
      geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, m);
      mesh.userData.noShadow = true;
      if (!pick) mesh.raycast = () => {};
      g.add(mesh);
    };
    face([a, b, e, b, c, e], mat(o.c1, 0.95), true); // dessous : ce qu'on voit depuis la pièce
    face([a, e, b, b, e, c], mat(o.c1, 0.9, 0, { transparent: true, opacity: 0.5, depthWrite: false }), false); // dessus, translucide : la maquette reste lisible
  };

  // fenêtre de toit, couchée dans la pente : d = longueur à plat, h = dénivelé
  B.velux = (g, o) => {
    const { w, d, h } = o, L = Math.hypot(d, h), s = new T.Group(), wood = mat(o.c2, 0.6), fr = 0.055;
    s.rotation.x = -Math.atan2(h, d); // repère de s : z = le long de la pente (vers le haut), y = vers l'extérieur du toit
    s.position.set(0, h / 2, 0);
    box(s, w, 0.07, fr, 0, -0.08, -L / 2 + fr / 2, wood);
    box(s, w, 0.07, fr, 0, -0.08, L / 2 - fr / 2, wood);
    box(s, fr, 0.07, L - 2 * fr, -w / 2 + fr / 2, -0.08, 0, wood);
    box(s, fr, 0.07, L - 2 * fr, w / 2 - fr / 2, -0.08, 0, wood);
    box(s, w - 2 * fr, 0.012, L - 2 * fr, 0, -0.04, 0, mat(o.c1, 0.15, 0.1));
    box(s, 0.16, 0.02, 0.025, 0, -0.1, -L / 2 + fr / 2, mat('#9aa0a6', 0.4, 0.6));
    g.add(s);
  };

  // mur avancé sous la pente (dessus parallèle au toit), avec une niche à dessus incliné dans le flanc droit
  B.blocNiche = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.92), K = 0.756, hb = Math.max(0.2, h - d * K);
    // la niche s'enfonce de nd dans le bloc depuis son flanc droit ; par défaut jusqu'au fond (toute la largeur du bloc)
    const nd = U.clamp(o.opt && o.opt.nd != null ? o.opt.nd : w, 0.1, w), zN = -d / 2 + Math.min(0.1, d * 0.12), zS = d / 2 - Math.min(0.13, d * 0.15);
    const top = (z) => hb + (z + d / 2) * K, sill = Math.min(0.52, h * 0.3), under = 0.25;
    const V = (pts) => pts.map(([z, y]) => new T.Vector2(-z, y)); // profil vu de côté : x du profil = -z
    const part = (x0, len, hole) => {
      const s = new T.Shape(V([[-d / 2, 0], [-d / 2, hb], [d / 2, h], [d / 2, 0]]));
      if (hole) s.holes.push(new T.Path(V([[zN, sill], [zN, top(zN) - under], [zS, top(zS) - under], [zS, sill]])));
      const mesh = new T.Mesh(new T.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }), m);
      mesh.rotation.y = Math.PI / 2;
      mesh.position.x = x0;
      g.add(mesh);
    };
    if (w - nd > 0.01) part(-w / 2, w - nd, false);
    part(w / 2 - nd, nd, true);
    box(g, 0.004, top(zS) - under - sill, zS - zN, w / 2 - nd + 0.003, sill, (zN + zS) / 2, mat(U.shade(o.c1, -0.16), 0.95)); // fond de la niche, un peu plus sombre pour qu'elle se lise
  };

  // patère murale : planche en bois et crochets
  B.patere = (g, o) => {
    const { w, d, h } = o, n = Math.max(2, Math.round(w / 0.13)), hm = mat(o.c2, 0.4, 0.6);
    box(g, w, h, 0.018, 0, 0, -d / 2 + 0.009, mat(o.c1, 0.6), 0.004);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n, c = cyl(g, 0.007, 0.007, d - 0.018, 0, 0, 0, hm, 10);
      c.rotation.x = Math.PI / 2;
      c.position.set(x, h * 0.4, 0.009);
      box(g, 0.02, 0.02, 0.012, x, h * 0.4 - 0.004, d / 2 - 0.012, hm, 0.004);
    }
  };

  // lit coffre façon MALM : caisson plein jusqu'au sol, tête haute, pied bas, matelas posé dedans
  B.malmCoffre = (g, o) => {
    const { w, d, h } = o, wood = mat(o.c1, 0.55), t = 0.04, hb = 0.05, side = Math.min(0.38, h * 0.38), zc = (hb - t) / 2, len = d - hb - t;
    box(g, w, h, hb, 0, 0, -d / 2 + hb / 2, wood, 0.006);
    box(g, w, side, t, 0, 0, d / 2 - t / 2, wood, 0.006);
    for (const sx of [-1, 1]) box(g, t, side, len, sx * (w / 2 - t / 2), 0, zc, wood, 0.006);
    box(g, w - 2 * t, 0.02, len, 0, side - 0.13, zc, mat('#d9d4c8', 0.9));
    const mw = w - 2 * t - 0.08, ml = len - 0.02, top = side - 0.11 + 0.24;
    box(g, mw, 0.24, ml, 0, side - 0.11, zc, mat(o.c2, 0.95), 0.05);
    for (const sx of [-1, 1]) box(g, mw / 2 - 0.1, 0.11, 0.42, (sx * mw) / 4, top, -d / 2 + hb + 0.26, mat(o.c2, 0.98), 0.05);
  };

  // caisson en tôle : trois tiroirs à poignée encastrée, serrure, roulettes
  B.caissonMetal = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.45, 0.55), dark = mat(o.c2, 0.6, 0.3), wheel = Math.min(0.05, h * 0.08), ft = 0.016, gap = 0.008, n = 3;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const c = cyl(g, wheel / 2, wheel / 2, 0.024, 0, 0, 0, mat('#151516', 0.6), 14);
      c.rotation.z = Math.PI / 2;
      c.position.set(sx * (w / 2 - 0.05), wheel / 2, sz * (d / 2 - 0.06));
    }
    box(g, w, h - wheel, d - ft, 0, wheel, -ft / 2, m, 0.006);
    const top = 0.03, fh = (h - wheel - top - gap) / n, zf = d / 2 - ft / 2;
    for (let i = 0; i < n; i++) {
      const y = wheel + gap / 2 + i * fh, hw = Math.min(0.15, w * 0.42);
      box(g, w - 0.03, fh - gap, ft, 0, y, zf, m, 0.004);
      box(g, hw, 0.034, 0.006, 0, y + (fh - gap) * 0.52, d / 2 + 0.001, dark, 0.008); // creux de la poignée
      box(g, hw, 0.008, 0.012, 0, y + (fh - gap) * 0.52 + 0.026, d / 2 + 0.003, m, 0.003); // lèvre
    }
    const k = cyl(g, 0.01, 0.01, 0.012, 0, 0, 0, mat('#b9bec3', 0.3, 0.8), 12);
    k.rotation.x = Math.PI / 2;
    k.position.set(w / 2 - 0.045, wheel + n * fh - 0.035, d / 2 + 0.004);
  };

  // meuble haut d'angle à pan coupé : caisson blanc à cinq côtés, l'angle des murs à l'arrière gauche, porte sur la diagonale
  const anglePts = (w, d) => {
    const s = Math.min(0.35, w * 0.55, d * 0.55);
    return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, -d / 2 + s], [-w / 2 + s, d / 2], [-w / 2, d / 2]];
  };
  B.khautAngle = (g, o) => {
    const { w, d, h } = o, P = anglePts(w, d), C = P[2], D = P[3];
    const sh = new T.Shape(P.map(([x, z]) => new T.Vector2(x, -z)));
    const body = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }), mat(o.c2, 0.7));
    body.rotation.x = -Math.PI / 2;
    g.add(body);
    const len = Math.hypot(D[0] - C[0], D[1] - C[1]), nx = (D[1] - C[1]) / len, nz = (C[0] - D[0]) / len, door = new T.Group();
    door.position.set((C[0] + D[0]) / 2, 0, (C[1] + D[1]) / 2);
    door.rotation.y = Math.atan2(nx, nz);
    box(door, len - 0.03, h - 0.012, 0.018, 0, 0.006, 0.01, mat(o.c1, 0.55), 0.004);
    const knob = cyl(door, 0.014, 0.014, 0.022, len / 2 - 0.06, 0.07, 0.03, mat('#b9bdc2', 0.3, 0.8), 14);
    knob.rotation.x = Math.PI / 2;
    g.add(door);
  };

  // KALLAX (IKEA) : casier ouvert des deux côtés, cases d'environ 33,5 cm ; p = { cols, rows, base, cells }
  // contenu des cases, rangée du haut d'abord : '' vide, 'door' bloc porte, 'drawers' bloc 2 tiroirs, 'box' boîte, 'shelf' tablette
  B.kallax = (g, o, p) => {
    const { w, d, h } = o, m = mat(o.c1, 0.6), fm = mat(o.c2, 0.55), cols = p.cols, rows = p.rows;
    const bh = p.base ? Math.min(0.18, h * 0.35) : 0, hb = h - bh;
    const to = Math.min(0.04, w * 0.1, hb * 0.1), ti = Math.min(0.016, to);
    const cw = (w - 2 * to - (cols - 1) * ti) / cols, ch = (hb - 2 * to - (rows - 1) * ti) / rows;
    if (bh) {
      // structure inférieure en métal noir : quatre pieds et un cadre
      const bm = mat('#1b1c1e', 0.5, 0.4), r = 0.025, ins = 0.03;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, r, bh, r, sx * (w / 2 - ins), 0, sz * (d / 2 - ins), bm);
      for (const sz of [-1, 1]) box(g, w - 2 * ins, r, r, 0, bh - r, sz * (d / 2 - ins), bm);
      for (const sx of [-1, 1]) box(g, r, r, d - 2 * ins, sx * (w / 2 - ins), bh - r, 0, bm);
    }
    box(g, w, to, d, 0, bh, 0, m);
    box(g, w, to, d, 0, h - to, 0, m);
    for (const s of [-1, 1]) box(g, to, hb - 2 * to, d, s * (w / 2 - to / 2), bh + to, 0, m);
    for (let i = 1; i < rows; i++) box(g, w - 2 * to, ti, d - 0.002, 0, bh + to + i * (ch + ti) - ti, 0, m);
    for (let i = 1; i < cols; i++) box(g, ti, hb - 2 * to, d - 0.004, -w / 2 + to + i * (cw + ti) - ti / 2, bh + to, 0, m);
    const cells = o.cells || p.cells || [], zf = d / 2 - 0.012, knob = chrome();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const kind = cells[r * cols + c];
      if (!kind) continue;
      const cx = -w / 2 + to + c * (cw + ti) + cw / 2, y0 = bh + to + (rows - 1 - r) * (ch + ti);
      if (kind === 'shelf') {
        box(g, cw, ti * 0.8, d - 0.03, cx, y0 + ch / 2 - ti * 0.4, 0, m);
        continue;
      }
      if (kind === 'box') {
        box(g, cw - 0.012, ch - 0.015, d - 0.02, cx, y0, 0, mat('#6b6f75', 0.95), 0.01);
        box(g, cw * 0.3, 0.03, 0.004, cx, y0 + ch * 0.72, d / 2 - 0.009, mat('#3c3f44', 0.9));
        continue;
      }
      box(g, cw, ch, 0.006, cx, y0, -d / 2 + 0.02, m); // fond du bloc
      if (kind === 'door') {
        box(g, cw - 0.004, ch - 0.004, 0.016, cx, y0 + 0.002, zf, fm);
        ball(g, 0.011, cx + cw / 2 - Math.min(0.035, cw * 0.2), y0 + ch / 2, zf + 0.012, knob);
      } else {
        const dh = (ch - 0.008) / 2;
        for (let k = 0; k < 2; k++) {
          box(g, cw - 0.004, dh - 0.002, 0.016, cx, y0 + 0.003 + k * (dh + 0.002), zf, fm);
          ball(g, 0.011, cx, y0 + 0.003 + k * (dh + 0.002) + dh / 2, zf + 0.012, knob);
        }
      }
    }
  };

  // matelas seul : à plat (épaisseur = hauteur) ou debout sur la tranche (p.up : épaisseur = profondeur), avec sa bande de côté
  B.matelas = (g, o, p) => {
    const { w, d, h } = o, t = p && p.up ? d : h, r = Math.min(0.04, t * 0.3), band = mat(U.shade(o.c1, -0.07), 0.95);
    box(g, w, h, d, 0, 0, 0, mat(o.c1, 0.95), r);
    if (p && p.up) box(g, w + 0.003, h + 0.003, d * 0.45, 0, -0.0015, 0, band, r * 0.4);
    else box(g, w + 0.003, h * 0.45, d + 0.003, 0, h * 0.275, 0, band, r * 0.4);
  };

  // meuble d'entrée sur mesure : niche à gauche avec banc et tiroir, penderie au centre, colonne à tablettes à droite, niveaux à chaussures
  // en bas, casier en haut. Le coin avant droit est coupé par un biseau réglable (o.opt.bw : longueur prise sur la façade, o.opt.bd : retrait
  // au bout ; o.opt.left le met à gauche) : il traverse la colonne et, s'il est large, la penderie.
  const dressingLay = (w, d, q) => {
    const wr = Math.min(0.2, w * 0.25), wl = Math.min(0.3, (w - wr) * 0.36);
    let bw = U.clamp(q.bw != null ? q.bw : 0.5, 0, Math.max(0, w - wl - 0.03)), bd = U.clamp(q.bd != null ? q.bd : 0.3, 0, Math.max(0, d - 0.06));
    if (bw < 0.01 || bd < 0.005) bw = bd = 0;
    const xb = w / 2 - bw; // la façade est droite jusqu'à xb, puis recule jusqu'au bout
    return { wr, wl, bw, bd, xb, front: (x) => d / 2 - (bw && x > xb ? (bd * (x - xb)) / bw : 0) };
  };
  B.dressing = (g, o) => {
    const { w, d, h } = o, q = o.opt || {}, L = dressingLay(w, d, q), G = new T.Group();
    if (q.left) G.scale.x = -1;
    g.add(G);
    const m = mat(o.c1, 0.7), wood = mat(o.c2, 0.6), t = Math.min(0.019, w * 0.04), pl = Math.min(0.07, h * 0.04), zb = -d / 2;
    const x0 = -w / 2, x1 = w / 2, xl = x0 + L.wl, xr = x1 - L.wr; // montants : niche | penderie en xl, penderie | colonne en xr
    const hTop = Math.min(0.33, h * 0.14), hs = Math.min(0.86, h * 0.36), yB = hs + Math.min(0.24, h * 0.1), yT = h - hTop;
    // planche horizontale entre deux abscisses, coupée par le biseau
    const slab = (xa, xc, y, th, mm) => {
      const pts = [[xa, zb], [xc, zb], [xc, L.front(xc)]];
      if (L.xb > xa && L.xb < xc) pts.push([L.xb, d / 2]);
      pts.push([xa, L.front(xa)]);
      const mesh = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))), { depth: th, bevelEnabled: false }), mm || m);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = y;
      G.add(mesh);
    };
    // panneau vertical d'axe x : sa profondeur s'arrête à la façade
    const upright = (x, y, hh) => {
      const dep = Math.max(0.02, L.front(x + t / 2) - zb);
      box(G, t, hh, dep, x, y, zb + dep / 2, m);
    };
    const back = (xa, xc, y, hh) => box(G, xc - xa, hh, 0.006, (xa + xc) / 2, y, zb + 0.003, m);
    slab(x0, x1, 0, pl);
    slab(x0, x1, h - t, t);
    back(x0, x1, pl, hs - pl);
    back(xl, x1, hs, yT - hs); // la niche de gauche reste ouverte sur le mur
    back(x0, x1, yT, hTop);
    upright(x0 + t / 2, 0, yB); // côté gauche, absent à hauteur de la niche
    upright(x0 + t / 2, yT, hTop);
    upright(xl, hs, h - hs - t);
    upright(xr, 0, h);
    upright(x1 - t / 2, 0, h);
    // niveaux à chaussures sous la niche et la penderie, plancher de la penderie, dessous du casier
    const sh = (hs - pl) / 3;
    for (let i = 0; i <= 3; i++) slab(x0 + t, xr - t / 2, pl + i * sh, t);
    slab(x0 + t, xr - t / 2, yT, t);
    // colonne de droite : deux tablettes en haut, le bas libre (parapluies)
    const gap = Math.min(0.34, (yT - pl) * 0.2);
    for (let i = 0; i <= 2; i++) slab(xr + t / 2, x1 - t, yT - i * gap, t);
    // niche de gauche : tiroir et banc en bois
    const wi = L.wl - 1.5 * t, xc = x0 + t + wi / 2;
    box(G, wi - 0.004, yB - 0.03 - hs - t - 0.004, 0.018, xc, hs + t + 0.002, d / 2 - 0.009, m);
    box(G, wi, 0.03, d, xc, yB - 0.03, 0, wood);
    // casier du haut : façade pleine à gauche, panier au-dessus de la penderie
    box(G, wi, hTop - 2 * t - 0.004, 0.018, xc, yT + t + 0.002, d / 2 - 0.009, m);
    const xa = xl + t / 2, xe = xr - t / 2, wc = xe - xa, dc = L.front(xe) - zb; // penderie : largeur, et profondeur la plus courte
    box(G, wc - 0.05, hTop - 2 * t - 0.07, Math.max(0.05, dc - 0.07), xa + wc / 2, yT + t, zb + 0.02 + Math.max(0.05, dc - 0.07) / 2, mat('#b08a5a', 1), 0.01);
    // tringle et bandeau lumineux
    const zr = Math.min(0, zb + dc - 0.06);
    tube(G, [xa, yT - 0.075, zr], [xe, yT - 0.075, zr], 0.0125, chrome());
    box(G, wc - 0.02, 0.006, 0.02, xa + wc / 2, yT - 0.006, zr + 0.04, mat('#fff1cf', 0.4, 0, { emissive: '#ffcf7a', emissiveIntensity: 0.9 }));
  };

  // bac à litière : un bac ouvert, rempli de litière à mi-hauteur
  const litterTray = (g, w, d, h, x, y, z, c1, c2) => {
    const m = mat(c1, 0.6), e = 0.012;
    box(g, w, 0.01, d, x, y, z, m);
    for (const sz of [-1, 1]) box(g, w, h, e, x, y, z + sz * (d / 2 - e / 2), m);
    for (const sx of [-1, 1]) box(g, e, h, d - 2 * e, x + sx * (w / 2 - e / 2), y, z, m);
    box(g, w - 2 * e, h * 0.45, d - 2 * e, x, y + 0.01, z, mat(c2, 1));
  };
  // meuble cache-litière : un coffre fermé, le bac d'un côté, un sas avec un tapis de l'autre. Le chat entre par un trou dans le petit côté
  // du sas (à droite ; o.opt.left : à gauche) ou dans la façade du sas (o.opt.front) ; o.opt.show retire les portes pour voir dedans.
  const litLay = (w) => {
    const t = 0.018, iw = w - 2 * t, sas = U.clamp(iw - 0.55, 0.12, iw * 0.5);
    return { t, sas, xs: w / 2 - t - sas };
  };
  B.cacheLitiere = (g, o) => {
    const { w, d, h } = o, q = o.opt || {}, L = litLay(w), t = L.t, ft = 0.018, G = new T.Group(), m = mat(o.c1, 0.7), di = d - ft, zc = -ft / 2;
    if (q.left) G.scale.x = -1;
    g.add(G);
    // panneau de pw x ph percé d'un passage arrondi, au ras du fond du meuble
    const holed = (pw, ph, hx, hw) => {
      const sh = new T.Shape([new T.Vector2(0, 0), new T.Vector2(pw, 0), new T.Vector2(pw, ph), new T.Vector2(0, ph)]), hp = new T.Path(), r = hw / 2, hh = Math.max(r + 0.02, Math.min(0.24, ph - t - 0.05));
      hp.moveTo(hx - r, t);
      hp.lineTo(hx + r, t);
      hp.lineTo(hx + r, t + hh - r);
      hp.absarc(hx, t + hh - r, r, 0, Math.PI, false);
      hp.lineTo(hx - r, t);
      sh.holes.push(hp);
      const mesh = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }), m);
      G.add(mesh);
      return mesh;
    };
    box(G, w, t, di, 0, 0, zc, m);
    box(G, w + 0.01, t, d + 0.005, 0, h - t, 0, mat(o.c2, 0.6));
    box(G, w - 2 * t, h - 2 * t, 0.006, 0, t, -d / 2 + 0.003, m);
    box(G, t, h - t, di, -w / 2 + t / 2, 0, zc, m);
    if (q.front) {
      box(G, t, h - t, di, w / 2 - t / 2, 0, zc, m);
      holed(w / 2 - L.xs, h - t, L.sas / 2, Math.min(0.2, L.sas - 0.03)).position.set(L.xs, 0, d / 2 - ft);
    } else {
      const p = holed(di, h - t, di / 2, Math.min(0.2, di - 0.1));
      p.rotation.y = -Math.PI / 2;
      p.position.set(w / 2, 0, -d / 2);
      if (!q.show) box(G, w / 2 - L.xs - 0.004, h - t - 0.004, ft, (L.xs + w / 2) / 2, 0.002, d / 2 - ft / 2, m);
    }
    if (!q.show) {
      box(G, L.xs + w / 2 - 0.004, h - t - 0.004, ft, (L.xs - w / 2) / 2, 0.002, d / 2 - ft / 2, m);
      box(G, 0.012, 0.1, 0.012, L.xs - 0.05, h * 0.55, d / 2 + 0.006, chrome());
    }
    // dedans : le bac, et le tapis du sas où tombent les grains
    const bw = Math.min(0.5, L.xs + w / 2 - t - 0.02), bd = Math.min(0.35, di - 0.03), bh = Math.min(0.15, h - 2 * t - 0.2);
    if (bh > 0.03) litterTray(G, bw, bd, bh, (L.xs - w / 2 + t) / 2, t, zc, '#b9bcbf', '#d8cfbd');
    box(G, L.sas - 0.02, 0.008, di - 0.06, L.xs + L.sas / 2, t, zc, mat('#3d4046', 0.95));
  };

  // étagère d'angle : une seule planche en L fixée aux deux murs d'un angle (au fond à droite ; o.opt.left : à gauche), garnie de livres.
  // Sa hauteur au mur se règle par la hauteur de pose ; pour plusieurs niveaux, on en pose plusieurs (demande de l'utilisateur).
  const etagLay = (w, d, q) => ({ pr: U.clamp(q.pr != null ? q.pr : 0.25, 0.08, Math.min(w, d)) });
  B.etagAngle = (g, o) => {
    const { w, d, h } = o, q = o.opt || {}, L = etagLay(w, d, q), G = new T.Group(), t = Math.min(0.025, h);
    const zb = -d / 2, zf = zb + L.pr, zF = d / 2, x0 = -w / 2, x1 = w / 2, xi = x1 - L.pr;
    if (q.left) G.scale.x = -1;
    g.add(G);
    const pts = [[x0, zb], [x1, zb], [x1, zF], [xi, zF], [xi, zf], [x0, zf]];
    const mesh = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))), { depth: t, bevelEnabled: false }), mat(o.c1, 0.6));
    mesh.rotation.x = -Math.PI / 2;
    G.add(mesh);
    const maxH = h - t - 0.005;
    if (q.books === false || maxH < 0.1) return;
    // livres debout contre les deux murs : une rangée sur le bras du fond, une sur le bras de côté (qui prend l'angle)
    const rnd = seeded(Math.round(w * 100) * 31 + Math.round(d * 100) * 7 + Math.round(L.pr * 100));
    const row = (from, to, put) => {
      let p = from, guard = 0;
      const end = from + (to - from) * (0.7 + rnd() * 0.28);
      while (p < end && guard++ < 80) {
        const bw = 0.022 + rnd() * 0.03, bh = Math.min(maxH, 0.18 + rnd() * 0.09), bd = Math.max(0.05, Math.min(L.pr - 0.04, 0.13 + rnd() * 0.06));
        if (p + bw > to) break;
        put(p + bw / 2, bw, bh, bd, mat(BOOKS[(rnd() * BOOKS.length) | 0], 0.9));
        p += bw + 0.002;
      }
    };
    row(x0 + 0.02, xi - 0.01, (c, bw, bh, bd, m) => box(G, bw, bh, bd, c, t, zb + 0.012 + bd / 2, m));
    row(zb + 0.015, zF - 0.02, (c, bw, bh, bd, m) => box(G, bd, bh, bw, x1 - 0.012 - bd / 2, t, c, m));
  };

  // bibliothèque d'angle sous pente (chambre 1, sur le sol surélevé) : un corps contre le mur bas (au fond, côté -z) et un retour le long
  // d'un mur de côté (o.opt.right, o.opt.left). Le dessus suit le rampant : o.opt.hb de haut au fond, h à l'avant du retour.
  const biblLay = (w, d, h, q) => {
    const hb = U.clamp(q.hb != null ? q.hb : 1.1, 0.2, h), pr = U.clamp(q.pr != null ? q.pr : 0.3, 0.12, Math.min(d, w / 2)), s = (h - hb) / d;
    return { hb, pr, s, step: U.clamp(q.step != null ? q.step : 0.34, 0.15, 1.5), right: q.right !== false, left: !!q.left, roof: (z) => hb + s * (z + d / 2), zAt: (y) => (y <= hb ? -d / 2 : s > 1e-6 ? -d / 2 + (y - hb) / s : Infinity) };
  };
  B.biblPente = (g, o) => {
    const { w, d, h } = o, L = biblLay(w, d, h, o.opt || {}), m = mat(o.c1, 0.65), t = 0.018, pl = Math.min(0.06, h * 0.05), zb = -d / 2, zf = zb + L.pr, zF = d / 2;
    const sp = (L.hb - pl) / Math.max(1, Math.round((L.hb - pl) / L.step)); // les cases se répartissent sur la hauteur du fond
    // pièce de profil constant : polygone dans le plan (z, y), tiré entre deux abscisses
    const prof = (pts, x0, x1) => {
      const mesh = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(([z, y]) => new T.Vector2(z, y))), { depth: x1 - x0, bevelEnabled: false }), m);
      mesh.rotation.y = -Math.PI / 2;
      mesh.position.x = x1;
      g.add(mesh);
    };
    const side = (x, z0, z1) => prof([[z0, pl], [z1, pl], [z1, L.roof(z1) - t], [z0, L.roof(z0) - t]], x - t / 2, x + t / 2);
    const top = (z0, z1, x0, x1) => prof([[z0, L.roof(z0) - t], [z1, L.roof(z1) - t], [z1, L.roof(z1)], [z0, L.roof(z0)]], x0, x1);
    const board = (x0, x1, z0, z1, y) => box(g, x1 - x0, t, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, m);
    // corps du fond, ouvert vers l'avant
    box(g, w, pl, L.pr - 0.02, 0, 0, zb + (L.pr - 0.02) / 2, m);
    board(-w / 2, w / 2, zb, zf, pl);
    box(g, w, Math.max(0.02, L.hb - pl - t), 0.006, 0, pl, zb + 0.003, m);
    top(zb, zf, -w / 2, w / 2);
    const xl = L.left ? -w / 2 + L.pr : -w / 2 + t / 2, xr = L.right ? w / 2 - L.pr : w / 2 - t / 2, n = Math.max(1, Math.round((xr - xl) / 0.42));
    for (let i = 0; i <= n; i++) side(xl + ((xr - xl) * i) / n, zb, zf);
    if (L.left) side(-w / 2 + t / 2, zb, zf);
    if (L.right) side(w / 2 - t / 2, zb, zf);
    for (let k = 1; pl + k * sp + 2 * t + 0.2 < L.roof(zf); k++) {
      const y = pl + k * sp, z0 = Math.max(zb, L.zAt(y + 2 * t));
      if (zf - z0 > 0.08) board(-w / 2 + t, w / 2 - t, z0, zf, y);
    }
    // retour le long d'un mur de côté, ouvert vers l'intérieur : il monte avec la pente, ses tablettes hautes s'arrêtent sous le rampant
    const wing = (sx) => {
      const x0 = sx > 0 ? w / 2 - L.pr : -w / 2, x1 = x0 + L.pr, len = zF - zf, nz = Math.max(1, Math.round(len / 0.42));
      box(g, L.pr - 0.02, pl, len, sx * (w / 2 - (L.pr - 0.02) / 2), 0, (zf + zF) / 2, m);
      board(x0, x1, zf, zF, pl);
      prof([[zf, pl], [zF, pl], [zF, L.roof(zF) - t], [zf, L.roof(zf) - t]], sx > 0 ? x1 - 0.006 : x0, sx > 0 ? x1 : x0 + 0.006);
      top(zf, zF, x0, x1);
      for (let i = 1; i <= nz; i++) {
        const z = i < nz ? zf + (len * i) / nz : zF - t / 2;
        box(g, L.pr, L.roof(z - t / 2) - t - pl, t, (x0 + x1) / 2, pl, z, m);
      }
      for (let k = 1; pl + k * sp + 2 * t + 0.2 < L.roof(zF); k++) {
        const y = pl + k * sp, z0 = Math.max(zf, L.zAt(y + 2 * t));
        if (zF - t - z0 > 0.1) board(x0, x1, z0, zF - t, y);
      }
    };
    if (L.right) wing(1);
    if (L.left) wing(-1);
  };

  // tube entre deux points
  function tube(g, a, b, r, m) {
    const va = new T.Vector3(a[0], a[1], a[2]), vb = new T.Vector3(b[0], b[1], b[2]), dir = new T.Vector3().subVectors(vb, va), len = dir.length();
    const mesh = new T.Mesh(new T.CylinderGeometry(r, r, len, 12), m);
    mesh.position.copy(va).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    g.add(mesh);
    return mesh;
  }

  // espalier mural en acier : échelle à 19 cm du mur, barre de traction multi-prises en haut, module dips, banc incliné (p.bench)
  B.espalier = (g, o, p) => {
    p = p || {};
    const { w, d, h } = o, st = mat(o.c1, 0.5, 0.4), pad = mat(o.c2, 0.75), grip = mat('#0c0c0d', 0.9);
    const z0 = -d / 2, zl = z0 + 0.19, hl = h - 0.05, ux = Math.min(0.345, w / 2 - 0.02), R = 0.0135;
    for (const sx of [-1, 1]) {
      box(g, 0.04, hl, 0.04, sx * ux, 0, zl, st);
      for (const y of [0.25, hl * 0.5, hl - 0.2]) box(g, 0.04, 0.05, 0.19, sx * ux, y, z0 + 0.095, st); // pattes de fixation au mur
    }
    const n = Math.max(3, Math.floor((hl - 0.25) / 0.24) + 1);
    for (let i = 0; i < n; i++) tube(g, [-ux, 0.2 + i * 0.24, zl], [ux, 0.2 + i * 0.24, zl], R, st);
    // barre de traction : deux bras, barre de 1 m aux bouts coudés, prises parallèles
    const yb = hl + 0.02, zb = zl + 0.5, bw = w / 2;
    for (const sx of [-1, 1]) {
      box(g, 0.04, 0.04, 0.52, sx * 0.3, yb - 0.02, zl + 0.25, st);
      tube(g, [sx * 0.3, yb - 0.3, zl + 0.02], [sx * 0.3, yb, zl + 0.3], R, st); // jambe de force
      tube(g, [sx * 0.3, yb, zb], [sx * (bw - 0.12), yb, zb], R, st);
      tube(g, [sx * (bw - 0.12), yb, zb], [sx * bw, yb - 0.06, zb], R, st);
      tube(g, [sx * (bw - 0.11), yb - 0.008, zb], [sx * (bw - 0.01), yb - 0.054, zb], R + 0.004, grip);
      tube(g, [sx * 0.1, yb, zb - 0.2], [sx * 0.1, yb, zb], R, st); // prises serrées, écartées de 20 cm
      tube(g, [sx * 0.1, yb, zb - 0.17], [sx * 0.1, yb, zb - 0.03], R + 0.004, grip);
      const c = cyl(g, 0.045, 0.045, 0.2, sx * 0.19, yb - 0.5, zl + 0.07, pad, 16); // coussins rouges sous la barre
      c.userData.espalier = 1;
    }
    tube(g, [-0.3, yb, zb], [0.3, yb, zb], R, st);
    tube(g, [-0.3, yb, zb - 0.2], [0.3, yb, zb - 0.2], R, st);
    // module dips, accroché aux barreaux vers 1,10 m : dossier rouge, deux bras avec poignées
    const yd = Math.min(1.22, hl * 0.57);
    box(g, 0.26, 0.2, 0.05, 0, yd - 0.12, zl + 0.05, pad, 0.015);
    for (const sx of [-1, 1]) {
      box(g, 0.04, 0.5, 0.04, sx * 0.27, yd - 0.3, zl + 0.045, st);
      box(g, 0.035, 0.035, 0.46, sx * 0.27, yd, zl + 0.27, st);
      tube(g, [sx * 0.27, yd - 0.28, zl + 0.06], [sx * 0.27, yd, zl + 0.3], R, st);
      tube(g, [sx * 0.27, yd + 0.035, zl + 0.36], [sx * 0.27, yd + 0.035, zl + 0.5], R + 0.006, grip);
    }
    tube(g, [-0.27, yd - 0.05, zl + 0.045], [0.27, yd - 0.05, zl + 0.045], R, st);
    // banc incliné de 110 x 28, accroché à un barreau, le pied au sol
    if (p.bench) {
      const yTop = 0.2 + 2 * 0.24 + 0.03, yBot = 0.2, run = Math.max(0.3, d / 2 - 0.07 - (zl + 0.03)), L = Math.hypot(run, yTop - yBot), b = new T.Group();
      b.position.set(0, (yTop + yBot) / 2, zl + 0.03 + run / 2);
      b.rotation.x = Math.atan2(yTop - yBot, run);
      box(b, 0.28, 0.05, L, 0, 0, 0, pad, 0.02);
      box(b, 0.05, 0.04, L, 0, -0.04, 0, st);
      g.add(b);
      box(g, 0.04, yBot - 0.02, 0.04, 0, 0, d / 2 - 0.09, st);
      tube(g, [-0.22, 0.02, d / 2 - 0.09], [0.22, 0.02, d / 2 - 0.09], 0.02, st);
    }
  };

  // ---------------------------------------------------------------- symboles de plan (2D)
  const rr = (ctx, x, y, w, h, r) => {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const ln = (ctx, x1, y1, x2, y2) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const ell = (ctx, x, y, rx, ry) => {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(rx, 0.001), Math.max(ry, 0.001), 0, 0, Math.PI * 2);
  };
  const body = (ctx, f, r) => {
    rr(ctx, -f.w / 2, -f.d / 2, f.w, f.d, r == null ? 0.02 : r);
    ctx.fill();
    ctx.stroke();
  };
  const SYM = {
    rect: (ctx, f) => body(ctx, f),
    table: (ctx, f) => body(ctx, f, 0.03),
    sofa(ctx, f) {
      body(ctx, f, 0.07);
      const arm = Math.min(0.17, f.w * 0.14), back = Math.min(0.2, f.d * 0.24), x0 = -f.w / 2 + arm, x1 = f.w / 2 - arm, y0 = -f.d / 2 + back;
      ln(ctx, x0, y0, x1, y0);
      ln(ctx, x0, y0, x0, f.d / 2);
      ln(ctx, x1, y0, x1, f.d / 2);
      const n = Math.max(1, Math.round((x1 - x0) / 0.75));
      for (let i = 1; i < n; i++) ln(ctx, x0 + (i * (x1 - x0)) / n, y0, x0 + (i * (x1 - x0)) / n, f.d / 2);
    },
    sofaL(ctx, f) {
      const w = f.w, d = f.d, cw = Math.min(1.0, w * 0.42), dm = Math.min(0.95, d * 0.6), back = Math.min(0.2, d * 0.2);
      ctx.beginPath();
      ctx.moveTo(-w / 2, -d / 2);
      ctx.lineTo(w / 2, -d / 2);
      ctx.lineTo(w / 2, d / 2);
      ctx.lineTo(w / 2 - cw, d / 2);
      ctx.lineTo(w / 2 - cw, -d / 2 + dm);
      ctx.lineTo(-w / 2, -d / 2 + dm);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ln(ctx, -w / 2, -d / 2 + back, w / 2, -d / 2 + back);
      ln(ctx, w / 2 - cw, -d / 2 + back, w / 2 - cw, -d / 2 + dm);
    },
    sofaLg(ctx, f) {
      ctx.save();
      ctx.scale(-1, 1);
      SYM.sofaL(ctx, f);
      ctx.restore();
    },
    bed(ctx, f) {
      body(ctx, f, 0.04);
      const n = f.w > 1.2 ? 2 : 1, pw = (f.w - 0.1) / n, save = ctx.fillStyle;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < n; i++) {
        rr(ctx, -f.w / 2 + 0.05 + i * pw + 0.04, -f.d / 2 + 0.13, pw - 0.08, 0.36, 0.06);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = save;
      ln(ctx, -f.w / 2, -f.d / 2 + 0.07, f.w / 2, -f.d / 2 + 0.07);
      ln(ctx, -f.w / 2, -f.d / 2 + f.d * 0.36, f.w / 2, -f.d / 2 + f.d * 0.36);
    },
    round(ctx, f) {
      ell(ctx, 0, 0, f.w / 2, f.d / 2);
      ctx.fill();
      ctx.stroke();
    },
    rugRound(ctx, f) {
      SYM.round(ctx, f);
      ell(ctx, 0, 0, f.w / 2 - 0.08, f.d / 2 - 0.08);
      ctx.stroke();
    },
    rug(ctx, f) {
      body(ctx, f, 0.01);
      ctx.strokeRect(-f.w / 2 + 0.08, -f.d / 2 + 0.08, Math.max(0.01, f.w - 0.16), Math.max(0.01, f.d - 0.16));
    },
    chair(ctx, f) {
      body(ctx, f, 0.05);
      ln(ctx, -f.w / 2 + 0.03, -f.d / 2 + 0.07, f.w / 2 - 0.03, -f.d / 2 + 0.07);
    },
    plant(ctx, f) {
      SYM.round(ctx, f);
      const r = Math.min(f.w, f.d) / 2;
      for (let i = 0; i < 6; i++) ln(ctx, 0, 0, Math.cos((i * Math.PI) / 3) * r * 0.8, Math.sin((i * Math.PI) / 3) * r * 0.8);
    },
    lamp(ctx, f) {
      SYM.round(ctx, f);
      ell(ctx, 0, 0, f.w * 0.16, f.d * 0.16);
      ctx.stroke();
    },
    cab(ctx, f) {
      body(ctx, f, 0.01);
      const y = f.d / 2 - Math.min(0.03, f.d * 0.2);
      ln(ctx, -f.w / 2, y, f.w / 2, y);
      const n = Math.max(1, Math.round(f.w / 0.6));
      for (let i = 1; i < n; i++) ln(ctx, -f.w / 2 + (i * f.w) / n, y, -f.w / 2 + (i * f.w) / n, f.d / 2);
    },
    sink(ctx, f) {
      SYM.cab(ctx, f);
      rr(ctx, -Math.min(0.28, f.w * 0.36), -Math.min(0.2, f.d * 0.3) + 0.02, Math.min(0.56, f.w * 0.72), Math.min(0.4, f.d * 0.6), 0.05);
      ctx.stroke();
      ell(ctx, 0, -f.d / 2 + 0.07, 0.025, 0.025);
      ctx.stroke();
    },
    hob(ctx, f) {
      SYM.cab(ctx, f);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        ell(ctx, sx * Math.min(0.14, f.w * 0.22), sy * 0.11, 0.07, 0.07);
        ctx.stroke();
      }
    },
    hob5(ctx, f) {
      SYM.cab(ctx, f);
      const r = Math.min(0.06, f.w * 0.065, f.d * 0.1);
      for (const [x, y] of [[-0.33, -0.19], [-0.33, 0.19], [0.33, -0.19], [0.33, 0.19]]) {
        ell(ctx, x * f.w, y * f.d - 0.01, r, r);
        ctx.stroke();
      }
      ell(ctx, 0, -0.01, r * 1.5, r * 1.5);
      ctx.stroke();
    },
    bath(ctx, f) {
      body(ctx, f, 0.03);
      rr(ctx, -f.w / 2 + 0.07, -f.d / 2 + 0.07, f.w - 0.14, f.d - 0.14, Math.min(f.w, f.d) * 0.35);
      ctx.stroke();
      ell(ctx, -f.w / 2 + 0.25, 0, 0.03, 0.03);
      ctx.stroke();
    },
    shower(ctx, f) {
      body(ctx, f, 0.02);
      ln(ctx, -f.w / 2, -f.d / 2, f.w / 2, f.d / 2);
      ln(ctx, f.w / 2, -f.d / 2, -f.w / 2, f.d / 2);
      ell(ctx, 0, 0, 0.045, 0.045);
      ctx.fill();
      ctx.stroke();
    },
    toilet(ctx, f) {
      rr(ctx, -f.w / 2, -f.d / 2, f.w, 0.18, 0.02);
      ctx.fill();
      ctx.stroke();
      ell(ctx, 0, -f.d / 2 + 0.18 + (f.d - 0.18) / 2, f.w * 0.48, (f.d - 0.18) / 2);
      ctx.fill();
      ctx.stroke();
    },
    washer(ctx, f) {
      body(ctx, f, 0.02);
      ell(ctx, 0, 0, Math.min(f.w, f.d) * 0.3, Math.min(f.w, f.d) * 0.3);
      ctx.stroke();
    },
    vanity(ctx, f) {
      body(ctx, f, 0.01);
      ell(ctx, 0, 0.01, Math.min(0.25, f.w * 0.3), Math.min(0.18, f.d * 0.36));
      ctx.stroke();
    },
    wall(ctx, f) {
      body(ctx, f, 0);
    },
    stairs(ctx, f) {
      body(ctx, f, 0);
      const n = Math.max(2, Math.round(f.h / 0.18));
      for (let i = 1; i < n; i++) ln(ctx, -f.w / 2, f.d / 2 - (i * f.d) / n, f.w / 2, f.d / 2 - (i * f.d) / n);
      const a = Math.min(0.12, f.w * 0.3);
      ln(ctx, 0, f.d / 2 - 0.1, 0, -f.d / 2 + 0.12);
      ctx.beginPath();
      ctx.moveTo(-a, -f.d / 2 + 0.12 + a * 1.4);
      ctx.lineTo(0, -f.d / 2 + 0.12);
      ctx.lineTo(a, -f.d / 2 + 0.12 + a * 1.4);
      ctx.stroke();
    },
    rampant(ctx, f, px) {
      // tirets longs : limite du plafond plat ; flèches : vers le bas de la pente
      ctx.save();
      ctx.setLineDash([2 * px, 5 * px]);
      ctx.strokeRect(-f.w / 2, -f.d / 2, f.w, f.d);
      ctx.setLineDash([8 * px, 5 * px]);
      ln(ctx, -f.w / 2, f.d / 2, f.w / 2, f.d / 2);
      ctx.setLineDash([]);
      const n = Math.max(1, Math.round(f.w / 1.6)), a = Math.min(0.12, f.d * 0.12);
      for (let i = 0; i < n; i++) {
        const x = -f.w / 2 + ((i + 0.5) * f.w) / n;
        ln(ctx, x, f.d * 0.22, x, -f.d * 0.22);
        ln(ctx, x, -f.d * 0.22, x - a, -f.d * 0.22 + a);
        ln(ctx, x, -f.d * 0.22, x + a, -f.d * 0.22 + a);
      }
      ctx.restore();
    },
    velux(ctx, f) {
      const k = Math.min(0.06, f.w * 0.12);
      ctx.strokeRect(-f.w / 2, -f.d / 2, f.w, f.d);
      ctx.strokeRect(-f.w / 2 + k, -f.d / 2 + k, f.w - 2 * k, f.d - 2 * k);
    },
    khautangle(ctx, f) {
      const P = anglePts(f.w, f.d);
      ctx.beginPath();
      P.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
    cachelitiere(ctx, f, px) {
      const q = C.opt(f), L = litLay(f.w), sx = q.left ? -1 : 1, hw = f.w / 2, hd = f.d / 2, bw = Math.min(0.5, L.xs + hw - 0.04), bd = Math.min(0.35, f.d - 0.05), cx = sx * ((L.xs - hw) / 2);
      ctx.fillRect(-hw, -hd, f.w, f.d);
      ctx.strokeRect(-hw, -hd, f.w, f.d);
      ctx.save();
      ctx.setLineDash([4 * px, 3 * px]);
      ctx.strokeRect(cx - bw / 2, -bd / 2, bw, bd);
      ctx.restore();
      ctx.save();
      ctx.lineWidth = 4 * px;
      if (q.front) ln(ctx, sx * (L.xs + 0.02), hd, sx * (hw - 0.04), hd);
      else ln(ctx, sx * hw, -0.1, sx * hw, 0.1);
      ctx.restore();
    },
    etagangle(ctx, f) {
      const q = C.opt(f), L = etagLay(f.w, f.d, q), sx = q.left ? -1 : 1, hw = f.w / 2, hd = f.d / 2;
      ctx.beginPath();
      ctx.moveTo(-sx * hw, -hd);
      ctx.lineTo(sx * hw, -hd);
      ctx.lineTo(sx * hw, hd);
      ctx.lineTo(sx * (hw - L.pr), hd);
      ctx.lineTo(sx * (hw - L.pr), -hd + L.pr);
      ctx.lineTo(-sx * hw, -hd + L.pr);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
    biblpente(ctx, f) {
      const L = biblLay(f.w, f.d, f.h, C.opt(f)), hw = f.w / 2, hd = f.d / 2, zf = -hd + L.pr;
      ctx.beginPath();
      ctx.moveTo(-hw, -hd);
      ctx.lineTo(hw, -hd);
      if (L.right) {
        ctx.lineTo(hw, hd);
        ctx.lineTo(hw - L.pr, hd);
        ctx.lineTo(hw - L.pr, zf);
      } else ctx.lineTo(hw, zf);
      if (L.left) {
        ctx.lineTo(-hw + L.pr, zf);
        ctx.lineTo(-hw + L.pr, hd);
        ctx.lineTo(-hw, hd);
      } else ctx.lineTo(-hw, zf);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
    dressing(ctx, f) {
      const q = C.opt(f), L = dressingLay(f.w, f.d, q), s = q.left ? -1 : 1, hw = f.w / 2, hd = f.d / 2;
      ctx.beginPath();
      ctx.moveTo(-s * hw, -hd);
      ctx.lineTo(s * hw, -hd);
      ctx.lineTo(s * hw, hd - L.bd);
      ctx.lineTo(s * L.xb, hd);
      ctx.lineTo(-s * hw, hd);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (const x of [-hw + L.wl, hw - L.wr]) ln(ctx, s * x, -hd, s * x, L.front(x));
    },
    blocniche(ctx, f, px) {
      const q = C.opt(f), nd = U.clamp(q.nd != null ? q.nd : f.w, 0.1, f.w), z0 = -f.d / 2 + Math.min(0.1, f.d * 0.12), z1 = f.d / 2 - Math.min(0.13, f.d * 0.15);
      ctx.fillRect(-f.w / 2, -f.d / 2, f.w, f.d);
      ctx.strokeRect(-f.w / 2, -f.d / 2, f.w, f.d);
      ctx.save();
      ctx.setLineDash([4 * px, 3 * px]);
      ctx.strokeRect(f.w / 2 - nd, z0, nd, z1 - z0);
      ctx.restore();
    },
    espalier(ctx, f, px) {
      // vu de dessus : l'échelle contre le mur, la barre de traction devant, le banc quand il est déplié
      const z0 = -f.d / 2, ux = Math.min(0.365, f.w / 2), zb = z0 + 0.69;
      ctx.fillRect(-ux, z0 + 0.15, 2 * ux, 0.08);
      ctx.strokeRect(-ux, z0 + 0.15, 2 * ux, 0.08);
      ln(ctx, -0.3, z0 + 0.23, -0.3, zb);
      ln(ctx, 0.3, z0 + 0.23, 0.3, zb);
      ln(ctx, -f.w / 2, zb, f.w / 2, zb);
      if (f.d > 1.0) {
        ctx.fillRect(-0.14, z0 + 0.22, 0.28, f.d - 0.29);
        ctx.strokeRect(-0.14, z0 + 0.22, 0.28, f.d - 0.29);
      }
      ctx.save();
      ctx.setLineDash([3 * px, 3 * px]);
      ctx.strokeRect(-f.w / 2, -f.d / 2, f.w, f.d);
      ctx.restore();
    },
    tremie(ctx, f, px) {
      ctx.save();
      ctx.setLineDash([6 * px, 4 * px]);
      ctx.strokeRect(-f.w / 2, -f.d / 2, f.w, f.d);
      ln(ctx, -f.w / 2, -f.d / 2, f.w / 2, f.d / 2);
      ln(ctx, f.w / 2, -f.d / 2, -f.w / 2, f.d / 2);
      ctx.restore();
    },
  };

  // ---------------------------------------------------------------- définitions
  C.cats = [
    { id: 'perso', name: 'Mes meubles' },
    { id: 'maison', name: 'Meubles Alex' },
    { id: 'kallax', name: 'IKEA · KALLAX', fold: true },
    { id: 'ik_rang', name: 'IKEA · Rangements', fold: true },
    { id: 'ik_salon', name: 'IKEA · Salon', fold: true },
    { id: 'ik_chambre', name: 'IKEA · Chambre', fold: true },
    { id: 'ik_bureau', name: 'IKEA · Bureau', fold: true },
    { id: 'ik_repas', name: 'IKEA · Cuisine & repas', fold: true },
    { id: 'ik_sdb', name: 'IKEA · Salle de bain & entrée', fold: true },
    { id: 'ik_deco', name: 'IKEA · Déco, enfants, balcon', fold: true },
    { id: 'cf_salon', name: 'Conforama · Salon & repas', fold: true },
    { id: 'cf_chambre', name: 'Conforama · Chambre', fold: true },
    { id: 'cf_rang', name: 'Conforama · Bureau, rangement, cuisine', fold: true },
    { id: 'bt_salon', name: 'BUT · Salon & repas', fold: true },
    { id: 'bt_chambre', name: 'BUT · Chambre', fold: true },
    { id: 'bt_rang', name: 'BUT · Bureau, rangement, entrée', fold: true },
    { id: 'lm_cuisine', name: 'Leroy Merlin · Cuisine', fold: true },
    { id: 'lm_sdb', name: 'Leroy Merlin · Salle de bain & chauffage', fold: true },
    { id: 'lm_rang', name: 'Leroy Merlin · Rangement', fold: true },
    { id: 'lm_jardin', name: 'Leroy Merlin · Jardin', fold: true },
    { id: 'ca_cuisine', name: 'Castorama · Cuisine', fold: true },
    { id: 'ca_sdb', name: 'Castorama · Salle de bain & chauffage', fold: true },
    { id: 'ca_rang', name: 'Castorama · Rangement & atelier', fold: true },
    { id: 'ca_jardin', name: 'Castorama · Jardin', fold: true },
    { id: 'sport', name: 'Sport', fold: true },
    { id: 'salon', name: 'Salon' },
    { id: 'chambre', name: 'Chambre' },
    { id: 'cuisine', name: 'Cuisine & repas' },
    { id: 'sdb', name: 'Salle de bain' },
    { id: 'deco', name: 'Déco & luminaires' },
    { id: 'structure', name: 'Formes, escaliers' },
  ];
  const defs = new Map();
  function def(id, name, cat, w, d, h, o) {
    if (defs.has(id)) throw new Error('Modèle déclaré deux fois : ' + id);
    defs.set(id, Object.assign({ id, name, cat, w, d, h, c1: '#b9b2a5', c2: DARK, labels: ['Couleur'], sym: 'rect', build: B.box }, o));
  }
  const FAB = ['Tissu', 'Pieds'], WOOD2 = ['Plateau', 'Pieds'];

  // Meubles Alex : meubles de l'appartement modélisés d'après photos (cotes estimées, à corriger au mètre ruban)
  def('m_cubby', 'Meuble à cases chêne', 'maison', 1.47, 0.39, 0.59, { c1: '#d8bd92', c2: '#f4f2ee', labels: ['Structure', 'Portes & panier'], sym: 'cab', build: (g, o) => B.cubby(g, o, { top: 2, fronts: ['open', 'door', 'door', 'basket'] }) });
  def('m_tv', 'Meuble TV blanc 2 portes', 'maison', 1.4, 0.355, 0.405, { c1: '#f4f3ef', c2: '#a3a6aa', labels: ['Corps', 'Pieds & poignées'], sym: 'cab', build: B.tvUnit });
  def('m_desk', 'Bureau pieds inclinés', 'maison', 1.2, 0.6, 0.72, { c1: '#f1efea', c2: '#9aa0a6', labels: ['Plateau', 'Piètement'], sym: 'table', build: B.deskA });
  def('m_red', 'Meuble rouge tiroir + portes', 'maison', 0.6, 0.45, 0.7, { c1: '#c8141b', c2: '#e9e7e2', labels: ['Façades', 'Corps & poignées'], sym: 'cab', build: B.trayCab });
  def('m_billy', 'Bibliothèque Billy (IKEA)', 'maison', 0.8, 0.28, 2.02, { c1: '#f4f3ef', labels: ['Structure'], sym: 'cab', build: (g, o) => B.shelves(g, o, { books: true }) });
  def('m_tablette', 'Tablette de muret', 'maison', 0.22, 1.02, 0.04, { c1: '#f4f1ea', labels: ['Peinture'], elev: 1.05, sym: 'rect', arch: true, build: B.box });
  def('m_poteau', 'Poteau du muret', 'maison', 0.12, 0.12, 1.41, { c1: '#f4f1ea', labels: ['Peinture'], elev: 1.09, sym: 'rect', arch: true, build: B.box });
  def('m_niche', 'Caisson bois 2 niches', 'maison', 0.35, 0.46, 0.66, { c1: '#ad7a48', labels: ['Bois'], sym: 'cab', build: B.nicheBox });
  // cuisine (d'après photos : largeurs à vérifier au mètre ruban)
  const KM = ['Façades', 'Plan de travail'], BEECH = '#d59a5a', TOPG = '#b5b7b8', INOX = '#b9bec3';
  def('m_piano', 'Piano de cuisson inox 90', 'maison', 0.9, 0.6, 0.9, { c1: INOX, c2: '#1d1e20', labels: ['Inox', 'Manettes'], sym: 'hob5', build: B.piano });
  def('m_hotte', 'Hotte inox', 'maison', 0.9, 0.5, 1.0, { c1: INOX, labels: ['Inox'], elev: 1.5, wall: true, sym: 'rect', outline: true, build: B.hotte });
  def('m_lv', 'Lave-vaisselle inox', 'maison', 0.6, 0.6, 0.85, { c1: INOX, labels: ['Inox'], sym: 'cab', build: B.laveVaisselle });
  def('m_chaudiere', 'Chaudière murale', 'maison', 0.45, 0.36, 0.8, { c1: '#f4f4f2', labels: ['Capot'], elev: 1.45, wall: true, sym: 'rect', outline: true, build: B.chaudiere });
  def('m_kbas', 'Meuble bas hêtre sur pieds', 'maison', 0.8, 0.62, 0.9, { c1: BEECH, c2: TOPG, labels: KM, sym: 'cab', build: (g, o) => B.kpieds(g, o) });
  def('m_kevier', 'Évier hêtre sur pieds', 'maison', 0.92, 0.62, 0.9, { c1: BEECH, c2: TOPG, labels: KM, sym: 'sink', build: B.kevier });
  def('m_kangle', 'Angle de plan de travail', 'maison', 0.81, 0.62, 0.9, { c1: '#f1efea', c2: TOPG, labels: ['Façade', 'Plan de travail'], sym: 'rect', build: (g, o) => B.kpieds(g, o, { cols: 1, handle: false }) });
  def('m_kvitre', 'Meuble haut vitré alu', 'maison', 0.8, 0.35, 0.7, { c1: '#b7bcc0', labels: ['Cadre'], elev: 1.45, wall: true, sym: 'cab', build: B.khautVitre });
  def('m_khaut', 'Meuble haut hêtre', 'maison', 0.45, 0.35, 0.92, { c1: BEECH, labels: ['Façade'], elev: 1.38, wall: true, sym: 'cab', build: (g, o) => B.cabinet(g, o, { cols: 1, handleAt: 'bottom', knob: true }) });
  def('m_khautangle', "Meuble haut d'angle hêtre (pan coupé)", 'maison', 0.65, 0.65, 0.92, { c1: BEECH, c2: '#f1efea', labels: ['Porte', 'Caisson'], elev: 1.38, wall: true, sym: 'khautangle', build: B.khautAngle });
  def('m_credence', 'Crédence', 'maison', 1.0, 0.02, 0.55, { c1: '#2c2d30', labels: ['Couleur'], elev: 0.9, wall: true, sym: 'wall', build: B.panel });
  def('m_micro', 'Micro-ondes', 'maison', 0.5, 0.38, 0.3, { c1: '#1b1c1e', c2: INOX, labels: ['Caisson', 'Façade'], elev: 0.9, sym: 'rect', build: B.microondes });
  def('m_poubelle', 'Poubelle inox à pédale', 'maison', 0.48, 0.26, 0.61, { c1: INOX, c2: '#1d1e20', labels: ['Inox', 'Couvercle'], sym: 'rect', build: B.poubelle });
  // salle de bains
  def('m_douche', "Douche à l'italienne, paroi noire", 'maison', 1.78, 0.9, 2.0, { c1: '#f3f2ee', c2: '#17181a', labels: ['Receveur', 'Profilés'], sym: 'shower', build: B.doucheItal });
  def('m_vasque', 'Meuble vasque suspendu, vasque noire', 'maison', 0.72, 0.46, 0.9, { c1: '#c79a6a', c2: '#17181a', labels: ['Meuble', 'Vasque'], sym: 'vanity', build: B.vasqueSusp });
  def('m_seche', 'Sèche-serviettes', 'maison', 0.5, 0.08, 1.2, { c1: '#f4f4f2', labels: ['Couleur'], elev: 0.6, wall: true, sym: 'wall', build: B.secheServiettes });
  // chambre, séjour
  def('m_armoire', 'Armoire chêne 4 portes à miroirs', 'maison', 1.59, 0.53, 1.96, { c1: '#cf9a5e', c2: '#f4f3ef', labels: ['Chêne', 'Blanc'], sym: 'cab', build: B.armoireMiroir });
  def('m_billyv', 'Billy brune à portes vitrées', 'maison', 0.79, 0.3, 2.01, { c1: '#5a3a26', labels: ['Structure'], sym: 'cab', build: B.billyVitre });
  def('m_bureau', 'Bureau noir à 3 écrans', 'maison', 1.7, 0.7, 0.75, { c1: '#1b1c1f', c2: '#c0202a', labels: ['Plateau', 'Liseré'], sym: 'table', build: B.bureauGamer });
  def('m_arbrechat', 'Arbre à chat', 'maison', 0.75, 0.55, 1.15, { c1: '#e6dcc6', c2: '#c9b48e', labels: ['Peluche', 'Corde'], sym: 'rect', build: B.arbreChat });
  def('m_caisson', 'Caisson blanc à roulettes', 'maison', 0.45, 0.6, 0.6, { c1: '#f1efea', c2: '#6f747a', labels: ['Caisson', 'Poignées'], sym: 'cab', build: B.caissonRoulettes });
  def('m_blocniche', 'Mur avancé avec niche (chambre 1)', 'maison', 1.5, 0.95, 1.92, { c1: '#f4f1ea', labels: ['Peinture'], sym: 'blocniche', arch: true, params: [{ k: 'nd', label: 'Niche : profondeur', def: 1.5, min: 10, max: 500 }], build: B.blocNiche });
  def('m_chaussures', 'Meuble à chaussures blanc', 'maison', 0.6, 0.27, 0.85, { c1: '#f4f3ef', c2: '#b9bcc0', labels: ['Corps', 'Poignées'], sym: 'cab', build: (g, o) => B.cabinet(g, o, { plinth: 0.05, rows: 2, cols: 1 }) });
  def('m_patere', 'Patère murale en bois', 'maison', 0.6, 0.07, 0.09, { c1: '#c79a62', c2: '#8a8f94', labels: ['Planche', 'Crochets'], elev: 1.6, wall: true, sym: 'wall', build: B.patere });
  def('m_malm', 'Lit coffre MALM 160×200 (IKEA)', 'maison', 1.76, 2.09, 1.0, { c1: '#b98a55', c2: '#f2f0ea', labels: ['Structure', 'Matelas'], sym: 'bed', build: B.malmCoffre });
  def('m_caissonfer', 'Caisson métal noir 3 tiroirs', 'maison', 0.4, 0.4, 0.565, { c1: '#2a2b2e', c2: '#101011', labels: ['Tôle', 'Poignées'], sym: 'cab', build: B.caissonMetal });
  def('m_dressing', "Meuble d'entrée sur mesure (penderie, banc, chaussures)", 'maison', 1.0, 0.45, 2.4, { c1: '#f4f3ef', c2: '#c9955c', labels: ['Caisson', 'Banc'], sym: 'dressing', params: [{ k: 'bw', label: 'Biseau : longueur sur la façade', def: 0.5, min: 0, max: 200 }, { k: 'bd', label: 'Biseau : retrait au bout', def: 0.3, min: 0, max: 150 }, { label: 'Biseau : angle', unit: '°', min: 5, max: 89, get: (o) => U.deg(Math.atan2(o.bw, o.bd)), set: (o, v) => ({ bd: U.r3(o.bw / Math.tan(U.rad(v))) }) }, { k: 'left', label: 'Biseau à gauche', type: 'check', def: false }], build: B.dressing });
  def('m_biblpente', "Bibliothèque d'angle sous pente (chambre 1)", 'maison', 1.66, 0.95, 1.82, { c1: '#d9bd8f', labels: ['Bois'], elev: 0.09, sym: 'biblpente', params: [{ k: 'hb', label: 'Hauteur au fond (côté bas de la pente)', def: 1.1, min: 20, max: 300 }, { k: 'pr', label: 'Profondeur des étagères', def: 0.3, min: 12, max: 80 }, { k: 'step', label: 'Hauteur des cases (environ)', def: 0.34, min: 15, max: 150 }, { k: 'right', label: 'Retour à droite', type: 'check', def: true }, { k: 'left', label: 'Retour à gauche', type: 'check', def: false }], build: B.biblPente });
  def('m_baclitiere', 'Bac à litière', 'maison', 0.5, 0.35, 0.15, { c1: '#b9bcbf', c2: '#d8cfbd', labels: ['Bac', 'Litière'], sym: 'rect', build: (g, o) => litterTray(g, o.w, o.d, o.h, 0, 0, 0, o.c1, o.c2) });
  def('m_cachelitiere', 'Meuble cache-litière (entrée sur le côté, sas à tapis)', 'maison', 0.84, 0.44, 0.55, { c1: '#f4f3ef', c2: '#c9a271', labels: ['Caisson', 'Dessus'], sym: 'cachelitiere', params: [{ k: 'left', label: 'Entrée à gauche', type: 'check', def: false }, { k: 'front', label: 'Entrée en façade', type: 'check', def: false }, { k: 'show', label: "Montrer l'intérieur (sans les portes)", type: 'check', def: false }], build: B.cacheLitiere });
  def('m_ivarlitiere', 'IVAR 80 × 50 × 83 (IKEA, pin) en cache-litière', 'maison', 0.8, 0.5, 0.83, { c1: '#dcc08f', c2: '#dcc08f', labels: ['Caisson', 'Dessus'], sym: 'cachelitiere', params: [{ k: 'left', label: 'Entrée à gauche', type: 'check', def: false }, { k: 'front', label: 'Entrée en façade', type: 'check', def: false }, { k: 'show', label: "Montrer l'intérieur (sans les portes)", type: 'check', def: false }], build: B.cacheLitiere });
  def('m_etagangle', "Étagère d'angle avec livres (planche en L)", 'maison', 0.8, 0.95, 0.28, { c1: '#d9bd8f', labels: ['Bois'], elev: 0.44, wall: true, sym: 'etagangle', params: [{ k: 'pr', label: 'Profondeur de la planche', def: 0.25, min: 8, max: 80 }, { k: 'books', label: 'Avec des livres', type: 'check', def: true }, { k: 'left', label: 'Angle à gauche', type: 'check', def: false }], build: B.etagAngle });
  def('m_matelas', 'Matelas 140 × 190 à plat', 'maison', 1.4, 1.9, 0.2, { c1: '#f2f0ea', labels: ['Tissu'], sym: 'rect', build: (g, o) => B.matelas(g, o) });
  def('m_matelas_l', 'Matelas 140 × 190 debout sur le grand côté', 'maison', 1.9, 0.2, 1.4, { c1: '#f2f0ea', labels: ['Tissu'], sym: 'rect', build: (g, o) => B.matelas(g, o, { up: true }) });
  def('m_matelas_h', 'Matelas 140 × 190 debout sur le petit côté', 'maison', 1.4, 0.2, 1.9, { c1: '#f2f0ea', labels: ['Tissu'], sym: 'rect', build: (g, o) => B.matelas(g, o, { up: true }) });
  def('m_espalier', 'Espalier K-Sport : traction, dips et banc', 'sport', 1.0, 1.265, 2.2, { c1: '#1b1c1e', c2: '#d3151c', labels: ['Acier', 'Coussins'], sym: 'espalier', build: (g, o) => B.espalier(g, o, { bench: true }) });
  def('m_espalier0', 'Espalier K-Sport sans le banc', 'sport', 1.0, 0.72, 2.2, { c1: '#1b1c1e', c2: '#d3151c', labels: ['Acier', 'Coussins'], sym: 'espalier', build: (g, o) => B.espalier(g, o) });



  def('sofa2', 'Canapé 2 places', 'salon', 1.6, 0.9, 0.8, { c1: '#8d969c', c2: '#3b2f27', labels: FAB, sym: 'sofa', build: (g, o) => B.sofa(g, o, 2) });
  def('sofa3', 'Canapé 3 places', 'salon', 2.2, 0.95, 0.8, { c1: '#8d969c', c2: '#3b2f27', labels: FAB, sym: 'sofa', build: (g, o) => B.sofa(g, o, 3) });
  def('sofaL', "Canapé d'angle", 'salon', 2.6, 1.65, 0.8, { c1: '#8d969c', c2: '#3b2f27', labels: FAB, sym: 'sofaL', build: B.sofaL });
  def('sofaLg', "Canapé d'angle (méridienne à gauche)", 'salon', 2.6, 1.65, 0.8, { c1: '#8d969c', c2: '#3b2f27', labels: FAB, sym: 'sofaLg', build: B.sofaLg });
  def('armchair', 'Fauteuil', 'salon', 0.85, 0.85, 0.8, { c1: '#c9a063', c2: '#3b2f27', labels: FAB, sym: 'sofa', build: (g, o) => B.sofa(g, o, 1) });
  def('pouf', 'Pouf', 'salon', 0.5, 0.5, 0.4, { c1: '#d8a7a0', sym: 'round', build: B.pouf });
  def('coffee', 'Table basse', 'salon', 1.1, 0.6, 0.4, { c1: WOOD, c2: DARK, labels: WOOD2, sym: 'table', build: B.table });
  def('coffeeRound', 'Table basse ronde', 'salon', 0.8, 0.8, 0.4, { c1: WOOD, c2: DARK, labels: WOOD2, sym: 'round', build: B.tableRound });
  def('tvstand', 'Meuble TV', 'salon', 1.6, 0.42, 0.48, { c1: '#ece9e3', c2: WOOD, labels: ['Corps', 'Pieds'], sym: 'cab', build: (g, o) => B.cabinet(g, o, { legs: 0.12, handle: false }) });
  def('tv', 'Télévision', 'salon', 1.25, 0.08, 0.74, { c1: '#16171a', elev: 0.48, wall: true, sym: 'wall', build: B.tv });
  def('bookshelf', 'Bibliothèque', 'salon', 0.8, 0.3, 2.0, { c1: WOOD, sym: 'cab', build: (g, o) => B.shelves(g, o, { books: true }) });
  def('sideboard', 'Buffet', 'salon', 1.6, 0.45, 0.8, { c1: '#ece9e3', c2: WOOD, labels: ['Corps', 'Pieds'], sym: 'cab', build: (g, o) => B.cabinet(g, o, { legs: 0.14, colW: 0.53, handleAt: 'top' }) });
  def('console', 'Console', 'salon', 1.1, 0.32, 0.8, { c1: WOOD, c2: DARK, labels: WOOD2, sym: 'table', build: B.table });
  def('shelfwall', 'Étagère murale', 'salon', 0.8, 0.22, 0.035, { c1: WOOD, elev: 1.4, wall: true, sym: 'wall', build: B.shelfWall });

  def('bed160', 'Lit double 160×200', 'chambre', 1.7, 2.1, 1.0, { c1: '#b8c4ca', c2: WOOD, labels: ['Couette', 'Cadre'], sym: 'bed', build: (g, o) => B.bed(g, o) });
  def('bed140', 'Lit double 140×190', 'chambre', 1.5, 2.0, 1.0, { c1: '#b8c4ca', c2: WOOD, labels: ['Couette', 'Cadre'], sym: 'bed', build: (g, o) => B.bed(g, o) });
  def('bed90', 'Lit simple 90×190', 'chambre', 1.0, 2.0, 0.9, { c1: '#d9c7a8', c2: WOOD, labels: ['Couette', 'Cadre'], sym: 'bed', build: (g, o) => B.bed(g, o) });
  def('nightstand', 'Table de chevet', 'chambre', 0.45, 0.4, 0.5, { c1: WOOD, c2: DARK, labels: ['Corps', 'Pieds'], sym: 'cab', build: (g, o) => B.cabinet(g, o, { legs: 0.12, rows: 2, cols: 1 }) });
  def('wardrobe', 'Armoire', 'chambre', 1.5, 0.6, 2.1, { c1: '#ece9e3', sym: 'cab', basic: 'Rangement à portes', build: (g, o) => B.cabinet(g, o, { plinth: 0.06, colW: 0.5, handleAt: 'mid' }) });
  def('dresser', 'Commode', 'chambre', 1.0, 0.45, 0.85, { c1: WOOD, c2: DARK, labels: ['Corps', 'Pieds'], sym: 'cab', basic: 'Rangement à tiroirs', build: (g, o) => B.cabinet(g, o, { legs: 0.1, rows: Math.max(1, Math.round((o.h - 0.1) / 0.2)), cols: Math.max(1, Math.round(o.w / 1.0)) }) });
  def('desk', 'Bureau', 'chambre', 1.4, 0.65, 0.75, { c1: WOOD, c2: '#ece9e3', labels: ['Plateau', 'Caisson'], sym: 'table', build: B.desk });
  def('officechair', 'Chaise de bureau', 'chambre', 0.6, 0.6, 0.95, { c1: '#3d4046', c2: '#1f2023', labels: ['Assise', 'Structure'], sym: 'chair', build: B.officeChair });

  const KL = ['Façades', 'Plan de travail'];
  def('kbase', 'Meuble bas', 'cuisine', 0.6, 0.62, 0.9, { c1: '#f0eee9', c2: '#3b3e42', labels: KL, sym: 'cab', basic: 'Meuble bas + plan de travail', build: (g, o) => B.kbase(g, o) });
  def('kdrawers', 'Meuble bas à tiroirs', 'cuisine', 0.6, 0.62, 0.9, { c1: '#f0eee9', c2: '#3b3e42', labels: KL, sym: 'cab', build: (g, o) => B.kbase(g, o, 3) });
  def('khigh', 'Meuble haut', 'cuisine', 0.6, 0.35, 0.7, { c1: '#f0eee9', elev: 1.45, wall: true, sym: 'cab', build: (g, o) => B.cabinet(g, o, { colW: 0.6, handleAt: 'bottom' }) });
  def('ksink', 'Évier', 'cuisine', 0.8, 0.62, 0.9, { c1: '#f0eee9', c2: '#3b3e42', labels: KL, sym: 'sink', build: B.ksink });
  def('khob', 'Plaque + four', 'cuisine', 0.6, 0.62, 0.9, { c1: '#f0eee9', c2: '#3b3e42', labels: KL, sym: 'hob', build: B.khob });
  def('fridge', 'Réfrigérateur', 'cuisine', 0.6, 0.65, 1.85, { c1: '#c9cdd1', sym: 'cab', build: B.fridge });
  def('island', 'Îlot central', 'cuisine', 1.8, 0.9, 0.9, { c1: '#f0eee9', c2: WOOD, labels: KL, sym: 'table', build: (g, o) => B.cabinet(g, o, { plinth: 0.1, top: 0.04, colW: 0.6, over: 0.02, handleAt: 'top' }) });
  def('table4', 'Table à manger', 'cuisine', 1.6, 0.9, 0.75, { c1: WOOD, c2: DARK, labels: WOOD2, sym: 'table', basic: 'Table (plateau + 4 pieds)', build: B.table });
  def('tableRound', 'Table ronde', 'cuisine', 1.1, 1.1, 0.75, { c1: WOOD, c2: DARK, labels: WOOD2, sym: 'round', build: B.tableRound });
  def('chair', 'Chaise', 'cuisine', 0.45, 0.5, 0.88, { c1: '#e8e2d6', c2: WOOD, labels: ['Assise', 'Structure'], sym: 'chair', build: B.chair });
  def('stool', 'Tabouret de bar', 'cuisine', 0.4, 0.4, 0.75, { c1: WOOD, c2: DARK, labels: ['Assise', 'Pieds'], sym: 'round', build: B.stool });
  def('bench', 'Banc', 'cuisine', 1.2, 0.38, 0.46, { c1: WOOD, c2: DARK, labels: WOOD2, sym: 'table', build: B.table });

  def('bathtub', 'Baignoire', 'sdb', 1.7, 0.75, 0.58, { c1: '#f6f6f4', sym: 'bath', build: B.bathtub });
  def('shower', 'Douche', 'sdb', 0.9, 0.9, 2.0, { c1: '#f6f6f4', labels: ['Receveur'], sym: 'shower', build: B.shower });
  def('vanity', 'Meuble vasque', 'sdb', 0.8, 0.48, 0.85, { c1: WOOD, c2: DARK, labels: ['Corps', 'Pieds'], sym: 'vanity', build: B.vanity });
  def('toilet', 'WC', 'sdb', 0.38, 0.68, 0.8, { c1: '#f6f6f4', sym: 'toilet', build: B.toilet });
  def('washer', 'Lave-linge', 'sdb', 0.6, 0.6, 0.85, { c1: '#f6f6f4', sym: 'washer', build: B.washer });
  def('mirror', 'Miroir', 'sdb', 0.6, 0.03, 0.9, { c1: '#e6eef2', c2: DARK, labels: ['—', 'Cadre'], elev: 1.0, wall: true, sym: 'wall', build: B.mirror });

  def('rug', 'Tapis', 'deco', 2.0, 1.4, 0.012, { c1: '#b9ada0', c2: '#8e8478', labels: ['Centre', 'Bordure'], sym: 'rug', flat: true, build: B.rug });
  def('rugRound', 'Tapis rond', 'deco', 1.6, 1.6, 0.012, { c1: '#b9ada0', c2: '#8e8478', labels: ['Centre', 'Bordure'], sym: 'rugRound', flat: true, build: B.rugRound });
  def('plant', 'Plante verte', 'deco', 0.55, 0.55, 1.3, { c1: '#4f7d4a', c2: '#b8623c', labels: ['Feuillage', 'Pot'], sym: 'plant', build: B.plant });
  def('floorlamp', 'Lampadaire', 'deco', 0.4, 0.4, 1.65, { c1: '#efe6d2', c2: DARK, labels: ['Abat-jour', 'Pied'], sym: 'lamp', build: B.floorlamp });
  def('tablelamp', 'Lampe à poser', 'deco', 0.25, 0.25, 0.42, { c1: '#efe6d2', c2: '#b8623c', labels: ['Abat-jour', 'Pied'], elev: 0.5, sym: 'lamp', build: B.tablelamp });
  def('pendant', 'Suspension', 'deco', 0.45, 0.45, 0.8, { c1: '#33363b', elev: 1.7, sym: 'lamp', build: B.pendant });
  def('painting', 'Tableau', 'deco', 0.8, 0.03, 0.6, { c1: '#486d8a', c2: '#2b2d30', labels: ['Œuvre', 'Cadre'], elev: 1.35, wall: true, sym: 'wall', build: B.painting });
  def('curtain', 'Rideau', 'deco', 1.4, 0.1, 2.3, { c1: '#e3ddd0', c2: DARK, labels: ['Tissu', 'Tringle'], elev: 0.05, wall: true, sym: 'wall', build: B.curtain });
  def('radiator', 'Radiateur', 'deco', 1.0, 0.1, 0.6, { c1: '#f3f1ec', elev: 0.15, wall: true, sym: 'wall', build: B.radiator });

  def('box', 'Bloc / pavé', 'structure', 1.0, 1.0, 1.0, { c1: '#b9b2a5', sym: 'rect', basic: 'Bloc / pavé', arch: true, build: B.box });
  def('cylinder', 'Cylindre / poteau', 'structure', 0.3, 0.3, 2.5, { c1: '#b9b2a5', sym: 'round', basic: 'Cylindre', arch: true, build: B.cylinder });
  def('panel', 'Panneau / cloison', 'structure', 1.0, 0.03, 1.0, { c1: '#e3ddd0', sym: 'wall', basic: 'Panneau', build: B.panel });
  def('shelves', 'Étagère ouverte', 'structure', 0.8, 0.3, 1.8, { c1: WOOD, sym: 'cab', basic: 'Étagère ouverte', build: (g, o) => B.shelves(g, o) });
  def('stairs', 'Escalier droit', 'structure', 0.9, 3.0, 2.7, { c1: WOOD, c2: '#ece9e3', labels: ['Marches', 'Limons'], sym: 'stairs', fitLevel: true, arch: true, build: B.stairs });
  def('stairsOpen', 'Escalier ajouré', 'structure', 0.9, 3.0, 2.7, { c1: '#8a4b2a', c2: '#7a4024', labels: ['Marches', 'Limons'], sym: 'stairs', fitLevel: true, arch: true, build: (g, o) => B.stairs(g, o, true) });
  def('tremie', 'Trémie (trou au sol)', 'structure', 0.9, 3.0, 0.01, { c1: '#888888', labels: [], sym: 'tremie', hole: true, flat: true, arch: true, build: B.none });
  def('railing', 'Garde-corps', 'structure', 1.5, 0.05, 1.0, { c1: '#3b3e42', sym: 'wall', arch: true, build: B.railing });
  def('rampant', 'Sous-pente (rampant)', 'structure', 3.0, 1.72, 1.3, { c1: '#f6f5f2', labels: ['Peinture'], elev: 1.2, sym: 'rampant', outline: true, edgeHit: true, arch: true, build: B.rampant });
  def('velux', 'Fenêtre de toit', 'structure', 0.78, 0.78, 0.59, { c1: '#a9c9df', c2: '#c8935a', labels: ['Vitrage', 'Cadre'], elev: 1.43, sym: 'velux', outline: true, arch: true, build: B.velux });

  // KALLAX (IKEA) : toutes les tailles de la gamme, debout et couchées, 39 cm de profondeur ; le contenu de chaque case se règle dans le panneau du meuble
  const KXN = { 42: 1, 77: 2, 112: 3, 147: 4, 182: 5 }, KXW = '#f4f3ef';
  const kallax = (id, name, wc, hc, cols, rows, o) => def(id, name, 'kallax', wc / 100, 0.39, hc / 100, { c1: KXW, c2: KXW, labels: ['Structure', 'Portes & tiroirs'], sym: 'cab', grid: [cols, rows], cells: (o && o.cells) || null, build: (g, q) => B.kallax(g, q, Object.assign({ cols, rows }, o)) });
  for (const [wc, hc] of [[42, 42], [42, 77], [77, 42], [42, 112], [112, 42], [42, 147], [147, 42], [77, 77], [77, 112], [112, 77], [77, 147], [147, 77], [112, 147], [147, 112], [147, 147], [182, 182]])
    kallax('kx_' + wc + 'x' + hc, 'KALLAX ' + wc + ' × ' + hc + (wc < hc ? ' debout' : wc > hc ? ' couché' : ''), wc, hc, KXN[wc], KXN[hc]);
  kallax('kx_tv', 'KALLAX 147 × 60 sur structure (banc TV)', 147, 60, 4, 1, { base: true });
  kallax('kx_77b', 'KALLAX 77 × 94 sur structure', 77, 94, 2, 2, { base: true });
  kallax('kx_147b', 'KALLAX 147 × 94 sur structure', 147, 94, 4, 2, { base: true });
  kallax('kx_77x147a', 'KALLAX 77 × 147 avec portes et tiroirs', 77, 147, 2, 4, { cells: ['', '', '', '', 'drawers', 'drawers', 'door', 'door'] });
  kallax('kx_147x147a', 'KALLAX 147 × 147 avec 8 accessoires', 147, 147, 4, 4, { cells: ['', '', '', '', '', '', '', '', 'drawers', 'drawers', 'drawers', 'drawers', 'door', 'door', 'door', 'door'] });

  // ---------------------------------------------------------------- gammes IKEA (catalogue français)
  // Formes génériques aux dimensions de catalogue : largeur, profondeur, hauteur en cm. Les cotes sont notées de mémoire, sans relecture
  // fiche par fiche : à vérifier sur ikea.com/fr avant d'acheter. Chaque ligne : nom, l, p, h, forme, couleur, options de forme, options du modèle.
  const IKW = '#f4f3ef', IKB = '#4a3a2e', IKO = '#cfae7c', IKP = '#dcc08f', IKN = '#2a2b2e', IKG = '#8d969c', IKE = '#d9cdb8', IKA = '#4b4f55', IKM = '#b9bcbf';
  const FORMES = {
    books: () => ({ sym: 'cab', labels: ['Structure'], build: (g, o) => B.shelves(g, o, { books: true }) }),
    open: () => ({ sym: 'cab', labels: ['Structure'], build: (g, o) => B.shelves(g, o) }),
    glass: () => ({ sym: 'cab', labels: ['Structure'], build: B.billyVitre }),
    doors: (p) => ({ sym: 'cab', labels: ['Corps', 'Pieds'], build: (g, o) => B.cabinet(g, o, Object.assign({ plinth: 0.05, colW: 0.5, handleAt: 'mid' }, p)) }),
    drawers: (p) => ({ sym: 'cab', labels: ['Corps', 'Pieds'], build: (g, o) => B.cabinet(g, o, Object.assign({ rows: Math.max(1, Math.round(o.h / 0.24)), cols: Math.max(1, Math.round(o.w / 0.85)) }, p)) }),
    tv: (p) => ({ sym: 'cab', labels: ['Corps', 'Pieds'], build: (g, o) => B.cabinet(g, o, Object.assign({ colW: 0.6, handle: false }, p)) }),
    sofa: (p) => ({ sym: 'sofa', labels: FAB, c2: '#3b2f27', build: (g, o) => B.sofa(g, o, (p && p.n) || 3) }),
    sofaL: () => ({ sym: 'sofaL', labels: FAB, c2: '#3b2f27', build: B.sofaL }),
    pouf: () => ({ sym: 'round', build: B.pouf }),
    bed: () => ({ sym: 'bed', labels: ['Couette', 'Cadre'], build: (g, o) => B.bed(g, o) }),
    table: () => ({ sym: 'table', labels: WOOD2, build: B.table }),
    round: () => ({ sym: 'round', labels: WOOD2, build: B.tableRound }),
    chair: () => ({ sym: 'chair', labels: ['Assise', 'Structure'], build: B.chair }),
    ochair: () => ({ sym: 'chair', labels: ['Assise', 'Structure'], c2: '#1f2023', build: B.officeChair }),
    stool: () => ({ sym: 'round', labels: ['Assise', 'Pieds'], build: B.stool }),
    kbase: () => ({ sym: 'cab', labels: KL, c2: '#3b3e42', build: (g, o) => B.kbase(g, o) }),
    khigh: () => ({ sym: 'cab', elev: 1.45, wall: true, build: (g, o) => B.cabinet(g, o, { colW: 0.6, handleAt: 'bottom' }) }),
    vanity: () => ({ sym: 'vanity', labels: ['Corps', 'Pieds'], build: B.vanity }),
    mirror: () => ({ sym: 'wall', labels: ['—', 'Cadre'], wall: true, elev: 0.1, build: B.mirror }),
    rug: () => ({ sym: 'rug', labels: ['Centre', 'Bordure'], flat: true, build: B.rug }),
    rugRound: () => ({ sym: 'rugRound', labels: ['Centre', 'Bordure'], flat: true, build: B.rugRound }),
    flamp: () => ({ sym: 'lamp', labels: ['Abat-jour', 'Pied'], c2: DARK, build: B.floorlamp }),
    tlamp: () => ({ sym: 'lamp', labels: ['Abat-jour', 'Pied'], c2: DARK, elev: 0.5, build: B.tablelamp }),
    pend: () => ({ sym: 'lamp', elev: 1.7, build: B.pendant }),
    wshelf: () => ({ sym: 'wall', wall: true, elev: 1.4, build: B.shelfWall }),
  };
  function gamme(prefixe, cat, rows) {
    for (const [name, w, d, h, kind, col, p, extra] of rows) {
      const o = Object.assign({}, FORMES[kind](p), kind === 'bed' ? { c1: '#e9e6df', c2: col } : { c1: col }, extra);
      if (o.c2 == null) o.c2 = kind === 'rug' || kind === 'rugRound' ? U.shade(col, -0.12) : col;
      def(prefixe + name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''), name, cat, w / 100, d / 100, h / 100, o);
    }
  }
  const ikea = (cat, rows) => gamme('ik_', cat, rows);
  ikea('ik_rang', [
    ['BILLY bibliothèque 80 × 202', 80, 28, 202, 'books', IKW], ['BILLY bibliothèque 40 × 202', 40, 28, 202, 'books', IKW], ['BILLY bibliothèque 80 × 106', 80, 28, 106, 'books', IKW], ['BILLY bibliothèque 40 × 106', 40, 28, 106, 'books', IKW],
    ['BILLY / OXBERG vitrée 80 × 202', 80, 30, 202, 'glass', IKW], ['HEMNES bibliothèque 90 × 197', 90, 37, 197, 'books', IKW], ['HEMNES vitrine 90 × 197', 90, 37, 197, 'glass', IKW],
    ['EKET rangement 35 × 35', 35, 35, 35, 'doors', IKW, { plinth: 0, cols: 1 }], ['EKET rangement 70 × 35', 70, 35, 35, 'doors', IKW, { plinth: 0, cols: 2 }], ['EKET rangement 70 × 70', 70, 35, 70, 'doors', IKW, { plinth: 0, cols: 2, rows: 2 }],
    ['BESTÅ rangement 60 × 64', 60, 42, 64, 'doors', IKW, { plinth: 0, cols: 1 }], ['BESTÅ rangement 120 × 65', 120, 42, 65, 'doors', IKW, { plinth: 0, cols: 2 }], ['BESTÅ rangement 180 × 65', 180, 42, 65, 'doors', IKW, { plinth: 0, cols: 3 }], ['BESTÅ rangement haut 60 × 193', 60, 42, 193, 'doors', IKW, { plinth: 0, cols: 1 }],
    ['IVAR élément à portes 80 × 30 × 83', 80, 30, 83, 'doors', IKP, { plinth: 0, cols: 2 }], ['IVAR élément à portes 80 × 50 × 83', 80, 50, 83, 'doors', IKP, { plinth: 0, cols: 2 }], ['IVAR étagère 89 × 30 × 179', 89, 30, 179, 'open', IKP], ['IVAR étagère 89 × 50 × 179', 89, 50, 179, 'open', IKP],
    ['HEJNE étagère 78 × 171', 78, 31, 171, 'open', IKP], ['BROR étagère 85 × 190', 85, 40, 190, 'open', IKN], ['OMAR étagère 92 × 181', 92, 36, 181, 'open', IKM], ['FJÄLKINGE étagère 118 × 193', 118, 35, 193, 'open', IKW],
    ['VITTSJÖ étagère 100 × 175', 100, 36, 175, 'open', IKN], ['VITTSJÖ étagère 51 × 175', 51, 36, 175, 'open', IKN], ['LAIVA bibliothèque 62 × 165', 62, 24, 165, 'books', IKB], ['GERSBY bibliothèque 60 × 180', 60, 24, 180, 'books', IKW], ['BAGGEBO étagère 50 × 80', 50, 30, 80, 'open', IKW], ['LERBERG étagère 60 × 148', 60, 35, 148, 'open', IKA],
    ['DETOLF vitrine 43 × 163', 43, 37, 163, 'glass', IKN], ['MILSBO vitrine 73 × 175', 73, 42, 175, 'glass', IKA], ['FABRIKÖR vitrine 57 × 150', 57, 47, 150, 'glass', IKA], ['BLÅLIDEN vitrine 35 × 151', 35, 32, 151, 'glass', IKW], ['RUDSTA vitrine 42 × 155', 42, 37, 155, 'glass', IKA],
    ['VIHALS rangement 95 × 90', 95, 37, 90, 'doors', IKW, { cols: 2 }], ['HAUGA rangement 70 × 116', 70, 46, 116, 'doors', IKW, { cols: 2 }], ['PLATSA caisson 80 × 55 × 60', 80, 55, 60, 'doors', IKW, { plinth: 0, cols: 2 }],
    ['TROFAST rangement 46 × 94', 46, 30, 94, 'open', IKW], ['TROFAST rangement 99 × 56', 99, 44, 56, 'open', IKW], ['TROFAST rangement 99 × 94', 99, 44, 94, 'open', IKW],
  ]);
  ikea('ik_salon', [
    ['KIVIK canapé 2 places', 190, 95, 83, 'sofa', IKG, { n: 2 }], ['KIVIK canapé 3 places', 228, 95, 83, 'sofa', IKG], ['KIVIK canapé avec méridienne', 280, 163, 83, 'sofaL', IKG],
    ['EKTORP canapé 2 places', 179, 88, 88, 'sofa', IKE, { n: 2 }], ['EKTORP canapé 3 places', 218, 88, 88, 'sofa', IKE], ['KLIPPAN canapé 2 places', 180, 88, 66, 'sofa', IKA, { n: 2 }],
    ['VIMLE canapé 2 places', 171, 98, 83, 'sofa', IKE, { n: 2 }], ['VIMLE canapé 3 places', 241, 98, 83, 'sofa', IKE], ['VIMLE canapé avec méridienne', 252, 164, 83, 'sofaL', IKE], ['SÖDERHAMN canapé 3 places', 198, 99, 83, 'sofa', IKG],
    ['FRIHETEN angle convertible', 230, 151, 66, 'sofaL', IKA], ['LANDSKRONA canapé 2 places', 164, 89, 78, 'sofa', IKG, { n: 2 }], ['LANDSKRONA canapé 3 places', 204, 89, 78, 'sofa', IKG], ['GLOSTAD canapé 2 places', 137, 78, 66, 'sofa', IKA, { n: 2 }],
    ['LYCKSELE convertible 2 places', 142, 100, 87, 'sofa', IKA, { n: 2 }], ['NYHAMN convertible 3 places', 200, 97, 90, 'sofa', IKG],
    ['POÄNG fauteuil', 68, 82, 100, 'sofa', IKE, { n: 1 }, { c2: IKO }], ['POÄNG repose-pieds', 68, 54, 39, 'pouf', IKE], ['STRANDMON fauteuil à oreilles', 82, 96, 101, 'sofa', '#6b7f6a', { n: 1 }], ['EKERÖ fauteuil', 70, 73, 75, 'sofa', IKA, { n: 1 }], ['PELLO fauteuil', 67, 85, 96, 'sofa', IKE, { n: 1 }, { c2: IKO }], ['VEDBO fauteuil', 73, 65, 75, 'sofa', IKG, { n: 1 }],
    ['LACK table basse 90 × 55', 90, 55, 45, 'table', IKW], ['LACK table basse 118 × 78', 118, 78, 45, 'table', IKW], ["LACK table d'appoint 55 × 55", 55, 55, 45, 'table', IKW], ['LISABO table basse 118 × 50', 118, 50, 50, 'table', IKO], ['VITTSJÖ tables gigognes 90 × 50', 90, 50, 50, 'table', IKN],
    ['STOCKHOLM table basse 180 × 59', 180, 59, 40, 'table', '#7a5a3c'], ['FJÄLLBO table basse 90 × 46', 90, 46, 46, 'table', IKN], ['KRAGSTA table basse ronde 90', 90, 90, 48, 'round', IKN], ['BORGEBY table basse ronde 70', 70, 70, 42, 'round', IKO], ['GLADOM table plateau ronde 45', 45, 45, 53, 'round', IKN],
    ['BESTÅ banc TV 120', 120, 42, 39, 'tv', IKW], ['BESTÅ banc TV 180', 180, 42, 38, 'tv', IKW], ['LACK banc TV 160', 160, 35, 36, 'tv', IKW], ['LACK banc TV 90', 90, 26, 45, 'tv', IKW], ['HEMNES banc TV 148', 148, 47, 57, 'tv', IKW], ['BRIMNES banc TV 120', 120, 41, 53, 'tv', IKW], ['BRIMNES banc TV 180', 180, 41, 53, 'tv', IKW],
    ['HAUGA banc TV 138', 138, 36, 54, 'tv', IKW], ['FJÄLLBO banc TV 150', 150, 36, 54, 'tv', IKN], ['BYÅS banc TV 160', 160, 42, 45, 'tv', IKW],
    ['LACK étagère murale 110', 110, 26, 5, 'wshelf', IKW], ['LACK étagère murale 190', 190, 26, 5, 'wshelf', IKW], ['LACK étagère murale 30', 30, 26, 5, 'wshelf', IKW], ['BERGSHULT étagère murale 80', 80, 20, 2.5, 'wshelf', IKW], ['BERGSHULT étagère murale 120', 120, 30, 2.5, 'wshelf', IKW],
  ]);
  ikea('ik_chambre', [
    ['MALM lit 90 × 200', 105, 209, 100, 'bed', IKW], ['MALM lit 140 × 200', 156, 209, 100, 'bed', IKW], ['MALM lit 160 × 200', 176, 209, 100, 'bed', IKW], ['MALM lit 180 × 200', 196, 209, 100, 'bed', IKW],
    ['HEMNES lit 160 × 200', 174, 211, 120, 'bed', IKW], ['BRIMNES lit à tiroirs 140 × 200', 146, 206, 111, 'bed', IKW], ['BRIMNES lit à tiroirs 160 × 200', 166, 206, 111, 'bed', IKW], ['SONGESAND lit 160 × 200', 173, 207, 95, 'bed', IKW],
    ['TARVA lit 160 × 200', 168, 209, 92, 'bed', IKP], ['NEIDEN lit 90 × 200', 97, 206, 65, 'bed', IKP], ['SLATTUM lit capitonné 160 × 200', 164, 206, 100, 'bed', IKG], ['IDANÄS lit 160 × 200', 171, 211, 121, 'bed', IKW], ['UTÅKER lit empilable 80 × 200', 83, 205, 46, 'bed', IKP],
    ['BRIMNES lit banquette 80 × 200', 86, 205, 57, 'bed', IKW], ['HEMNES lit banquette 80 × 200', 89, 211, 86, 'bed', IKW], ['KURA lit réversible 90 × 200', 99, 209, 116, 'bed', IKP], ['SNIGLAR lit bébé 60 × 120', 66, 124, 80, 'bed', IKP], ['SUNDVIK lit bébé 60 × 120', 67, 125, 85, 'bed', IKW],
    ['MALM chevet 2 tiroirs', 40, 48, 55, 'drawers', IKW, { rows: 2, cols: 1 }], ['HEMNES chevet', 46, 35, 70, 'drawers', IKW, { rows: 2, cols: 1, legs: 0.2 }], ['KULLEN chevet 2 tiroirs', 35, 40, 49, 'drawers', IKW, { rows: 2, cols: 1 }], ['BRIMNES chevet', 39, 41, 53, 'drawers', IKW, { rows: 2, cols: 1 }],
    ['MALM commode 3 tiroirs', 80, 48, 78, 'drawers', IKW, { rows: 3, cols: 1 }], ['MALM commode 4 tiroirs', 80, 48, 100, 'drawers', IKW, { rows: 4, cols: 1 }], ['MALM commode 6 tiroirs haute', 80, 48, 123, 'drawers', IKW, { rows: 6, cols: 1 }], ['MALM commode 6 tiroirs large', 160, 48, 78, 'drawers', IKW, { rows: 3, cols: 2 }],
    ['HEMNES commode 3 tiroirs', 108, 50, 96, 'drawers', IKW, { rows: 3, cols: 1, legs: 0.1 }], ['HEMNES commode 6 tiroirs', 108, 50, 131, 'drawers', IKW, { rows: 5, cols: 1, legs: 0.1 }], ['HEMNES commode 8 tiroirs', 160, 50, 96, 'drawers', IKW, { rows: 4, cols: 2, legs: 0.1 }],
    ['KULLEN commode 5 tiroirs', 70, 40, 112, 'drawers', IKW, { rows: 5, cols: 1 }], ['KULLEN commode 6 tiroirs', 140, 40, 72, 'drawers', IKW, { rows: 3, cols: 2 }], ['BRIMNES commode 3 tiroirs', 78, 41, 95, 'drawers', IKW, { rows: 3, cols: 1 }], ['BRIMNES commode 4 tiroirs', 78, 41, 124, 'drawers', IKW, { rows: 4, cols: 1 }],
    ['HAUGA commode 3 tiroirs', 70, 46, 84, 'drawers', IKW, { rows: 3, cols: 1 }], ['HAUGA commode 6 tiroirs', 138, 46, 84, 'drawers', IKW, { rows: 3, cols: 2 }],
    ['PAX armoire 50 × 201', 50, 60, 201, 'doors', IKW, { cols: 1 }], ['PAX armoire 100 × 201', 100, 60, 201, 'doors', IKW, { cols: 2 }], ['PAX armoire 150 × 201', 150, 60, 201, 'doors', IKW, { cols: 3 }], ['PAX armoire 200 × 201', 200, 60, 201, 'doors', IKW, { cols: 4 }],
    ['PAX armoire 50 × 236', 50, 60, 236, 'doors', IKW, { cols: 1 }], ['PAX armoire 100 × 236', 100, 60, 236, 'doors', IKW, { cols: 2 }], ['PAX armoire 150 × 236', 150, 60, 236, 'doors', IKW, { cols: 3 }], ['PAX armoire 200 × 236', 200, 60, 236, 'doors', IKW, { cols: 4 }],
    ['PAX armoire portes coulissantes 150 × 236', 150, 66, 236, 'doors', IKW, { cols: 2, handle: false }], ['PAX armoire portes coulissantes 200 × 236', 200, 66, 236, 'doors', IKW, { cols: 2, handle: false }],
    ['KLEPPSTAD armoire 2 portes', 79, 55, 176, 'doors', IKW, { cols: 2 }], ['KLEPPSTAD armoire 3 portes', 117, 55, 176, 'doors', IKW, { cols: 3 }], ['BRIMNES armoire 2 portes', 78, 50, 190, 'doors', IKW, { cols: 2 }], ['BRIMNES armoire 3 portes', 117, 50, 190, 'doors', IKW, { cols: 3 }],
    ['HAUGA armoire 3 portes', 118, 55, 199, 'doors', IKW, { cols: 3 }], ['VIHALS armoire 2 portes', 105, 57, 200, 'doors', IKW, { cols: 2 }],
  ]);
  ikea('ik_bureau', [
    ['MICKE bureau 73 × 50', 73, 50, 75, 'table', IKW], ['MICKE bureau 105 × 50', 105, 50, 75, 'table', IKW], ['MICKE bureau 142 × 50', 142, 50, 75, 'table', IKW], ['MALM bureau 140 × 65', 140, 65, 73, 'table', IKW], ['HEMNES bureau 155 × 65', 155, 65, 74, 'table', IKW],
    ['LAGKAPTEN / ADILS bureau 120 × 60', 120, 60, 73, 'table', IKW], ['LAGKAPTEN / ADILS bureau 140 × 60', 140, 60, 73, 'table', IKW], ['LAGKAPTEN / ADILS bureau 160 × 80', 160, 80, 73, 'table', IKW], ['LAGKAPTEN / ADILS bureau 200 × 60', 200, 60, 73, 'table', IKW],
    ['LINNMON / ADILS bureau 100 × 60', 100, 60, 73, 'table', IKW], ['LINNMON / ADILS bureau 150 × 75', 150, 75, 73, 'table', IKW], ['BEKANT bureau 120 × 80', 120, 80, 75, 'table', IKW], ['BEKANT bureau 160 × 80', 160, 80, 75, 'table', IKW],
    ['IDÅSEN bureau 160 × 80', 160, 80, 75, 'table', IKN], ['TROTTEN bureau 120 × 70', 120, 70, 75, 'table', IKW], ['TROTTEN bureau 160 × 80', 160, 80, 75, 'table', IKW],
    ['ALEX caisson à tiroirs 36 × 70', 36, 58, 70, 'drawers', IKW, { rows: 5, cols: 1 }], ['ALEX caisson 9 tiroirs 36 × 116', 36, 48, 116, 'drawers', IKW, { rows: 9, cols: 1 }],
    ['MARKUS chaise de bureau', 62, 60, 135, 'ochair', '#3d4046'], ['FLINTAN chaise de bureau', 74, 69, 108, 'ochair', '#3d4046'], ['LÅNGFJÄLL chaise de bureau', 68, 68, 98, 'ochair', IKE],
  ]);
  ikea('ik_repas', [
    ['EKEDALEN table 120 × 80', 120, 80, 75, 'table', IKW], ['EKEDALEN table allongée 180 × 80', 180, 80, 75, 'table', IKW], ['LISABO table 140 × 78', 140, 78, 74, 'table', IKO], ['SKOGSTA table 235 × 100', 235, 100, 74, 'table', '#b98a55'], ['MÖRBYLÅNGA table 220 × 100', 220, 100, 74, 'table', IKO],
    ['MELLTORP table 125 × 75', 125, 75, 74, 'table', IKW], ['MELLTORP table 75 × 75', 75, 75, 74, 'table', IKW], ['LERHAMN table 118 × 74', 118, 74, 75, 'table', IKB], ['NORDEN table à rabats ouverte 152 × 80', 152, 80, 74, 'table', IKW], ['NORDVIKEN table 152 × 95', 152, 95, 75, 'table', IKW],
    ['DANDERYD table 130 × 80', 130, 80, 75, 'table', IKO], ['PINNTORP table 125 × 75', 125, 75, 75, 'table', IKO], ['INGATORP table ronde 110', 110, 110, 74, 'round', IKW], ['DOCKSTA table ronde 103', 103, 103, 75, 'round', IKW],
    ['ADDE chaise', 39, 47, 77, 'chair', IKW], ['TEODORES chaise', 46, 54, 80, 'chair', IKW], ['STEFAN chaise', 42, 49, 90, 'chair', IKB], ['INGOLF chaise', 43, 52, 91, 'chair', IKW], ['ODGER chaise', 45, 51, 81, 'chair', IKE], ['EKEDALEN chaise', 43, 51, 95, 'chair', IKG, null, { c2: IKW }], ['BERGMUND chaise', 52, 59, 96, 'chair', IKG, null, { c2: IKN }],
    ['STIG tabouret de bar 63', 36, 36, 63, 'stool', IKN], ['KYRRE tabouret', 42, 48, 45, 'stool', IKO],
    ['METOD élément bas 40', 40, 62, 90, 'kbase', IKW], ['METOD élément bas 60', 60, 62, 90, 'kbase', IKW], ['METOD élément bas 80', 80, 62, 90, 'kbase', IKW], ['METOD élément haut 60 × 60', 60, 37, 60, 'khigh', IKW], ['METOD élément haut 60 × 80', 60, 37, 80, 'khigh', IKW], ['METOD élément haut 80 × 80', 80, 37, 80, 'khigh', IKW], ['METOD élément haut 60 × 100', 60, 37, 100, 'khigh', IKW],
    ['METOD colonne 60 × 208', 60, 60, 208, 'doors', IKW, { plinth: 0.08, cols: 1 }], ['METOD colonne 60 × 228', 60, 60, 228, 'doors', IKW, { plinth: 0.08, cols: 1 }], ['KNOXHULT élément bas 120', 120, 61, 91, 'kbase', IKW], ['KNOXHULT élément bas 180', 180, 61, 91, 'kbase', IKW], ['KNOXHULT élément haut 120', 120, 31, 75, 'khigh', IKW],
    ['VADHOLMA îlot 126 × 79', 126, 79, 90, 'kbase', IKN, null, { c2: IKO }], ['TORNVIKEN îlot 126 × 77', 126, 77, 90, 'kbase', IKW, null, { c2: IKO }], ['FÖRHÖJA desserte 100 × 43', 100, 43, 90, 'open', IKO], ['RÅSKOG desserte 35 × 45', 35, 45, 78, 'open', IKN], ['SUNNERSTA mini-cuisine 112 × 56', 112, 56, 139, 'open', IKW],
  ]);
  ikea('ik_sdb', [
    ['GODMORGON / ODENSVIK meuble lavabo 60', 60, 49, 89, 'vanity', IKW], ['GODMORGON / ODENSVIK meuble lavabo 80', 80, 49, 89, 'vanity', IKW], ['GODMORGON / ODENSVIK meuble lavabo 100', 100, 49, 89, 'vanity', IKW], ['GODMORGON / ODENSVIK meuble lavabo 120', 120, 49, 89, 'vanity', IKW],
    ['HEMNES / RÄTTVIKEN meuble lavabo 82', 82, 49, 89, 'vanity', IKW], ['ENHET / TVÄLLEN meuble lavabo 64', 64, 43, 87, 'vanity', IKW], ['LILLÅNGEN meuble lavabo 40', 40, 41, 92, 'vanity', IKW],
    ['GODMORGON colonne 40 × 192', 40, 32, 192, 'doors', IKW, { cols: 1 }], ['NYSJÖN colonne 30 × 190', 30, 32, 190, 'doors', IKW, { cols: 1 }], ['VILTO étagère 46 × 150', 46, 26, 150, 'open', IKO],
    ['HOVET miroir 78 × 196', 78, 3, 196, 'mirror', '#e6eef2', null, { c2: IKM }], ['NISSEDAL miroir 65 × 150', 65, 3, 150, 'mirror', '#e6eef2', null, { c2: IKW }], ['NISSEDAL miroir 40 × 150', 40, 3, 150, 'mirror', '#e6eef2', null, { c2: IKW }], ['KNAPPER miroir sur pied 48 × 160', 48, 5, 160, 'mirror', '#e6eef2', null, { c2: IKW, elev: 0 }],
    ['HEMNES armoire à chaussures 2 casiers', 89, 30, 127, 'doors', IKW, { cols: 1, rows: 2, legs: 0.12, plinth: 0 }], ['STÄLL armoire à chaussures 4 casiers', 96, 17, 90, 'doors', IKW, { cols: 2, rows: 2, plinth: 0 }], ['STÄLL armoire à chaussures 3 casiers', 79, 29, 148, 'doors', IKW, { cols: 1, rows: 3, plinth: 0 }],
    ['BISSA armoire à chaussures 2 casiers', 49, 28, 93, 'doors', IKW, { cols: 1, rows: 2, plinth: 0 }], ['BISSA armoire à chaussures 3 casiers', 49, 28, 135, 'doors', IKW, { cols: 1, rows: 3, plinth: 0 }], ['TRONES rangement chaussures mural', 52, 18, 39, 'doors', IKW, { cols: 1, plinth: 0, handle: false }, { elev: 0.2, wall: true }],
    ['MACKAPÄR armoire à chaussures 80 × 102', 80, 35, 102, 'doors', IKW, { cols: 2 }], ['PINNIG portemanteau avec banc 90 × 193', 90, 37, 193, 'open', IKN], ['HEMNES banc à chaussures 85', 85, 32, 65, 'table', IKW], ['TJUSIG banc à chaussures 81', 81, 34, 50, 'table', IKN],
  ]);
  ikea('ik_deco', [
    ['LOHALS tapis 160 × 230', 160, 230, 1.2, 'rug', '#c8b48e'], ['LOHALS tapis 200 × 300', 200, 300, 1.2, 'rug', '#c8b48e'], ['STOENSE tapis 133 × 195', 133, 195, 1.8, 'rug', '#8d8f92'], ['STOENSE tapis 170 × 240', 170, 240, 1.8, 'rug', '#8d8f92'], ['STOENSE tapis 200 × 300', 200, 300, 1.8, 'rug', '#8d8f92'],
    ['VINDUM tapis 170 × 230', 170, 230, 3, 'rug', '#e9e6df'], ['VINDUM tapis 200 × 270', 200, 270, 3, 'rug', '#e9e6df'], ['VINDUM tapis rond 130', 130, 130, 3, 'rugRound', '#e9e6df'], ['TIPHEDE tapis 120 × 180', 120, 180, 0.6, 'rug', '#d8cfbd'], ['TIPHEDE tapis 155 × 220', 155, 220, 0.6, 'rug', '#d8cfbd'],
    ['HEKTAR lampadaire', 30, 30, 181, 'flamp', IKA], ['ÅRSTID lampadaire', 31, 31, 155, 'flamp', '#efe6d2'], ['ÅRSTID lampe de table', 22, 22, 55, 'tlamp', '#efe6d2'], ['FADO lampe de table', 25, 25, 24, 'tlamp', '#f3f1ec'], ['REGOLIT suspension 45', 45, 45, 45, 'pend', '#f3f1ec'], ['SINNERLIG suspension 50', 50, 50, 37, 'pend', IKO],
    ['FLISAT table enfant 83 × 58', 83, 58, 48, 'table', IKP], ['LÄTT table enfant 63 × 48', 63, 48, 45, 'table', IKW], ['MAMMUT table enfant 77 × 55', 77, 55, 48, 'table', '#7fb2d6'], ['MAMMUT chaise enfant', 39, 36, 67, 'chair', '#7fb2d6'], ['SMÅSTAD banc coffre 90', 90, 52, 48, 'drawers', IKW, { rows: 1, cols: 1 }],
    ['TÄRNÖ table de balcon 55 × 54', 55, 54, 70, 'table', IKO, null, { c2: IKN }], ['TÄRNÖ chaise de balcon', 39, 40, 79, 'chair', IKO, null, { c2: IKN }], ['ASKHOLMEN table de balcon 60 × 62', 60, 62, 73, 'table', '#b98a55'], ['ÄPPLARÖ table à rabats 140 × 78', 140, 78, 72, 'table', '#a9764a'], ['ÄPPLARÖ chaise', 45, 58, 80, 'chair', '#a9764a'], ['ÄPPLARÖ banc 117', 117, 65, 80, 'sofa', '#a9764a', { n: 2 }], ['LÄCKÖ table ronde 70', 70, 70, 71, 'round', IKA],
  ]);

  // ce qu'il faut pour déclarer d'autres modèles dans un fichier à part (formes-enseignes.js, cat-enseignes.js, cat-bricolage.js, cat-sport.js)
  C.atelier = { def, gamme, FORMES, SYM, B, mat, chrome, box, cyl, ball, tube, legs, body, ln, ell };
  C.list = () => Array.from(defs.values());
  // formes que Claude peut choisir pour l'import par photo : les modèles courants d'origine et, parmi les plus récents, un exemple de chaque silhouette
  // utile. Le relais (lib/claude-relais.js) refuse les listes de plus de 150 formes.
  const PHOTO = new Set(('canape_panoramique canape_chesterfield meridienne fauteuil_a_oreilles fauteuil_scandinave_en_bois pouf_coffre_carre pouf_poire tables_gigognes table_basse_a_tablette '
    + 'table_basse_en_verre table_basse_ovale bout_de_canape meuble_tv_a_niches etagere_echelle vitrine cheminee poele_a_bois piano_droit lits_superposes_90_190 lit_cabane_90_190 lit_bebe_a_barreaux '
    + 'armoire_coulissante_a_miroir portant_a_vetements coiffeuse miroir_sur_pied bureau_d_angle bureau_a_deux_tiroirs meuble_bas_d_angle colonne_four_et_micro_ondes refrigerateur_americain '
    + 'desserte_a_roulettes vaisselier table_tulipe chaise_a_accoudoirs tabouret_de_bar_a_dossier banc_a_dossier lavabo_sur_colonne baignoire_ilot lampadaire_arc lampadaire_trepied '
    + 'lustre_a_bougies miroir_rond porte_manteau_sur_pied paravent arbre_a_chat').split(' ').map((n) => 'g_' + n));
  const PHOTO_CATS = new Set(['salon', 'chambre', 'cuisine', 'sdb', 'deco', 'structure', 'sport']);
  C.photoBases = () => C.list().filter((d) => !d.custom && !d.hole && PHOTO_CATS.has(d.cat) && (!d.id.startsWith('g_') || PHOTO.has(d.id)));
  C.basics = () => C.list().filter((d) => d.basic);
  // modèles sur mesure : ceux de la bibliothèque personnelle et ceux du plan en cours (js/biblio.js)
  const customOf = (id) => (S3D.Model.state.custom || []).find((c) => c.id === id) || (S3D.Lib && S3D.Lib.get(id)) || null;
  C.customs = () => Array.from(new Set((S3D.Model.state.custom || []).concat(S3D.Lib ? S3D.Lib.list() : []).map((c) => c.id))).map((id) => C.get(id)).filter(Boolean);
  C.customModel = customOf;
  C.get = function (type) {
    if (defs.has(type)) return defs.get(type);
    const cu = customOf(type);
    if (!cu) return null;
    const base = defs.get(cu.base) || defs.get('box'), pieces = S3D.Assemblage.lire(cu.pieces);
    return Object.assign({}, base, pieces && Object.assign(S3D.Assemblage.definition(pieces), { wall: !!base.wall && cu.elev > 0 }), {
      id: cu.id, name: cu.name, cat: 'perso', custom: true, base: base.id, basic: false,
      w: cu.w, d: cu.d, h: cu.h, elev: cu.elev || 0, c1: cu.color || base.c1, c2: cu.color2 || base.c2,
    });
  };

  // groupe 3D d'un meuble (origine au sol, centre de l'emprise)
  // réglages propres à un modèle (def.params) : ceux du meuble, complétés par les valeurs par défaut
  C.opt = function (f, d) {
    d = d || C.get(f.type);
    const o = {};
    for (const p of (d && d.params) || []) if (p.k) o[p.k] = f.opt && f.opt[p.k] != null ? f.opt[p.k] : p.def;
    return o;
  };
  C.build = function (f, d) {
    d = d || C.get(f.type) || defs.get('box');
    const g = new T.Group();
    d.build(g, { w: Math.max(f.w, 0.02), d: Math.max(f.d, 0.02), h: Math.max(f.h, 0.004), c1: f.color || d.c1, c2: f.color2 || d.c2 || DARK, cells: f.cells, opt: C.opt(f, d) });
    g.traverse((m) => {
      if (!m.isMesh) return;
      const tr = m.material.transparent;
      m.castShadow = !d.flat && !tr && !m.userData.noShadow;
      m.receiveShadow = !tr;
    });
    return g;
  };

  // symbole de plan, dessiné en mètres dans le repère local du meuble ; px = taille d'un pixel
  C.draw2d = function (ctx, f, px, d) {
    d = d || C.get(f.type) || defs.get('box');
    const col = f.color || d.c1;
    ctx.fillStyle = d.hole || d.outline ? 'rgba(0,0,0,0)' : U.mix(col, '#ffffff', 0.42);
    ctx.strokeStyle = d.hole ? '#7a808a' : U.mix(col, '#20242a', 0.62);
    ctx.lineWidth = 1.15 * px;
    ctx.lineJoin = 'round';
    (SYM[d.sym] || SYM.rect)(ctx, f, px, d);
  };
})();
