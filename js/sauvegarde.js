/* Tout Maquetto dans un fichier : les plans, « Mes meubles » et « Mes groupes ». L'application de bureau en écrit une copie par jour
   dans Documents (lib/copies.js) ; le même fichier sert à changer d'ordinateur. */
(function () {
  'use strict';
  const S3D = window.S3D, M = S3D.Model, Plans = S3D.Plans, Lib = S3D.Lib, G = S3D.Groupes;
  const Sv = (S3D.Sauvegarde = {}), PAUSE = 10 * 60 * 1000;

  Sv.texte = () => Plans.toutExporter({ meubles: Lib.list(), groupes: G.list() });
  /** Reprend un fichier : ajoute ce qui manque, sans rien remplacer. @returns {Promise<Object>} le compte de Plans.importer, avec meubles et groupes */
  Sv.reprendre = async function (texte) {
    const o = JSON.parse(texte), meubles = Array.isArray(o.meubles) ? Lib.importJSON(JSON.stringify({ app: 'simu3d-meubles', items: o.meubles })).added : 0;
    return Object.assign({ meubles, groupes: G.importer(o.groupes) }, await Plans.importer(texte));
  };

  // ------------------------------------------------------------------ copie automatique (application de bureau)
  let ecrireCopie = null, enCours = false, derniere = 0, dernierTexte = '', minuterie = 0;
  Sv.etat = null; // { ok, dossier, date } de la dernière copie
  /** @param {function(string): Promise<Object>} ecrire écrit la copie et rend son état @param {function(): boolean} actif réglage de l'utilisateur */
  Sv.demarrer = function (ecrire, actif) {
    ecrireCopie = ecrire;
    Sv.actif = actif;
    M.on('enregistre', () => {
      if (enCours || minuterie) return;
      minuterie = setTimeout(() => {
        minuterie = 0;
        Sv.copier();
      }, Math.max(0, derniere + PAUSE - Date.now()));
    });
    return Sv.copier();
  };
  /** Écrit la copie de sauvegarde, si le plan a changé depuis la dernière ou si la dernière écriture a échoué. */
  Sv.copier = async function () {
    if (!ecrireCopie || enCours || !Sv.actif() || !Plans.disponible()) return;
    enCours = true;
    derniere = Date.now();
    try {
      const texte = await Sv.texte();
      if (texte !== dernierTexte || !Sv.etat.ok) {
        Sv.etat = await ecrireCopie(texte);
        dernierTexte = texte;
      }
    } catch (e) {
      Sv.etat = { ok: false };
    }
    enCours = false;
  };
})();
