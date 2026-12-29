/* Interface, menu « Exporter » : images, plan à l'échelle, liste des meubles et copie du plan */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor, V = S3D.View3D, I = S3D.Inventaire, P = S3D.Impression, F = S3D.Face, UI = S3D.UI, el = U.el;
  const { $, nomFichier, ligne, reste } = UI.base;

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
  // copie la liste dans le presse-papiers, en colonnes pour un tableur
  function copier(liste) {
    const rate = () => UI.toast('La copie a échoué. Essayez « Fichier pour tableur ».');
    if (!navigator.clipboard) return rate();
    navigator.clipboard.writeText(I.texte(liste, '\t')).then(() => UI.toast('Liste copiée. Collez-la dans un tableur ou un message.'), rate);
  }
  /** Fenêtre « Liste des meubles » : à imprimer, à copier ou à ouvrir dans un tableur. */
  UI.listeDialog = function () {
    const liste = I.lister(), n = I.nombre(liste);
    if (!n) return UI.toast('Il n’y a pas encore de meuble dans ce plan');
    UI.modal('Liste des meubles', M.state.name + ' : ' + n + (n > 1 ? ' meubles' : ' meuble') + '. Dimensions en cm.', tableau(liste), [
      { label: 'Imprimer', action: reste(() => window.print()) },
      { label: 'Fichier pour tableur', action: reste(() => U.download(nomFichier() + '_meubles.csv', '\ufeff' + I.texte(liste, ';'), 'text/csv')) },
      { label: 'Copier', action: reste(() => copier(liste)) },
      { label: 'Fermer', primary: true },
    ]);
  };

  // ------------------------------------------------------------------ plan à l'échelle
  /** Fenêtre « Plan à l'échelle » : niveau, format et échelle du PDF. */
  UI.pdfDialog = function () {
    const tous = E.aImprimer(), affiche = tous.filter((n) => n.i === M.state.cur);
    if (!tous.length) return UI.toast('Le plan est vide');
    const liste = (options) => el('select', null, options.map(([v, t]) => el('option', { value: v }, t)));
    const niveau = liste([...(affiche.length ? [['affiche', M.level.name]] : []), ...(tous.length > 1 || !affiche.length ? [['tous', 'Tous les niveaux, une page chacun']] : [])]);
    const format = liste(Object.keys(P.FORMATS).map((f) => [f, f])), echelle = liste([]), note = el('p', { class: 'hint-text' });
    const choisis = () => (niveau.value === 'tous' ? tous : affiche);
    // seules les échelles où le plan tient sur la feuille sont proposées
    const maj = () => {
      const e = P.echelles(format.value, choisis());
      echelle.replaceChildren(...e.map((x) => el('option', { value: x }, '1/' + x + ' (1 m = ' + U.fmt(100 / x, Number.isInteger(100 / x) ? 0 : 1) + ' cm)')));
      note.textContent = e.length ? 'À l’impression, choisissez « Taille réelle » ou 100 %. La règle en bas de page permet de vérifier.' : 'Le plan est trop grand pour ce format, même à 1/200.';
    };
    // n'imprimer que ce qui sert : un électricien ou un plombier se passe des meubles
    const montrer = {}, a = (f) => M.state.levels.some(f), type = (f) => S3D.Catalog.get(f.type) || {};
    const cases = [['meubles', 'Meubles', a((lv) => lv.furniture.some((f) => !type(f).reseau && !type(f).tuyau && !type(f).arch))], ['elec', 'Électricité', a((lv) => lv.furniture.some((f) => type(f).reseau === 'elec'))], ['eau', 'Plomberie', a((lv) => lv.furniture.some((f) => type(f).reseau === 'eau' || type(f).tuyau))], ['notes', 'Notes', a((lv) => lv.notes.length)]]
      .filter(([, , existe]) => existe).map(([k, texte]) => {
        montrer[k] = true;
        return UI.caseACocher(texte, true, (oui) => {
          montrer[k] = oui;
        });
      });
    // murs vus de face : aucun, ceux d'une pièce, ou tous
    const faces = liste([]);
    let pieces = [];
    const majFaces = () => {
      pieces = choisis().flatMap(({ i }) => F.pieces(i));
      faces.replaceChildren(...[['', 'Aucun'], ...pieces.map((p, k) => [k, p.nom]), ...(pieces.length > 1 ? [['toutes', 'Toutes les pièces']] : [])].map(([v, t]) => el('option', { value: v }, t)));
    };
    format.onchange = maj;
    niveau.onchange = () => {
      maj();
      majFaces();
    };
    niveau.onchange();
    UI.modal('Plan à l’échelle', 'Un PDF avec les cotes, à imprimer.', el('div', null, ligne('Niveau', niveau), ligne('Format', format), ligne('Échelle', echelle), cases.length ? ligne('Montrer', cases) : null, pieces.length ? ligne('Murs de face', faces) : null, note), [
      { label: 'Annuler' },
      { label: 'Créer le PDF', primary: true, action: () => {
        if (!echelle.value) return false;
        const murs = faces.value === '' ? [] : (faces.value === 'toutes' ? pieces : [pieces[+faces.value]]).flatMap((p) => p.faces);
        U.download(nomFichier() + '_1-' + echelle.value + '.pdf', E.toPDF(choisis().map((n) => n.i), format.value, +echelle.value, montrer, murs), 'application/pdf');
      } },
    ]);
  };

  // ------------------------------------------------------------------ menu : une fonction par bouton (data-export)
  const EXPORTS = {
    '2d': () => U.download(nomFichier() + '_plan.png', E.toPNG()),
    pdf: UI.pdfDialog,
    '3d': () => {
      if (!V.ok) return;
      if (UI.view === '2d') return UI.toast('Affichez la vue 3D pour l’exporter');
      U.download(nomFichier() + '_3d.png', V.capture());
    },
    liste: UI.listeDialog,
    fichier: () => UI.saveFile(),
  };
  /** À appeler au démarrage : le menu « Exporter ». */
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
