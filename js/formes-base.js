/* Formes de base : sièges, tables, rangements, sanitaires, luminaires, escaliers. Repère décrit dans catalog.js */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { B, mat, glass, chrome, box, cyl, ball, legs, seeded, WHITE, DARK } = C.atelier;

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
    const y0 = (p.legs || 0) + (p.plinth || 0), bh = Math.max(0.05, o.h - y0 - (p.top || 0));
    const body = mat(o.c1, 0.7), front = mat(U.shade(o.c1, -0.035), 0.62), hm = chrome();
    corpsDeRangement(g, o, p, y0, bh, body);
    facades(g, o, p, y0, bh, front, hm);
  };
  // socle ou pieds, corps, et plateau qui déborde
  function corpsDeRangement(g, o, p, y0, bh, body) {
    const { w, d, h } = o, leg = p.legs || 0, plinth = p.plinth || 0, top = p.top || 0, over = p.over || 0;
    if (plinth) box(g, w - 0.02, plinth, d - 0.09, 0, 0, -0.025, mat('#2b2d30', 0.8));
    if (leg) legs(g, w, d, leg, p.chromeLegs ? chrome() : mat(o.c2, 0.5), 0.05, 0.02);
    box(g, w, bh, d - 0.018, 0, y0, -0.009, body);
    if (top) box(g, w + over * 2, top, d + over, 0, h - top, over / 2, mat(o.c2, 0.35), 0.004);
  }
  // façades en colonnes et en rangées, chacune avec sa poignée
  function facades(g, o, p, y0, bh, front, hm) {
    const { w, d } = o, cols = p.cols || Math.max(1, Math.round(w / (p.colW || 0.55))), rows = p.rows || 1, gap = 0.006;
    const fw = (w - gap) / cols, fh = (bh - gap) / rows;
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++) {
        const fx = -w / 2 + gap / 2 + (c + 0.5) * fw, fy = y0 + gap / 2 + r * fh;
        box(g, fw - gap, fh - gap, 0.018, fx, fy, d / 2 - 0.009, front);
        if (p.handle !== false) poigneeDeFacade(g, p, hm, { fx, fy, fw, fh, gap, d, c, cols, rows });
      }
  }
  // poignée d'une façade : une barre couchée sur un tiroir ; sur une porte, une barre debout ou un bouton
  function poigneeDeFacade(g, p, hm, { fx, fy, fw, fh, gap, d, c, cols, rows }) {
    if (rows > 1) {
      box(g, Math.min(0.16, fw * 0.4), 0.012, 0.022, fx, fy + fh - gap - Math.min(0.06, fh * 0.3), d / 2 + 0.008, hm);
      return;
    }
    const hl = Math.min(0.16, fh * 0.3);
    const hx = fx + (cols === 1 ? 1 : c % 2 === 0 ? 1 : -1) * (fw / 2 - 0.04);
    const hy = p.handleAt === 'mid' ? fy + fh / 2 - hl / 2 : p.handleAt === 'bottom' ? fy + 0.05 : fy + fh - gap - 0.05 - hl;
    if (p.knob) {
      const k = cyl(g, 0.014, 0.014, 0.024, 0, 0, 0, hm, 14);
      k.rotation.x = Math.PI / 2;
      k.position.set(hx, p.handleAt === 'bottom' ? fy + 0.065 : fy + fh - gap - 0.065, d / 2 + 0.012);
    } else box(g, 0.012, hl, 0.022, hx, hy, d / 2 + 0.008, hm);
  }

  const BOOKS = ['#8c3b2e', '#2f4858', '#c9a063', '#e8e2d6', '#5c7a5f', '#33363b', '#b85c38', '#d8a7a0', '#486d8a', '#f3e3a8'];
  // livres rangés sur une planche, à partir de l'abscisse x0 ; l : largeur libre, zd : fond du meuble. Une rangée sur huit reste vide.
  function rangeeDeLivres(g, x0, l, y, maxH, zd, prof, rnd) {
    if (maxH < 0.1 || rnd() < 0.12) return;
    let x = x0 + 0.015, garde = 0;
    const end = x0 + l * (0.4 + rnd() * 0.55);
    while (x < end && garde++ < 40) {
      const bw = 0.022 + rnd() * 0.03, bh = Math.min(maxH, 0.18 + rnd() * 0.09), bd = Math.max(0.05, Math.min(prof - 0.05, 0.13 + rnd() * 0.06));
      box(g, bw, bh, bd, x + bw / 2, y, zd + 0.012 + bd / 2, mat(BOOKS[(rnd() * BOOKS.length) | 0], 0.9));
      x += bw + 0.002;
    }
  }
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
        rangeeDeLivres(g, -w / 2 + t + c * cw, cw - t, i * step + t, step - t - 0.025, -d / 2, d, rnd);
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
  // bonde d'une vasque, posée sur son fond
  const bonde = (g, x, y, z) => cyl(g, 0.02, 0.02, 0.004, x, y, z, chrome(), 20);
  // vasque ronde ou ovale, creuse, avec sa bonde : l de large, p de profondeur, h de haut
  const vasqueRonde = (g, x, y, z, l, p, h, c) => {
    const profil = [[0, 0], [0.34, 0], [0.42, 0.25], [0.485, 0.75], [0.5, 1], [0.475, 1], [0.44, 0.7], [0.33, 0.25], [0, 0.17]].map(([r, v]) => new T.Vector2(r, v * h));
    const bol = new T.Mesh(new T.LatheGeometry(profil, 48), mat(c, 0.15, 0, { side: T.DoubleSide }));
    bol.scale.set(l, 1, p);
    bol.position.set(x, y, z);
    bol.castShadow = bol.receiveShadow = true;
    g.add(bol);
    bonde(g, x, y + h * 0.175, z);
  };
  // rectangle aux coins arrondis de r, centré en (x, z)
  const arrondi = (s, x, z, l, p, r) => {
    const a = l / 2 - r, b = p / 2 - r;
    [[a, b, 0], [-a, b, 0.5], [-a, -b, 1], [a, -b, 1.5]].forEach(([i, j, t]) => s.absarc(x + i, -z + j, r, t * Math.PI, (t + 0.5) * Math.PI));
    s.closePath();
    return s;
  };
  // vasque rectangulaire, creuse, avec sa bonde : corps l × p × h posé en (x, y, z), fond à la hauteur f, creux cl × cp décalé de (dx, dz)
  const vasqueRect = (g, { x, y, z, l, p, h, f, cl, cp, dx, dz }, m) => {
    const b = 0.003, xc = dx || 0, zc = dz || 0, s = arrondi(new T.Shape(), 0, 0, l - 2 * b, p - 2 * b, f / 2);
    s.holes.push(arrondi(new T.Path(), xc, zc, cl + 2 * b, cp + 2 * b, Math.min(0.03, cp / 4)));
    const bord = new T.Mesh(new T.ExtrudeGeometry(s, { depth: h - f / 2 - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2 }), m);
    bord.rotation.x = -Math.PI / 2;
    bord.position.set(x, y + f / 2 + b, z);
    bord.castShadow = bord.receiveShadow = true;
    g.add(bord);
    box(g, l, f, p, x, y, z, m, f / 2 - 0.001);
    bonde(g, x + xc, y + f, z + zc);
  };
  // mitigeur d'un lavabo, au fond d'un plan haut de h et profond de d
  const mitigeurDeLavabo = (g, h, d) => {
    cyl(g, 0.012, 0.014, 0.22, 0, h, -d / 2 + 0.045, chrome(), 12);
    box(g, 0.02, 0.016, 0.11, 0, h + 0.2, -d / 2 + 0.09, chrome(), 0.006);
  };
  B.vanity = (g, o) => {
    const { w, d, h } = o;
    B.cabinet(g, { w, d, h: h - 0.02, c1: o.c1, c2: o.c2 }, { legs: 0.18, colW: 0.45, handleAt: 'top' });
    box(g, w + 0.01, 0.02, d + 0.01, 0, h - 0.02, 0, mat(WHITE, 0.25));
    vasqueRonde(g, 0, h, 0.01, Math.min(0.5, w * 0.6), Math.min(0.36, d * 0.72), 0.12, WHITE);
    mitigeurDeLavabo(g, h, d);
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
    for (const s of [-1, 1]) limon(g, [s * (w / 2 - 0.02), d / 2], [0, -1], d, 0, h, open ? 0.05 : 0.04, open ? 0.28 : 0.24, m2);
  };
  /**
   * Limon d'une volée : planche inclinée sous les marches, coupée au sol et aux deux bouts.
   * @param {number[]} o départ [x, z], au milieu de l'épaisseur
   * @param {number[]} u sens de la montée [x, z], de longueur 1
   * @param {number} l longueur au sol ; y0, y1 hauteurs du bas et du haut de la volée
   * @param {number} ep épaisseur ; haut hauteur de la planche, prise d'équerre
   */
  function limon(g, o, u, l, y0, y1, ep, haut, m) {
    if (l < 0.002) return;
    const k = (y1 - y0) / l, hv = haut * Math.hypot(1, k), bas = (s) => y0 + k * s - hv + 0.02, pts = [[0, y0 + 0.02], [l, y1 + 0.02]];
    if (bas(l) <= 0) pts.push([l, 0], [0, 0]);
    else if (bas(0) < 0 && k > 0) pts.push([l, bas(l)], [(hv - 0.02 - y0) / k, 0], [0, 0]);
    else pts.push([l, bas(l)], [0, bas(0)]);
    const mesh = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(([s, y]) => new T.Vector2(s, y))), { depth: ep, bevelEnabled: false }), m);
    // x du dessin le long de la montée, z de l'extrusion vers la droite
    mesh.rotation.y = Math.atan2(-u[1], u[0]);
    mesh.position.set(o[0] + u[1] * (ep / 2), 0, o[1] - u[0] * (ep / 2));
    g.add(mesh);
  }
  B.railing = (g, o) => {
    const { w, d, h } = o, m = mat(o.c1, 0.4, 0.6), n = Math.max(1, Math.round(w / 1.1));
    for (let i = 0; i <= n; i++) box(g, 0.035, h, 0.035, -w / 2 + 0.0175 + (i * (w - 0.035)) / n, 0, 0, m);
    box(g, w, 0.04, Math.max(d, 0.05), 0, h - 0.04, 0, m, 0.01);
    const gl = box(g, w - 0.06, h - 0.2, 0.01, 0, 0.1, 0, glass());
    gl.userData.noShadow = true;
  };
  B.none = () => {};

  // rampant (sous-pente) : le dessous du toit, du haut du mur bas (dos, en -z) jusqu'au plafond plat (devant)
  B.rampant = (g, o) => {
    const { w, d, h } = o, a = [-w / 2, 0, -d / 2], b = [w / 2, 0, -d / 2], c = [w / 2, h, d / 2], e = [-w / 2, h, d / 2];
    // une face faite de triangles (trois points chacun) ; sans pick, un clic passe au travers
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
    box(s, w - 2 * fr, 0.012, L - 2 * fr, 0, -0.04, 0, mat(o.c1, 0.15, 0.1)).userData.noShadow = true;
    box(s, 0.16, 0.02, 0.025, 0, -0.1, -L / 2 + fr / 2, mat('#9aa0a6', 0.4, 0.6));
    g.add(s);
  };

  Object.assign(C.atelier, { BOOKS, rangeeDeLivres, limon, bonde, vasqueRonde, vasqueRect, mitigeurDeLavabo });
})();
