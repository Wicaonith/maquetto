/* Interface, « Mes groupes » : la rubrique du catalogue, et le rangement d'une sélection */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, G = S3D.Groupes, V = S3D.View3D, UI = S3D.UI, el = U.el;
  const NOSAVE = 'Impossible d’enregistrer « Mes groupes » sur cet ordinateur (stockage plein ou bloqué)';
  const vignettes = new Map();

  // vignette 3D, ou le symbole du plan si la 3D ne marche pas
  function vignette(g) {
    const k = JSON.stringify(g.meubles);
    if (!vignettes.has(k)) vignettes.set(k, (V.ok && V.thumbs([{ key: 'g', construire: () => V.ensemble(g.meubles) }], 128).g) || dessin2d(g));
    return vignettes.get(k);
  }
  // les meubles du groupe vus de dessus, cadrés dans 96 px
  function dessin2d(g) {
    const S = 96, cv = el('canvas', { width: S, height: S }), ctx = cv.getContext('2d'), t = G.taille(g), k = (S - 20) / Math.max(t.w, t.d);
    ctx.translate(S / 2, S / 2);
    ctx.scale(k, k);
    for (const f of g.meubles) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(U.rad(f.rot));
      C.draw2d(ctx, f, 1 / k);
      ctx.restore();
    }
    return cv.toDataURL();
  }

  // fenêtre qui demande un nom ; fn(nom) fait l'enregistrement et rend false s'il a échoué
  function demanderNom(titre, sous, nom, bouton, fn) {
    const inp = el('input', { type: 'text', value: nom, maxlength: 80, 'aria-label': 'Nom du groupe', style: { width: '100%' } });
    // valide le nom tapé : refuse un nom vide, sinon ferme la fenêtre et appelle fn
    const ok = () => {
      const v = inp.value.trim();
      if (!v) return UI.toast('Donnez un nom au groupe'), false;
      UI.closeModal();
      if (!fn(v)) UI.toast(NOSAVE);
      UI.renderCatalog();
      return false;
    };
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') ok();
    });
    UI.modal(titre, sous, inp, [{ label: 'Annuler' }, { label: bouton, primary: true, action: ok }]);
    inp.select();
  }
  /** Range la sélection dans « Mes groupes ». */
  UI.rangerGroupe = function () {
    const liste = M.selFurn();
    if (liste.length < 2) return UI.toast('Sélectionnez au moins deux meubles');
    const gros = liste.slice().sort((a, b) => b.w * b.d - a.w * a.d)[0]; // le plus grand donne son nom au groupe
    demanderNom('Ranger dans « Mes groupes »', liste.length + ' meubles, à reposer ensemble d’un clic, dans tous vos plans.', gros.name || (C.get(gros.type) || {}).name || 'Groupe', 'Ranger', (nom) => {
      const ok = G.ajouter(nom, liste);
      if (ok) UI.toast('« ' + nom + ' » est dans « Mes groupes »');
      return ok;
    });
  };
  // demande confirmation avant de retirer le groupe
  function supprimer(g) {
    UI.modal('Supprimer « ' + g.nom + ' » ?', 'Le groupe sera retiré de « Mes groupes ». Les meubles déjà posés restent.', null, [
      { label: 'Annuler' },
      { label: 'Supprimer', danger: true, action: () => {
        if (!G.retirer(g.id)) UI.toast(NOSAVE);
        UI.renderCatalog();
      } },
    ]);
  }

  // carte d'un groupe, avec ses boutons pour le renommer ou le supprimer
  function carte(g) {
    const t = G.taille(g), petit = (texte, titre, fn) => el('button', { type: 'button', title: titre, 'aria-label': titre, onclick: (e) => {
      e.stopPropagation();
      fn();
    } }, texte);
    const c = el('div', { class: 'card', draggable: 'true', title: g.nom + '\n' + g.meubles.length + ' meubles, ' + U.cm(t.w) + ' × ' + U.cm(t.d) + ' cm\nCliquer ou glisser pour l’ajouter' },
      el('img', { class: 'thumb', alt: '', draggable: 'false', src: vignette(g) }), el('span', null, g.nom),
      el('div', { class: 'card-act' }, petit('✎', 'Renommer ce groupe', () => demanderNom('Renommer le groupe', null, g.nom, 'Renommer', (nom) => G.renommer(g.id, nom))), petit('×', 'Supprimer ce groupe', () => supprimer(g))));
    UI.posable(c, g.id, g.nom, () => UI.freeSpot(t));
    return c;
  }
  /** Cartes de la rubrique ; mots : recherche en cours. */
  UI.cartesGroupes = (mots) => G.list().filter((g) => U.sansAccent(g.nom).includes(U.sansAccent(mots || ''))).map(carte);
})();
