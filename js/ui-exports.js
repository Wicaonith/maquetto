/* Interface, menu « Exporter » : images et liste des meubles */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor, V = S3D.View3D, I = S3D.Inventaire, UI = S3D.UI, el = U.el;
  const { $, nomFichier } = UI.base;

  // ------------------------------------------------------------------ liste des meubles
  function tableau(liste) {
    const t = el('table', { class: 'inventaire' });
    t.append(el('thead', null, el('tr', null, ['Meuble', 'Largeur', 'Profondeur', 'Hauteur', 'Quantité'].map((x) => el('th', null, x)))));
    for (const nv of liste) for (const p of nv.pieces) {
      const corps = el('tbody', null, el('tr', { class: 'piece' }, el('th', { colspan: 5 }, (M.state.levels.length > 1 ? nv.niveau + ' · ' : '') + p.nom)));
      for (const l of p.lignes) corps.append(el('tr', null, [l.nom, U.cm(l.w), U.cm(l.d), U.cm(l.h), l.n].map((v) => el('td', null, String(v).replace(/^(\d+)\.(\d)$/, '$1,$2')))));
      t.append(corps);
    }
    return t;
  }
  function copier(liste) {
    const rate = () => UI.toast('La copie a échoué. Essayez « Fichier pour tableur ».');
    if (!navigator.clipboard) return rate();
    navigator.clipboard.writeText(I.texte(liste, '\t')).then(() => UI.toast('Liste copiée. Collez-la dans un tableur ou un message.'), rate);
  }
  UI.listeDialog = function () {
    const liste = I.lister(), n = I.nombre(liste);
    if (!n) return UI.toast('Il n’y a pas encore de meuble dans ce plan');
    const reste = (f) => () => {
      f();
      return false; // la fenêtre reste ouverte
    };
    UI.modal('Liste des meubles', M.state.name + ' : ' + n + (n > 1 ? ' meubles' : ' meuble') + '. Dimensions en cm.', tableau(liste), [
      { label: 'Imprimer', action: reste(() => window.print()) },
      { label: 'Fichier pour tableur', action: reste(() => U.download(nomFichier() + '_meubles.csv', '\ufeff' + I.texte(liste, ';'), 'text/csv')) },
      { label: 'Copier', action: reste(() => copier(liste)) },
      { label: 'Fermer', primary: true },
    ]);
  };

  // ------------------------------------------------------------------ menu : une fonction par bouton (data-export)
  const EXPORTS = {
    '2d': () => U.download(nomFichier() + '_plan.png', E.toPNG()),
    '3d': () => {
      if (!V.ok) return;
      if (UI.view === '2d') return UI.toast('Affichez la vue 3D pour l’exporter');
      U.download(nomFichier() + '_3d.png', V.capture());
    },
    liste: UI.listeDialog,
  };
  UI.brancherExports = function () {
    $('btnExport').onclick = (e) => {
      e.stopPropagation();
      $('menuExport').hidden = !$('menuExport').hidden;
    };
    document.addEventListener('click', () => {
      $('menuExport').hidden = true;
    });
    for (const b of $('menuExport').children) b.onclick = () => EXPORTS[b.dataset.export]();
  };
})();
