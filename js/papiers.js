/* Dessin des papiers peints (canvas → texture 3D et vignette). La liste des motifs est dans habillage.js */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, T = window.THREE, X = S3D.Tex, H = S3D.Habillage;
  const S = 512; // côté du dessin, en pixels

  // dessine fn aux neuf places voisines : ce qui sort d'un bord rentre par l'autre
  function repeter(ctx, x, y, fn) {
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      ctx.save();
      ctx.translate(x + dx, y + dy);
      fn();
      ctx.restore();
    }
  }
  const disque = (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  // feuille pointue partant de l'origine vers la droite
  const feuille = (ctx, l, e) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(l * 0.45, -e, l, 0);
    ctx.quadraticCurveTo(l * 0.45, e, 0, 0);
    ctx.fill();
  };
  // trait qui traverse le dessin de part en part, sans raccord visible
  const trait = (ctx, points) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  const bandes = (ctx, n) => {
    for (let i = 0; i < n; i++) ctx.fillRect((i * S) / n, 0, S / n / 2, S);
  };

  // le fond est déjà peint ; c2 est la couleur de trait et de remplissage
  const DESSINS = {
    rayures: (ctx) => bandes(ctx, 2),
    larges: (ctx) => bandes(ctx, 2),
    feuillage(ctx, c, c2, rnd) {
      const ombre = U.shade(c, -0.22), clair = U.shade(c, 0.5);
      // chaque brin est dessiné trois fois, décalé : ombre, lumière, puis le motif, pour un air de papier gaufré
      const brin = (couleur, d, tige, feuilles) => {
        ctx.strokeStyle = ctx.fillStyle = couleur;
        ctx.lineWidth = 3;
        ctx.translate(d, d);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(tige.cx, -tige.l * 0.5, tige.x, -tige.l);
        ctx.stroke();
        for (const f of feuilles) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.a);
          feuille(ctx, f.l, f.l * 0.3);
          ctx.restore();
        }
        ctx.translate(-d, -d);
      };
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const x = (i + 0.5 + (j % 2) * 0.5 + (rnd() - 0.5) * 0.3) * (S / 4), y = (j + 0.9 + (rnd() - 0.5) * 0.3) * (S / 4);
        const tige = { l: 118 + rnd() * 30, x: (rnd() - 0.5) * 70, cx: (rnd() - 0.5) * 90 }, feuilles = [];
        for (let k = 1; k <= 7; k++) {
          const t = k / 7, fx = 2 * t * (1 - t) * tige.cx + t * t * tige.x, fy = -tige.l * t;
          feuilles.push({ x: fx, y: fy, l: 30 - t * 8 + rnd() * 6, a: -Math.PI / 2 + (k === 7 ? 0 : (k % 2 ? 1 : -1) * (0.7 + rnd() * 0.3)) });
        }
        const tour = (rnd() - 0.5) * 1.6;
        repeter(ctx, x, y, () => {
          ctx.rotate(tour);
          brin(ombre, 2, tige, feuilles);
          brin(clair, -2, tige, feuilles);
          brin(c2, 0, tige, feuilles);
        });
      }
    },
    fleurs(ctx, c, c2, rnd) {
      const vert = '#8a9a78', coeur = U.shade(c2, -0.3);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
        const x = (i + 0.3 + (j % 2) * 0.5) * (S / 3), y = (j + 0.5) * (S / 4), r = 17 + rnd() * 9, tour = rnd() * 6;
        repeter(ctx, x, y, () => {
          ctx.rotate(tour);
          ctx.fillStyle = vert;
          for (const a of [0.4, 2.6]) {
            ctx.save();
            ctx.rotate(a);
            ctx.translate(r * 0.9, 0);
            feuille(ctx, r * 1.7, r * 0.5);
            ctx.restore();
          }
          ctx.fillStyle = c2;
          for (let k = 0; k < 5; k++) disque(ctx, Math.cos((k * Math.PI) / 2.5) * r * 0.72, Math.sin((k * Math.PI) / 2.5) * r * 0.72, r * 0.55);
          ctx.fillStyle = coeur;
          disque(ctx, 0, 0, r * 0.34);
        });
      }
    },
    pois(ctx) {
      for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) disque(ctx, x * S, y * S, S * 0.09);
    },
    vichy(ctx) {
      ctx.globalAlpha = 0.5;
      bandes(ctx, 2);
      for (let i = 0; i < 2; i++) ctx.fillRect(0, (i * S) / 2, S, S / 4);
    },
    chevrons(ctx) {
      ctx.lineWidth = S / 12;
      for (let y = -1; y <= 5; y++) trait(ctx, [-1, 0, 1, 2, 3, 4, 5].map((k) => [(k * S) / 4, (y * S) / 4 + (k % 2 ? S / 4 : 0)]));
    },
    losanges(ctx) {
      ctx.lineWidth = 7;
      for (const k of [-1, 0, 1]) for (const s of [-1, 1]) trait(ctx, [[-S / 2, (k * S) - s * S * 0.5], [S * 1.5, (k * S) + s * S * 1.5]]);
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) disque(ctx, x * S, y * S, 15);
    },
    ecailles(ctx, c, c2) {
      const r = S / 4;
      ctx.lineWidth = 7;
      for (let j = -1; j <= 5; j++) for (let i = -1; i <= 3; i++) {
        const x = i * 2 * r + (j & 1 ? r : 0), y = j * r;
        for (const k of [1, 0.7, 0.4]) {
          ctx.beginPath();
          ctx.arc(x, y, r * k - 3, 0, Math.PI * 2);
          ctx.fillStyle = c;
          ctx.fill();
          ctx.strokeStyle = c2;
          ctx.stroke();
        }
      }
    },
    lin(ctx, c, c2, rnd) {
      for (let i = 0; i < S; i += 4) for (const debout of [false, true]) {
        ctx.globalAlpha = 0.12 + rnd() * 0.4;
        ctx.fillStyle = rnd() > 0.35 ? c2 : U.shade(c, 0.4);
        ctx.fillRect(debout ? i : 0, debout ? 0 : i, debout ? 2 : S, debout ? S : 2);
      }
    },
    // le fond fait les joints
    briques(ctx, c, c2, rnd) {
      const h = S / 8, l = S / 2, j = 9;
      for (let r = 0; r < 8; r++) for (let k = 0; k < 2; k++) {
        const x = k * l + (r % 2 ? l / 2 : 0);
        ctx.fillStyle = U.shade(c2, (rnd() - 0.5) * 0.28);
        for (const dx of [0, -S]) ctx.fillRect(x + dx + j / 2, r * h + j / 2, l - j, h - j);
      }
    },
  };

  // le carreau d'un motif de papier peint, sur un canevas : fond c, motif c2
  function dessin(m, c, c2) {
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    cv.width = cv.height = S;
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = ctx.strokeStyle = c2;
    DESSINS[m](ctx, c, c2, X.hasard(2024));
    return cv;
  }

  const matieres = new Map();
  /** Matière 3D d'un revêtement à motif (voir Habillage.revetement) ; les coordonnées de texture se donnent en mètres. */
  X.papier = function (revetement) {
    let r = matieres.get(revetement);
    if (!r) {
      const [m, c, c2, k] = revetement.split('|'), cote = H.motif(m).cote * k, t = new T.CanvasTexture(dessin(m, c, c2));
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      t.repeat.set(1 / cote, 1 / cote);
      r = new T.MeshStandardMaterial({ map: t, roughness: 0.92, metalness: 0 });
      matieres.set(revetement, r);
    }
    return r;
  };
  const vignettes = new Map();
  /** Petite image d'un motif dans ses couleurs de départ, pour le panneau. */
  X.vignettePapier = function (m) {
    if (!vignettes.has(m)) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 64;
      // un petit motif est montré deux fois dans chaque sens
      const motif = H.motif(m), ctx = cv.getContext('2d'), img = dessin(m, '#f4f1ea', motif.c2), l = motif.cote < 0.3 ? 32 : 64;
      for (let x = 0; x < 64; x += l) for (let y = 0; y < 64; y += l) ctx.drawImage(img, x, y, l, l);
      vignettes.set(m, cv.toDataURL());
    }
    return vignettes.get(m);
  };
})();
