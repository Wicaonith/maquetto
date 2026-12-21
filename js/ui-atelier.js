/* Maquetto — interface, atelier : créer ou modifier un meuble sur mesure */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, E = S3D.Editor, V = S3D.View3D, UI = S3D.UI, el = U.el, cm = U.cm;
  const { colorPicker, FURN_COLORS, NOSAVE } = UI.base;

  UI.furnitureDialog = function (opts) {
    opts = opts || {};
    const editing = opts.edit ? C.customModel(opts.edit) : null;
    const from = opts.from || null, fromDef = from ? C.get(from.type) : null;
    const s = editing
      ? Object.assign({}, editing)
      : from
        ? { name: fromDef.name + ' (perso)', base: fromDef.base || fromDef.id, w: from.w, d: from.d, h: from.h, elev: from.elev || 0, color: from.color, color2: from.color2, pieces: fromDef.pieces, opt: fromDef.params ? C.opt(from, fromDef) : undefined, cells: from.cells || fromDef.cells || undefined }
        : Object.assign({ name: 'Mon meuble', base: 'box', w: 1, d: 0.5, h: 0.8, elev: 0, color: '#c19a6b', color2: '#33363b' }, opts.preset);
    // `compose` : assemblage de pièces du modèle ; il reste proposé dans la liste si l'on essaie une autre forme
    const compose = s.pieces || null, COMPOSE = '#pieces';
    const baseDef = () => Object.assign({}, C.get(s.base) || C.get('box'), s.pieces && S3D.Assemblage.definition(s.pieces));
    const img = el('img', { class: 'preview', alt: 'Aperçu' });
    const preview = () => {
      const d = Object.assign({}, baseDef(), { w: s.w, d: s.d, h: s.h, c1: s.color, c2: s.color2 });
      const f = { type: s.base, w: s.w, d: s.d, h: s.h, color: s.color, color2: s.color2, opt: s.opt, cells: s.cells };
      let url = null;
      if (V.ok) try {
        url = V.thumbs([{ key: 'p', def: d, f }], 256).p;
      } catch (e) { /* aperçu 2D à la place */ }
      img.src = url || UI.icon2d(d);
    };
    const form = el('div');
    const frow = (label, ctl) => form.append(el('div', { class: 'row' }, el('span', { class: 'lab' }, label), el('div', { class: 'ctl' }, ctl)));
    const name = el('input', { type: 'text', value: s.name, spellcheck: 'false' });
    name.addEventListener('input', () => {
      s.name = name.value;
    });
    frow('Nom', name);
    const basics = C.basics(), others = C.list().filter((d) => !d.basic && !d.hole);
    // meuble parti d'un modèle retiré du catalogue : sa forme reste proposée, pour lui seul
    const retire = C.retires().find((d) => d.id === s.base);
    const sel = el('select', null,
      compose ? el('option', { value: COMPOSE }, 'Composée de ' + compose.liste.length + ' pièces') : null,
      retire ? el('option', { value: retire.id }, retire.name) : null,
      el('optgroup', { label: 'Formes simples' }, basics.map((d) => el('option', { value: d.id }, d.basic))),
      el('optgroup', { label: 'À partir d’un meuble du catalogue' }, others.map((d) => el('option', { value: d.id }, d.name))));
    sel.value = compose ? COMPOSE : s.base;
    frow('Forme de base', sel);
    const nums = {};
    const numRow = (label, key, min, max) => {
      const inp = el('input', { type: 'number', step: 1, min, max, value: cm(s[key]) });
      inp.addEventListener('input', () => {
        const v = parseFloat(inp.value);
        if (!(v >= min)) return;
        s[key] = Math.min(max, v) / 100;
        preview();
      });
      nums[key] = inp;
      frow(label, el('div', { class: 'num-wrap' }, inp, el('span', { class: 'unit' }, 'cm')));
    };
    numRow('Largeur', 'w', 1, 2000);
    numRow('Profondeur', 'd', 1, 2000);
    numRow('Hauteur', 'h', 1, 1000);
    numRow('Hauteur de pose', 'elev', 0, 1000);
    const colors = el('div');
    form.append(colors);
    const drawColors = () => {
      colors.textContent = '';
      const labels = C.couleurs({ type: s.base, opt: s.opt }, baseDef());
      const one = (label, key) => {
        const cp = colorPicker(() => s[key], FURN_COLORS, (c) => {
          s[key] = c;
          cp.sync();
          preview();
        }, (c) => {
          s[key] = c;
        });
        colors.append(el('div', { class: 'row col' }, el('span', { class: 'lab' }, label), el('div', { class: 'ctl' }, cp.el)));
      };
      if (labels[0] && labels[0] !== '—') one(labels[0], 'color');
      if (labels[1]) one(labels[1], 'color2');
    };
    sel.addEventListener('change', () => {
      s.pieces = sel.value === COMPOSE ? compose : null;
      if (!s.pieces && s.base !== sel.value) {
        s.base = sel.value;
        s.opt = s.cells = undefined; // propres à l'ancienne forme
      }
      const d = baseDef();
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
      opts.note || 'Choisissez une forme de base, donnez-lui vos dimensions : le meuble est rangé dans « Mes meubles » et réutilisable dans tous vos plans.',
      el('div', { class: 'furn-form' }, form, img), [
        { label: 'Annuler' },
        { label: editing ? 'Enregistrer' : from ? 'Enregistrer le modèle' : 'Créer et placer', primary: true, action: () => {
          const data = { name: (s.name || '').trim() || 'Mon meuble', base: s.base, w: s.w, d: s.d, h: s.h, elev: s.elev || 0, color: s.color, color2: s.color2, pieces: s.pieces || undefined, opt: s.opt, cells: s.cells };
          let kept = true;
          if (editing) {
            const inPlan = M.state.custom.find((c) => c.id === editing.id);
            if (inPlan) Object.assign(inPlan, data);
            if (S3D.Lib.get(editing.id)) kept = S3D.Lib.put(Object.assign({ id: editing.id }, data));
          }
          else {
            data.id = 'u_' + U.uid();
            M.state.custom.push(data);
            kept = S3D.Lib.put(data);
            if (from) {
              const f = M.furnById(from.id);
              if (f) f.type = data.id;
            }
          }
          M.commit();
          UI.renderCatalog();
          if (!editing && !from) E.place(data.id, UI.freeSpot(C.get(data.id)));
          else UI.rebuildProps();
          UI.toast(!kept ? NOSAVE : editing ? 'Modèle mis à jour' : '« ' + data.name + ' » ajouté à Mes meubles');
        } },
      ]);
  };
})();
