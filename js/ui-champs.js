/* Interface, panneau de droite : les champs (nombre, texte, liste, case, couleur) communs à tous les réglages */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, UI = S3D.UI, el = U.el;
  const { $, colorPicker, ligne, ligneHaute, avecUnite, bouton: btn } = UI.base;

  const panneau = $('props');
  let P = panneau; // là où s'ajoutent les champs : le panneau, ou un cadre à l'intérieur
  // chaque champ y ajoute de quoi relire sa valeur quand le plan change
  const refreshers = [];
  // vide le panneau avant de le reconstruire
  const vider = () => {
    refreshers.length = 0;
    P = panneau;
    P.textContent = '';
  };
  const ajoute = (e) => P.append(e);
  // les champs créés par fn vont dans un cadre à part
  const cadre = (fn) => {
    P = el('div', { class: 'zone' });
    panneau.append(P);
    fn();
    P = panneau;
  };
  // remet à jour les champs du panneau sans le reconstruire
  UI.refreshProps = () => {
    for (const f of refreshers) f();
  };

  const head = (title, sub) => P.append(el('div', { class: 'p-head' }, el('h2', null, title), sub ? el('p', null, sub) : null));
  const sect = (title) => P.append(el('h4', { class: 'p-sect' }, title));
  const note = (text) => P.append(el('p', { class: 'hint-text' }, text));
  const row = (label, ctl, col) => {
    const r = (col ? ligneHaute : ligne)(label, ctl);
    P.append(r);
    return r;
  };
  const actions = (...btns) => P.append(el('div', { class: 'actions' }, btns));

  // Les champs prennent tous (libellé, lire, écrire) et enregistrent le plan après chaque changement.
  // num : o = { min, max, step, unit }, dans l'unité affichée (cm par défaut)
  function num(label, get, set, o) {
    o = o || {};
    const inp = el('input', { type: 'number', step: o.step || 1 });
    const sync = () => {
      if (document.activeElement === inp) return;
      const v = get();
      inp.value = v == null || isNaN(v) ? '' : Math.round(v * 10) / 10;
    };
    inp.addEventListener('change', () => {
      let v = parseFloat(inp.value);
      if (isNaN(v)) return sync();
      if (o.min != null) v = Math.max(o.min, v);
      if (o.max != null) v = Math.min(o.max, v);
      set(v);
      M.commit();
    });
    inp.addEventListener('blur', () => setTimeout(sync, 0));
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') inp.blur();
    });
    sync();
    refreshers.push(sync);
    return row(label, avecUnite(inp, o.unit));
  }
  // text : o = { placeholder, list (propositions), after (appelé une fois le plan enregistré) } ; rend le champ
  function text(label, get, set, o) {
    o = o || {};
    const inp = el('input', { type: 'text', spellcheck: 'false', placeholder: o.placeholder || '' });
    if (o.list) {
      const dl = el('datalist', { id: 'dl-' + U.uid() }, o.list.map((v) => el('option', { value: v })));
      inp.setAttribute('list', dl.id);
      P.append(dl);
    }
    const sync = () => {
      if (document.activeElement !== inp) inp.value = get() || '';
    };
    inp.addEventListener('change', () => {
      set(inp.value.trim());
      M.commit();
      if (o.after) o.after();
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') inp.blur();
    });
    sync();
    refreshers.push(sync);
    row(label, inp);
    return inp;
  }
  // select : options = [[valeur, texte], …] ; o.rebuild refait le panneau après le choix
  function select(label, options, get, set, o) {
    const s = el('select', null, options.map(([v, t]) => el('option', { value: v }, t)));
    const sync = () => {
      s.value = String(get());
    };
    s.addEventListener('change', () => {
      set(s.value);
      M.commit();
      if (o && o.rebuild) UI.rebuildProps();
    });
    sync();
    refreshers.push(sync);
    return row(label, s);
  }
  // check : case à cocher
  function check(label, get, set) {
    const c = el('input', { type: 'checkbox' });
    const sync = () => {
      c.checked = !!get();
    };
    c.addEventListener('change', () => {
      set(c.checked);
      M.commit();
    });
    sync();
    refreshers.push(sync);
    return row(label, c);
  }
  // color : pastilles de la palette et couleur libre ; avec o.noLive, le plan ne change qu'une fois la couleur choisie
  function color(label, get, set, palette, o) {
    o = o || {};
    const cp = colorPicker(get, palette, (c) => {
      set(c);
      M.commit();
    }, o.noLive ? null : (c) => {
      set(c);
      M.touch();
    });
    refreshers.push(cp.sync);
    return row(label, cp.el, true);
  }

  UI.champs = { refreshers, vider, ajoute, cadre, head, sect, note, row, actions, btn, num, text, select, check, color };
})();
