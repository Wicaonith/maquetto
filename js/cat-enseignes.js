/* Maquetto — meubles de Conforama et BUT : formes simplifiées, dimensions des fiches produit */
(function () {
  'use strict';
  const { gamme, TEINTES } = window.S3D.Catalog.atelier;
  const { BLANC, CHENE, CHENE_FONCE, NOYER, PIN, NOIR, GRIS, FONCE, BEIGE, GRAPHITE, TAUPE, DORE } = TEINTES;

  // Dimensions relevées sur les fiches des sites en décembre 2026, à travers un moteur de recherche. Les sites de Conforama et de BUT vendent aussi
  // les meubles d'autres marchands : ces modèles changent souvent. À vérifier avant d'acheter. Écriture des lignes : voir gammes.js.
  const coulissantes = { cols: 2, handle: false }, suspendu = { elev: 0.27, wall: true }, noir = { c2: NOIR }, deux = { n: 2 }, un = { n: 1 };
  const abattants = (rows, cols) => ({ rows, cols, abat: true }), chevet = (rows, legs) => ({ rows, cols: 1, legs, handle: rows > 1 });

  gamme('cf_', 'cf_salon', [
    ["IDA canapé d'angle convertible", 219, 147, 84, 'sofaL', GRIS], ["INDIAN canapé d'angle convertible", 289, 188, 88, 'sofaL', '#4a6076'], ["Canapé d'angle convertible 4 places 280", 280, 137, 84, 'sofaL', GRIS], ['Canapé panoramique convertible 313', 313, 213, 90, 'sofaU', GRIS],
    ['TUPELO canapé relax 3 places', 207, 94, 101, 'sofa', NOIR], ['SERENO canapé relax 3 places cuir', 211, 93, 103, 'sofa', '#33302f'], ['KONDORT canapé relax 3 places', 200, 86, 109, 'sofa', GRIS], ['KONDORT fauteuil relax', 86, 88, 109, 'sofa', GRIS, un],
    ['Canapé relax 3 places crème 190', 190, 90, 103, 'sofa', '#e4dccb'], ['Canapé relax 3 places gris foncé 200', 200, 91, 90, 'sofa', FONCE], ['Canapé relax 3 places cuir gris 194', 194, 97, 99, 'sofa', GRIS],
    ['NATURALE buffet 140', 140, 39.6, 80.5, 'bas', CHENE, { cols: 3 }], ['NATURALE meuble TV 140', 140, 39.6, 40.5, 'tv', CHENE], ['NATURALE meuble TV 120', 120, 39.6, 40.5, 'tv', CHENE],
    ['LEYTN buffet 140', 140, 41, 78.5, 'bas', NOYER, { cols: 3 }], ['LEYTN meuble TV 170', 170, 40, 50.5, 'tv', NOYER], ['LEYTN table basse 100 × 60', 100, 60, 45, 'table', NOYER, null, noir], ['DETROIT meuble TV 113', 113, 40, 55, 'tv', CHENE_FONCE],
    ['NATURALE table extensible 140', 140, 90, 76, 'table', CHENE, null, noir], ['NATURALE table extensible ouverte 200', 200, 90, 76, 'table', CHENE, null, noir],
    ['ADA table ronde 120', 120, 120, 75, 'round', CHENE], ['JAKIN table ronde manguier blanc 120', 120, 120, 75, 'round', BLANC], ['JUDITH table ronde pied doré 120', 120, 120, 75, 'round', BLANC, null, { c2: DORE }], ['PINTA table ronde verre et noyer 120', 120, 120, 78, 'round', '#cfe0e4', null, { c2: NOYER }],
    ['Table ronde chêne massif à rallonges 120', 120, 120, 77, 'round', CHENE_FONCE], ['WINNIE table ronde céramique 120', 120, 120, 76, 'round', GRIS, null, { c2: '#b9bec3' }], ['WINNIE table ouverte 160', 160, 120, 76, 'round', GRIS, null, { c2: '#b9bec3' }],
    ['Chaise velours gris et noir', 43, 58, 90, 'chair', GRIS, null, noir], ['Chaise dossier haut tissu gris clair', 44, 56, 100, 'chair', '#c9ccce', null, { c2: CHENE }], ['Chaise pin massif cerisier', 42, 45, 98, 'chair', '#8a4a2f'], ['Chaise crème et coque noyer', 50, 54, 80, 'chair', '#e9e1d2', null, { c2: NOYER }], ['Chaise velours marron', 57, 53, 81, 'chair', '#6e4f3a', null, noir],
    ['Tabouret de bar scandinave blanc', 41, 41.5, 83.5, 'tabouret', BLANC, { assise: 0.65 }, { c2: CHENE }],
  ]);
  gamme('cf_', 'cf_chambre', [
    ['POLAR lit 140 × 190', 145, 194.2, 80, 'bed', BLANC], ['LIZ lit 140 × 190', 146.5, 198, 85, 'bed', CHENE], ['ANDY W lit 140 × 190', 146, 200.5, 66, 'bed', BLANC], ['NEXT lit 140 × 190', 150.8, 215, 92.7, 'bed', CHENE, { long: 1.9 }], ['Lit beige 140 × 190', 150, 203, 60, 'bed', BEIGE, { long: 1.9 }],
    ['Lit coffre gris 160 × 200', 165, 217, 113, 'bed', GRIS, { sous: 'coffre', tete: 'tissu' }], ['Lit coffre bois 160 × 200', 166.4, 211.3, 113, 'bed', CHENE, { sous: 'coffre' }],
    ['ANDY lits superposés 90 × 190', 99.8, 200.4, 146, 'litHaut', BLANC, deux], ['BATNA lits superposés 90 × 190', 99, 198.5, 144, 'litHaut', BLANC, deux], ['OLE lit mezzanine 90 × 190', 96.2, 198.2, 182.5, 'litHaut', BLANC],
    ['DIVA armoire portes coulissantes 160', 160, 64, 200, 'doors', BEIGE, coulissantes], ['Armoire portes coulissantes 199', 199, 60, 200, 'doors', BLANC, coulissantes], ['VERONA armoire 4 portes 181', 181, 59, 237, 'doors', BLANC, { cols: 4 }], ['VERTIGO armoire 4 portes 228', 228, 59, 215, 'doors', GRAPHITE, { cols: 4 }],
    ['VIGO commode 4 tiroirs 80', 80, 40, 76, 'drawers', BLANC, { rows: 4, cols: 1 }], ['FLAM commode 2 tiroirs 80', 80, 40, 80, 'drawers', PIN, { rows: 2, cols: 1 }], ['FLAM commode 4 tiroirs 110', 110, 40, 80, 'drawers', PIN, { rows: 2, cols: 2 }], ['OTTA commode 6 tiroirs 111', 111, 43, 73.5, 'drawers', PIN, { rows: 3, cols: 2 }],
    ['Commode noyer 3 tiroirs 80', 80, 39, 78, 'drawers', NOYER, { rows: 3, cols: 1, legs: 0.12 }], ['Commode pin noir 3 tiroirs 75', 75, 35, 70, 'drawers', NOIR, { rows: 3, cols: 1 }], ['Commode blanche 6 tiroirs 119', 119.4, 40, 75, 'drawers', BLANC, { rows: 3, cols: 2 }], ['Commode 6 tiroirs 130', 130, 40, 74, 'drawers', CHENE_FONCE, { rows: 3, cols: 2 }],
    ['Chevet bois naturel 47', 47, 47, 50, 'drawers', PIN, chevet(2)], ['Chevet nordique noir 2 tiroirs 50', 50, 40, 50.5, 'drawers', NOIR, chevet(2, 0.12)], ['Chevet blanc 3 tiroirs 38', 38.5, 28, 54, 'drawers', BLANC, chevet(3)], ['Chevet 3 tiroirs 40', 40, 40, 60, 'drawers', CHENE, chevet(3)],
    ['Chevet gris 2 tiroirs 40', 40, 35, 60, 'drawers', GRAPHITE, chevet(2)], ['Chevet blanc et métal noir 1 tiroir 40', 40, 28, 60, 'drawers', BLANC, chevet(1, 0.35), noir], ['Chevet enfant chêne 2 tiroirs 50', 50, 34, 46, 'drawers', CHENE, chevet(2)],
  ]);
  gamme('cf_', 'cf_rang', [
    ['Bureau 3 tiroirs chêne fumé 102', 102, 50, 76, 'bureau', '#7d6b58'], ['Bureau 3 tiroirs noir 102', 102, 50, 76, 'bureau', NOIR], ['Bureau 3 tiroirs gris béton 102', 102, 50, 76, 'bureau', '#9a9a97'], ['LINEAR bureau 2 tiroirs noyer 120', 120, 48, 75, 'bureau', NOYER, { plats: 2 }],
    ['HILL bureau pin 3 tiroirs 120', 120, 50, 74, 'bureau', PIN, null, { c2: BLANC }], ['TWIN bureau 2 tiroirs 120', 120, 55, 73, 'bureau', BLANC, { plats: 2 }], ['Bureau acajou 3 tiroirs 117', 117, 57, 75, 'bureau', '#7b4430', { plats: 3 }], ['Bureau blanc mat 2 tiroirs 120', 120, 60, 75, 'bureau', BLANC, { tiroirs: 2 }],
    ['Bureau blanc 6 tiroirs 135', 135, 52, 77, 'bureau', BLANC, { deux: true }], ["Bureau d'angle noir 117", 117, 83.5, 76, 'bureauAngle', NOIR, { tablettes: true }],
    ['Bibliothèque chêne massif 7 tablettes 90 × 200', 90, 22.5, 200, 'books', CHENE], ['Bibliothèque chêne artisanal 80 × 109', 80, 30, 109, 'books', CHENE_FONCE], ['Bibliothèque chêne artisanal 60 × 109', 60, 30, 109, 'books', CHENE_FONCE], ['Bibliothèque basse chêne 110 × 97', 110, 24, 97, 'books', CHENE],
    ['Bibliothèque chêne noir 70 × 137', 69.5, 29, 137.5, 'books', '#3a3531'], ['Bibliothèque chêne noir 2 portes 82 × 185', 82.5, 30.5, 185, 'vitrine', '#3a3531'], ['Étagère colonne chêne sonoma 40 × 198', 40, 30, 198, 'open', CHENE], ['Étagère 15 cases chêne sonoma 100 × 187', 100, 33, 187.5, 'cases', CHENE, { cols: 3, rows: 5 }],
    ['Meuble à chaussures pin massif 110', 110, 38, 45.5, 'doors', PIN, { cols: 2 }], ["Meuble d'entrée à chaussures noir 130", 130, 35, 110, 'drawers', NOIR, abattants(2, 2)], ['Meuble à chaussures étroit 63 × 147', 63, 24, 147, 'drawers', CHENE, { rows: 3, cols: 1, legs: 0.12 }, noir], ['Meuble à chaussures blanc 80 × 135', 80, 25, 135, 'drawers', BLANC, abattants(4, 1)],
    ['Meuble à chaussures noir 75 × 108', 75, 24, 108.5, 'drawers', NOIR, abattants(3, 1)], ['Meuble à chaussures bois et métal 108', 108.5, 24, 100, 'drawers', CHENE, { rows: 2, cols: 2, legs: 0.15 }, noir], ['Meuble à chaussures 2 portes 60', 60, 34.5, 95, 'doors', CHENE_FONCE, { cols: 2 }], ['Meuble à chaussures 2 portes 80', 80, 35, 91.5, 'doors', CHENE, { cols: 2, legs: 0.15, plinth: 0 }, noir],
    ['Meuble bas de cuisine blanc 60', 60, 46, 81.5, 'doors', BLANC, { plinth: 0.08, cols: 1, handleAt: 'top' }], ['Meuble haut de cuisine noir 80', 80, 31, 60, 'khigh', NOIR], ['Meuble haut de cuisine blanc 60', 60, 31, 60, 'khigh', BLANC], ['Meuble haut de cuisine blanc 30', 30, 28, 72, 'khigh', BLANC],
    ['Colonne de cuisine 3 portes 40', 40, 56, 213, 'doors', BLANC, { rows: 3, cols: 1 }], ['Buffet de cuisine vitré noir 107', 107, 43, 184, 'vitrine', NOIR],
  ]);

  gamme('bt_', 'bt_salon', [
    ["LOUNGITUDE canapé d'angle convertible 241", 241, 148, 71, 'sofaL', FONCE], ["Canapé d'angle convertible 4 places 244", 244, 138, 86, 'sofaL', '#5f7a66'], ['Canapé 3 places compact 170', 170, 62.5, 63, 'sofa', NOIR], ['Canapé 2 places compact 120', 120, 62.5, 63, 'sofa', NOIR, deux], ['Fauteuil compact 70', 70, 62.5, 63, 'sofa', NOIR, un],
    ['CRISTAL canapé convertible 193', 193, 96, 84, 'sofa', BEIGE], ['MAXIME canapé convertible 194', 194, 96, 83, 'sofa', '#cfc5b4'], ['CYRUS canapé convertible 225', 225, 82, 82, 'sofa', '#5f7356'], ['MASSA canapé convertible 195', 195, 86, 82, 'sofa', GRAPHITE], ['TARA canapé convertible à coffre 221', 221, 89, 92, 'sofa', BEIGE],
    ['MODFU buffet 160', 160, 40, 90, 'bas', CHENE_FONCE, { cols: 4 }], ['Buffet de cuisine 150', 150, 45, 74, 'bas', BLANC, coulissantes], ['PEGANE meuble TV 140', 140, 40, 50.5, 'tv', CHENE_FONCE], ['Meuble TV sesham massif 118', 118, 30, 40, 'tv', '#8a5a33'], ['Meuble TV chêne et blanc 120', 120, 40, 34, 'tv', CHENE],
    ['Meuble TV bois massif 115', 115, 30, 42, 'tv', PIN], ['DUO meuble TV suspendu 160', 160, 34.6, 30, 'tv', CHENE, { plinth: 0 }, suspendu],
    ['Table basse ronde verre 80', 80, 80, 43, 'round', '#cfe0e4', null, noir], ['Table basse ronde noire 80', 80, 80, 45, 'round', NOIR], ['MAGALIE table basse ronde 74', 74.4, 74.4, 45.5, 'round', CHENE], ['CHALET table basse ronde 90', 90, 90, 35, 'round', '#9a7450'], ['PEGANE table basse ronde naturel 80', 80, 80, 43, 'round', PIN, null, noir],
    ['PEGANE table basse ronde 70', 70, 70, 40, 'round', PIN], ['Table basse ronde osier 45', 45, 45, 44, 'round', '#b98d56'], ["Table d'appoint ronde métal gris 65", 65, 65, 40, 'round', GRIS], ["Table d'appoint ronde blanche 38", 38.5, 38.5, 35, 'round', BLANC],
    ['COLUMBUS table extensible 160', 160, 90, 75, 'table', CHENE, null, noir], ['COLUMBUS table extensible ouverte 200', 200, 90, 75, 'table', CHENE, null, noir], ['Table à manger 180 × 80', 180, 80, 75, 'table', CHENE], ['Table ronde frêne massif 80', 80, 80, 75, 'round', '#d8bd92'],
    ['Chaise rembourrée à accoudoirs', 62.5, 60, 85, 'sofa', BEIGE, un], ['Tabouret de bar assise noire et bois', 39.5, 42.5, 92.5, 'tabouret', NOIR, { assise: 0.715 }, { c2: CHENE }], ['Chaise de bar blanche', 48, 47.5, 95.5, 'tabouret', BLANC, { assise: 0.745 }],
    ['Tabouret de bar velours côtelé beige', 48, 56, 106, 'tabouret', '#d8ccb9', { assise: 0.77 }, { c2: CHENE }], ['Tabouret de bar velours taupe', 52, 49, 89, 'tabouret', TAUPE, null, { c2: CHENE }], ['Tabouret de bar tissu taupe', 41, 42, 79, 'tabouret', TAUPE],
  ]);
  gamme('bt_', 'bt_chambre', [
    ['PEGANE lit 140 × 190', 149, 200, 80, 'bed', BLANC], ['SKY lit coffre 160 × 200', 165.5, 210, 97, 'bed', BEIGE, { sous: 'coffre', tete: 'tissu' }], ['RICCIANO lit coffre à chevets 160 × 200', 265.5, 209, 119.7, 'litChevets', CHENE], ['RICCIANO lit coffre à chevets béton 160 × 200', 266.5, 209.9, 119.7, 'litChevets', '#a3a29d'],
    ['AMBRE lits superposés 90 × 190', 97, 201, 150, 'litHaut', BLANC, deux], ['Lits superposés métal gris 90 × 190', 97, 200, 161, 'litHaut', GRAPHITE, deux], ['NATURA lits superposés 90 × 190', 104.5, 194, 181.5, 'litHaut', BLANC, deux], ['Lits superposés pin massif 90 × 190', 95.5, 195.5, 124, 'litHaut', PIN, deux],
    ['CALEB lits superposés 90 et 140', 146, 197.2, 183, 'litHaut', GRAPHITE, { n: 2, large: true }], ['BLOOM lit mi-haut 90 × 190', 100, 200.5, 116, 'litHaut', PIN],
    ['EKKO armoire portes coulissantes 140', 140, 41.5, 200, 'doors', CHENE, coulissantes], ['HEVA armoire portes coulissantes 140', 140.1, 64, 203, 'doors', CHENE, coulissantes], ['NIKITO armoire portes coulissantes 217', 217, 62, 215, 'doors', BLANC, coulissantes], ['PEGANE armoire portes coulissantes 225', 225, 65, 210, 'doors', GRAPHITE, coulissantes],
    ['PEGANE commode 130', 130, 41, 83, 'drawers', BLANC, { rows: 3, cols: 2 }], ['NIKITO commode 3 tiroirs 120', 120, 46, 74, 'drawers', BLANC, { rows: 3, cols: 1 }],
  ]);
  gamme('bt_', 'bt_rang', [
    ['NILS bibliothèque 79 × 182', 79, 28.2, 182, 'books', BLANC], ['Bibliothèque 6 niveaux 120 × 172', 120, 30, 172.5, 'books', CHENE_FONCE], ['Bibliothèque 6 niveaux 60 × 178', 60, 24, 178.5, 'books', BEIGE],
    ['PISE bibliothèque vitrine 76', 76, 40, 178.5, 'vitrine', BLANC], ['Vitrine chêne 2 portes 82', 82.4, 33, 182.2, 'vitrine', CHENE], ['Vitrine chêne 4 portes 159', 158.8, 33, 182.2, 'vitrine', CHENE, deux], ['Vitrine style anglais pin miel 163', 163, 37, 170, 'vitrine', '#b98448', deux], ['Vitrine style anglais blanche 163', 163, 37, 170, 'vitrine', BLANC, deux],
    ["Bureau d'angle marron 120 × 120", 120, 120, 75, 'bureauAngle', CHENE_FONCE, { tablettes: true }], ["Bureau d'angle noir 150 × 150", 150, 150, 76, 'bureauAngle', NOIR], ["Bureau d'angle noir 155 × 130", 155, 130, 76, 'bureauAngle', NOIR], ["Bureau d'angle à étagère 138 × 138", 138, 138, 75, 'bureauAngle', NOIR, { tablettes: true }], ["Bureau d'angle blanc 130 × 130", 130, 130, 74, 'bureauAngle', BLANC, { tablettes: true }, { c2: DORE }],
    ['Bureau multi-rangement chêne et blanc 120', 120, 60, 74, 'bureau', CHENE, { tiroirs: 2 }, { c2: BLANC }],
    ['Vestiaire à banc noir 100', 100, 35, 180, 'vestiaire', NOIR], ['Vestiaire à banc blanc 100', 100, 35, 180, 'vestiaire', BLANC], ['Vestiaire à miroir et banc 100', 100, 38, 185, 'vestiaire', CHENE, { miroir: true, portes: true }, { c2: '#3a3b3e' }], ['Vestiaire blanc 6 abattants 120', 120, 24, 200, 'vestiaire', BLANC, { portes: true }],
    ['Vestiaire blanc 4 portes 140', 140, 32, 180, 'vestiaire', BLANC, { portes: true }], ['Vestiaire blanc à miroir 78', 78, 38.5, 180.5, 'vestiaire', BLANC, { miroir: true, portes: true }], ["Meuble d'entrée 2 portes blanc 60", 60.5, 35.2, 180.5, 'vestiaire', BLANC, { portes: true }], ["Meuble d'entrée étroit 60", 60, 23.7, 180, 'vestiaire', CHENE, { portes: true }], ['Vestiaire bois et métal 3 étagères 60', 60, 40, 175, 'vestiaire', CHENE_FONCE],
  ]);
})();
