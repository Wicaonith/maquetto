/* Maquetto — meubles et équipements de Leroy Merlin et Castorama : formes simplifiées, dimensions des fiches produit */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, { gamme, TEINTES } = S3D.Catalog.atelier;
  const { BLANC, CHENE, CHENE_FONCE, NOIR, GRIS, FONCE, BEIGE, GRAPHITE, TAUPE, SAUGE, CERAMIQUE } = TEINTES;

  // Dimensions relevées sur les fiches des sites en décembre 2026, à travers un moteur de recherche : à vérifier avant d'acheter.
  // Écriture des lignes : voir catalog.js. `haut` pose les meubles hauts de cuisine pour que leur dessus arrive à 2,20 m.
  const caisson = (l) => ({ plinth: 0, cols: l > 60 ? 2 : 1, handleAt: 'top' }), pose = { sol: true }, mural = (h) => ({ elev: U.r3(0.85 - h / 100), wall: true }), haut = (h) => ({ elev: U.r3(2.2 - h / 100) });
  const colonne = { rows: 2, cols: 1, plinth: 0 }, portes = (cols) => ({ cols }), GRIS_CUISINE = '#a5a9ac', TECK = '#a9784a', ALU = '#6b7076', suspendue = { elev: 0.3, wall: true };

  gamme('lm_', 'lm_cuisine', [
    ...[45, 60, 80, 90].map((l) => ['DELINIA ID meuble bas ' + l + ' (sans plan de travail)', l, 58, 76.8, 'doors', l === 60 ? BLANC : GRIS_CUISINE, caisson(l)]),
    ['DELINIA ID meuble haut 60 blanc', 60, 35, 76.8, 'khigh', BLANC, null, haut(76.8)], ['DELINIA ID meuble haut 60 effet bois', 60, 35, 76.8, 'khigh', CHENE, null, haut(76.8)], ['DELINIA ID meuble haut 60 gris', 60, 35, 76.8, 'khigh', GRIS_CUISINE, null, haut(76.8)],
    ['DELINIA ID grand meuble haut 60 blanc', 60, 35, 102.4, 'khigh', BLANC, null, haut(102.4)], ['DELINIA ID grand meuble haut 60 gris', 60, 35, 102.4, 'khigh', GRIS_CUISINE, null, haut(102.4)], ['DELINIA ID meuble haut pour hotte 60', 60, 35, 48, 'khigh', BLANC, null, haut(48)],
    ['DELINIA ID colonne 60 blanche', 60, 58, 214.4, 'doors', BLANC, colonne], ['DELINIA ID colonne 60 grise', 60, 58, 214.4, 'doors', GRIS_CUISINE, colonne], ['DELINIA ID colonne 60 four et micro-ondes', 60, 58, 214.4, 'four', BLANC],
  ]);
  gamme('lm_', 'lm_sdb', [
    ['SENSEA REMIX meuble vasque 60', 60, 46, 73, 'vasque', CHENE, null, mural(73)], ['SENSEA REMIX meuble vasque 75', 75, 46, 58, 'vasque', BLANC, null, mural(58)], ['SENSEA REMIX meuble vasque 90', 90, 46, 73, 'vasque', BLANC, null, mural(73)],
    ['SENSEA NEO LINE meuble vasque 90', 90, 48, 64, 'vasque', '#9b9d9d', null, mural(64)], ['SENSEA NEO LINE meuble vasque 105', 105, 48, 65, 'vasque', SAUGE, null, mural(65)],
    ['SENSEA NATURAL armoire de toilette 90', 90, 16, 75, 'toilette', CHENE], ['SENSEA NEO LINE armoire de toilette 90', 90, 17, 72, 'toilette', BLANC], ['SENSEA EASY armoire de toilette 60 chêne', 60, 16, 70, 'toilette', CHENE], ['SENSEA REMIX colonne 30', 30, 34.8, 173, 'doors', CHENE, colonne, suspendue], ['SENSEA REMIX colonne 45', 45, 47.8, 173, 'doors', '#a9bfae', colonne, suspendue],
    ['SENSEA REMIX baignoire 170 × 75', 170, 75, 57, 'bain', CERAMIQUE],
    ['SENSEA ESSENTIAL WC à poser', 37.5, 64.5, 75, 'wc', CERAMIQUE], ['SENSEA NÉO WC à poser', 36, 67, 80, 'wc', CERAMIQUE], ['SENSEA LISSO WC à poser', 36.5, 64, 78, 'wc', CERAMIQUE], ['SENSEA EASY WC à poser surélevé', 35.5, 65, 90, 'wc', CERAMIQUE], ['SENSEA REMIX WC à poser surélevé', 36, 67, 87.5, 'wc', CERAMIQUE], ['SENSEA REMIX meuble pour WC 76', 76, 22, 190, 'pontWC', BLANC],
    ['EQUATION EOLTO sèche-serviettes 50', 50, 10.4, 107, 'seche', BLANC], ['EQUATION LUZ radiateur 1500 W', 79, 8, 58.3, 'radiateur', BLANC], ['EQUATION NESIA radiateur 1500 W', 62.8, 9.7, 57.7, 'radiateur', BLANC],
  ]);
  gamme('lm_', 'lm_rang', [
    ["SPACEO Evo'M dressing 140", 140, 54, 204.8, 'dressing', BLANC], ["SPACEO Evo'M dressing 220", 220, 54, 230.4, 'dressing', CHENE], ['SPACEO Home dressing 120', 120, 60, 240, 'dressing', BLANC], ['SPACEO Home dressing 200', 200, 60, 200, 'dressing', BLANC],
    ['SPACEO Kub 1 case', 36, 31.7, 36.1, 'cases', CHENE, { cols: 1, rows: 1 }], ['SPACEO Kub 2 cases', 36, 31.7, 70.5, 'cases', BLANC, { cols: 1, rows: 2 }], ['SPACEO Kub 4 cases', 36, 31.7, 139.3, 'cases', BLANC, { cols: 1, rows: 4 }], ['SPACEO Kub 6 cases', 104.8, 31.7, 70.4, 'cases', BLANC, { cols: 3, rows: 2 }], ['SPACEO Kub 12 cases', 139.2, 31.7, 104.9, 'cases', BLANC, { cols: 4, rows: 3 }],
    ['SPACEO étagère métal 5 tablettes 100', 100, 50, 196, 'open', FONCE], ['SPACEO étagère murale 60', 60, 23.5, 2.5, 'wshelf', BLANC], ['SPACEO étagère murale 90', 90, 23.5, 2.5, 'wshelf', BLANC],
    ['SPACEO armoire haute résine 68', 68, 39, 170, 'doors', GRAPHITE, portes(2)], ['SPACEO armoire haute résine 102', 102, 39, 170, 'doors', GRAPHITE, portes(3)], ['SPACEO armoire haute résine 65', 65, 39, 180, 'doors', GRIS, portes(2)], ['SPACEO armoire basse résine 65', 65, 39, 93, 'doors', GRIS, portes(2)], ['SPACEO UTILE armoire haute résine 89', 89, 54, 182, 'doors', FONCE, portes(2)],
  ]);
  gamme('lm_', 'lm_jardin', [
    ['NATERIAL LYRA table de jardin 160', 160, 90, 74, 'table', ALU], ['NATERIAL LYRA table de jardin carrée 90', 90, 90, 74, 'table', ALU], ['NATERIAL LYRA table extensible 180', 180, 96, 75, 'table', ALU], ['NATERIAL LYRA table extensible ouverte 260', 260, 96, 75, 'table', ALU],
    ['NATERIAL SOLARIS table acacia 180', 180, 90, 76, 'table', TECK], ['NATERIAL SOLARIS table acacia ouverte 240', 240, 90, 76, 'table', TECK], ['NATERIAL ORIS table alu et eucalyptus 180', 180, 100, 75, 'table', TECK, null, { c2: ALU }], ['NATERIAL ORIS table alu et eucalyptus ouverte 240', 240, 100, 75, 'table', TECK, null, { c2: ALU }],
    ['NATERIAL IDAHO table de jardin 149', 149, 97, 76, 'table', FONCE], ['NATERIAL DORA II table de jardin 206', 206, 89, 75, 'table', GRIS],
    ['NATERIAL ARENA bain de soleil', 82, 198, 90, 'transat', '#e8e6df', null, { c2: BLANC }], ['NATERIAL LYRA bain de soleil', 63, 207, 95, 'transat', GRIS], ['NATERIAL ODYSSEA bain de soleil', 64, 222, 87.5, 'transat', '#8a7764'], ['NATERIAL IONIS bain de soleil', 80, 200, 95, 'transat', TECK],
    ['NATERIAL CLARA bain de soleil', 74, 195, 36, 'transat', GRIS], ['NATERIAL PERSEA bain de soleil', 78, 196.5, 35.2, 'transat', TECK, null, { c2: BLANC }], ['NATERIAL ISBOA bain de soleil double', 128, 203, 43, 'transat', GRIS, { n: 2 }],
  ]);

  gamme('ca_', 'ca_cuisine', [
    ...[15, 30, 40, 50, 60, 80, 100].map((l) => ['GoodHome CARAWAY meuble bas ' + l + ' (sans plan de travail)', l, 57, 72, 'doors', BLANC, caisson(l)]), ['GoodHome CARAWAY meuble bas demi-hauteur 60', 60, 57, 51, 'doors', BLANC, caisson(60)], ['GoodHome CARAWAY meuble bas pour four 60', 60, 57, 72, 'four', BLANC],
    ...[15, 25, 30, 40, 50, 60, 80, 100].map((l) => ['GoodHome CARAWAY meuble haut ' + l, l, 32, 72, 'khigh', BLANC, null, haut(72)]), ['GoodHome CARAWAY colonne électroménager 60', 60, 57, 201, 'four', BLANC],
  ]);
  gamme('ca_', 'ca_sdb', [
    ...[60, 80, 120].map((l) => ['GoodHome IMANDRA meuble vasque à poser ' + l, l, 45, 82, 'vasque', l === 120 ? NOIR : BLANC, pose]),
    ...[80, 100, 120].map((l) => ['GoodHome IMANDRA meuble vasque suspendu ' + l, l, 45, 60, 'vasque', l === 100 ? NOIR : BLANC, null, mural(60)]),
    ...[[40, 60], [40, 90], [80, 90], [100, 60]].map(([l, h]) => ['GoodHome IMANDRA armoire de toilette ' + l + ' × ' + h, l, 15, h, 'toilette', BLANC]),
    ...[['blanche', BLANC], ['chêne clair', CHENE], ['chêne foncé', CHENE_FONCE], ['gris galet', '#b4b3ae'], ['vert sauge', SAUGE], ['taupe', TAUPE], ['noire', NOIR]].map(([nom, teinte]) => ['GoodHome IMANDRA colonne 40 ' + nom, 40, 36, 180, 'doors', teinte, colonne, suspendue]),
    ['GoodHome BELOYA cabine de douche 90', 90, 90, 220, 'douche', CERAMIQUE], ['GoodHome CAVALLY baignoire 170 × 70 (sans pieds)', 170, 70, 40.5, 'bain', CERAMIQUE], ['GoodHome CAVALLY baignoire 170 × 75 (sans pieds)', 170, 75, 40.5, 'bain', CERAMIQUE],
    ...[['VALOIS', 35, 61, 78], ['LAGON', 36.5, 66, 76], ['KENTIA', 37.5, 66.5, 82], ['TEESTA', 36, 63.5, 79.5], ['TASI', 36.5, 62.4, 78.5], ['CAVALLY', 37, 67.5, 83]].map(([nom, l, p, h]) => ['GoodHome ' + nom + ' WC à poser', l, p, h, 'wc', CERAMIQUE]), ['GoodHome CAVALLY WC avec lave-mains', 38, 67.5, 88, 'wc', CERAMIQUE, { laveMains: true }],
    ['GoodHome DUALA sèche-serviettes noir 50', 50, 9, 112.5, 'seche', NOIR], ['GoodHome HYANA sèche-serviettes 62', 61.6, 12, 119.4, 'seche', BLANC], ['GoodHome sèche-serviettes compact gris 50', 50, 15, 55.9, 'seche', GRIS], ['GoodHome LORETO sèche-serviettes 50', 50, 15, 135, 'seche', BLANC], ['GoodHome SOLNA sèche-serviettes 54', 54.5, 16, 107, 'seche', BLANC],
  ]);
  gamme('ca_', 'ca_rang', [
    ...[[37.5, 20, 37.5], [50, 58, 75], [75, 35, 187.5], [100, 45, 187.5], [50, 45, 225], [50, 58, 225], [100, 45, 225], [100, 58, 225]].map(([l, p, h]) => ['GoodHome ATOMIA caisson ' + l + ' × ' + p + ' × ' + h, l, p, h, 'open', BLANC]),
    ['GoodHome RAND étagère de garage 97', 97, 40, 180, 'open', NOIR], ['GoodHome RYLE étagère de garage 90', 90, 40, 180, 'open', FONCE], ['EXA étagère de garage 120', 120, 45, 180, 'open', GRIS], ['Étagère de garage modulable 120', 120, 40, 180, 'open', '#b98d56'],
    ['ARTPLAST armoire basse résine 102', 102, 37, 84, 'doors', GRAPHITE, portes(3)], ['VITO établi à armoires et panneau perforé 120', 120, 60, 180, 'etabli', '#a8322a', { armoires: true }], ['Établi à tiroir et panneau perforé 120', 120, 60, 150, 'etabli', FONCE], ['GIANTEX établi à panneau perforé 81', 81, 41, 156, 'etabli', NOIR],
  ]);
  gamme('ca_', 'ca_jardin', [
    ['GoodHome LITHARI table de jardin 153', 152.6, 76, 75, 'table', SAUGE], ['GoodHome LITHARI chaise de jardin', 55.8, 50, 83.4, 'chair', SAUGE], ['GoodHome MOOREA fauteuil de jardin', 64, 72.5, 82, 'sofa', BEIGE, { n: 1 }, { c2: FONCE }], ['GoodHome MOOREA table basse de jardin 100', 100, 58, 34.5, 'table', FONCE],
    ['GoodHome SANTORIN fauteuil de jardin', 74, 74.5, 70, 'sofa', '#d8ccb4', { n: 1 }], ["GoodHome CASSIS fauteuil d'angle de jardin", 83, 83, 88, 'sofa', BEIGE, { n: 1 }, { c2: NOIR }], ['GoodHome CASSIS table basse de jardin 80', 80, 80, 34.5, 'table', NOIR], ['GoodHome PISTACHE table basse de jardin 118', 118.5, 63, 42, 'table', '#b9a48d'],
  ]);
})();
