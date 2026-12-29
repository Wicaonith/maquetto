/* Gammes IKEA (catalogue français), dont KALLAX */
(function () {
  'use strict';
  const S3D = window.S3D, C = S3D.Catalog;
  const { def, B, mat, chrome, box, ball, gamme, TEINTES } = C.atelier;

  // KALLAX (IKEA) : casier ouvert des deux côtés, cases d'environ 33,5 cm ; p = { cols, rows, base, cells }
  // contenu des cases, rangée du haut d'abord : '' vide, 'door' bloc porte, 'drawers' bloc 2 tiroirs, 'box' boîte, 'shelf' tablette
  B.kallax = (g, o, p) => {
    const { w, d, h } = o, m = mat(o.c1, 0.6), fm = mat(o.c2, 0.55), cols = p.cols, rows = p.rows;
    const bh = p.base ? Math.min(0.18, h * 0.35) : 0, hb = h - bh;
    const to = Math.min(0.04, w * 0.1, hb * 0.1), ti = Math.min(0.016, to);
    const cw = (w - 2 * to - (cols - 1) * ti) / cols, ch = (hb - 2 * to - (rows - 1) * ti) / rows;
    if (bh) structureBasse(g, w, d, bh);
    box(g, w, to, d, 0, bh, 0, m);
    box(g, w, to, d, 0, h - to, 0, m);
    for (const s of [-1, 1]) box(g, to, hb - 2 * to, d, s * (w / 2 - to / 2), bh + to, 0, m);
    for (let i = 1; i < rows; i++) box(g, w - 2 * to, ti, d - 0.002, 0, bh + to + i * (ch + ti) - ti, 0, m);
    for (let i = 1; i < cols; i++) box(g, ti, hb - 2 * to, d - 0.004, -w / 2 + to + i * (cw + ti) - ti / 2, bh + to, 0, m);
    const cells = o.cells || p.cells || [], k = { g, d, cw, ch, ti, m, fm, zf: d / 2 - 0.012, knob: chrome() };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const kind = cells[r * cols + c];
      if (kind) blocDeCase(k, kind, -w / 2 + to + c * (cw + ti) + cw / 2, bh + to + (rows - 1 - r) * (ch + ti));
    }
  };
  // structure inférieure en métal noir : quatre pieds et un cadre
  function structureBasse(g, w, d, bh) {
    const bm = mat('#1b1c1e', 0.5, 0.4), r = 0.025, ins = 0.03;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, r, bh, r, sx * (w / 2 - ins), 0, sz * (d / 2 - ins), bm);
    for (const sz of [-1, 1]) box(g, w - 2 * ins, r, r, 0, bh - r, sz * (d / 2 - ins), bm);
    for (const sx of [-1, 1]) box(g, r, r, d - 2 * ins, sx * (w / 2 - ins), bh - r, 0, bm);
  }
  // ce qui garnit une case : tablette, boîte, bloc porte ou bloc de deux tiroirs ; cx : son milieu, y0 : son bas
  function blocDeCase({ g, d, cw, ch, ti, m, fm, zf, knob }, kind, cx, y0) {
    if (kind === 'shelf') {
      box(g, cw, ti * 0.8, d - 0.03, cx, y0 + ch / 2 - ti * 0.4, 0, m);
      return;
    }
    if (kind === 'box') {
      box(g, cw - 0.012, ch - 0.015, d - 0.02, cx, y0, 0, mat('#6b6f75', 0.95), 0.01);
      box(g, cw * 0.3, 0.03, 0.004, cx, y0 + ch * 0.72, d / 2 - 0.009, mat('#3c3f44', 0.9));
      return;
    }
    box(g, cw, ch, 0.006, cx, y0, -d / 2 + 0.02, m); // fond du bloc
    if (kind === 'door') {
      box(g, cw - 0.004, ch - 0.004, 0.016, cx, y0 + 0.002, zf, fm);
      ball(g, 0.011, cx + cw / 2 - Math.min(0.035, cw * 0.2), y0 + ch / 2, zf + 0.012, knob);
      return;
    }
    const dh = (ch - 0.008) / 2;
    for (let j = 0; j < 2; j++) {
      box(g, cw - 0.004, dh - 0.002, 0.016, cx, y0 + 0.003 + j * (dh + 0.002), zf, fm);
      ball(g, 0.011, cx, y0 + 0.003 + j * (dh + 0.002) + dh / 2, zf + 0.012, knob);
    }
  }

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

  // Formes génériques aux dimensions de catalogue : largeur, profondeur, hauteur en cm. Les cotes sont approximatives,
  // à vérifier sur ikea.com/fr avant d'acheter. Chaque ligne : nom, l, p, h, forme, couleur, options de forme, options du modèle.
  const { BLANC: IKW, CHENE: IKO, PIN: IKP, NOIR: IKN, GRIS: IKG, BEIGE: IKE, FONCE: IKA } = TEINTES, IKB = '#4a3a2e', IKM = '#b9bcbf';

  const ikea = (cat, rows) => gamme('ik_', cat, rows);
  ikea('ik_rang', [
    ['BILLY bibliothèque 80 × 202', 80, 28, 202, 'books', IKW], ['BILLY bibliothèque 40 × 202', 40, 28, 202, 'books', IKW], ['BILLY bibliothèque 80 × 106', 80, 28, 106, 'books', IKW], ['BILLY bibliothèque 40 × 106', 40, 28, 106, 'books', IKW],
    ['BILLY / OXBERG vitrée 80 × 202', 80, 30, 202, 'glass', IKW], ['HEMNES bibliothèque 90 × 197', 90, 37, 197, 'books', IKW], ['HEMNES vitrine 90 × 197', 90, 37, 197, 'glass', IKW],
    ['EKET rangement 35 × 35', 35, 35, 35, 'bas', IKW, { plinth: 0, cols: 1 }], ['EKET rangement 70 × 35', 70, 35, 35, 'bas', IKW, { plinth: 0, cols: 2 }], ['EKET rangement 70 × 70', 70, 35, 70, 'bas', IKW, { plinth: 0, cols: 2, rows: 2 }],
    ['BESTÅ rangement 60 × 64', 60, 42, 64, 'bas', IKW, { plinth: 0, cols: 1 }], ['BESTÅ rangement 120 × 65', 120, 42, 65, 'bas', IKW, { plinth: 0, cols: 2 }], ['BESTÅ rangement 180 × 65', 180, 42, 65, 'bas', IKW, { plinth: 0, cols: 3 }], ['BESTÅ rangement haut 60 × 193', 60, 42, 193, 'bas', IKW, { plinth: 0, cols: 1 }],
    ['IVAR élément à portes 80 × 30 × 83', 80, 30, 83, 'bas', IKP, { plinth: 0, cols: 2 }], ['IVAR élément à portes 80 × 50 × 83', 80, 50, 83, 'bas', IKP, { plinth: 0, cols: 2 }], ['IVAR étagère 89 × 30 × 179', 89, 30, 179, 'open', IKP], ['IVAR étagère 89 × 50 × 179', 89, 50, 179, 'open', IKP],
    // ensembles réglables composés d'avance (formes-casiers.js) : un mot par colonne, une lettre par case
    ['BILLY portes en bas 80 × 202', 80, 30, 202, 'cases', IKW, { genre: 'livres', mots: ['lllgg'], poignees: 'bouton', pose: 'socle' }], ['BILLY avec surmeuble 80 × 237', 80, 28, 237, 'cases', IKW, { genre: 'livres', mots: ['bllllll'], sur: 0.35, pose: 'socle' }],
    ['BILLY ensemble 240 × 202', 240, 30, 202, 'cases', IKW, { genre: 'livres', mots: ['lllgg', 'lolol', 'lllgg'], poignees: 'bouton', pose: 'socle' }], ['BILLY ensemble vitré 160 × 202', 160, 30, 202, 'cases', IKW, { genre: 'livres', mots: ['hhhgg', 'hhhgg'], poignees: 'bouton', pose: 'socle' }],
    ['EKET étagère murale 105 × 70', 105, 35, 70, 'cases', IKW, { genre: 'ouvert', mots: ['lp', 'o-', 'pl'], pose: 'mur' }, { elev: 0.9 }], ['BESTÅ vitrine 60 × 193', 60, 42, 193, 'cases', IKW, { genre: 'tv', mots: ['hhhgg'] }],
    ['HEJNE étagère 78 × 171', 78, 31, 171, 'open', IKP], ['BROR étagère 85 × 190', 85, 40, 190, 'open', IKN], ['OMAR étagère 92 × 181', 92, 36, 181, 'open', IKM], ['FJÄLKINGE étagère 118 × 193', 118, 35, 193, 'open', IKW],
    ['VITTSJÖ étagère 100 × 175', 100, 36, 175, 'open', IKN], ['VITTSJÖ étagère 51 × 175', 51, 36, 175, 'open', IKN], ['LAIVA bibliothèque 62 × 165', 62, 24, 165, 'books', IKB], ['GERSBY bibliothèque 60 × 180', 60, 24, 180, 'books', IKW], ['BAGGEBO étagère 50 × 80', 50, 30, 80, 'open', IKW], ['LERBERG étagère 60 × 148', 60, 35, 148, 'open', IKA],
    ['DETOLF vitrine 43 × 163', 43, 37, 163, 'glass', IKN], ['MILSBO vitrine 73 × 175', 73, 42, 175, 'glass', IKA], ['FABRIKÖR vitrine 57 × 150', 57, 47, 150, 'glass', IKA], ['BLÅLIDEN vitrine 35 × 151', 35, 32, 151, 'glass', IKW], ['RUDSTA vitrine 42 × 155', 42, 37, 155, 'glass', IKA],
    ['VIHALS rangement 95 × 90', 95, 37, 90, 'bas', IKW, { cols: 2 }], ['HAUGA rangement 70 × 116', 70, 46, 116, 'bas', IKW, { cols: 2 }], ['PLATSA caisson 80 × 55 × 60', 80, 55, 60, 'bas', IKW, { plinth: 0, cols: 2 }],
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
    ['BESTÅ banc TV à tiroirs 180', 180, 42, 48, 'cases', IKW, { genre: 'tv', mots: ['t', 't', 't'], pose: 'pieds' }], ['BESTÅ banc TV ouvert au milieu 180', 180, 42, 38, 'cases', IKW, { genre: 'tv', mots: ['p', 'b', 'p'] }], ['BESTÅ banc TV suspendu 180', 180, 42, 38, 'cases', IKW, { genre: 'tv', mots: ['p', 'p', 'p'], pose: 'mur' }, { elev: 0.3 }],
    ['BESTÅ banc TV 120', 120, 42, 39, 'tv', IKW], ['BESTÅ banc TV 180', 180, 42, 38, 'tv', IKW], ['LACK banc TV 160', 160, 35, 36, 'tv', IKW], ['LACK banc TV 90', 90, 26, 45, 'tv', IKW], ['HEMNES banc TV 148', 148, 47, 57, 'tv', IKW], ['BRIMNES banc TV 120', 120, 41, 53, 'tv', IKW], ['BRIMNES banc TV 180', 180, 41, 53, 'tv', IKW],
    ['HAUGA banc TV 138', 138, 36, 54, 'tv', IKW], ['FJÄLLBO banc TV 150', 150, 36, 54, 'tv', IKN], ['BYÅS banc TV 160', 160, 42, 45, 'tv', IKW],
    ['LACK étagère murale 110', 110, 26, 5, 'wshelf', IKW], ['LACK étagère murale 190', 190, 26, 5, 'wshelf', IKW], ['LACK étagère murale 30', 30, 26, 5, 'wshelf', IKW], ['BERGSHULT étagère murale 80', 80, 20, 2.5, 'wshelf', IKW], ['BERGSHULT étagère murale 120', 120, 30, 2.5, 'wshelf', IKW],
  ]);
  ikea('ik_chambre', [
    ['MALM lit 90 × 200', 105, 209, 100, 'bed', IKW], ['MALM lit 140 × 200', 156, 209, 100, 'bed', IKW], ['MALM lit 160 × 200', 176, 209, 100, 'bed', IKW], ['MALM lit 180 × 200', 196, 209, 100, 'bed', IKW],
    ['HEMNES lit 160 × 200', 174, 211, 120, 'bed', IKW], ['BRIMNES lit à tiroirs 140 × 200', 146, 206, 111, 'bed', IKW, { sous: 'tiroirs' }], ['BRIMNES lit à tiroirs 160 × 200', 166, 206, 111, 'bed', IKW, { sous: 'tiroirs' }], ['SONGESAND lit 160 × 200', 173, 207, 95, 'bed', IKW],
    ['TARVA lit 160 × 200', 168, 209, 92, 'bed', IKP], ['NEIDEN lit 90 × 200', 97, 206, 65, 'bed', IKP], ['SLATTUM lit capitonné 160 × 200', 164, 206, 100, 'bed', IKG, { tete: 'capitonne' }], ['IDANÄS lit 160 × 200', 171, 211, 121, 'bed', IKW], ['UTÅKER lit empilable 80 × 200', 83, 205, 46, 'bed', IKP],
    ['BRIMNES lit banquette 80 × 200', 86, 205, 57, 'bed', IKW], ['HEMNES lit banquette 80 × 200', 89, 211, 86, 'bed', IKW], ['KURA lit réversible 90 × 200', 99, 209, 116, 'bed', IKP], ['SNIGLAR lit bébé 60 × 120', 66, 124, 80, 'bed', IKP], ['SUNDVIK lit bébé 60 × 120', 67, 125, 85, 'bed', IKW],
    ['MALM chevet 2 tiroirs', 40, 48, 55, 'drawers', IKW, { rows: 2, cols: 1 }], ['HEMNES chevet', 46, 35, 70, 'drawers', IKW, { rows: 2, cols: 1, legs: 0.2 }], ['KULLEN chevet 2 tiroirs', 35, 40, 49, 'drawers', IKW, { rows: 2, cols: 1 }], ['BRIMNES chevet', 39, 41, 53, 'drawers', IKW, { rows: 2, cols: 1 }],
    ['MALM commode 3 tiroirs', 80, 48, 78, 'drawers', IKW, { rows: 3, cols: 1 }], ['MALM commode 4 tiroirs', 80, 48, 100, 'drawers', IKW, { rows: 4, cols: 1 }], ['MALM commode 6 tiroirs haute', 80, 48, 123, 'drawers', IKW, { rows: 6, cols: 1 }], ['MALM commode 6 tiroirs large', 160, 48, 78, 'drawers', IKW, { rows: 3, cols: 2 }],
    ['HEMNES commode 3 tiroirs', 108, 50, 96, 'drawers', IKW, { rows: 3, cols: 1, legs: 0.1 }], ['HEMNES commode 6 tiroirs', 108, 50, 131, 'drawers', IKW, { rows: 5, cols: 1, legs: 0.1 }], ['HEMNES commode 8 tiroirs', 160, 50, 96, 'drawers', IKW, { rows: 4, cols: 2, legs: 0.1 }],
    ['KULLEN commode 5 tiroirs', 70, 40, 112, 'drawers', IKW, { rows: 5, cols: 1 }], ['KULLEN commode 6 tiroirs', 140, 40, 72, 'drawers', IKW, { rows: 3, cols: 2 }], ['BRIMNES commode 3 tiroirs', 78, 41, 95, 'drawers', IKW, { rows: 3, cols: 1 }], ['BRIMNES commode 4 tiroirs', 78, 41, 124, 'drawers', IKW, { rows: 4, cols: 1 }],
    ['HAUGA commode 3 tiroirs', 70, 46, 84, 'drawers', IKW, { rows: 3, cols: 1 }], ['HAUGA commode 6 tiroirs', 138, 46, 84, 'drawers', IKW, { rows: 3, cols: 2 }],
    // PAX : armoires configurables (formes-pax.js), de la plus fermée à la plus ouverte
    ['PAX armoire 50 × 201', 50, 60, 201, 'pax', IKW, { module: 0.5 }], ['PAX armoire 100 × 201', 100, 60, 201, 'pax', IKW], ['PAX armoire 150 × 201', 150, 60, 201, 'pax', IKW, { module: 0.75 }], ['PAX armoire 200 × 201', 200, 60, 201, 'pax', IKW],
    ['PAX armoire 50 × 236', 50, 60, 236, 'pax', IKW, { module: 0.5 }], ['PAX armoire 100 × 236', 100, 60, 236, 'pax', IKW], ['PAX armoire 150 × 236', 150, 60, 236, 'pax', IKW, { module: 0.75 }], ['PAX armoire 200 × 236', 200, 60, 236, 'pax', IKW], ['PAX armoire 250 × 236', 250, 60, 236, 'pax', IKW], ['PAX armoire 300 × 236', 300, 60, 236, 'pax', IKW],
    ['PAX armoire à miroirs 100 × 236', 100, 60, 236, 'pax', IKW, { portes: 'miroir' }], ['PAX armoire à miroirs 200 × 236', 200, 60, 236, 'pax', IKW, { portes: 'mixte' }], ['PAX armoire vitrée 100 × 236', 100, 60, 236, 'pax', IKW, { portes: 'verre' }],
    ['PAX armoire portes coulissantes 150 × 236', 150, 66, 236, 'pax', IKW, { portes: 'coul', module: 0.75 }], ['PAX armoire portes coulissantes 200 × 236', 200, 66, 236, 'pax', IKW, { portes: 'coul' }], ['PAX armoire coulissante à miroir 200 × 236', 200, 66, 236, 'pax', IKW, { portes: 'coul_mixte' }],
    ['PAX dressing sans porte 100 × 201', 100, 58, 201, 'pax', IKW, { portes: 'sans' }], ['PAX dressing sans porte 200 × 201', 200, 58, 201, 'pax', IKW, { portes: 'sans' }], ['PAX dressing sans porte 100 × 236', 100, 58, 236, 'pax', IKW, { portes: 'sans' }], ['PAX dressing sans porte 200 × 236', 200, 58, 236, 'pax', IKW, { portes: 'sans' }], ['PAX dressing sans porte 300 × 236', 300, 58, 236, 'pax', IKW, { portes: 'sans' }],
    ['PAX dressing étroit sans porte 100 × 236', 100, 35, 236, 'pax', IKW, { portes: 'sans', int: ['eeecc'] }], ['PAX étagères à chaussures 50 × 236', 50, 35, 236, 'pax', IKW, { portes: 'sans', module: 0.5, int: ['ecccc'] }],
    ['KLEPPSTAD armoire 2 portes', 79, 55, 176, 'doors', IKW, { cols: 2 }], ['KLEPPSTAD armoire 3 portes', 117, 55, 176, 'doors', IKW, { cols: 3 }], ['BRIMNES armoire 2 portes', 78, 50, 190, 'doors', IKW, { cols: 2 }], ['BRIMNES armoire 3 portes', 117, 50, 190, 'doors', IKW, { cols: 3 }],
    ['HAUGA armoire 3 portes', 118, 55, 199, 'doors', IKW, { cols: 3 }], ['VIHALS armoire 2 portes', 105, 57, 200, 'doors', IKW, { cols: 2 }],
  ]);
  ikea('ik_bureau', [
    ['MICKE bureau 73 × 50', 73, 50, 75, 'bureauTable', IKW], ['MICKE bureau 105 × 50', 105, 50, 75, 'bureauTable', IKW], ['MICKE bureau 142 × 50', 142, 50, 75, 'bureauTable', IKW], ['MALM bureau 140 × 65', 140, 65, 73, 'bureauTable', IKW], ['HEMNES bureau 155 × 65', 155, 65, 74, 'bureauTable', IKW],
    ['LAGKAPTEN / ADILS bureau 120 × 60', 120, 60, 73, 'bureauTable', IKW], ['LAGKAPTEN / ADILS bureau 140 × 60', 140, 60, 73, 'bureauTable', IKW], ['LAGKAPTEN / ADILS bureau 160 × 80', 160, 80, 73, 'bureauTable', IKW], ['LAGKAPTEN / ADILS bureau 200 × 60', 200, 60, 73, 'bureauTable', IKW],
    ['LINNMON / ADILS bureau 100 × 60', 100, 60, 73, 'bureauTable', IKW], ['LINNMON / ADILS bureau 150 × 75', 150, 75, 73, 'bureauTable', IKW], ['BEKANT bureau 120 × 80', 120, 80, 75, 'bureauTable', IKW], ['BEKANT bureau 160 × 80', 160, 80, 75, 'bureauTable', IKW],
    ['IDÅSEN bureau 160 × 80', 160, 80, 75, 'bureauTable', IKN], ['TROTTEN bureau 120 × 70', 120, 70, 75, 'bureauTable', IKW], ['TROTTEN bureau 160 × 80', 160, 80, 75, 'bureauTable', IKW],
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
})();
