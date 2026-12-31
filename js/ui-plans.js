/* Interface, « Mes plans » : la liste, l'état de l'enregistrement, et ce qui commence ou ouvre un plan */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, Plans = S3D.Plans, UI = S3D.UI, el = U.el;
  const { $, nomFichier } = UI.base;

  const rate = (quoi) => (e) => {
    console.warn(e);
    UI.toast(quoi);
  };
  const quand = (t) => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const telecharger = (nom, texte) => U.download(nom, texte, 'application/json');

  // ------------------------------------------------------------------ enregistrement
  /** Copie du plan ouvert dans un fichier. */
  UI.saveFile = function () {
    telecharger(nomFichier() + '.maquetto.json', M.exportJSON());
    UI.toast('Copie du plan dans vos téléchargements');
  };
  /** Enregistre tout de suite le plan ouvert dans « Mes plans », et dit si cela a marché. */
  UI.save = async function () {
    await Plans.sauver(true);
    UI.toast(Plans.enregistre() ? 'Plan enregistré dans Maquetto' : 'Le plan n’a pas pu être enregistré. Cliquez « Non enregistré » pour en garder une copie.');
  };
  let prevenu = false; // une seule fenêtre par panne
  // met à jour le témoin « Enregistré » ; prévient une fois quand l'enregistrement ne marche plus
  function etatEnregistrement() {
    if (!UI.plansPrets) return; // la recherche des plans n'est pas finie : rien à dire encore
    const ok = Plans.enregistre(), s = $('garde');
    s.textContent = ok ? 'Enregistré' : 'Non enregistré';
    s.classList.toggle('bad', !ok);
    s.title = ok ? 'Votre plan est gardé dans Maquetto, sur cet ordinateur' : 'Cliquez pour en garder une copie dans un fichier';
    if (ok) prevenu = false;
    else if (!prevenu && !UI.modalOpen()) {
      prevenu = true;
      UI.modal(M.garde ? 'L’image à décalquer n’est pas enregistrée' : 'Votre plan n’est pas enregistré',
        'Le stockage de cet ordinateur est plein ou bloqué. ' + (M.garde ? 'Le plan est gardé, mais pas son image' : 'Vos changements seront perdus à la fermeture') + '. Gardez-en une copie dans un fichier.', null,
        [{ label: 'Plus tard' }, { label: 'Enregistrer un fichier', primary: true, action: UI.saveFile }]);
    }
  }

  // ------------------------------------------------------------------ commencer ou ouvrir un plan
  // fn charge le nouveau plan. Sans magasin, il remplacerait celui qui est ouvert : on demande d'abord
  UI.nouveauPlan = function (fn) {
    if (Plans.disponible()) return Plans.nouveau(fn);
    return new Promise((ok, ko) => {
      const non = () => ko(new Error('annulé'));
      UI.modal('Remplacer le plan ouvert ?', 'Cet ordinateur ne permet pas de garder plusieurs plans. Celui qui est ouvert sera remplacé.', null, [
        { label: 'Annuler', action: non },
        { label: 'Enregistrer un fichier, puis remplacer', action: () => {
          UI.saveFile();
          Plans.nouveau(fn).then(ok, ko);
        } },
        { label: 'Remplacer', danger: true, action: () => void Plans.nouveau(fn).then(ok, ko) },
      ]);
    });
  };
  const vide = () => M.load(Object.assign(M.blank(), { custom: JSON.parse(JSON.stringify(M.state.custom || [])) }));
  /** Fenêtre « Nouveau plan » : vide, copie du plan ouvert, ou d'après une image. */
  UI.nouveauDialog = function () {
    const choix = (titre, texte, action) => el('button', { type: 'button', onclick: () => {
      UI.closeModal();
      action();
    } }, el('b', null, titre), el('span', null, texte));
    UI.modal('Nouveau plan', 'Le plan ouvert reste dans « Mes plans ».', el('div', { class: 'choice' },
      choix('Plan vide', 'Avec vos meubles sur mesure.', () => UI.nouveauPlan(vide).catch(() => {})),
      Plans.disponible() ? choix('Copie de « ' + M.state.name + ' »', 'Pour essayer un autre aménagement sans toucher à celui-ci.', () => Plans.dupliquer(M.planId).then(Plans.ouvrir).catch(rate('La copie a échoué'))) : null,
      choix('D’après une image…', 'Claude relève les murs et les ouvertures. Il faut une clé API.', () => UI.planDialog())), [{ label: 'Annuler' }]);
  };
  /** Ouvre le contenu d'un fichier : un plan, plusieurs, ou des meubles. */
  UI.ouvrirTexte = async function (texte) {
    try {
      const o = JSON.parse(texte);
      if (o.app === 'simu3d-meubles') return UI.importFurnitureText(texte);
      if (!Plans.disponible()) await UI.nouveauPlan(() => M.importJSON(texte));
      else {
        const r = await S3D.Sauvegarde.reprendre(texte);
        if (o.plans) {
          UI.renderCatalog();
          const n = (x, un, des) => (x ? [x + ' ' + (x > 1 ? des : un)] : []);
          const l = [...n(r.ajoutes, 'plan ajouté', 'plans ajoutés'), ...n(r.meubles, 'meuble ajouté', 'meubles ajoutés'), ...n(r.groupes, 'groupe ajouté', 'groupes ajoutés'), ...n(r.refuses, 'plan illisible', 'plans illisibles')];
          return UI.toast(l.length ? l.join(', ') : 'Vous aviez déjà tout ce que contient ce fichier');
        }
      }
    } catch (e) {
      if (e.message === 'annulé') return;
      return UI.modal('Fichier illisible', 'Ce fichier n’est pas un projet Maquetto valide.', null);
    }
    const n = S3D.Lib.missing().length;
    UI.toast('Plan « ' + M.state.name + ' » ouvert' + (n ? '. ' + n + (n > 1 ? ' meubles ne sont pas dans « Mes meubles ». Cliquez « ＋ » sur leur vignette pour les garder.' : ' meuble n’est pas dans « Mes meubles ». Cliquez « ＋ » sur sa vignette pour le garder.') : ''));
  };

  // ------------------------------------------------------------------ la liste
  // carte d'un plan : son image, son nom à changer sur place, ses boutons ; refaire redessine la liste
  function carte(f, refaire) {
    const ouvert = f.id === M.planId;
    const nom = el('input', { type: 'text', value: f.nom, 'aria-label': 'Nom du plan', spellcheck: 'false', maxlength: 80 });
    nom.addEventListener('change', () => {
      const v = nom.value.trim();
      if (v) Plans.renommer(f.id, v).catch(rate('Le plan n’a pas pu être renommé'));
      else nom.value = f.nom;
    });
    nom.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') nom.blur();
    });
    const bouton = (texte, action, cls) => el('button', { type: 'button', class: 'mini ' + (cls || ''), onclick: action }, texte);
    const ouvrir = () => {
      UI.closeModal();
      Plans.ouvrir(f.id).catch(rate('Ce plan n’a pas pu être ouvert'));
    };
    return el('div', { class: 'plan' + (ouvert ? ' on' : '') },
      el('button', { type: 'button', class: 'plan-image', onclick: ouvrir, title: ouvert ? 'Plan ouvert' : 'Ouvrir ce plan', 'aria-label': (ouvert ? 'Plan ouvert : ' : 'Ouvrir ') + f.nom },
        f.apercu ? el('img', { src: f.apercu, alt: '' }) : null, ouvert ? el('span', { class: 'badge' }, 'Ouvert') : null),
      nom,
      el('p', null, U.fmtArea(f.surface) + ' · ' + f.meubles + (f.meubles > 1 ? ' meubles' : ' meuble')),
      el('p', null, 'Modifié le ' + quand(f.modif)),
      el('div', { class: 'plan-actions' },
        ouvert ? null : bouton('Comparer', () => {
          UI.closeModal();
          UI.comparer(f.id).catch(rate('Ces plans n’ont pas pu être comparés'));
        }),
        bouton('Dupliquer', () => Plans.dupliquer(f.id).then(refaire, rate('La copie a échoué'))),
        bouton('Fichier', () => Plans.fichier(f.id).then((t) => telecharger(nomFichier(f.nom) + '.maquetto.json', t), rate('Le fichier n’a pas pu être créé'))),
        bouton('Supprimer', () => supprimer(f), 'danger')));
  }
  // demande confirmation ; « Annuler » revient à la liste
  function supprimer(f) {
    UI.modal('Supprimer « ' + f.nom + ' » ?', 'Ce plan sera effacé de cet ordinateur. Cette suppression ne s’annule pas.', null, [
      { label: 'Annuler', action: () => {
        UI.plansDialog();
        return false;
      } },
      { label: 'Supprimer', danger: true, action: () => {
        Plans.supprimer(f.id).then(UI.plansDialog, rate('Le plan n’a pas pu être supprimé'));
      } },
    ]);
  }
  /** Fenêtre « Mes plans ». Si l'ordinateur ne peut pas garder de liste, propose d'ouvrir un fichier. */
  UI.plansDialog = async function () {
    if (!Plans.disponible()) return $('fileOpen').click(); // pas de liste possible : reste l'ouverture d'un fichier
    await Plans.sauver(true);
    const grille = el('div', { class: 'plans' }), refaire = () => grille.replaceChildren(...Plans.liste().map((f) => carte(f, refaire)));
    refaire();
    UI.modal('Mes plans', 'Ils sont gardés dans Maquetto, sur cet ordinateur, et s’enregistrent tout seuls.', el('div', null, grille, UI.ligneCopies()), [
      { label: 'Ouvrir un fichier…', action: () => $('fileOpen').click() },
      { label: 'Tout copier dans un fichier', action: () => {
        S3D.Sauvegarde.texte().then((t) => telecharger('Tout_Maquetto.maquetto-plans.json', t), rate('Le fichier n’a pas pu être créé'));
        return false;
      } },
      { label: 'Nouveau plan…', action: () => {
        UI.nouveauDialog();
        return false;
      } },
      { label: 'Fermer', primary: true },
    ]);
    const d = document.querySelector('.dialog');
    d.classList.add('plans-dialog');
    d.querySelector('.actions .primary').focus(); // pas le nom du premier plan : une touche le changerait
  };

  /** À appeler au démarrage : boutons du haut, témoin d'enregistrement, ouverture d'un fichier. */
  UI.brancherPlans = function () {
    $('btnPlans').onclick = UI.plansDialog;
    $('btnNew').onclick = UI.nouveauDialog;
    $('btnSave').onclick = UI.save;
    $('garde').onclick = () => (Plans.enregistre() ? UI.plansDialog() : UI.saveFile());
    M.on('enregistre', etatEnregistrement);
    $('fileOpen').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (file) UI.ouvrirTexte(await file.text());
    });
    // fermeture ou passage en arrière-plan : l'écriture en attente part tout de suite
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) Plans.sauver();
    });
  };
})();
