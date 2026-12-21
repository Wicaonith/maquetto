/* Maquetto — formes modélisées d’après photos, pour les modèles retirés du catalogue (cat-retires.js) */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog;
  const { B, mat, glass, chrome, box, cyl, ball, rod, legs } = C.atelier;

  // Comme le reste du catalogue, tout est recalculé à partir de w / d / h : les panneaux, poignées et pieds
  // gardent une épaisseur réaliste, ce sont les vides et les façades qui s'étirent avec les dimensions.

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

  // matelas seul : à plat (épaisseur = hauteur) ou debout sur la tranche (p.up : épaisseur = profondeur), avec sa bande de côté
  B.matelas = (g, o, p) => {
    const { w, d, h } = o, t = p && p.up ? d : h, r = Math.min(0.04, t * 0.3), band = mat(U.shade(o.c1, -0.07), 0.95);
    box(g, w, h, d, 0, 0, 0, mat(o.c1, 0.95), r);
    if (p && p.up) box(g, w + 0.003, h + 0.003, d * 0.45, 0, -0.0015, 0, band, r * 0.4);
    else box(g, w + 0.003, h * 0.45, d + 0.003, 0, h * 0.275, 0, band, r * 0.4);
  };
})();
