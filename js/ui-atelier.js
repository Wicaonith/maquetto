/* Interface, atelier : créer ou modifier un meuble sur mesure */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, E = S3D.Editor, V = S3D.View3D, UI = S3D.UI, el = U.el, cm = U.cm;
  const { colorPicker, FURN_COLORS, NOSAVE } = UI.base;
  const COMPOSE = '#pieces'; // dans la liste des formes : l'assemblage de pièces du modèle
  const DIMENSIONS = [['Largeur', 'w', 1, 2000], ['Profondeur', 'd', 1, 2000], ['Hauteur', 'h', 1, 1000], ['Hauteur de pose', 'elev', 0, 1000]]; // libellé, clé, bornes en cm

  // ce que la fenêtre édite : le modèle à modifier, une copie du meuble pris dans le plan, ou un meuble neuf que opts.preset complète
  function modeleDeDepart(opts, editing) {
    const from = opts.from, def = from ? C.get(from.type) : null;
    if (editing) return Object.assign({}, editing);
    if (!from) return Object.assign({ name: 'Mon meuble', base: 'box', w: 1, d: 0.5, h: 0.8, elev: 0, color: '#c19a6b', color2: '#33363b' }, opts.preset);
    return {
      name: def.name + ' (perso)', base: def.base || def.id, w: from.w, d: from.d, h: from.h, elev: from.elev || 0, color: from.color, color2: from.color2,
      pieces: def.pieces, opt: def.params ? C.opt(from, def) : undefined, cells: from.cells || def.cells || undefined,
    };
  }
  // la forme du meuble en cours, telle que le catalogue la décrit ; un assemblage de pièces la complète
  const forme = (s) => Object.assign({}, C.get(s.base) || C.get('box'), s.pieces && S3D.Assemblage.definition(s.pieces));
  // image du meuble en cours : sa vignette en 3D, ou son dessin en plan si la 3D manque
  function apercu(s) {
    const d = Object.assign({}, forme(s), { w: s.w, d: s.d, h: s.h, c1: s.color, c2: s.color2 });
    const f = { type: s.base, w: s.w, d: s.d, h: s.h, color: s.color, color2: s.color2, opt: s.opt, cells: s.cells };
    let url = null;
    if (V.ok) try {
      url = V.thumbs([{ key: 'p', def: d, f }], 256).p;
    } catch (e) { /* aperçu 2D à la place */ }
    return url || UI.icon2d(d);
  }
  // liste des formes : l'assemblage du modèle s'il en a un, les formes simples, puis les meubles du catalogue
  function listeDesFormes(s, compose) {
    const basics = C.basics(), others = C.list().filter((d) => !d.basic && !d.hole);
    // meuble parti d'un modèle retiré du catalogue : sa forme reste proposée, pour lui seul
    const retire = C.retires().find((d) => d.id === s.base);
    const sel = el('select', null,
      compose ? el('option', { value: COMPOSE }, 'Composée de ' + compose.liste.length + ' pièces') : null,
      retire ? el('option', { value: retire.id }, retire.name) : null,
      el('optgroup', { label: 'Formes simples' }, basics.map((d) => el('option', { value: d.id }, d.basic))),
      el('optgroup', { label: 'À partir d’un meuble du catalogue' }, others.map((d) => el('option', { value: d.id }, d.name))));
    sel.value = compose ? COMPOSE : s.base;
    return sel;
  }
  // un champ par dimension, en centimètres ; rend les champs par clé
  function champsDimensions(s, frow, preview) {
    const nums = {};
    for (const [label, key, min, max] of DIMENSIONS) {
      const inp = el('input', { type: 'number', step: 1, min, max, value: cm(s[key]) });
      inp.addEventListener('input', () => {
        const v = parseFloat(inp.value);
        if (!(v >= min)) return;
        s[key] = Math.min(max, v) / 100;
        preview();
      });
      nums[key] = inp;
      frow(label, el('div', { class: 'num-wrap' }, inp, el('span', { class: 'unit' }, 'cm')));
    }
    return nums;
  }
  // une ou deux couleurs, selon la forme
  function champsCouleurs(boite, s, preview) {
    boite.textContent = '';
    const labels = C.couleurs({ type: s.base, opt: s.opt }, forme(s));
    const one = (label, key) => {
      const cp = colorPicker(() => s[key], FURN_COLORS, (c) => {
        s[key] = c;
        cp.sync();
        preview();
      }, (c) => {
        s[key] = c;
      });
      boite.append(el('div', { class: 'row col' }, el('span', { class: 'lab' }, label), el('div', { class: 'ctl' }, cp.el)));
    };
    if (labels[0] && labels[0] !== '—') one(labels[0], 'color');
    if (labels[1]) one(labels[1], 'color2');
  }
  // range le modèle dans le plan et dans « Mes meubles ». Un meuble neuf est posé dans le plan ; celui d'où part le modèle le prend
  function enregistrer(s, editing, from) {
    const data = { name: (s.name || '').trim() || 'Mon meuble', base: s.base, w: s.w, d: s.d, h: s.h, elev: s.elev || 0, color: s.color, color2: s.color2, pieces: s.pieces || undefined, opt: s.opt, cells: s.cells };
    let kept = true;
    if (editing) {
      const inPlan = M.state.custom.find((c) => c.id === editing.id);
      if (inPlan) Object.assign(inPlan, data);
      if (S3D.Lib.get(editing.id)) kept = S3D.Lib.put(Object.assign({ id: editing.id }, data));
    } else {
      data.id = 'u_' + U.uid();
      M.state.custom.push(data);
      kept = S3D.Lib.put(data);
      const f = from && M.furnById(from.id);
      if (f) f.type = data.id;
    }
    M.commit();
    UI.renderCatalog();
    if (!editing && !from) E.place(data.id, UI.freeSpot(C.get(data.id)));
    else UI.rebuildProps();
    UI.toast(!kept ? NOSAVE : editing ? 'Modèle mis à jour' : '« ' + data.name + ' » ajouté à Mes meubles');
  }

  /**
   * Ouvre l'atelier.
   * @param {{edit?: string, from?: Object, preset?: Object, note?: string}} [opts] edit : identifiant du modèle à modifier ;
   *   from : meuble du plan dont on fait un modèle ; preset : valeurs de départ d'un meuble neuf ; note : texte sous le titre
   */
  UI.furnitureDialog = function (opts) {
    opts = opts || {};
    const editing = opts.edit ? C.customModel(opts.edit) : null, from = opts.from || null, s = modeleDeDepart(opts, editing);
    // `compose` : assemblage de pièces du modèle ; il reste proposé dans la liste si l'on essaie une autre forme
    const compose = s.pieces || null;
    const img = el('img', { class: 'preview', alt: 'Aperçu' }), preview = () => {
      img.src = apercu(s);
    };
    const form = el('div');
    const frow = (label, ctl) => form.append(el('div', { class: 'row' }, el('span', { class: 'lab' }, label), el('div', { class: 'ctl' }, ctl)));
    const name = el('input', { type: 'text', value: s.name, spellcheck: 'false' });
    name.addEventListener('input', () => {
      s.name = name.value;
    });
    frow('Nom', name);
    const sel = listeDesFormes(s, compose);
    frow('Forme de base', sel);
    const nums = champsDimensions(s, frow, preview);
    const colors = el('div'), drawColors = () => champsCouleurs(colors, s, preview);
    form.append(colors);
    sel.addEventListener('change', () => {
      s.pieces = sel.value === COMPOSE ? compose : null;
      if (!s.pieces && s.base !== sel.value) {
        s.base = sel.value;
        s.opt = s.cells = undefined; // propres à l'ancienne forme
      }
      const d = forme(s);
      if (!editing && !from && !compose) {
        Object.assign(s, { w: d.w, d: d.d, h: d.h, elev: d.elev || 0, color: d.c1, color2: d.c2 });
        for (const k in nums) nums[k].value = cm(s[k]);
      }
      drawColors();
      preview();
    });
    drawColors();
    preview();
    UI.modal(editing ? 'Modifier le modèle' : 'Créer un meuble sur mesure',
      opts.note || 'Choisissez une forme et ses dimensions. Vous le retrouverez dans « Mes meubles », quel que soit le plan.',
      el('div', { class: 'furn-form' }, form, img), [
        { label: 'Annuler' },
        { label: editing ? 'Enregistrer' : from ? 'Enregistrer le modèle' : 'Créer et placer', primary: true, action: () => enregistrer(s, editing, from) },
      ]);
  };
})();
