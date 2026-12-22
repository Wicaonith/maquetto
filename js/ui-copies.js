/* Interface de l'application de bureau : réglage de la copie automatique, dans « Mes plans ». Un site n'en a pas. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, Sv = S3D.Sauvegarde, UI = S3D.UI, el = U.el;
  const { lire, garder } = UI.base, app = window.S3D_APP, REGLAGE = 'simu3d.copies';

  const copiesActives = () => lire(REGLAGE) !== 'non';
  /** Ligne de « Mes plans » : la copie automatique et son dossier. */
  UI.ligneCopies = function () {
    if (!app) return null;
    const etat = el('span'), dire = () => {
      const e = Sv.etat;
      etat.textContent = !copiesActives() || !e ? '' : e.ok ? 'Dernière copie le ' + new Date(e.date).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.' : 'La dernière copie a échoué.';
      etat.className = e && !e.ok ? 'bad' : '';
    };
    dire();
    const faire = async (oui) => {
      garder(REGLAGE, oui ? '' : 'non');
      await Sv.copier();
      dire();
    };
    return el('p', { class: 'pied' }, UI.caseACocher('Copier mes plans chaque jour dans Documents, dossier Maquetto', copiesActives(), faire), ' ', etat, ' ',
      el('button', { type: 'button', class: 'mini', onclick: () => app.ouvrirDossier() }, 'Ouvrir le dossier'));
  };
  /** Première copie, puis les suivantes ; à appeler quand les plans sont ouverts. */
  UI.demarrerCopies = () => app && Sv.demarrer(app.ecrireCopie, copiesActives);
})();
