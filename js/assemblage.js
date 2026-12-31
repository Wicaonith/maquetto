/* Meubles composés de pièces simples, pour ce qu'aucune forme du catalogue ne représente (arbre à chat, meuble atypique).
   Claude décrit les pièces d'après une photo ; elles sont gardées avec le modèle (cu.pieces), en mètres :
   { dim: [largeur, profondeur, hauteur], liste: [{ f, x, y, z, l, p, h, i, r, c, t }] }
   f : forme ; x, y, z : centre (x vers la droite depuis le milieu, y depuis le sol, z vers l'avant depuis le milieu) ; l, p, h : taille avant rotation ;
   i, r : inclinaison vers l'avant et vers la gauche, en degrés ; c : 1 couleur principale, 2 couleur secondaire, ou '#rrggbb' ;
   t : transparence, de 0,1 à 0,95, absente pour une pièce opaque. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, T = window.THREE, C = S3D.Catalog;
  const { def, RETIRE, SYM, mat, box, cyl } = C.atelier;
  const A = (S3D.Assemblage = {});
  const FORMES = ['bloc', 'cylindre', 'cone', 'boule', 'coupe', 'niche', 'bombe'], MAX = 60, HEX = /^#[0-9a-f]{6}$/i;
  const borne = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? U.r3(U.clamp(v, lo, hi)) : d);

  // ---------------------------------------------------------------- lecture et contrôle
  const piece = (q) => q && FORMES.includes(q.f) && Object.assign({
    f: q.f, x: borne(q.x, -20, 20, 0), y: borne(q.y, 0, 10, 0), z: borne(q.z, -20, 20, 0),
    l: borne(q.l, 0.003, 20, 0.1), p: borne(q.p, 0.003, 20, 0.1), h: borne(q.h, 0.003, 10, 0.1),
    i: borne(q.i, -180, 180, 0), r: borne(q.r, -180, 180, 0), c: q.c === 2 || HEX.test(q.c) ? q.c : 1,
  }, q.t > 0 && { t: borne(q.t, 0.1, 0.95, 0.5) });
  // coins d'une pièce, une fois tournée
  function coins(q) {
    const i = U.rad(q.i), r = U.rad(q.r), out = [];
    for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) {
      const x = sx * q.l, y = sy * q.h, z = sz * q.p, x1 = x * Math.cos(r) - y * Math.sin(r), y1 = x * Math.sin(r) + y * Math.cos(r);
      out.push([q.x + x1, q.y + y1 * Math.cos(i) - z * Math.sin(i), q.z + y1 * Math.sin(i) + z * Math.cos(i)]);
    }
    return out;
  }
  const cadre = (liste) => {
    const pts = liste.flatMap(coins);
    return [0, 1, 2].map((k) => [Math.min(...pts.map((p) => p[k])), Math.max(...pts.map((p) => p[k]))]);
  };
  // assemblage venu d'un fichier ou du stockage : vérifié champ par champ, null s'il n'y a rien à montrer
  const lus = new WeakMap();
  A.lire = function (o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.liste)) return null;
    if (!lus.has(o)) {
      const liste = o.liste.slice(0, MAX).map(piece).filter(Boolean), dim = Array.isArray(o.dim) ? o.dim : [];
      lus.set(o, liste.length ? { dim: [0, 1, 2].map((k) => borne(dim[k], 0.01, 20, 1)), liste } : null);
    }
    return lus.get(o);
  };
  // réponse de Claude (centimètres, origine à gauche, au sol et contre le mur) → assemblage, ou null si une forme du catalogue suffit
  A.depuisClaude = function (out) {
    const brut = Array.isArray(out.pieces) ? out.pieces.filter(Boolean).slice(0, MAX) : [], dim = [out.width_cm, out.depth_cm, out.height_cm].map((v) => v / 100);
    if (!brut.length || !dim.every((v) => v > 0)) return null;
    const meme = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
    const liste = brut.map((q) => piece({
      f: q.shape, x: q.x_cm / 100 - dim[0] / 2, y: Math.max(0, q.y_cm / 100), z: q.z_cm / 100 - dim[1] / 2, l: q.width_cm / 100, p: q.depth_cm / 100, h: q.height_cm / 100,
      i: q.tilt_deg, r: q.roll_deg, c: meme(q.color, out.color) ? 1 : meme(q.color, out.color2) ? 2 : q.color,
    })).filter(Boolean);
    if (!liste.length) return null;
    // ce qui dépasse un peu de l'emprise (hamac, poignée) reste tel quel ; un relevé hors d'échelle est ramené aux dimensions annoncées
    cadre(liste).forEach(([lo, hi], axe) => {
      const k = [0, 2, 1][axe], cle = 'xyz'[axe];
      const horsEchelle = hi - lo < dim[k] * 0.75 || hi - lo > dim[k] * 1.4;
      if (horsEchelle) dim[k] = hi - lo;
      const decale = axe === 1 ? lo : horsEchelle ? (lo + hi) / 2 : 0;
      for (const q of liste) q[cle] = U.r3(q[cle] - decale);
    });
    return A.lire({ dim, liste });
  };

  // ---------------------------------------------------------------- 3D
  const teinte = (q, o) => (q.c === 1 ? o.c1 : q.c === 2 ? o.c2 : q.c);
  // contour d'une pièce à l'avant bombé, vue de dessus : dos droit, côtés droits, puis une courbe sur le dernier tiers
  const contourBombe = (s, x, z, l, p) => {
    const cote = z + p * 0.14;
    s.moveTo(x - l / 2, z - p / 2);
    s.lineTo(x + l / 2, z - p / 2);
    s.lineTo(x + l / 2, cote);
    s.quadraticCurveTo(x, z + p * 0.86, x - l / 2, cote);
    s.closePath();
    return s;
  };
  const VOLUMES = {
    // capot, console : bloc dont l'avant est bombé
    bombe(g, q, m) {
      const b = new T.Mesh(new T.ExtrudeGeometry(contourBombe(new T.Shape(), 0, 0, q.l, q.p), { depth: q.h, bevelEnabled: false, curveSegments: 24 }), m);
      b.rotation.x = Math.PI / 2;
      b.position.y = q.h / 2;
      g.add(b);
    },
    bloc: (g, q, m) => box(g, q.l, q.h, q.p, 0, -q.h / 2, 0, m, 0.012),
    cylindre: (g, q, m) => cyl(g, 0.5, 0.5, q.h, 0, -q.h / 2, 0, m, 28).scale.set(q.l, 1, q.p),
    cone: (g, q, m) => cyl(g, 0.3, 0.5, q.h, 0, -q.h / 2, 0, m, 28).scale.set(q.l, 1, q.p),
    boule(g, q, m) {
      const b = new T.Mesh(new T.SphereGeometry(0.5, 24, 16), m);
      b.scale.set(q.l, q.h, q.p);
      g.add(b);
    },
    // hamac ou bol : demi-boule creuse, ouverte vers le haut
    coupe(g, q, m, couleur) {
      const profil = Array.from({ length: 13 }, (_, k) => new T.Vector2(0.5 * Math.sin((k * Math.PI) / 24), 0.5 - Math.cos((k * Math.PI) / 24)));
      const b = new T.Mesh(new T.LatheGeometry(profil, 32), mat(couleur, 0.95, 0, { side: T.DoubleSide })), bord = new T.Mesh(new T.TorusGeometry(0.49, 0.025, 8, 32), m);
      b.scale.set(q.l, q.h, q.p);
      bord.rotation.x = Math.PI / 2;
      bord.scale.set(q.l, q.p, Math.min(q.l, q.p));
      bord.position.y = q.h / 2;
      g.add(b, bord);
    },
    // caisse creuse, entrée en arche devant
    niche(g, q, m) {
      const e = Math.min(0.02, q.l * 0.08, q.h * 0.08, q.p * 0.2), { l, h, p } = q, a = l * 0.3, bas = -h / 2 + e, haut = Math.max(bas + 0.01, h / 2 - h * 0.14 - a);
      for (const s of [-1, 1]) {
        box(g, e, h, p, s * (l / 2 - e / 2), -h / 2, 0, m);
        box(g, l, e, p, 0, s > 0 ? h / 2 - e : -h / 2, 0, m);
      }
      box(g, l, h, e, 0, -h / 2, -p / 2 + e / 2, m);
      const face = new T.Shape(), trou = new T.Path();
      [[-l / 2, -h / 2], [l / 2, -h / 2], [l / 2, h / 2], [-l / 2, h / 2]].forEach(([x, y], k) => (k ? face.lineTo(x, y) : face.moveTo(x, y)));
      trou.moveTo(-a, bas);
      trou.lineTo(a, bas);
      trou.lineTo(a, haut);
      trou.absarc(0, haut, a, 0, Math.PI, false);
      trou.lineTo(-a, bas);
      face.holes.push(trou);
      const f = new T.Mesh(new T.ExtrudeGeometry(face, { depth: e, bevelEnabled: false, curveSegments: 16 }), m);
      f.position.z = p / 2 - e;
      g.add(f);
    },
  };
  // la fonction de dessin 3D d'un assemblage : chaque pièce à sa place, puis l'ensemble étiré aux mesures du meuble
  const construire = (as) => (g, o) => {
    const tout = new T.Group();
    for (const q of as.liste) {
      const p = new T.Group(), couleur = teinte(q, o);
      VOLUMES[q.f](p, q, q.t ? mat(couleur, 0.05, 0, { transparent: true, opacity: U.r3(1 - q.t), depthWrite: false }) : mat(couleur, 0.95), couleur);
      p.rotation.set(U.rad(q.i), 0, U.rad(q.r));
      p.position.set(q.x, q.y, q.z);
      tout.add(p);
    }
    tout.scale.set(o.w / as.dim[0], o.h / as.dim[2], o.d / as.dim[1]); // l'ensemble s'étire avec le meuble
    g.add(tout);
  };

  // ---------------------------------------------------------------- plan : chaque pièce vue de dessus, les plus hautes par-dessus
  SYM.assemblage = (ctx, f, px, d) => {
    const as = d.pieces, kx = f.w / as.dim[0], kz = f.d / as.dim[1], o = { c1: f.color || d.c1, c2: f.color2 || d.c2 };
    for (const q of as.liste.slice().sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2)) {
      const alpha = ctx.globalAlpha, [[x0, x1], , [z0, z1]] = cadre([q]), l = (x1 - x0) * kx, p = (z1 - z0) * kz, x = ((x0 + x1) / 2) * kx, z = ((z0 + z1) / 2) * kz;
      ctx.fillStyle = U.mix(teinte(q, o), '#ffffff', 0.42);
      ctx.beginPath();
      if (['bloc', 'niche'].includes(q.f) || q.i || q.r) ctx.rect(x - l / 2, z - p / 2, l, p);
      else if (q.f === 'bombe') contourBombe(ctx, x, z, l, p);
      else ctx.ellipse(x, z, l / 2, p / 2, 0, 0, Math.PI * 2);
      if (q.t) ctx.globalAlpha = alpha * (1 - q.t); // ce qui est dessous reste visible
      ctx.fill();
      if (q.t) ctx.globalAlpha = alpha;
      ctx.stroke();
    }
  };

  // ce que l'assemblage remplace dans la définition d'un modèle
  A.definition = (as) => ({ pieces: as, build: construire(as), sym: 'assemblage', labels: ['Couleur principale', 'Couleur secondaire'], params: null, arch: false, outline: false, flat: false, edgeHit: false, fitLevel: false });

  // ---------------------------------------------------------------- arbre à chat à hamac, d'après photo : 50 × 50 au sol, 106 de haut (cotes de l'utilisateur)
  const P = '#e2d5b8', R = '#cdb78d', SOMBRE = '#4a3a34';
  const q = (shape, x_cm, y_cm, z_cm, width_cm, depth_cm, height_cm, color, roll_deg) => ({ shape, x_cm, y_cm, z_cm, width_cm, depth_cm, height_cm, tilt_deg: 0, roll_deg: roll_deg || 0, color: color || P });
  A.ARBRE = {
    name: 'Arbre à chat', base: 'shelves', width_cm: 50, depth_cm: 50, height_cm: 106, elev_cm: 0, color: P, color2: R, confidence: 'bonne', note: '',
    pieces: [
      q('bloc', 25, 1.5, 25, 50, 50, 3), // socle
      q('cylindre', 9, 51, 17, 8, 8, 97, R), q('cylindre', 43, 20, 43, 8, 8, 34, R), q('cylindre', 43, 20, 10, 8, 8, 34, R), q('cylindre', 34, 85, 17, 8, 8, 30, R), // poteaux
      q('bloc', 12, 43, 17, 24, 30, 2.5), q('bloc', 33, 38, 31, 34, 38, 2.5), // plateaux du milieu
      q('niche', 34, 55, 23, 30, 30, 31), q('bloc', 34, 71, 23, 32, 32, 2),
      q('bloc', 10, 20, 41, 40, 17, 2.5, P, 66), // rampe
      q('coupe', 0, 69, 28, 30, 30, 16),
      q('cylindre', 21, 101, 17, 44, 34, 5), q('cylindre', 21, 104.5, 17, 38, 28, 3, R), // couchage du haut
      q('cylindre', 12, 92, 32, 0.5, 0.5, 14, SOMBRE), q('boule', 12, 84, 32, 5, 5, 5, SOMBRE), q('cylindre', 23, 28, 48, 1.5, 1.5, 18, R),
    ],
  };
  def('m_arbrechat2', 'Arbre à chat à hamac, niche et rampe', RETIRE, 0.5, 0.5, 1.06, Object.assign({ c1: P, c2: R }, A.definition(A.depuisClaude(A.ARBRE))));
})();
