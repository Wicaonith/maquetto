/* Symboles de plan (2D) : dessinés en mètres dans le repère du meuble ; px = taille d’un pixel */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog;
  const { SYM } = C.atelier;

  // rectangle aux coins arrondis ; le rayon est ramené à ce que le rectangle peut porter
  const rr = (ctx, x, y, w, h, r) => U.rectArrondi(ctx, x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
  // trait droit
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
  // les deux diagonales de l'emprise
  const croix = (ctx, f) => {
    ln(ctx, -f.w / 2, -f.d / 2, f.w / 2, f.d / 2);
    ln(ctx, f.w / 2, -f.d / 2, -f.w / 2, f.d / 2);
  };
  const body = (ctx, f, r) => {
    rr(ctx, -f.w / 2, -f.d / 2, f.w, f.d, r == null ? 0.02 : r);
    ctx.fill();
    ctx.stroke();
  };

  Object.assign(SYM, {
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
      croix(ctx, f);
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
    tremie(ctx, f, px) {
      ctx.save();
      ctx.setLineDash([6 * px, 4 * px]);
      ctx.strokeRect(-f.w / 2, -f.d / 2, f.w, f.d);
      croix(ctx, f);
      ctx.restore();
    },
  });
  // contour fermé passant par les points, rempli
  const contour = (ctx, points) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  const rectangle = (ctx, xa, ya, xb, yb) => contour(ctx, [[xa, ya], [xb, ya], [xb, yb], [xa, yb]]);
  // ce que trace `dessin` est en pointillés : la place prise par ce qui s'ouvre, ou ce qui est caché
  const pointilles = (ctx, px, dessin) => {
    ctx.save();
    ctx.setLineDash([4 * px, 3 * px]);
    dessin();
    ctx.restore();
  };
  // le tour de la place prise au sol, en tirets : un appareil dont le dessin ne remplit pas son emprise
  const emprise = (ctx, f, px) => {
    ctx.save();
    ctx.setLineDash([3 * px, 3 * px]);
    ctx.strokeRect(-f.w / 2, -f.d / 2, f.w, f.d);
    ctx.restore();
  };
  Object.assign(C.atelier, { body, ln, ell, rr, contour, rectangle, pointilles, emprise });
})();
