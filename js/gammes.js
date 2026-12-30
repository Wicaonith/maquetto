/* Gammes de magasin : formes génériques et déclaration d’une gamme en une ligne par modèle */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog;
  const { def, B, DARK, LIBELLES, casier, CASIERS, canape, meubleVasque, lit, commode, bureauRegle, planche } = C.atelier;

  // Chaque ligne d'une gamme : nom, l, p, h (en cm), forme, couleur, options de forme, options du modèle.
  const FORMES = {
    books: () => casier(CASIERS.livres, (g, o) => B.shelves(g, o, { books: true })),
    open: () => casier(CASIERS.ouvert, (g, o) => B.shelves(g, o)),
    glass: () => casier(CASIERS.vitrine, B.billyVitre),
    doors: (p) => ({ sym: 'cab', labels: ['Corps', 'Pieds'], build: (g, o) => B.cabinet(g, o, Object.assign({ plinth: 0.05, colW: 0.5, handleAt: 'mid' }, p)) }),
    // meuble à tiroirs, ou à abattants si p.abat (formes-commode.js)
    drawers: (p) => {
      const q = p || {}, reg = { rangs: q.rows || ((h) => h / 0.24), cols: q.cols || ((w) => w / 0.85), pose: q.legs ? 'pieds' : 'sol', hp: q.legs, poignees: q.handle === false ? 'sans' : 'barre', mots: q.abat ? ['a'] : null };
      return commode(reg, (g, o) => B.cabinet(g, o, Object.assign({ rows: Math.max(1, Math.round(o.h / 0.24)), cols: Math.max(1, Math.round(o.w / 0.85)) }, p)));
    },
    // commode et bureau composés d'avance : p donne leurs réglages de départ
    commode: (p) => commode(p),
    bureauRegle: (p) => bureauRegle(p),
    bureauTable: () => bureauRegle({}, B.table, 'table', { labels: LIBELLES.table }),
    tv: (p) => casier(CASIERS.tv, (g, o) => B.cabinet(g, o, Object.assign({ colW: 0.6, handle: false }, p))),
    // rangement bas : les mêmes portes que « doors », et des cases réglables
    bas: (p) => {
      const q = Object.assign({ plinth: 0.05, colW: 0.5, handleAt: 'mid' }, p);
      return casier(CASIERS.portes(q), (g, o) => B.cabinet(g, o, q));
    },
    // meuble à cases composé d'avance : p complète le départ choisi (p.genre, dans CASIERS)
    cases: (p) => casier(Object.assign({}, CASIERS[p.genre], p, p.mots && { mot: (z, i) => p.mots[i % p.mots.length], rangs: () => p.mots[0].length, cols: () => p.mots.length })),
    sofa: (p) => canape({ n: (p && p.n) || 3 }, (g, o) => B.sofa(g, o, (p && p.n) || 3), 'sofa'),
    sofaL: () => canape({ droite: 'mer' }, B.sofaL, 'sofaL'),
    // canapé composé d'avance : p donne ses réglages de départ (formes-canape.js)
    canape: (p) => canape(p),
    pouf: () => ({ sym: 'round', build: B.pouf }),
    // lit : p donne ses réglages de départ (formes-lit.js) ; p.neuf : composé d'avance, sans dessin d'origine
    bed: (p) => (p && p.neuf ? lit(p) : lit(p || {}, (g, o) => B.bed(g, o), 'bed')),
    table: () => ({ sym: 'table', labels: LIBELLES.table, build: B.table }),
    round: () => ({ sym: 'round', labels: LIBELLES.table, build: B.tableRound }),
    chair: () => ({ sym: 'chair', labels: ['Assise', 'Structure'], build: B.chair }),
    ochair: () => ({ sym: 'chair', labels: ['Assise', 'Structure'], c2: '#1f2023', build: B.officeChair }),
    stool: () => ({ sym: 'round', labels: ['Assise', 'Pieds'], build: B.stool }),
    kbase: () => ({ sym: 'cab', labels: LIBELLES.cuisine, c2: '#3b3e42', build: (g, o) => B.kbase(g, o) }),
    khigh: () => ({ sym: 'cab', elev: 1.45, wall: true, build: (g, o) => B.cabinet(g, o, { colW: 0.6, handleAt: 'bottom' }) }),
    vanity: () => meubleVasque({ cols: (l) => l / 0.45, mot: 'p', pose: 'pieds', pieds: true, labels: ['Corps', 'Pieds'] }, B.vanity, 'vanity'),
    // meuble de salle de bain composé d'avance : p donne ses réglages de départ (formes-bain.js)
    meubleVasque: (p) => meubleVasque(p),
    mirror: () => ({ sym: 'wall', labels: ['—', 'Cadre'], wall: true, elev: 0.1, build: B.mirror }),
    rug: () => ({ sym: 'rug', labels: ['Centre', 'Bordure'], flat: true, build: B.rug }),
    rugRound: () => ({ sym: 'rugRound', labels: ['Centre', 'Bordure'], flat: true, build: B.rugRound }),
    flamp: () => ({ sym: 'lamp', labels: ['Abat-jour', 'Pied'], c2: DARK, build: B.floorlamp }),
    tlamp: () => ({ sym: 'lamp', labels: ['Abat-jour', 'Pied'], c2: DARK, elev: 0.5, build: B.tablelamp }),
    pend: () => ({ sym: 'lamp', elev: 1.7, build: B.pendant }),
    wshelf: planche,
  };
  // déclare les meubles d'une gamme. Une ligne : nom, largeur, profondeur, hauteur (en cm), forme, couleur, réglages de la forme, propriétés en plus
  function gamme(prefixe, cat, rows) {
    for (const [name, w, d, h, kind, col, p, extra] of rows) {
      const o = Object.assign({}, FORMES[kind](p), kind === 'bed' ? { c1: '#e9e6df', c2: col } : { c1: col }, extra);
      if (o.c2 == null) o.c2 = kind === 'rug' || kind === 'rugRound' ? U.shade(col, -0.12) : col;
      def(prefixe + U.sansAccent(name).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''), name, cat, w / 100, d / 100, h / 100, o);
    }
  }
  Object.assign(C.atelier, { FORMES, gamme });
})();
