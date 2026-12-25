/* Parties peintes d'un mur (soubassement, moitié, bande, rectangle, diagonale).
   Une face de mur garde sa couleur ; ses parties sont rangées à côté (wall.zonesL, wall.zonesR), dans l'ordre où elles se recouvrent :
   { f, c, ... } avec f la forme, c la couleur '#rrggbb', et les cotes de la forme en mètres (voir FORMES). Une partie peut aussi porter
   un papier peint : m, c2 et k, comme dans habillage.js.
   Les cotes se comptent sur le mur entier vu de face, de coin à coin : un mur coupé en deux par une cloison de l'autre côté reste peint pareil. */
(function () {
  'use strict';
  const S3D = window.S3D;
  const P = (S3D.Peinture = {});
  P.MAX = 12;
  // cotes : [clé, libellé, part du mur proposée au départ, 'l' de sa longueur ou 'h' de sa hauteur]
  P.FORMES = [
    { id: 'bas', nom: 'Bas du mur', cotes: [['h', 'Hauteur peinte', 0.5, 'h']] },
    { id: 'haut', nom: 'Haut du mur', cotes: [['h', 'Hauteur peinte', 0.5, 'h']] },
    { id: 'gauche', nom: 'Côté gauche', cotes: [['l', 'Largeur peinte', 0.5, 'l']] },
    { id: 'droite', nom: 'Côté droit', cotes: [['l', 'Largeur peinte', 0.5, 'l']] },
    { id: 'bande', nom: 'Bande', cotes: [['y', 'Depuis le sol', 0.4, 'h'], ['h', 'Hauteur peinte', 0.2, 'h']] },
    { id: 'rect', nom: 'Rectangle', cotes: [['x', 'Depuis la gauche', 0.25, 'l'], ['y', 'Depuis le sol', 0.25, 'h'], ['l', 'Largeur peinte', 0.5, 'l'], ['h', 'Hauteur peinte', 0.5, 'h']] },
    { id: 'diag', nom: 'Diagonale', cotes: [['g', 'Hauteur à gauche', 0.2, 'h'], ['d', 'Hauteur à droite', 0.8, 'h']] },
  ];
  const forme = (id) => P.FORMES.find((f) => f.id === id);

  P.nouvelle = function (id, len, H, c) {
    const z = { f: id, c };
    for (const [k, , part, sur] of forme(id).cotes) z[k] = Math.round((sur === 'l' ? len : H) * part * 100) / 100;
    return z;
  };
  // parties venues d'un plan : vérifiées champ par champ
  P.lire = (zones) => (Array.isArray(zones) ? zones : []).slice(0, P.MAX).filter((z) => z && forme(z.f) && /^#[0-9a-f]{6}$/i.test(z.c) && forme(z.f).cotes.every(([k]) => Number.isFinite(z[k])));

  // une partie = l'intersection de demi-plans a·x + b·y ≤ c (x depuis le coin gauche, y depuis le sol)
  function demiPlans(z, len, H) {
    const entre = (v, taille, a, b) => (v > 0 ? [[-a, -b, -v]] : []).concat([[a, b, v + taille]]);
    switch (z.f) {
      case 'bas': return [[0, 1, z.h]];
      case 'haut': return [[0, -1, z.h - H]];
      case 'gauche': return [[1, 0, z.l]];
      case 'droite': return [[-1, 0, z.l - len]];
      case 'bande': return entre(z.y, z.h, 0, 1);
      case 'rect': return entre(z.x, z.l, 1, 0).concat(entre(z.y, z.h, 0, 1));
      default: return [[(z.g - z.d) / len, 1, z.g]];
    }
  }
  // coupe un polygone convexe par un demi-plan : [ce qui est dedans, ce qui est dehors]
  function couper(poly, [a, b, c]) {
    const dedans = [], dehors = [], ecart = poly.map(([x, y]) => a * x + b * y - c);
    poly.forEach((p, i) => {
      const j = (i + 1) % poly.length, q = poly[j], e = ecart[i], f = ecart[j];
      if (e <= 0) dedans.push(p);
      if (e >= 0) dehors.push(p);
      if (e * f < 0) {
        const t = e / (e - f), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        dedans.push(m);
        dehors.push(m);
      }
    });
    return [dedans, dehors];
  }
  const aire = (p) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;

  /** Ce qui reste d'un polygone convexe une fois ôté le rectangle { x0, x1, y0, y1 }. */
  P.retirer = function (poly, t) {
    const entier = poly, reste = [];
    for (const d of [[-1, 0, -t.x0], [1, 0, t.x1], [0, -1, -t.y0], [0, 1, t.y1]]) {
      const [dedans, dehors] = couper(poly, d);
      if (dehors.length > 2 && aire(dehors) > 1e-9) reste.push(dehors);
      poly = dedans;
    }
    // le rectangle est à côté : rien à découper
    return poly.length > 2 && aire(poly) > 1e-9 ? reste : [entier];
  };
  /** Garde d'un polygone convexe ce qui est entre x0 et x1, sous la hauteur H. */
  P.garder = (poly, x0, x1, H) => {
    for (const d of [[-1, 0, -x0], [1, 0, x1], [0, 1, H]]) poly = couper(poly, d)[0];
    return poly.length > 2 && aire(poly) > 1e-9 ? poly : null;
  };

  /**
   * Répartit les polygones d'une face entre ses revêtements ; la dernière partie ajoutée recouvre les autres.
   * @param {Object[]} [dessus] parties posées par-dessus celles du mur (le fond du soubassement)
   * @returns {Map<string, number[][][]>} revêtement (voir Habillage.revetement) → polygones
   */
  P.repartir = function (polys, couleur, zones, len, H, dessus) {
    const out = new Map();
    const ranger = (c, p) => {
      if (p.length < 3 || aire(p) < 1e-9) return;
      if (!out.has(c)) out.set(c, []);
      out.get(c).push(p);
    };
    let reste = polys;
    for (const z of P.lire(zones).concat(dessus || []).reverse()) {
      const plans = demiPlans(z, len, H), suite = [];
      for (let p of reste) {
        for (const d of plans) {
          const [dedans, dehors] = couper(p, d);
          if (dehors.length > 2) suite.push(dehors);
          p = dedans;
        }
        ranger(S3D.Habillage.revetement(z.c, z), p);
      }
      reste = suite;
    }
    for (const p of reste) ranger(couleur, p);
    return out;
  };
})();
