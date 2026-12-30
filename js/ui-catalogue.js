/* Interface, panneau de gauche : catalogue, filtres, vignettes, « Mes meubles » */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, E = S3D.Editor, V = S3D.View3D, UI = S3D.UI, el = U.el, cm = U.cm;
  const { $, garder, lireObjet, NOSAVE } = UI.base;

  const thumbCache = new Map();
  let thumbQueue = [], thumbRaf = 0;
  const thumbKey = (d) => [d.id, d.base || '', d.pieces ? JSON.stringify(d.pieces) : '', d.custom ? JSON.stringify([C.opt({}, d), d.cells]) : '', d.w, d.d, d.h, d.c1, d.c2].join('|');
  // d.vignette : taille et réglages à montrer, quand ceux de départ ne se reconnaissent pas en petit
  const asFurn = (d) => Object.assign({ type: d.id, x: 0, y: 0, rot: 0, w: d.w, d: d.d, h: d.h, color: d.c1, color2: d.c2 }, !d.custom && d.vignette);
  // vignette 2D d'un modèle : son dessin du plan, cadré dans 96 px
  function icon2d(d) {
    const S = 96, cv = el('canvas', { width: S, height: S }), ctx = cv.getContext('2d'), f = asFurn(d);
    const k = d.reseau ? S * (d.reseau === 'eau' ? 2.4 : 3) : (S - 20) / Math.max(f.w, f.d);
    ctx.translate(S / 2, S / 2);
    ctx.scale(k, k);
    if (d.reseau) ctx.translate(0, -C.centrePoint(f, 1 / k).y);
    C.draw2d(ctx, f, 1 / k, d);
    return cv.toDataURL();
  }
  // les vignettes 3D ne se dessinent qu'à l'approche de l'écran : le catalogue en compte des centaines
  const thumbWait = new Map();
  const thumbWatch = new IntersectionObserver((seen) => {
    for (const e of seen) if (e.isIntersecting && thumbWait.has(e.target)) {
      thumbQueue.push(thumbWait.get(e.target));
      thumbWait.delete(e.target);
      thumbWatch.unobserve(e.target);
    }
    if (thumbQueue.length && !thumbRaf) thumbRaf = requestAnimationFrame(flushThumbs);
  }, { root: $('catalog'), rootMargin: '300px' });
  // dessine d'un coup les vignettes 3D en attente et les garde en mémoire
  function flushThumbs() {
    thumbRaf = 0;
    const q = thumbQueue;
    thumbQueue = [];
    if (!V.ok) return;
    let out = {};
    try {
      out = V.thumbs(q.map((x) => ({ key: x.k, def: x.d, f: asFurn(x.d) })), 128);
    } catch (e) {
      console.warn('Vignettes 3D indisponibles', e);
    }
    for (const x of q) if (out[x.k]) {
      thumbCache.set(x.k, out[x.k]);
      x.img.src = out[x.k];
    }
  }
  // vignette d'un modèle : celle en mémoire, sinon le dessin 2D en attendant la 3D
  function setThumb(img, d) {
    const k = thumbKey(d), hit = thumbCache.get(k);
    if (hit) {
      img.src = hit;
      return;
    }
    img.src = icon2d(d);
    if (d.reseau) return; // son symbole parle mieux qu'une petite plaque blanche
    thumbWait.set(img, { img, d, k });
    thumbWatch.observe(img);
  }
  // contre le mur le plus proche de c, à côté de ce qui y est déjà accroché
  function placeAuMur(def, c) {
    const w = M.nearestWall(c, 6);
    if (!w) return c;
    const L = M.wallLen(w), d = M.wallDir(w), n = U.perp(d), cote = U.dot(U.sub(c, w.a), n) >= 0 ? 1 : -1, s0 = U.clamp(U.dot(U.sub(c, w.a), d), 0, L), pas = Math.max(0.3, def.w + 0.05);
    const at = (s) => U.add(w.a, U.add(U.mul(d, s), U.mul(n, cote * (w.t / 2 + def.d / 2))));
    const libre = (p) => !M.furniture.some((f) => (C.get(f.type) || {}).wall && U.dist(f, p) < (f.w + def.w) / 2 + 0.05);
    for (let i = 0; i * pas <= L; i++) for (const s of [s0 + i * pas, s0 - i * pas]) if (s > def.w / 2 + 0.1 && s < L - def.w / 2 - 0.1 && libre(at(s))) return at(s);
    return at(s0);
  }
  // emplacement libre le plus proche du centre de la vue : dans une pièce, sans chevaucher un autre meuble
  function freeSpot(def) {
    const c = E.centerWorld();
    if (def && def.wall) return placeAuMur(def, c);
    const w = (def && def.w) || 0.6, d = (def && def.d) || 0.6, flat = !!(def && def.flat);
    const boxes = flat ? [] : M.furniture.filter((f) => !(C.get(f.type) || {}).flat && (f.elev || 0) < 1.2).map((f) => U.bbox(M.furnCorners(f)));
    const rooms = M.derived.rooms;
    const inside = (q, r) => U.inPoly(q, r.inner) && !r.holes.some((h) => h.inner.length > 2 && U.inPoly(q, h.inner));
    // vrai si le meuble tient à la place p : il ne touche aucun autre meuble et reste en entier dans une pièce
    const ok = (p) => {
      const x0 = p.x - w / 2 - 0.05, x1 = p.x + w / 2 + 0.05, y0 = p.y - d / 2 - 0.05, y1 = p.y + d / 2 + 0.05;
      if (boxes.some((k) => k.x0 < x1 && k.x1 > x0 && k.y0 < y1 && k.y1 > y0)) return false;
      if (!rooms.length) return true;
      const cs = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
      return rooms.some((r) => cs.every((q) => inside(q, r)));
    };
    for (let k = 0; k <= 32; k++) {
      const n = k ? k * 8 : 1;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2, p = { x: U.r3(c.x + Math.cos(t) * k * 0.25), y: U.r3(c.y + Math.sin(t) * k * 0.25) };
        if (ok(p)) return p;
      }
    }
    return c;
  }
  // la carte pose ce qu'elle montre : d'un clic, à l'endroit que donne ou(), ou en la glissant sur le plan. texte : ce que le glissé transporte
  function posable(c, id, texte, ou) {
    c.addEventListener('click', () => E.place(id, ou()));
    c.addEventListener('dragstart', (e) => {
      S3D.dragType = id;
      e.dataTransfer.setData('text/plain', texte);
      e.dataTransfer.effectAllowed = 'copy';
    });
    c.addEventListener('dragend', () => {
      S3D.dragType = null;
    });
  }
  // carte d'un modèle ; celles de « Mes meubles » ont en plus leurs boutons : garder, modifier, supprimer
  function card(d) {
    const img = el('img', { class: 'thumb', alt: '', draggable: 'false' });
    setThumb(img, d);
    const c = el('div', { class: 'card', draggable: 'true', title: d.name + '\n' + cm(d.w) + ' × ' + cm(d.d) + ' × ' + cm(d.h) + ' cm\nCliquer ou glisser pour l’ajouter' }, img, el('span', null, d.name));
    posable(c, d.id, d.id, () => freeSpot(d));
    if (d.custom) {
      const stop = (fn) => (e) => {
        e.stopPropagation();
        fn();
      };
      c.append(el('div', { class: 'card-act' },
        S3D.Lib.get(d.id) || S3D.Lib.isStruct(d.id) ? null : el('button', { type: 'button', title: 'Garder dans « Mes meubles »', onclick: stop(() => {
          const ok = S3D.Lib.put(C.customModel(d.id));
          renderCatalog();
          UI.toast(ok ? '« ' + d.name + ' » ajouté à « Mes meubles »' : NOSAVE);
        }) }, '＋'),
        el('button', { type: 'button', title: 'Modifier ce modèle', onclick: stop(() => UI.furnitureDialog({ edit: d.id })) }, '✎'),
        el('button', { type: 'button', title: 'Supprimer ce modèle', onclick: stop(() => removeCustom(d.id)) }, '×')));
    }
    return c;
  }
  // demande confirmation, puis retire le modèle ; les meubles déjà posés gardent leurs réglages
  function removeCustom(id) {
    const cu = C.customModel(id);
    if (!cu) return;
    UI.modal('Supprimer « ' + cu.name + ' » ?', 'Le modèle sera retiré de « Mes meubles » dans tous vos plans. ' + (cu.pieces ? 'Les meubles déjà posés restent, avec une forme simplifiée.' : 'Les meubles déjà posés restent.'), null, [
      { label: 'Annuler' },
      { label: 'Supprimer', danger: true, action: () => {
        for (const lv of M.state.levels) for (const f of lv.furniture) if (f.type === id) {
          // sans le modèle, le meuble garde lui-même ses réglages
          if (cu.opt) f.opt = Object.assign({}, cu.opt, f.opt);
          if (cu.cells && !f.cells) f.cells = cu.cells.slice();
          f.type = cu.base;
        }
        M.state.custom = M.state.custom.filter((c) => c.id !== id);
        const ok = S3D.Lib.remove(id);
        M.commit();
        renderCatalog();
        UI.toast(ok ? 'Modèle retiré de « Mes meubles »' : NOSAVE);
      } },
    ]);
  }
  // ---- envoyer ses meubles à quelqu'un, ou les reprendre sur un autre ordinateur
  /** Fenêtre d'export : les meubles cochés partent dans un fichier. */
  UI.exportFurniture = function () {
    const all = C.customs().filter((d) => !S3D.Lib.isStruct(d.id));
    if (!all.length) return UI.toast('« Mes meubles » est vide');
    const boxes = all.map((d) => ({ d, inp: el('input', { type: 'checkbox', checked: 'checked' }) }));
    const flip = el('button', { type: 'button', class: 'mini', onclick: () => {
      const on = !boxes.every((b) => b.inp.checked);
      for (const b of boxes) b.inp.checked = on;
    } }, 'Tout cocher / décocher');
    UI.modal('Exporter mes meubles', 'Les meubles cochés iront dans un fichier, à ouvrir ailleurs avec « Importer ».',
      el('div', null, flip, el('div', { class: 'exp-list' }, boxes.map((b) => el('label', null, b.inp, el('span', null, b.d.name), el('small', null, cm(b.d.w) + ' × ' + cm(b.d.d) + ' × ' + cm(b.d.h) + ' cm'))))), [
        { label: 'Annuler' },
        { label: 'Exporter', primary: true, action: () => {
          const pick = boxes.filter((b) => b.inp.checked).map((b) => C.customModel(b.d.id));
          if (!pick.length) return UI.toast('Cochez au moins un meuble'), false;
          U.download('Mes_meubles.maquetto-meubles.json', S3D.Lib.exportJSON(pick), 'application/json');
          UI.toast(pick.length + (pick.length > 1 ? ' meubles exportés' : ' meuble exporté'));
        } },
      ]);
  };
  /** Ajoute à « Mes meubles » ceux du fichier dont voici le texte, et dit combien. */
  UI.importFurnitureText = function (text) {
    const r = S3D.Lib.importJSON(text);
    renderCatalog();
    UI.toast(!r.saved ? NOSAVE : (r.added ? r.added + (r.added > 1 ? ' meubles ajoutés' : ' meuble ajouté') + ' à « Mes meubles »' : 'Aucun nouveau meuble dans ce fichier') + (r.known ? ' (' + r.known + ' déjà présent' + (r.known > 1 ? 's' : '') + ')' : ''));
  };
  /** Demande un fichier de meubles et l'importe. */
  UI.importFurniture = function () {
    const inp = el('input', { type: 'file', accept: '.json,application/json' });
    inp.addEventListener('change', async () => {
      if (!inp.files[0]) return;
      try {
        UI.importFurnitureText(await inp.files[0].text());
      } catch (e) {
        UI.modal('Fichier illisible', 'Choisissez un fichier de meubles exporté par Maquetto, ou un plan Maquetto.', null);
      }
    });
    inp.click();
  };
  let customSig = '';
  const furnSig = () => JSON.stringify([M.state.custom, S3D.Lib.list(), S3D.Groupes.list()]);
  // rubriques repliées : choix gardé d'une session à l'autre ; sans choix, les enseignes démarrent repliées
  const folds = lireObjet('simu3d.rubriques');
  const foldOf = (cat) => (folds[cat.id] != null ? !!folds[cat.id] : !!cat.fold);
  // filtres : la recherche, la pièce et l'enseigne se combinent. Tant qu'il y en a un, toutes les rubriques concernées sont ouvertes ;
  // celles que l'on replie le restent jusqu'au prochain changement de filtre.
  const filtre = { mots: '', piece: '', enseigne: '' }, plies = new Set();
  const filtreActif = () => !!(filtre.mots || filtre.piece || filtre.enseigne);
  // change un ou plusieurs filtres et redessine le catalogue depuis le haut
  function filtrer(champs) {
    Object.assign(filtre, champs);
    plies.clear();
    renderCatalog();
    $('catalog').scrollTop = 0;
  }
  // listes « Pièce » et « Enseigne » avec le nombre de meubles de chaque choix, et résumé du filtre en cours
  function renderFiltres(tous) {
    for (const [id, champ, titre] of [['catPiece', 'piece', 'Pièce'], ['catEnseigne', 'enseigne', 'Enseigne']]) {
      const options = S3D.Filtres.choix(tous, filtre, champ).filter((c) => c.n || c.id === filtre[champ]);
      $(id).replaceChildren(el('option', { value: '' }, titre), ...options.map((c) => el('option', { value: c.id }, c.nom + ' (' + c.n + ')')));
      $(id).value = filtre[champ];
      $(id).classList.toggle('on', !!filtre[champ]);
    }
    const n = tous.filter((d) => S3D.Filtres.convient(d, filtre)).length;
    $('catResume').hidden = !filtreActif();
    $('catCompte').textContent = n + (n > 1 ? ' meubles' : ' meuble');
  }
  const GROUPES = { id: 'groupes', name: 'Mes groupes' };
  // ce que la rubrique montre avec les filtres en cours. Un groupe n'a ni pièce ni enseigne : seule la recherche par mots le trouve
  const contenu = (cat, tous) => (cat === GROUPES ? (filtre.piece || filtre.enseigne ? [] : UI.cartesGroupes(filtre.mots)) : tous.filter((d) => d.cat === cat.id && S3D.Filtres.convient(d, filtre)));
  // titre d'une rubrique, avec le nombre de ses meubles : un clic la plie ou la déplie. q : un filtre est en cours
  function titreRubrique(cat, n, shut, q) {
    const title = el('button', { class: 'cat-title', type: 'button', 'aria-expanded': String(!shut) }, (shut ? '▸ ' : '▾ ') + cat.name, el('span', { class: 'cat-count' }, String(n)));
    // un clic plie ou déplie la rubrique ; pendant une recherche (q), ce choix ne dure que le temps de la recherche
    title.onclick = () => {
      if (q) plies[shut ? 'delete' : 'add'](cat.id);
      else {
        folds[cat.id] = !shut;
        garder('simu3d.rubriques', JSON.stringify(folds));
      }
      renderCatalog();
    };
    return title;
  }
  // cartes d'une rubrique dépliée ; « Mes meubles » a ses boutons, et une rubrique vide dit comment la remplir
  function grilleRubrique(cat, items, q) {
    const grid = el('div', { class: 'cat-grid' });
    if (cat.id === 'perso' && !q) grid.append(el('div', { class: 'cat-tools' },
      el('button', { type: 'button', class: 'mini', title: 'Enregistrer mes meubles dans un fichier', onclick: () => UI.exportFurniture() }, 'Exporter…'),
      el('button', { type: 'button', class: 'mini', title: 'Ajouter les meubles d’un fichier', onclick: () => UI.importFurniture() }, 'Importer…')));
    if (cat === GROUPES) {
      grid.append(...(items.length ? items : [el('div', { class: 'cat-empty' }, 'Aucun groupe pour l’instant. Sélectionnez plusieurs meubles avec Maj + clic : le bouton pour les ranger ici est à droite.')]));
      return grid;
    }
    if (!items.length) grid.append(el('div', { class: 'cat-empty' }, 'Aucun meuble pour l’instant. Utilisez « ＋ Créer », ou « Importer… » si vous avez un fichier.'));
    for (const d of items) grid.append(card(d));
    return grid;
  }
  /** Redessine le catalogue : « Mes meubles », « Mes groupes », puis les rubriques, selon les filtres en cours. */
  function renderCatalog() {
    const q = filtreActif(), root = $('catalog'), tous = C.list().filter((d) => d.cat !== 'perso').concat(C.customs());
    renderFiltres(tous);
    root.textContent = '';
    thumbWatch.disconnect();
    thumbWait.clear();
    customSig = furnSig();
    for (const cat of [C.cats[0], GROUPES, ...C.cats.slice(1)]) {
      const items = contenu(cat, tous);
      // sans filtre, « Mes meubles » et « Mes groupes » se montrent même vides
      if (!items.length && (q || (cat.id !== 'perso' && cat !== GROUPES))) continue;
      // rubrique repliable : repliée, elle ne montre que son titre
      const shut = q ? plies.has(cat.id) : foldOf(cat);
      root.append(el('div', { class: 'cat' }, titreRubrique(cat, items.length, shut, q), shut ? null : grilleRubrique(cat, items, q)));
    }
    if (!root.children.length) root.append(el('p', { class: 'hint-text' }, 'Aucun meuble ne correspond.'));
  }
  UI.renderCatalog = renderCatalog;
  // redessine le catalogue si « Mes meubles » a changé
  UI.refreshCatalog = () => {
    if (furnSig() !== customSig) renderCatalog();
  };
  Object.assign(UI, { icon2d, freeSpot, posable });

  /** À appeler au démarrage : recherche, filtres et boutons de création. */
  UI.initCatalog = function () {
    $('catSearch').addEventListener('input', () => filtrer({ mots: $('catSearch').value.trim() }));
    $('catPiece').onchange = (e) => filtrer({ piece: e.target.value });
    $('catEnseigne').onchange = (e) => filtrer({ enseigne: e.target.value });
    $('catEffacer').onclick = () => {
      $('catSearch').value = '';
      filtrer({ mots: '', piece: '', enseigne: '' });
    };
    $('btnNewFurn').onclick = () => UI.furnitureDialog();
    $('btnPhotoFurn').onclick = () => UI.photoDialog();
  };
})();
