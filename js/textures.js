/* Revêtements de sol procéduraux (canvas → texture 3D et motif 2D) */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, T = window.THREE;
  const X = (S3D.Tex = {});

  // size = côté (en mètres) couvert par le motif
  X.FLOORS = [
    { id: 'parquet', name: 'Parquet', color: '#c49a6c', size: 2.4, rough: 0.5 },
    { id: 'carrelage', name: 'Carrelage 60×60', color: '#d8d5ce', size: 1.2, rough: 0.3 },
    { id: 'mosaique', name: 'Petit carrelage', color: '#e3e7e6', size: 0.8, rough: 0.3 },
    { id: 'damier', name: 'Damier', color: '#32363c', size: 0.6, rough: 0.3 },
    { id: 'beton', name: 'Béton ciré', color: '#b4b2ad', size: 3, rough: 0.55 },
    { id: 'moquette', name: 'Moquette', color: '#a9a49b', size: 1, rough: 1 },
    { id: 'uni', name: 'Uni / lino', color: '#d9d3c7', size: 1, rough: 0.6 },
  ];
  X.floor = (id) => X.FLOORS.find((f) => f.id === id) || X.FLOORS[0];

  X.hasard = rng;
  // suite de nombres entre 0 et 1, toujours la même pour une graine
  function rng(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const GEN = {
    parquet(ctx, S, color, rnd) {
      const rows = 20, ph = S / rows, pl = S / 2;
      for (let r = 0; r < rows; r++) {
        const y = r * ph, off = Math.floor(rnd() * pl);
        const cols = [U.shade(color, (rnd() - 0.5) * 0.24), U.shade(color, (rnd() - 0.5) * 0.24)];
        for (let k = -1; k <= 2; k++) {
          const x = off + k * pl, par = ((k % 2) + 2) % 2;
          ctx.fillStyle = cols[par];
          ctx.fillRect(x, y, pl + 1, ph + 1);
          ctx.strokeStyle = 'rgba(60,35,10,0.08)';
          ctx.lineWidth = 1;
          for (let i = 0; i < 4; i++) {
            const yy = y + 5 + ((i * 13 + r * 7 + par * 5) % Math.max(1, ph - 10));
            ctx.beginPath();
            ctx.moveTo(x, yy);
            ctx.bezierCurveTo(x + pl * 0.3, yy + 2.5, x + pl * 0.6, yy - 2.5, x + pl, yy);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(40,22,5,0.32)';
          ctx.fillRect(x, y, 1.5, ph);
        }
        ctx.fillStyle = 'rgba(40,22,5,0.28)';
        ctx.fillRect(0, y, S, 1.5);
      }
    },
    tiles(ctx, S, color, rnd, n, checker) {
      const ts = S / n, g = Math.max(2, S * 0.004);
      ctx.fillStyle = U.luma(color) > 0.45 ? U.shade(color, -0.24) : U.shade(color, 0.28);
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const base = checker && (i + j) % 2 ? '#f1eee8' : color;
          ctx.fillStyle = U.shade(base, (rnd() - 0.5) * 0.06);
          ctx.fillRect(i * ts + g / 2, j * ts + g / 2, ts - g, ts - g);
        }
    },
    carrelage(ctx, S, color, rnd) {
      GEN.tiles(ctx, S, color, rnd, 2, false);
    },
    mosaique(ctx, S, color, rnd) {
      GEN.tiles(ctx, S, color, rnd, 4, false);
    },
    damier(ctx, S, color, rnd) {
      GEN.tiles(ctx, S, color, rnd, 2, true);
    },
    beton(ctx, S, color, rnd) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 260; i++) {
        const x = rnd() * S, y = rnd() * S, r = 30 + rnd() * 150, light = rnd() > 0.5;
        for (const dx of [-S, 0, S])
          for (const dy of [-S, 0, S]) {
            const cx = x + dx, cy = y + dy;
            if (cx < -r || cy < -r || cx > S + r || cy > S + r) continue;
            const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
            gr.addColorStop(0, light ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.045)');
            gr.addColorStop(1, 'rgba(128,128,128,0)');
            ctx.fillStyle = gr;
            ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
          }
      }
    },
    moquette(ctx, S, color, rnd) {
      const [r, g, b] = U.hexToRgb(color), img = ctx.createImageData(S, S), d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const k = (rnd() - 0.5) * 34;
        d[i] = U.clamp(r + k, 0, 255);
        d[i + 1] = U.clamp(g + k, 0, 255);
        d[i + 2] = U.clamp(b + k, 0, 255);
        d[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    },
    uni(ctx, S, color) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, S, S);
    },
  };
  const RES = { parquet: 1024, carrelage: 512, mosaique: 512, damier: 256, beton: 512, moquette: 256, uni: 16 };

  const canvases = new Map(), textures = new Map(), materials = new Map(), patterns = new Map();
  /** Carreau d'un revêtement de sol dans une couleur, dessiné une fois puis gardé (60 au plus). */
  X.canvas = function (type, color) {
    const def = X.floor(type), key = def.id + '|' + color;
    let cv = canvases.get(key);
    if (!cv) {
      const S = RES[def.id] || 512;
      cv = document.createElement('canvas');
      cv.width = cv.height = S;
      const ctx = cv.getContext('2d');
      (GEN[def.id] || GEN.uni)(ctx, S, color, rng(12345));
      canvases.set(key, cv);
      if (canvases.size > 60) canvases.delete(canvases.keys().next().value);
    }
    return cv;
  };
  /** Texture three.js d'un revêtement, répétée à la taille réelle de son carreau. */
  X.texture = function (type, color) {
    const def = X.floor(type), key = def.id + '|' + color;
    let t = textures.get(key);
    if (!t) {
      t = new T.CanvasTexture(X.canvas(type, color));
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      t.repeat.set(1 / def.size, 1 / def.size);
      textures.set(key, t);
    }
    return t;
  };
  /** Matière three.js d'un revêtement, gardée par revêtement et par couleur. */
  X.material = function (type, color) {
    const def = X.floor(type), key = def.id + '|' + color;
    let m = materials.get(key);
    if (!m) {
      m = new T.MeshStandardMaterial({ map: X.texture(type, color), roughness: def.rough, metalness: 0 });
      materials.set(key, m);
    }
    return m;
  };
  // motif pour le plan 2D : scale = pixels par mètre, (ox, oy) = origine écran
  X.pattern = function (ctx, type, color, scale, ox, oy, rot) {
    const def = X.floor(type), key = def.id + '|' + color, cv = X.canvas(type, color);
    let p = patterns.get(key);
    if (!p) {
      p = ctx.createPattern(cv, 'repeat');
      patterns.set(key, p);
      if (patterns.size > 60) patterns.delete(patterns.keys().next().value);
    }
    const k = (def.size * scale) / cv.width;
    p.setTransform(rot ? new DOMMatrix([0, k, k, 0, ox, oy]) : new DOMMatrix([k, 0, 0, k, ox, oy]));
    return p;
  };
  /** Échantillon d'un revêtement pour l'interface : une image de px pixels qui montre environ 1,20 m de sol. */
  X.swatch = function (type, color, px) {
    const def = X.floor(type), src = X.canvas(type, color);
    const cv = document.createElement('canvas');
    cv.width = cv.height = px;
    const ctx = cv.getContext('2d');
    const k = px / ((1.2 / def.size) * src.width); // ~1,2 m de sol
    ctx.scale(k, k);
    ctx.fillStyle = ctx.createPattern(src, 'repeat');
    ctx.fillRect(0, 0, px / k, px / k);
    return cv.toDataURL();
  };
})();
