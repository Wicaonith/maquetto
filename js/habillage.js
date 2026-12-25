/* Habillage d'une face de mur : papier peint et soubassement.
   wall.papierL / papierR = { m, c2, k } : motif, sa couleur, sa taille (1 = normale). Le fond du papier est la couleur du mur.
   wall.soubasL / soubasR = { m, c, h, g, d, l, ph, pc } : modèle, couleur, hauteur, hauteur du bas à gauche et à droite (0 sauf le long
   d'un escalier), largeur d'un panneau ou d'une lame, hauteur et couleur de la plinthe.
   Les cotes sont en mètres sur le mur vu de face, de coin à coin, comme les parties peintes. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, P = S3D.Peinture;
  const H = (S3D.Habillage = {});
  const COULEUR = /^#[0-9a-f]{6}$/i;

  // ---------------------------------------------------------------- papier peint
  // cote : côté du carré de papier qui se répète, en mètres ; c2 : couleur proposée pour le motif
  H.MOTIFS = [
    { id: 'rayures', nom: 'Rayures', cote: 0.08, c2: '#dcbcae' },
    { id: 'larges', nom: 'Rayures larges', cote: 0.4, c2: '#c9d3cf' },
    { id: 'feuillage', nom: 'Feuillage', cote: 0.5, c2: '#cfccc4' },
    { id: 'fleurs', nom: 'Fleurs', cote: 0.4, c2: '#c98f93' },
    { id: 'pois', nom: 'Pois', cote: 0.16, c2: '#8fa9bd' },
    { id: 'vichy', nom: 'Vichy', cote: 0.08, c2: '#a9584f' },
    { id: 'chevrons', nom: 'Chevrons', cote: 0.24, c2: '#9aa79a' },
    { id: 'losanges', nom: 'Losanges', cote: 0.24, c2: '#b89a5e' },
    { id: 'ecailles', nom: 'Écailles', cote: 0.24, c2: '#5f7f80' },
    { id: 'lin', nom: 'Toile de lin', cote: 0.3, c2: '#b9ab94' },
    { id: 'briques', nom: 'Briques', cote: 0.5, c2: '#a65f48' },
  ];
  H.motif = (id) => H.MOTIFS.find((m) => m.id === id);
  H.papier = (id) => ({ m: id, c2: H.motif(id).c2, k: 1 });
  /** Papier venu d'un plan, vérifié ; null s'il n'y en a pas ou s'il est illisible. */
  H.lirePapier = (p) => (p && H.motif(p.m) && COULEUR.test(p.c2) ? { m: p.m, c2: p.c2, k: Number.isFinite(p.k) ? U.clamp(p.k, 0.2, 5) : 1 } : null);
  /** Nom d'un revêtement : la couleur seule, ou « motif|fond|couleur du motif|taille ». */
  H.revetement = (couleur, papier) => {
    const p = H.lirePapier(papier);
    return p ? [p.m, couleur, p.c2, p.k].join('|') : couleur;
  };

  // ---------------------------------------------------------------- soubassement
  H.MODELES = [['plinthe', 'Plinthe seule'], ['uni', 'Uni avec moulure'], ['panneaux', 'Panneaux moulurés'], ['lames', 'Lames de bois']];
  const LARGEUR = { panneaux: 0.7, lames: 0.1 }, CIMAISE = 0.05, MARGE = 0.07, RELIEFS = 600;
  // largeur : celle proposée au départ pour ce modèle, undefined s'il n'en a pas
  H.largeur = (m) => LARGEUR[m];
  H.soubassement = (m, c) => ({ m, c, h: 0.95, g: 0, d: 0, l: LARGEUR[m] || 0.7, ph: 0.1, pc: c });
  /** Soubassement venu d'un plan, vérifié ; null s'il n'y en a pas ou s'il est illisible. */
  H.lireSoubassement = (s) => {
    if (!s || !H.MODELES.some(([m]) => m === s.m) || !COULEUR.test(s.c)) return null;
    const n = (k, defaut, min, max) => (Number.isFinite(s[k]) ? U.clamp(s[k], min, max) : defaut);
    return { m: s.m, c: s.c, h: n('h', 0.95, 0.1, 6), g: n('g', 0, 0, 6), d: n('d', 0, 0, 6), l: n('l', LARGEUR[s.m] || 0.7, 0.03, 5), ph: n('ph', 0.1, 0, 0.5), pc: COULEUR.test(s.pc) ? s.pc : s.c };
  };
  /** Partie du mur couverte par le soubassement, à ajouter par-dessus les parties peintes. */
  H.fond = (s, len) => (s && s.m !== 'plinthe' ? [{ f: 'diag', c: s.m === 'lames' ? U.shade(s.c, -0.2) : s.c, g: s.g + s.h, d: s.d + s.h, len }] : []);

  // morceaux de mur sans porte ni fenêtre : { x0, x1, haut }, haut = place libre sous une fenêtre
  function libres(s, len, trous) {
    const bas = (x) => s.g + ((s.d - s.g) * x) / len, out = [];
    let x = 0;
    for (const t of trous.slice().sort((a, b) => a.x0 - b.x0)) {
      const b0 = Math.max(bas(t.x0), bas(t.x1)), b1 = Math.min(bas(t.x0), bas(t.x1));
      if (t.y0 >= b0 + s.h || t.y1 <= b1) continue;
      if (t.x0 > x) out.push({ x0: x, x1: t.x0, haut: s.h });
      if (t.y0 - b0 > 0.35) out.push({ x0: Math.max(x, t.x0), x1: t.x1, haut: t.y0 - b0 });
      x = Math.max(x, t.x1);
    }
    if (len > x) out.push({ x0: x, x1: len, haut: s.h });
    return out.filter((l) => l.x1 - l.x0 > 0.01);
  }
  /**
   * Moulures, lames et plinthe d'un soubassement.
   * @param {Object} s soubassement vérifié @param {number} len longueur du mur vu de face
   * @param {{x0: number, x1: number, y0: number, y1: number}[]} trous portes et fenêtres de ce mur
   * @returns {{c: string, ep: number, poly: number[][]}[]} polygones convexes [x, y] en relief de ep sur le mur
   */
  H.reliefs = function (s, len, trous) {
    const out = [], pente = (s.d - s.g) / len;
    // bande entre deux hauteurs comptées depuis le bas du soubassement ; a et b : ses hauteurs à gauche, c0 et c1 : à droite
    const bande = (c, ep, x0, x1, a, b, c0 = a, c1 = b) => {
      const y = (x, t) => s.g + pente * x + t;
      let polys = [[[x0, y(x0, a)], [x1, y(x1, c0)], [x1, y(x1, c1)], [x0, y(x0, b)]]];
      for (const t of trous) polys = polys.flatMap((p) => P.retirer(p, t));
      for (const poly of polys) out.push({ c, ep, poly });
    };
    // cadre mouluré, coupé d'onglet
    const cadre = (x0, x1, a, b, l, ep) => {
      bande(s.c, ep, x0, x1, a, a + l, a, a + l);
      bande(s.c, ep, x0, x1, b - l, b, b - l, b);
      bande(s.c, ep, x0, x0 + l, a + l, b - l);
      bande(s.c, ep, x1 - l, x1, a + l, b - l);
    };
    if (s.ph > 0) bande(s.pc, 0.014, 0, len, 0, s.m === 'plinthe' ? s.ph : Math.min(s.ph, s.h));
    if (s.m === 'plinthe') return out;
    bande(s.c, 0.02, 0, len, s.h - CIMAISE, s.h);
    bande(s.c, 0.032, 0, len, s.h - 0.018, s.h);
    if (s.m === 'uni') return out;
    if (s.m === 'lames') {
      const n = Math.min(RELIEFS, Math.max(1, Math.round(len / s.l))), l = len / n;
      for (let k = 0; k < n; k++) bande(s.c, 0.008, k * l + 0.003, (k + 1) * l - 0.003, s.ph, s.h - CIMAISE);
      return out;
    }
    for (const z of libres(s, len, trous)) {
      const large = z.x1 - z.x0, n = Math.min(RELIEFS / 8, Math.max(1, Math.round(large / s.l))), l = large / n;
      const a = s.ph + MARGE, b = Math.min(z.haut, s.h - CIMAISE) - MARGE;
      if (l < 0.22 || b - a < 0.12) continue;
      for (let k = 0; k < n; k++) {
        const x0 = z.x0 + k * l + MARGE * 0.8, x1 = z.x0 + (k + 1) * l - MARGE * 0.8;
        cadre(x0, x1, a, b, 0.03, 0.01);
        cadre(x0 + 0.008, x1 - 0.008, a + 0.008, b - 0.008, 0.012, 0.018);
      }
    }
    return out;
  };
})();
