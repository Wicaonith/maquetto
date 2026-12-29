/* Utilitaires (géométrie 2D, formatage, DOM) */
(function () {
  'use strict';
  const S3D = (window.S3D = window.S3D || {});
  const U = (S3D.U = {});

  U.uid = () => Math.random().toString(36).slice(2, 10); // identifiant tiré au hasard
  U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  U.snap = (v, step) => (step > 0 ? Math.round(v / step) * step : v); // au multiple de step le plus proche
  U.r3 = (v) => Math.round(v * 1000) / 1000; // au millimètre

  // --- vecteurs : des objets { x, y }, jamais modifiés ---
  U.add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  U.sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  U.mul = (a, k) => ({ x: a.x * k, y: a.y * k });
  U.dot = (a, b) => a.x * b.x + a.y * b.y;
  U.cross = (a, b) => a.x * b.y - a.y * b.x;
  U.len = (a) => Math.hypot(a.x, a.y);
  U.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  U.norm = (a) => {
    const l = Math.hypot(a.x, a.y) || 1;
    return { x: a.x / l, y: a.y / l };
  };
  U.perp = (a) => ({ x: -a.y, y: a.x });
  U.mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  U.rot = (p, ang) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
  };
  // clé d'un point, au millimètre : deux bouts de mur au même endroit ont la même
  U.key = (p) => Math.round(p.x * 1000) + ',' + Math.round(p.y * 1000);
  // écart entre deux angles, de 0 à π
  U.angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  U.rad = (deg) => (deg * Math.PI) / 180;
  U.deg = (rad) => (rad * 180) / Math.PI;

  // --- segments / droites ---
  /**
   * Point du segment ab le plus proche de p.
   * @returns {{t: number, tRaw: number, pt: {x: number, y: number}, d: number}} t : sa place sur le segment, de 0 (en a) à 1 (en b) ;
   *   tRaw : la même sur la droite entière, sans borne ; d : distance de p à ce point
   */
  U.projSeg = (p, a, b) => {
    const ab = U.sub(b, a), l2 = U.dot(ab, ab) || 1e-12;
    const tRaw = U.dot(U.sub(p, a), ab) / l2;
    const t = U.clamp(tRaw, 0, 1);
    const pt = { x: a.x + ab.x * t, y: a.y + ab.y * t };
    return { t, tRaw, pt, d: U.dist(p, pt) };
  };
  // intersection des droites p + t·r et q + u·s
  U.lineInter = (p, r, q, s) => {
    const rxs = U.cross(r, s);
    if (Math.abs(rxs) < 1e-9) return null;
    const t = U.cross(U.sub(q, p), s) / rxs;
    return { x: p.x + r.x * t, y: p.y + r.y * t, t };
  };
  // intersection stricte de deux segments
  U.segInter = (a, b, c, d) => {
    const r = U.sub(b, a), s = U.sub(d, c), rxs = U.cross(r, s);
    if (Math.abs(rxs) < 1e-9) return null;
    const qp = U.sub(c, a);
    const t = U.cross(qp, s) / rxs, u = U.cross(qp, r) / rxs;
    if (t <= 0 || t >= 1 || u <= 0 || u >= 1) return null;
    return { t, u, pt: { x: a.x + r.x * t, y: a.y + r.y * t } };
  };

  // --- polygones ---
  // surface d'un polygone ; son signe dit dans quel sens tourne le contour
  U.area = (poly) => {
    let s = 0;
    for (let i = 0, n = poly.length; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      s += a.x * b.y - b.x * a.y;
    }
    return s / 2;
  };
  // moitié d'un polygone située à gauche de la droite a → b
  const moitie = (poly, a, b) => {
    const cote = (p) => U.cross(U.sub(b, a), U.sub(p, a)), out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], s = cote(p), t = cote(q);
      if (s >= 0) out.push(p);
      if ((s > 0 && t < 0) || (s < 0 && t > 0)) out.push(U.add(p, U.mul(U.sub(q, p), s / (s - t))));
    });
    return out;
  };
  /**
   * Morceaux d'un polygone une fois retirés des polygones convexes. Ceux-ci peuvent se recouvrir ou dépasser.
   * @param {{x: number, y: number}[]} poly @param {{x: number, y: number}[][]} convexes
   */
  U.sans = (poly, convexes) => {
    let reste = [poly];
    for (const c of convexes) {
      const P = U.area(c) < 0 ? c.slice().reverse() : c, suite = [];
      for (const r of reste) {
        let dedans = r;
        for (let i = 0; i < P.length && dedans.length; i++) {
          const a = P[i], b = P[(i + 1) % P.length];
          if (U.dist(a, b) < 1e-9) continue;
          suite.push(moitie(dedans, b, a));
          dedans = moitie(dedans, a, b);
        }
      }
      reste = suite.filter((r) => r.length > 2);
    }
    return reste;
  };
  /** Surface de ces morceaux. */
  U.aireSans = (poly, convexes) => Math.abs(U.sans(poly, convexes).reduce((s, r) => s + U.area(r), 0));
  /** Triangles d'un polygone qui a au plus un coin rentrant (rectangle, rond, L). */
  U.triangles = (poly) => {
    const n = poly.length, s = Math.sign(U.area(poly)), at = (i) => poly[(i + n) % n];
    const k = Math.max(0, poly.findIndex((p, i) => U.cross(U.sub(p, at(i - 1)), U.sub(at(i + 1), p)) * s < -1e-9));
    return Array.from({ length: n - 2 }, (_, i) => [poly[k], at(k + i + 1), at(k + i + 2)]);
  };
  // vrai si p est dans le polygone
  U.inPoly = (p, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  };
  // centre de gravité
  U.centroid = (poly) => {
    let cx = 0, cy = 0, s = 0;
    for (let i = 0, n = poly.length; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      const k = a.x * b.y - b.x * a.y;
      cx += (a.x + b.x) * k;
      cy += (a.y + b.y) * k;
      s += k;
    }
    if (Math.abs(s) < 1e-9) {
      const n = poly.length || 1;
      return { x: poly.reduce((t, p) => t + p.x, 0) / n, y: poly.reduce((t, p) => t + p.y, 0) / n };
    }
    return { x: cx / (3 * s), y: cy / (3 * s) };
  };
  // distance de p au bord du polygone
  U.distToPoly = (p, poly) => {
    let m = Infinity;
    for (let i = 0, n = poly.length; i < n; i++) m = Math.min(m, U.projSeg(p, poly[i], poly[(i + 1) % n]).d);
    return m;
  };
  // cadre d'une liste de points
  U.bbox = (pts) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) {
      if (p.x < x0) x0 = p.x;
      if (p.y < y0) y0 = p.y;
      if (p.x > x1) x1 = p.x;
      if (p.y > y1) y1 = p.y;
    }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
  };
  // point le plus éloigné des bords, pour y écrire le nom de la pièce
  U.labelPoint = (poly, holes) => {
    holes = holes || [];
    const free = (p) => U.inPoly(p, poly) && !holes.some((h) => U.inPoly(p, h));
    const dist = (p) => holes.reduce((m, h) => Math.min(m, U.distToPoly(p, h)), U.distToPoly(p, poly));
    const c = U.centroid(poly);
    let best = c, bestD = -1;
    if (free(c)) bestD = dist(c) * 1.25;
    const b = U.bbox(poly), N = 14;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const p = { x: b.x0 + ((i + 0.5) / N) * b.w, y: b.y0 + ((j + 0.5) / N) * b.h };
        if (!free(p)) continue;
        const d = dist(p);
        if (d > bestD) {
          bestD = d;
          best = p;
        }
      }
    return best;
  };

  // --- formatage (français) ---
  U.fmt = (v, dec = 2) => v.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  U.fmtM = (m) => U.fmt(m, 2) + ' m';
  U.fmtArea = (a) => U.fmt(a, a < 10 ? 2 : 1) + ' m²';
  U.cm = (m) => Math.round(m * 1000) / 10; // mètres → centimètres, au millimètre

  // --- couleurs : '#rrggbb' ---
  U.hexToRgb = (hex) => {
    let h = String(hex || '#888888').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  U.rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => U.clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  // mélange : t = 0 donne a, t = 1 donne b
  U.mix = (a, b, t) => {
    const A = U.hexToRgb(a), B = U.hexToRgb(b);
    return U.rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  };
  // éclaircit (amt > 0) ou fonce (amt < 0)
  U.shade = (hex, amt) => (amt >= 0 ? U.mix(hex, '#ffffff', amt) : U.mix(hex, '#000000', -amt));
  // clarté perçue, de 0 (noir) à 1 (blanc)
  U.luma = (hex) => {
    const [r, g, b] = U.hexToRgb(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  };

  // --- DOM ---
  // pose sur l'élément e un attribut, un style, un écouteur ou une valeur (voir U.el)
  function poser(e, k, v) {
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'value') e.value = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  /**
   * Crée un élément de page.
   * @param {string} tag
   * @param {?Object} props attributs ; en plus : class, style (un objet), html, value, et les écouteurs (onclick, oninput…).
   *   false, null et undefined ne posent rien
   * @param {...*} kids éléments ou textes, en listes au besoin ; null et false sont ignorés
   */
  U.el = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    if (props) for (const k in props) poser(e, k, props[k]);
    for (const kid of kids.flat(3)) {
      if (kid == null || kid === false) continue;
      e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return e;
  };
  // propose un fichier à enregistrer : data est un texte, des octets, ou une adresse « data: »
  U.download = (name, data, mime) => {
    const a = document.createElement('a');
    if (typeof data === 'string' && data.startsWith('data:')) a.href = data;
    else a.href = URL.createObjectURL(new Blob([data], { type: mime || 'application/octet-stream' }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (a.href.startsWith('blob:')) URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  };
  /**
   * Trace sur un canevas, sans le remplir, un rectangle aux coins arrondis.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x @param {number} y coin haut gauche
   * @param {number} w @param {number} h
   * @param {number} r rayon des coins, à tenir sous la moitié du petit côté
   */
  U.rectArrondi = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  // texte en minuscules et sans accents, pour comparer ce que l'on cherche
  U.sansAccent = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // vrai quand la frappe va dans un champ de saisie
  U.isTyping = (e) => {
    const t = (e && e.target) || document.activeElement;
    return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  };
})();
