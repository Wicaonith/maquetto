/* Démarrage, appartement d'exemple, clavier */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor, V = S3D.View3D, UI = S3D.UI;
  const $ = (id) => document.getElementById(id);

  // plan d'exemple au premier lancement : un deux-pièces de 50 m²
  S3D.sample = function () {
    const st = M.blank();
    st.custom = JSON.parse(JSON.stringify(M.state.custom || []));
    st.name = 'Appartement exemple';
    M.state = st;
    M.sel = null;
    const EXT = { t: 0.25 }, INT = { t: 0.1 };
    const W = (x1, y1, x2, y2, o) => M.addWall({ x: x1, y: y1 }, { x: x2, y: y2 }, o);
    W(0, 0, 8, 0, EXT);
    W(8, 0, 8, 6.4, EXT);
    W(8, 6.4, 0, 6.4, EXT);
    W(0, 6.4, 0, 0, EXT);
    W(4.8, 0, 4.8, 6.4, INT);
    W(4.8, 3.6, 8, 3.6, INT);
    W(6.3, 3.6, 6.3, 6.4, INT);
    M.commit();

    const O = (x, y, kind, o) => M.addOpeningAt({ x, y }, kind, o);
    O(5.55, 6.4, 'door', { w: 0.9, swing: 1 }); // porte d'entrée
    O(4.8, 4.5, 'door', { swing: 1 }); // entrée → séjour
    O(5.5, 3.6, 'door', { swing: -1, hinge: 'b' }); // entrée → chambre
    O(6.3, 4.75, 'door', { w: 0.73, swing: 1 }); // entrée → salle de bain
    O(0, 2.2, 'window', { w: 1.4 });
    O(2.2, 6.4, 'bay', { w: 2.0 });
    O(4.0, 0, 'window', { w: 1.0 });
    O(6.4, 0, 'window', { w: 1.2 });
    O(7.3, 6.4, 'window', { w: 0.6, h: 0.6, sill: 1.4 });

    const F = (type, x, y, rot, o) => M.addFurniture(type, x, y, Object.assign({ rot: rot || 0 }, o));
    // cuisine
    F('fridge', 0.43, 0.45);
    F('kbase', 1.03, 0.435);
    F('ksink', 1.73, 0.435);
    F('khob', 2.43, 0.435);
    F('kbase', 3.03, 0.435);
    F('khigh', 1.43, 0.3, 0, { w: 1.4 });
    // repas
    F('table4', 2.5, 2.35, 0, { w: 1.4, d: 0.8 });
    F('chair', 2.15, 1.75);
    F('chair', 2.85, 1.75);
    F('chair', 2.15, 2.95, 180);
    F('chair', 2.85, 2.95, 180);
    F('pendant', 2.5, 2.35);
    // salon
    F('rug', 1.9, 4.9);
    F('sofa3', 3.05, 4.9, 90, { color: '#5d7a8c' });
    F('coffee', 1.9, 4.9, 90);
    F('tvstand', 0.335, 4.9, 270);
    F('tv', 0.335, 4.9, 270);
    F('floorlamp', 3.25, 3.55);
    F('plant', 4.3, 5.85);
    F('bookshelf', 4.6, 1.5, 90);
    // chambre
    F('rugRound', 5.7, 1.6, 0, { w: 1.4, d: 1.4 });
    F('bed160', 6.825, 1.55, 90);
    F('nightstand', 7.675, 0.43, 90);
    F('nightstand', 7.675, 2.67, 90);
    F('wardrobe', 7.2, 3.275, 180, { w: 1.2, d: 0.55 });
    F('painting', 7.86, 1.55, 90, { elev: 1.5 });
    // salle de bain
    F('washer', 6.65, 3.95);
    F('shower', 7.425, 4.1, 90);
    F('vanity', 7.635, 5.25, 90);
    F('mirror', 7.86, 5.25, 90, { elev: 1.05 });
    F('toilet', 6.75, 5.935, 180);
    // entrée
    F('console', 6.09, 5.7, 90, { w: 0.9 });

    M.level.rooms.push(
      { x: 2.4, y: 3.2, name: 'Séjour', floor: 'parquet', floorColor: '#c49a6c', floorRot: false },
      { x: 6.3, y: 1.8, name: 'Chambre', floor: 'parquet', floorColor: '#d6b48c', floorRot: true },
      { x: 7.1, y: 5.0, name: 'Salle de bain', floor: 'mosaique', floorColor: '#dfe5e4', floorRot: false },
      { x: 5.5, y: 5.0, name: 'Entrée', floor: 'carrelage', floorColor: '#d8d5ce', floorRot: false }
    );
    const paint = (roomPt, wallPt, color) => {
      const r = M.roomAt(roomPt), w = M.nearestWall(wallPt, 0.3);
      const e = r && w && r.edges.find((x) => x.wall === w.id);
      if (e) w['color' + e.side] = color;
    };
    paint({ x: 6.3, y: 1.8 }, { x: 8, y: 1.8 }, '#5c7a5f'); // mur de tête de lit
    const bath = M.roomAt({ x: 7.1, y: 5.0 });
    if (bath) M.paintRoom(bath, '#c9d9e6');
    M.load(M.state);
  };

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

    window.addEventListener('keydown', (e) => {
      if (UI.modalOpen()) {
        if (e.key === 'Escape') UI.closeModal();
        return;
      }
      if (U.isTyping(e)) return;
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (k === '?') {
        e.preventDefault();
        UI.helpDialog();
        return;
      }
      if (mod && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) M.redo();
        else M.undo();
        return;
      }
      if (mod && k === 'y') {
        e.preventDefault();
        M.redo();
        return;
      }
      if (mod && k === 's') {
        e.preventDefault();
        UI.save();
        return;
      }
      if (mod && k === 'o') {
        e.preventDefault();
        UI.plansDialog();
        return;
      }
      if (mod && k === 'p') {
        e.preventDefault();
        UI.pdfDialog();
        return;
      }
      if (mod && 'acxvg'.includes(k)) {
        // un texte sélectionné dans la page se copie normalement
        if (k === 'c' && String(window.getSelection())) return;
        if (E.handleCtrl(k, e.shiftKey)) e.preventDefault();
        return;
      }
      if (mod && k === 'd') {
        e.preventDefault();
        M.duplicateSel();
        return;
      }
      if (V.ok && V.handleKey(e, true)) return;
      if (E.handleKey(e)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      if (V.ok) V.handleKey(e, false);
      E.handleKeyUp(e);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
