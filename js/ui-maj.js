/* Interface de l'application de bureau : bandeau de mise à jour, et son réglage au pied de l'aide. Un site est toujours à jour. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, UI = S3D.UI, el = U.el;
  const { $, garder, lireObjet } = UI.base, app = window.S3D_APP;
  const MAJ = 'simu3d.maj', JOURS = 7; // « Plus tard » : une semaine, pour cette version

  // ------------------------------------------------------------------ mise à jour
  const reglage = () => Object.assign({ actif: true, version: '', jusqua: 0 }, lireObjet(MAJ));
  const regler = (plus) => garder(MAJ, JSON.stringify(Object.assign(reglage(), plus)));
  /** Demande s'il y a une version plus récente, et la propose. */
  UI.verifierMaj = async function (chercher) {
    const r = reglage();
    if (!r.actif) return;
    const v = await chercher();
    if (!v || (v.version === r.version && Date.now() < r.jusqua)) return;
    const b = $('maj'), fermer = () => {
      b.hidden = true;
    };
    const bouton = (texte, fn, cls) => el('button', { type: 'button', class: cls || '', onclick: fn }, texte);
    const lien = (url) => window.open(url, '_blank', 'noopener');
    b.replaceChildren(el('p', null, el('b', null, 'Maquetto ' + v.version + ' est sorti.'), ' Vos plans et vos meubles seront gardés.'), el('div', { class: 'actions' },
      bouton('Plus tard', () => {
        regler({ version: v.version, jusqua: Date.now() + JOURS * 864e5 });
        fermer();
      }),
      bouton('Nouveautés', () => lien(v.notes)),
      bouton('Télécharger', () => {
        lien(v.fichier);
        b.replaceChildren(el('p', null, el('b', null, 'Téléchargement dans votre navigateur.'), ' Quand il est fini, fermez Maquetto et mettez le nouveau fichier à la place de l’ancien.'), el('div', { class: 'actions' }, bouton('Compris', fermer, 'primary')));
      }, 'primary')));
    b.hidden = false;
  };
  /** Pied de l'aide : version, et réglage du bandeau. */
  UI.piedAide = () => (app ? el('p', { class: 'pied' }, 'Maquetto ' + app.version + ' ', UI.caseACocher('Prévenir quand une nouvelle version sort', reglage().actif, (actif) => regler({ actif }))) : null);

  /** À appeler au démarrage. */
  UI.demarrerMaj = () => app && UI.verifierMaj(app.verifierMaj);
})();
