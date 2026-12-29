/* Démarrage, appartement d'exemple, clavier */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor, V = S3D.View3D, UI = S3D.UI;
  const $ = (id) => document.getElementById(id);

  // ------------------------------------------------------------------ appartement d'exemple : un deux-pièces de 50 m², cotes en mètres
  const EXT = { t: 0.25 }, INT = { t: 0.1 };
  const MURS = [ // x1, y1, x2, y2, réglages
    [0, 0, 8, 0, EXT], [8, 0, 8, 6.4, EXT], [8, 6.4, 0, 6.4, EXT], [0, 6.4, 0, 0, EXT],
    [4.8, 0, 4.8, 6.4, INT], [4.8, 3.6, 8, 3.6, INT], [6.3, 3.6, 6.3, 6.4, INT],
  ];
  const OUVERTURES = [ // x, y, sorte, réglages
    [5.55, 6.4, 'door', { w: 0.9, swing: 1 }], // porte d'entrée
    [4.8, 4.5, 'door', { swing: 1 }], // entrée → séjour
    [5.5, 3.6, 'door', { swing: -1, hinge: 'b' }], // entrée → chambre
    [6.3, 4.75, 'door', { w: 0.73, swing: 1 }], // entrée → salle de bain
    [0, 2.2, 'window', { w: 1.4 }], [2.2, 6.4, 'bay', { w: 2.0 }], [4.0, 0, 'window', { w: 1.0 }], [6.4, 0, 'window', { w: 1.2 }],
    [7.3, 6.4, 'window', { w: 0.6, h: 0.6, sill: 1.4 }],
  ];
  const MEUBLES = [ // modèle, x, y, angle, réglages
    // cuisine
    ['fridge', 0.43, 0.45], ['kbase', 1.03, 0.435], ['ksink', 1.73, 0.435], ['khob', 2.43, 0.435], ['kbase', 3.03, 0.435], ['khigh', 1.43, 0.3, 0, { w: 1.4 }],
    // repas
    ['table4', 2.5, 2.35, 0, { w: 1.4, d: 0.8 }], ['chair', 2.15, 1.75], ['chair', 2.85, 1.75], ['chair', 2.15, 2.95, 180], ['chair', 2.85, 2.95, 180], ['pendant', 2.5, 2.35],
    // salon
    ['rug', 1.9, 4.9], ['sofa3', 3.05, 4.9, 90, { color: '#5d7a8c' }], ['coffee', 1.9, 4.9, 90], ['tvstand', 0.335, 4.9, 270], ['tv', 0.335, 4.9, 270],
    ['floorlamp', 3.25, 3.55], ['plant', 4.3, 5.85], ['bookshelf', 4.6, 1.5, 90],
    // chambre
    ['rugRound', 5.7, 1.6, 0, { w: 1.4, d: 1.4 }], ['bed160', 6.825, 1.55, 90], ['nightstand', 7.675, 0.43, 90], ['nightstand', 7.675, 2.67, 90],
    ['wardrobe', 7.2, 3.275, 180, { w: 1.2, d: 0.55 }], ['painting', 7.86, 1.55, 90, { elev: 1.5 }],
    // salle de bain
    ['washer', 6.65, 3.95], ['shower', 7.425, 4.1, 90], ['vanity', 7.635, 5.25, 90], ['mirror', 7.86, 5.25, 90, { elev: 1.05 }], ['toilet', 6.75, 5.935, 180],
    // entrée
    ['console', 6.09, 5.7, 90, { w: 0.9 }],
  ];
  const PIECES = [ // un point dans la pièce, son nom, son sol
    { x: 2.4, y: 3.2, name: 'Séjour', floor: 'parquet', floorColor: '#c49a6c', floorRot: false },
    { x: 6.3, y: 1.8, name: 'Chambre', floor: 'parquet', floorColor: '#d6b48c', floorRot: true },
    { x: 7.1, y: 5.0, name: 'Salle de bain', floor: 'mosaique', floorColor: '#dfe5e4', floorRot: false },
    { x: 5.5, y: 5.0, name: 'Entrée', floor: 'carrelage', floorColor: '#d8d5ce', floorRot: false },
  ];
  // peint le mur le plus proche de wallPt, sur sa face qui donne dans la pièce de roomPt
  function peindreFace(roomPt, wallPt, color) {
    const r = M.roomAt(roomPt), w = M.nearestWall(wallPt, 0.3);
    const e = r && w && r.edges.find((x) => x.wall === w.id);
    if (e) w['color' + e.side] = color;
  }
  /** Remplace le plan ouvert par l'appartement d'exemple du premier lancement. « Mes meubles » du plan sont gardés. */
  S3D.sample = function () {
    const st = M.blank();
    st.custom = JSON.parse(JSON.stringify(M.state.custom || []));
    st.name = 'Appartement exemple';
    M.state = st;
    M.sel = null;
    for (const [x1, y1, x2, y2, o] of MURS) M.addWall({ x: x1, y: y1 }, { x: x2, y: y2 }, o);
    M.commit();
    for (const [x, y, kind, o] of OUVERTURES) M.addOpeningAt({ x, y }, kind, o);
    for (const [type, x, y, rot, o] of MEUBLES) M.addFurniture(type, x, y, Object.assign({ rot: rot || 0 }, o));
    M.level.rooms.push(...PIECES.map((p) => Object.assign({}, p)));
    peindreFace({ x: 6.3, y: 1.8 }, { x: 8, y: 1.8 }, '#5c7a5f'); // mur de tête de lit
    const bath = M.roomAt({ x: 7.1, y: 5.0 });
    if (bath) M.paintRoom(bath, '#c9d9e6');
    M.load(M.state);
  };

  // ------------------------------------------------------------------ clavier
  // Ctrl (ou Cmd) + touche : ce que fait le raccourci
  const AVEC_CTRL = new Map([
    ['z', (e) => (e.shiftKey ? M.redo() : M.undo())],
    ['y', () => M.redo()],
    ['s', () => UI.save()],
    ['o', () => UI.plansDialog()],
    ['p', () => UI.pdfDialog()],
    ['d', () => M.duplicateSel()],
  ]);
  const aide = () => UI.helpDialog();
  // Ctrl + A, C, X, V ou G agit sur les meubles du plan. Un texte sélectionné dans la page se copie normalement
  function raccourciMeubles(e, k) {
    if (k === 'c' && String(window.getSelection())) return;
    if (E.handleCtrl(k, e.shiftKey)) e.preventDefault();
  }
  // une fenêtre ouverte ne laisse passer qu'Échap ; un champ où l'on écrit garde ses touches ; le reste va aux raccourcis, à la visite, puis au plan
  function toucheEnfoncee(e) {
    if (UI.modalOpen()) {
      if (e.key === 'Escape') UI.closeModal();
      return;
    }
    if (U.isTyping(e)) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), raccourci = k === '?' ? aide : mod && AVEC_CTRL.get(k);
    if (raccourci) {
      e.preventDefault();
      raccourci(e);
      return;
    }
    if (mod && 'acxvg'.includes(k)) return raccourciMeubles(e, k);
    if (V.ok && V.handleKey(e, true)) return;
    if (E.handleKey(e)) e.preventDefault();
  }

  // ------------------------------------------------------------------ démarrage
  function boot() {
    E.init($('pane2d'));
    try {
      V.init($('pane3d'));
      V.ok = true;
    } catch (err) {
      console.error(err);
      V.ok = false;
      $('pane3d').append(U.el('p', { style: { padding: '60px 24px', color: '#6b7380' } }, 'Ce navigateur ne peut pas afficher la 3D (WebGL). Le plan 2D fonctionne.'));
    }
    UI.init();
    const repris = M.restore();
    if (!repris) S3D.sample();
    S3D.Lib.adopt();
    M.emit('change', { transient: true });
    // « Mes plans » arrivent juste après ; sans eux, le plan ouvert reste gardé comme avant
    S3D.Plans.apercu = E.apercu;
    S3D.ouvrirMagasin().then((m) => S3D.Plans.demarrer(m, repris)).catch((e) => console.warn(e)).finally(() => {
      UI.plansPrets = true;
      M.emit('enregistre');
      UI.demarrerCopies();
      UI.demarrerMaj();
      if (!repris && S3D.Plans.liste().length < 2) UI.accueillir();
    });
    window.addEventListener('keydown', toucheEnfoncee);
    window.addEventListener('keyup', (e) => {
      if (V.ok) V.handleKey(e, false);
      E.handleKeyUp(e);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
