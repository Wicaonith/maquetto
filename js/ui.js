/* Maquetto — interface : outils, catalogue, propriétés, niveaux, fichiers */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, X = S3D.Tex, E = S3D.Editor, V = S3D.View3D, el = U.el;
  const UI = (S3D.UI = {});
  const $ = (id) => document.getElementById(id);
  const cm = U.cm;

  const WALL_COLORS = ['#ffffff', '#f4f1ea', '#ece5d8', '#d9cfc1', '#cfd2d3', '#a3a8ab', '#6f767b', '#3c4348', '#c9d9e6', '#8fb1c9', '#486d8a', '#1e3a52', '#d5e0cf', '#9db59a', '#5c7a5f', '#2f4a3a', '#f3dcc6', '#e3b79a', '#c9785a', '#8c3b2e', '#f3e3a8', '#e0b84a', '#ecd3d0', '#c98d93', '#b7a7c9'];
  const FURN_COLORS = ['#f3f1ec', '#e8e2d6', '#b9b2a5', '#8d969c', '#77736d', '#3d3f45', '#1b1b1d', '#c19a6b', '#a9794c', '#7a5536', '#4a3122', '#2f4858', '#5d7a8c', '#6b8f71', '#4f7d4a', '#a05a3c', '#b8623c', '#d8a7a0', '#e0b84a', '#486d8a'];
  const FLOOR_COLORS = ['#e6d3b3', '#d6b48c', '#c49a6c', '#a9794c', '#7a5536', '#4a3122', '#f1eee8', '#d8d5ce', '#b4b2ad', '#8b8f93', '#4b4f55', '#32363c', '#dfe5e4', '#b8c9cf', '#a9bfa8', '#c9785a'];
  const ROOM_NAMES = ['Séjour', 'Salon', 'Cuisine', 'Chambre', 'Chambre 2', 'Salle de bain', 'Salle d’eau', 'WC', 'Entrée', 'Couloir', 'Bureau', 'Dressing', 'Cellier', 'Buanderie', 'Balcon', 'Terrasse', 'Garage', 'Mezzanine'];
  const TOOLS = [
    { id: 'select', name: 'Sélection', tip: 'Sélectionner et déplacer (V)', icon: '<path d="M6 3l5.5 15 2.2-6.3L20 9.5z"/>' },
    { id: 'wall', name: 'Mur', tip: 'Tracer des murs point par point (M)', icon: '<path d="M3 9h18v6H3zM9 9v6M15 9v6"/>' },
    { id: 'room', name: 'Pièce', tip: 'Tracer une pièce rectangulaire (P)', icon: '<path d="M4 4h16v16h-6M9 20H4V4"/>' },
    { id: 'door', name: 'Porte', tip: 'Poser une porte sur un mur', icon: '<path d="M4 20h16M6 20V4h9v16"/><circle cx="12.3" cy="12.4" r=".7"/>' },
    { id: 'window', name: 'Fenêtre', tip: 'Poser une fenêtre sur un mur', icon: '<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M12 5v14M4 12h16"/>' },
    { id: 'bay', name: 'Baie vitrée', tip: 'Poser une baie vitrée / porte-fenêtre', icon: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M9 4v16M15 4v16"/>' },
    { id: 'passage', name: 'Passage', tip: 'Ouverture libre, sans porte', icon: '<path d="M4 20V6a2 2 0 012-2h12a2 2 0 012 2v14M9 20v-9h6v9"/>' },
  ];

  // ------------------------------------------------------------------ toast / modale
  let toastT = 0;
  UI.toast = function (msg) {
    const t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => {
      t.hidden = true;
    }, 2800);
  };
  UI.closeModal = function () {
    const m = $('modal');
    m.hidden = true;
    m.textContent = '';
  };
  UI.modalOpen = () => !$('modal').hidden;
  UI.modal = function (title, sub, body, buttons) {
    const m = $('modal');
    m.textContent = '';
    const acts = el('div', { class: 'actions' });
    for (const b of buttons || [{ label: 'Fermer' }])
      acts.append(el('button', { class: b.primary ? 'primary' : b.danger ? 'danger' : '', onclick: () => {
        if (!b.action || b.action() !== false) UI.closeModal();
      } }, b.label));
    const d = el('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true' }, el('h2', null, title), sub ? el('p', null, sub) : null, body, acts);
    m.append(d);
    m.hidden = false;
    m.onpointerdown = (e) => {
      if (e.target === m) UI.closeModal();
    };
    const f = d.querySelector('input, select');
    if (f) f.focus();
  };

  // ------------------------------------------------------------------ sélecteur de couleur réutilisable
  function colorPicker(get, palette, onPick, onLive) {
    const inp = el('input', { type: 'color', title: 'Autre couleur…' });
    const wrap = el('div', { class: 'swatches' });
    for (const c of palette) wrap.append(el('button', { class: 'sw', type: 'button', 'data-c': c, style: { background: c }, title: c, onclick: () => onPick(c) }));
    wrap.append(inp);
    inp.addEventListener('input', () => onLive && onLive(inp.value));
    inp.addEventListener('change', () => onPick(inp.value));
    const sync = () => {
      const cur = String(get() || '').toLowerCase();
      if (document.activeElement !== inp && /^#[0-9a-f]{6}$/.test(cur)) inp.value = cur;
      for (const b of wrap.querySelectorAll('.sw')) b.classList.toggle('on', b.dataset.c === cur);
    };
    sync();
    return { el: wrap, sync };
  }

  // ------------------------------------------------------------------ panneau de propriétés
  let P = null;
  const refreshers = [];
  const head = (title, sub) => P.append(el('div', { class: 'p-head' }, el('h2', null, title), sub ? el('p', null, sub) : null));
  const sect = (title) => P.append(el('h4', { class: 'p-sect' }, title));
  const note = (text) => P.append(el('p', { class: 'hint-text' }, text));
  const row = (label, ctl, col) => {
    const r = el('div', { class: 'row' + (col ? ' col' : '') }, el('span', { class: 'lab' }, label), el('div', { class: 'ctl' }, ctl));
    P.append(r);
    return r;
  };
  const actions = (...btns) => P.append(el('div', { class: 'actions' }, btns));
  const btn = (label, fn, cls) => el('button', { type: 'button', class: cls || '', onclick: fn }, label);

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
    return row(label, el('div', { class: 'num-wrap' }, inp, el('span', { class: 'unit' }, o.unit || 'cm')));
  }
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
  function select(label, options, get, set, o) {
    const s = el('select', null, options.map(([v, t]) => el('option', { value: v }, t)));
    const sync = () => {
      s.value = String(get());
    };
    s.addEventListener('change', () => {
      set(s.value);
      M.commit();
      if (o && o.rebuild) rebuild();
    });
    sync();
    refreshers.push(sync);
    return row(label, s);
  }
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

  function rebuild() {
    refreshers.length = 0;
    P = $('props');
    P.textContent = '';
    const s = M.sel;
    if (s && s.kind === 'wall' && M.wallById(s.id)) wallPanel(s);
    else if (s && s.kind === 'opening' && M.openingById(s.id)) openingPanel(s.id);
    else if (s && s.kind === 'furniture' && M.furnById(s.id)) furnPanel(s.id);
    else if (s && s.kind === 'room' && M.selRoom()) roomPanel();
    else projectPanel();
  }
  UI.rebuildProps = rebuild;

  // --- projet (aucune sélection)
  function projectPanel() {
    const st = () => M.state.settings;
    head('Projet', 'Rien n’est sélectionné : réglages généraux');
    sect('Niveau affiché');
    text('Nom', () => M.level.name, (v) => {
      M.level.name = v || 'Niveau';
    }, { after: renderLevels });
    num('Hauteur sous plafond', () => cm(M.level.height), (v) => M.setLevelHeight(v / 100), { min: 150, max: 600 });
    if (M.state.levels.length > 1)
      actions(btn('Supprimer ce niveau', () => {
        UI.modal('Supprimer « ' + M.level.name + ' » ?', 'Ses murs, ouvertures et meubles seront supprimés. Vous pourrez annuler avec Ctrl+Z.', null, [
          { label: 'Annuler' },
          { label: 'Supprimer', danger: true, action: () => M.removeLevel(M.state.cur) },
        ]);
      }, 'danger'));

    sect('Nouveaux murs');
    num('Épaisseur', () => cm(st().wallThickness), (v) => {
      st().wallThickness = v / 100;
    }, { min: 2, max: 80 });
    color('Peinture par défaut', () => st().wallColor, (c) => {
      st().wallColor = c;
    }, WALL_COLORS.slice(0, 12), { noLive: true });

    sect('Grille et aimantation');
    select('Pas de la grille', [['0.01', '1 cm'], ['0.05', '5 cm'], ['0.1', '10 cm'], ['0.25', '25 cm'], ['0.5', '50 cm']], () => st().grid, (v) => {
      st().grid = parseFloat(v);
    });
    check('Aimantation', () => st().snap, (v) => {
      st().snap = v;
    });
    check('Afficher les cotes', () => st().showDims, (v) => {
      st().showDims = v;
    });
    note('Maintenez Alt pendant un déplacement pour désactiver l’aimantation.');

    sect('Plan à décalquer');
    const bg = M.bg;
    if (!bg) {
      note('Importez une photo ou un scan du plan de votre logement, calibrez son échelle, puis tracez vos murs par-dessus.');
      actions(btn('Importer une image…', () => $('fileBg').click()));
    } else {
      const rg = el('input', { type: 'range', min: 0.05, max: 1, step: 0.05, value: bg.opacity == null ? 0.5 : bg.opacity });
      rg.addEventListener('input', () => {
        const b = M.bg;
        if (!b) return;
        b.opacity = parseFloat(rg.value);
        M.emit('change', { transient: true });
      });
      rg.addEventListener('change', () => M.persist());
      row('Opacité', rg);
      actions(btn('Calibrer l’échelle', () => {
        E.setTool('calib');
        UI.toast('Cliquez deux points dont vous connaissez la distance réelle');
      }), btn('Retirer', () => M.setBg(null), 'danger'));
    }

    sect('Échelle du plan');
    note('Une cote du plan ne correspond pas à votre mesure ? Recalez tout le plan d’un coup, tous niveaux compris.');
    actions(btn('Ajuster l’échelle…', scaleDialog));

    sect('Surfaces habitables');
    const box = el('div');
    P.append(box);
    const sync = () => {
      box.textContent = '';
      const t = el('table', { class: 'sum' });
      let total = 0;
      const multi = M.state.levels.length > 1;
      M.state.levels.forEach((lv, i) => {
        const rooms = M.derivedOf(i).rooms;
        if (multi) t.append(el('tr', { class: 'lv' }, el('td', { colspan: 2 }, lv.name)));
        if (!rooms.length) t.append(el('tr', null, el('td', { colspan: 2, style: { color: 'var(--muted)' } }, 'Aucune pièce fermée')));
        for (const r of rooms) {
          const ext = M.isExt(r);
          if (!ext) total += r.area;
          t.append(el('tr', ext ? { style: { color: 'var(--muted)' } } : null, el('td', null, ((r.seed && r.seed.name) || 'Pièce sans nom') + (ext ? ' (hors total)' : '')), el('td', null, U.fmtArea(r.area))));
        }
      });
      t.append(el('tr', { class: 'tot' }, el('td', null, 'Total'), el('td', null, U.fmtArea(total))));
      box.append(t);
    };
    sync();
    refreshers.push(sync);
    note('Cliquez dans une pièce pour la nommer, changer son sol et repeindre ses murs.');
  }

  // --- échelle globale : une longueur lue sur le plan + la même mesurée en vrai
  function scaleDialog() {
    const field = (ph) => el('input', { type: 'text', inputmode: 'decimal', placeholder: ph });
    const a = field('ex. 450'), b = field('ex. 420');
    const val = (i) => parseFloat(String(i.value).replace(',', '.'));
    const line = (label, inp) => el('div', { class: 'row' }, el('span', { class: 'lab' }, label), el('div', { class: 'ctl' }, el('div', { class: 'num-wrap' }, inp, el('span', { class: 'unit' }, 'cm'))));
    const apply = () => {
      const va = val(a), vb = val(b);
      if (!(va > 0) || !(vb > 0)) return UI.toast('Indiquez les deux longueurs, en centimètres'), false;
      const k = vb / va;
      if (k < 0.2 || k > 5) return UI.toast('Écart trop grand : vérifiez les deux longueurs'), false;
      if (!M.rescale(k)) return true;
      E.fit();
      if (V.ok) V.fit();
      UI.toast('Plan mis à l’échelle (× ' + U.fmt(k, 3) + ')');
      return true;
    };
    for (const i of [a, b]) i.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && apply()) UI.closeModal();
    });
    UI.modal('Ajuster l’échelle du plan', 'Mesurez un mur chez vous et lisez sa cote sur le plan : tous les murs, à tous les niveaux, sont recalés dans le même rapport. Les meubles gardent leurs dimensions.',
      el('div', null, line('Cote lue sur le plan', a), line('Mesure réelle', b)),
      [{ label: 'Annuler' }, { label: 'Appliquer', primary: true, action: apply }]);
  }

  // --- mur
  function sideLabel(id, side) {
    const r = M.wallSideRoom(id, side);
    if (!r) return 'Côté extérieur';
    return 'Côté ' + ((r.seed && r.seed.name) || 'pièce de ' + U.fmtArea(r.area));
  }
  let wallEnd = 'end', wallEndFor = null; // bout qui bouge quand on saisit une longueur ('end' = droite / bas), choisi mur par mur
  function wallPanel(sel) {
    const id = sel.id, W = () => M.wallById(id) || {};
    head('Mur', 'Glissez le mur, ou ses extrémités, dans le plan');
    // longueurs : la cote intérieure de chaque côté (celle du mètre ruban), puis l'axe du mur
    if (wallEndFor !== id) {
      wallEndFor = id;
      wallEnd = 'end';
    }
    const other = () => wallEnd === 'start';
    sect('Longueur');
    for (const side of ['L', 'R']) {
      if (!M.wallRun(id, side)) continue;
      num(sideLabel(id, side), () => {
        const r = M.wallRun(id, side);
        return r ? cm(r.len) : null;
      }, (v) => {
        const r = M.wallRun(id, side);
        if (r) M.setRunLength(r, v / 100, other());
      }, { min: 5, max: 9000 });
    }
    num('Axe du mur', () => (W().a ? cm(M.wallLen(W())) : null), (v) => W().a && M.setWallLength(W(), v / 100, other()), { min: 5, max: 9000 });
    const flat = () => {
      const w = W();
      return !w.a || Math.abs(w.b.x - w.a.x) >= Math.abs(w.b.y - w.a.y);
    };
    select('Bout qui bouge', flat() ? [['end', 'À droite'], ['start', 'À gauche']] : [['end', 'En bas'], ['start', 'En haut']], () => wallEnd, (v) => {
      wallEnd = v;
    });
    note('« Côté… » est la mesure intérieure, de mur à mur, comme au mètre ruban. L’axe passe au milieu de l’épaisseur. Les murs voisins suivent en restant parallèles.');
    // le bouton de redressement apparaît ou disparaît dès que le mur change d'état, sans attendre une nouvelle sélection
    const skewed = !!W().a && M.wallSkew(W()) > 0.002;
    refreshers.push(() => {
      const w = W();
      if (w.a && M.wallSkew(w) > 0.002 !== skewed) setTimeout(rebuild, 0);
    });
    if (skewed) {
      actions(btn(flat() ? 'Remettre à l’horizontale' : 'Remettre à la verticale', () => {
        M.squareWall(W(), other());
        M.commit();
        rebuild();
      }));
      note('Ce mur est légèrement de travers : le bouton déplace le bout choisi ci-dessus pour le redresser.');
    }
    sect('Dimensions');
    num('Épaisseur', () => cm(W().t), (v) => {
      W().t = v / 100;
    }, { min: 2, max: 80 });
    num('Hauteur', () => cm(W().h), (v) => {
      W().h = v / 100;
    }, { min: 20, max: 600 });
    sect('Peinture');
    for (const side of sel.side === 'R' ? ['R', 'L'] : ['L', 'R']) {
      const r = color(sideLabel(id, side), () => W()['color' + side], (c) => {
        W()['color' + side] = c;
      }, WALL_COLORS);
      if (sel.side === side) r.querySelector('.lab').append(' ', el('span', { class: 'badge' }, 'face cliquée'));
      zonesPanel(id, side);
    }
    note('En vue 3D, cliquez directement la face d’un mur pour repérer le côté à peindre. La gauche et la droite sont celles qu’on voit en regardant ce côté du mur.');
    actions(btn('Supprimer le mur', () => M.removeSel(), 'danger'));
  }

  // parties d'une face peintes d'une autre couleur (moitié, soubassement, bande…)
  function zonesPanel(id, side) {
    const PE = S3D.Peinture, key = 'zones' + side, zones = () => PE.lire((M.wallById(id) || {})[key]);
    const change = (fn) => {
      const l = JSON.parse(JSON.stringify(zones()));
      fn(l);
      M.setWallZones(id, side, l);
    };
    const redo = (fn) => {
      change(fn);
      M.commit();
      rebuild();
    };
    const make = (f, c) => PE.nouvelle(f, M.wallFace(id, side).len, M.wallById(id).h, c);
    // annuler / rétablir peut changer le nombre ou la forme des parties
    const shape = () => zones().map((z) => z.f).join(), before = shape();
    refreshers.push(() => {
      if (M.wallById(id) && shape() !== before) setTimeout(rebuild, 0);
    });
    const panel = P;
    zones().forEach((z0, i) => {
      const Z = () => zones()[i] || {};
      P = el('div', { class: 'zone' });
      panel.append(P);
      select('Partie peinte', PE.FORMES.map((f) => [f.id, f.nom]), () => Z().f, (f) => change((l) => {
        l[i] = make(f, l[i].c);
      }), { rebuild: true });
      for (const [k, label, , sur] of PE.FORMES.find((f) => f.id === z0.f).cotes) num(label, () => cm(Z()[k]), (v) => change((l) => {
        l[i][k] = v / 100;
      }), { min: 0, max: sur === 'l' ? 9000 : 600 });
      color('Couleur de cette partie', () => Z().c, (c) => change((l) => {
        l[i].c = c;
      }), WALL_COLORS);
      actions(btn('Retirer cette partie', () => redo((l) => l.splice(i, 1))));
    });
    P = panel;
    const room = M.wallSideRoom(id, side), n = zones().length;
    actions(
      n < PE.MAX ? btn(n ? '＋ Une autre partie' : '＋ Peindre une partie du mur', () => redo((l) => l.push(make('bas', '#486d8a')))) : null,
      n && room ? btn('Pareil sur toute la pièce', () => {
        M.setRoomZones(M.wallSideRoom(id, side), zones());
        M.commit();
        UI.toast('Parties peintes copiées sur tous les murs de la pièce');
      }) : null);
  }

  // --- ouverture
  function openingPanel(id) {
    const O = () => M.openingById(id) || {}, o = O();
    head(M.OPENINGS[o.kind].name, 'Glissez-la le long du mur dans le plan');
    select('Type', Object.entries(M.OPENINGS).map(([k, d]) => [k, d.name]), () => O().kind, (k) => {
      const x = O(), d = M.OPENINGS[k];
      x.kind = k;
      x.sill = d.sill;
      x.h = d.h;
    }, { rebuild: true });
    num(o.kind === 'door' ? 'Largeur avec l’encadrement' : 'Largeur', () => cm(O().w), (v) => {
      O().w = v / 100;
    }, { min: 30, max: 800 });
    if (o.kind === 'door') num('Largeur de la porte seule', () => cm(O().w - 2 * (O().frame > 0 ? O().frame : 0.045)), (v) => {
      const x = O();
      x.frame = Math.round(Math.min(0.15, Math.max(0.005, (x.w - v / 100) / 2)) * 1000) / 1000;
    }, { min: 20, max: 790 });
    num('Hauteur', () => cm(O().h), (v) => {
      O().h = v / 100;
    }, { min: 20, max: 400 });
    if (o.kind === 'window') num('Allège (bas de la fenêtre)', () => cm(O().sill), (v) => {
      O().sill = v / 100;
    }, { min: 0, max: 300 });
    const range = () => {
      const x = O(), w = x.wall && M.wallById(x.wall);
      return w ? M.openingRange(w, x.w) : null;
    };
    num('Écart au coin du mur', () => {
      const r = range();
      return r ? cm(O().pos - r.min + 0.02) : null;
    }, (v) => {
      const r = range();
      if (r) O().pos = r.min - 0.02 + v / 100;
    }, { min: 0, max: 9000 });
    if (o.kind === 'door') {
      check('Porte vitrée (porte-fenêtre)', () => !!O().glass, (v) => {
        if (v) O().glass = true;
        else delete O().glass;
      });
      sect('Sens d’ouverture');
      actions(btn('Inverser les gonds', () => {
        O().hinge = O().hinge === 'b' ? 'a' : 'b';
        M.commit();
      }), btn('Ouvrir de l’autre côté', () => {
        O().swing = O().swing < 0 ? 1 : -1;
        M.commit();
      }));
      num('Angle d’ouverture', () => (O().open != null ? O().open : 90), (v) => {
        O().open = v;
      }, { unit: '°', min: 0, max: 180, step: 5 });
    }
    actions(btn('Dupliquer', () => M.duplicateSel()), btn('Supprimer', () => M.removeSel(), 'danger'));
  }

  // --- meuble
  function furnPanel(id) {
    const F = () => M.furnById(id) || {}, f = F(), def = C.get(f.type) || C.get('box');
    const cat = C.cats.find((c) => c.id === def.cat);
    head(def.name, def.custom ? 'Meuble personnalisé' : cat ? cat.name : '');
    sect('Dimensions');
    // proportions verrouillées : modifier une cote met les deux autres à la même échelle ; sinon le meuble s'étire
    const dim = (key) => (v) => {
      const x = F(), k = v / 100 / x[key];
      if (x.lock && k > 0 && isFinite(k)) for (const q of ['w', 'd', 'h']) x[q] = q === key ? v / 100 : U.r3(U.clamp(x[q] * k, 0.005, 20));
      else x[key] = v / 100;
    };
    num('Largeur', () => cm(F().w), dim('w'), { min: 1, max: 2000 });
    num(def.fitLevel ? 'Longueur au sol' : 'Profondeur', () => cm(F().d), dim('d'), { min: 1, max: 2000 });
    num('Hauteur', () => cm(F().h), dim('h'), { min: 0.5, max: 1000 });
    if (def.fitLevel) {
      // escalier : l'inclinaison se déduit de la hauteur et de la longueur au sol ; la régler change la longueur, le haut reste en place
      num('Inclinaison', () => U.deg(Math.atan2(F().h, F().d)), (v) => {
        const x = F(), nd = U.r3(U.clamp(x.h / Math.tan(U.rad(v)), 0.2, 20)), k = (nd - x.d) / 2, a = U.rad(x.rot || 0);
        x.x = U.r3(x.x - Math.sin(a) * k);
        x.y = U.r3(x.y + Math.cos(a) * k);
        x.d = nd;
      }, { unit: '°', min: 15, max: 80 });
      note('Changer l’inclinaison allonge ou raccourcit l’escalier au sol : le haut reste en place, le pied avance ou recule.');
    }
    if (!def.hole && !def.fitLevel) check('Garder les proportions', () => F().lock, (v) => {
      if (v) F().lock = true;
      else delete F().lock;
    });
    num('Hauteur de pose', () => cm(F().elev || 0), (v) => {
      F().elev = v / 100;
    }, { min: 0, max: 1000 });
    sect('Orientation');
    num('Rotation', () => Math.round(F().rot || 0), (v) => {
      F().rot = ((v % 360) + 360) % 360;
    }, { unit: '°', min: -360, max: 720, step: 15 });
    const turn = (a) => () => {
      const x = F();
      x.rot = ((((x.rot || 0) + a) % 360) + 360) % 360;
      M.commit();
    };
    actions(btn('⟲ −90°', turn(-90)), btn('⟳ +90°', turn(90)));
    const labels = def.labels || ['Couleur'];
    if (labels.length) {
      sect('Couleurs');
      if (labels[0] && labels[0] !== '—') color(labels[0], () => F().color, (c) => {
        F().color = c;
      }, FURN_COLORS);
      if (labels[1]) color(labels[1], () => F().color2, (c) => {
        F().color2 = c;
      }, FURN_COLORS);
    }
    if (def.params) {
      // réglages propres au modèle (par exemple le biseau du meuble d'entrée) : longueurs en cm, cases à cocher
      sect('Réglages du meuble');
      const pget = (p) => {
        const x = F();
        return x.opt && x.opt[p.k] != null ? x.opt[p.k] : p.def;
      };
      const pset = (p, v) => {
        const x = F();
        x.opt = Object.assign({}, x.opt, { [p.k]: v });
      };
      for (const p of def.params) {
        // réglage calculé (un angle, par exemple) : il lit et modifie d'autres réglages du meuble
        if (p.get) num(p.label, () => p.get(C.opt(F(), def)), (v) => {
          const x = F();
          x.opt = Object.assign({}, x.opt, p.set(C.opt(x, def), v));
        }, { unit: p.unit, min: p.min, max: p.max });
        else if (p.type === 'check') check(p.label, () => pget(p), (v) => pset(p, !!v));
        else if (p.type === 'num') num(p.label, () => pget(p), (v) => pset(p, v), { unit: p.unit, min: p.min, max: p.max }); // nombre brut (un angle en degrés), sans conversion en cm
        else num(p.label, () => cm(pget(p)), (v) => pset(p, v / 100), { min: p.min, max: p.max });
      }
    }
    if (def.grid) {
      // casier à cases : chaque case peut recevoir un bloc porte, un bloc 2 tiroirs, une boîte ou une tablette
      const [gc, gr] = def.grid, KINDS = ['', 'door', 'drawers', 'box', 'shelf'], NAMES = { door: 'Porte', drawers: 'Tiroirs', box: 'Boîte', shelf: 'Tabl.' };
      const cur = () => {
        const c = (F().cells || def.cells || []).slice(0, gc * gr);
        while (c.length < gc * gr) c.push('');
        return c;
      };
      sect('Contenu des cases');
      note('Cliquez sur une case pour changer ce qu’elle contient : vide, bloc porte, bloc 2 tiroirs, boîte, tablette.');
      const cellBtns = [], sync = () => {
        const c = cur();
        cellBtns.forEach((b, i) => {
          b.textContent = NAMES[c[i]] || '—';
          b.classList.toggle('on', !!c[i]);
        });
      };
      const gridEl = el('div', { class: 'cell-grid', style: { gridTemplateColumns: 'repeat(' + gc + ', 1fr)' } });
      for (let i = 0; i < gc * gr; i++) {
        const b = btn('', () => {
          const c = cur();
          c[i] = KINDS[(KINDS.indexOf(c[i] || '') + 1) % KINDS.length];
          F().cells = c;
          M.commit();
          sync();
        });
        cellBtns.push(b);
        gridEl.append(b);
      }
      P.append(gridEl);
      sync();
      refreshers.push(sync);
      actions(btn('Vider toutes les cases', () => {
        F().cells = new Array(gc * gr).fill('');
        M.commit();
        sync();
      }));
    }
    sect('Actions');
    if (def.fitLevel) {
      note('L’escalier monte de la hauteur du niveau, dalle comprise. Créez la trémie pour ouvrir le plancher de l’étage au-dessus.');
      actions(btn('Créer la trémie à l’étage', () => {
        const x = F(), up = M.state.levels[M.state.cur + 1];
        if (!up) return UI.toast('Ajoutez d’abord un étage (bouton « ＋ Étage » en haut du plan)');
        up.furniture.push({ id: U.uid(), type: 'tremie', x: x.x, y: x.y, rot: x.rot, w: x.w, d: x.d, h: 0.01, elev: 0, color: '#888888' });
        M.commit();
        UI.toast('Trémie créée sur « ' + up.name + ' »');
      }));
    }
    actions(btn('Dupliquer', () => M.duplicateSel()), btn('Supprimer', () => M.removeSel(), 'danger'));
    if (!def.hole) actions(btn('Enregistrer dans « Mes meubles »', () => UI.furnitureDialog({ from: F() })));
  }

  // --- pièce
  const swatchCache = new Map();
  function floorSwatch(type, col) {
    const k = type + col;
    if (!swatchCache.has(k)) swatchCache.set(k, X.swatch(type, col, 72));
    return swatchCache.get(k);
  }
  function roomPanel() {
    const R = () => M.selRoom(), S = () => M.roomStyle(R()), seed = () => {
      const r = R();
      return r ? M.ensureSeed(r) : {};
    };
    const r0 = R();
    head(S().name || 'Pièce', 'Surface intérieure : ' + U.fmtArea(r0.area));
    const areaP = P.querySelector('.p-head p');
    refreshers.push(() => {
      const r = R();
      if (r && areaP) areaP.textContent = 'Surface intérieure : ' + U.fmtArea(r.area);
    });
    const nameInp = text('Nom', () => S().name, (v) => {
      seed().name = v;
    }, { list: ROOM_NAMES, placeholder: 'Séjour, Chambre…', after: rebuild });
    UI._focusName = () => nameInp.focus();

    check('Hors surface habitable', () => S().ext, (v) => {
      const s = seed();
      if (v) s.ext = true;
      else delete s.ext;
    });
    note('À cocher pour un balcon, une terrasse ou une gaine : pas de plafond, et la pièce ne compte pas dans le total.');

    sect('Sol');
    const chips = el('div', { class: 'chips' });
    for (const fl of X.FLOORS)
      chips.append(el('button', { type: 'button', class: 'chip' + (S().floor === fl.id ? ' on' : ''), title: fl.name, onclick: () => {
        const s = seed();
        s.floor = fl.id;
        s.floorColor = fl.color;
        M.commit();
        rebuild();
      } }, el('img', { src: floorSwatch(fl.id, fl.color), alt: '' }), fl.name));
    P.append(chips);
    color('Teinte', () => S().floorColor, (c) => {
      seed().floorColor = c;
    }, FLOOR_COLORS, { noLive: true });
    check('Tourner le motif de 90°', () => S().floorRot, (v) => {
      seed().floorRot = v;
    });

    if (!S().ext) {
      sect('Plafond');
      color('Peinture', () => S().ceilColor || M.DEFAULT_CEIL, (c) => {
        seed().ceilColor = c;
      }, WALL_COLORS);
      note('Le plafond se voit en 3D dans le mode « Visite ».');
    }

    sect('Murs de la pièce');
    color('Repeindre tous les murs', () => {
      const r = R();
      if (!r) return null;
      let c = null;
      for (const e of r.edges) {
        const w = M.wallById(e.wall), v = w && w['color' + e.side];
        if (c === null) c = v;
        else if (c !== v) return null;
      }
      return c;
    }, (c) => {
      const r = R();
      if (r) M.paintRoom(r, c);
    }, WALL_COLORS);
    note('Pour ne peindre qu’un seul mur, cliquez-le dans le plan ou en 3D.');
    actions(btn('Visiter cette pièce en 3D', () => {
      const r = R();
      if (!r || !V.ok) return;
      if (UI.view === '2d') UI.setView('split');
      V.setMode('walk', r.label);
    }));
  }

  // ------------------------------------------------------------------ catalogue
  const thumbCache = new Map();
  let thumbQueue = [], thumbRaf = 0;
  const thumbKey = (d) => [d.id, d.base || '', d.pieces ? JSON.stringify(d.pieces) : '', d.w, d.d, d.h, d.c1, d.c2].join('|');
  const asFurn = (d) => ({ type: d.id, x: 0, y: 0, rot: 0, w: d.w, d: d.d, h: d.h, color: d.c1, color2: d.c2 });
  function icon2d(d) {
    const S = 96, cv = el('canvas', { width: S, height: S }), ctx = cv.getContext('2d'), f = asFurn(d);
    const k = (S - 20) / Math.max(f.w, f.d);
    ctx.translate(S / 2, S / 2);
    ctx.scale(k, k);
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
  function setThumb(img, d) {
    const k = thumbKey(d), hit = thumbCache.get(k);
    if (hit) {
      img.src = hit;
      return;
    }
    img.src = icon2d(d);
    thumbWait.set(img, { img, d, k });
    thumbWatch.observe(img);
  }
  // emplacement libre le plus proche du centre de la vue : dans une pièce, sans chevaucher un autre meuble
  function freeSpot(def) {
    const c = E.centerWorld();
    if (def && def.wall) return c;
    const w = (def && def.w) || 0.6, d = (def && def.d) || 0.6, flat = !!(def && def.flat);
    const boxes = flat ? [] : M.furniture.filter((f) => !(C.get(f.type) || {}).flat && (f.elev || 0) < 1.2).map((f) => U.bbox(M.furnCorners(f)));
    const rooms = M.derived.rooms;
    const inside = (q, r) => U.inPoly(q, r.inner) && !r.holes.some((h) => h.inner.length > 2 && U.inPoly(q, h.inner));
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
  function card(d) {
    const img = el('img', { class: 'thumb', alt: '', draggable: 'false' });
    setThumb(img, d);
    const c = el('div', { class: 'card', draggable: 'true', title: d.name + ' — ' + cm(d.w) + ' × ' + cm(d.d) + ' × ' + cm(d.h) + ' cm\nCliquez pour l’ajouter, ou glissez-le dans le plan' }, img, el('span', null, d.name));
    c.addEventListener('click', () => E.place(d.id, freeSpot(d)));
    c.addEventListener('dragstart', (e) => {
      S3D.dragType = d.id;
      e.dataTransfer.setData('text/plain', d.id);
      e.dataTransfer.effectAllowed = 'copy';
    });
    c.addEventListener('dragend', () => {
      S3D.dragType = null;
    });
    if (d.custom) {
      const stop = (fn) => (e) => {
        e.stopPropagation();
        fn();
      };
      c.append(el('div', { class: 'card-act' },
        S3D.Lib.get(d.id) || S3D.Lib.isStruct(d.id) ? null : el('button', { type: 'button', title: 'Garder dans ma bibliothèque, pour tous mes plans', onclick: stop(() => {
          const ok = S3D.Lib.put(C.customModel(d.id));
          renderCatalog();
          UI.toast(ok ? '« ' + d.name + ' » est maintenant disponible dans tous vos plans' : NOSAVE);
        }) }, '＋'),
        el('button', { type: 'button', title: 'Modifier ce modèle', onclick: stop(() => UI.furnitureDialog({ edit: d.id })) }, '✎'),
        el('button', { type: 'button', title: 'Supprimer ce modèle', onclick: stop(() => removeCustom(d.id)) }, '×')));
    }
    return c;
  }
  const NOSAVE = 'La bibliothèque n’a pas pu être enregistrée sur cet ordinateur (stockage plein ou bloqué)';
  function removeCustom(id) {
    const cu = C.customModel(id);
    if (!cu) return;
    UI.modal('Supprimer « ' + cu.name + ' » ?', 'Ce modèle disparaîtra de « Mes meubles » pour tous vos plans. ' + (cu.pieces ? 'Les meubles déjà posés restent en place, mais prennent une forme simple.' : 'Les meubles déjà posés restent en place.'), null, [
      { label: 'Annuler' },
      { label: 'Supprimer', danger: true, action: () => {
        for (const lv of M.state.levels) for (const f of lv.furniture) if (f.type === id) f.type = cu.base;
        M.state.custom = M.state.custom.filter((c) => c.id !== id);
        const ok = S3D.Lib.remove(id);
        M.commit();
        renderCatalog();
        UI.toast(ok ? 'Modèle retiré de « Mes meubles »' : NOSAVE);
      } },
    ]);
  }
  // ---- envoyer ses meubles à quelqu'un, ou les reprendre sur un autre ordinateur
  UI.exportFurniture = function () {
    const all = C.customs().filter((d) => !S3D.Lib.isStruct(d.id));
    if (!all.length) return UI.toast('« Mes meubles » est vide : créez un meuble d’abord');
    const boxes = all.map((d) => ({ d, inp: el('input', { type: 'checkbox', checked: 'checked' }) }));
    const flip = el('button', { type: 'button', class: 'mini', onclick: () => {
      const on = !boxes.every((b) => b.inp.checked);
      for (const b of boxes) b.inp.checked = on;
    } }, 'Tout cocher / décocher');
    UI.modal('Exporter mes meubles', 'Les meubles cochés sont enregistrés dans un fichier. Pour les récupérer ailleurs : « Mes meubles », puis « Importer ».',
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
  function importFurnitureText(text) {
    const r = S3D.Lib.importJSON(text);
    renderCatalog();
    UI.toast(!r.saved ? NOSAVE : (r.added ? r.added + (r.added > 1 ? ' meubles ajoutés' : ' meuble ajouté') + ' à « Mes meubles »' : 'Aucun nouveau meuble dans ce fichier') + (r.known ? ' (' + r.known + ' déjà présent' + (r.known > 1 ? 's' : '') + ')' : ''));
  }
  UI.importFurniture = function () {
    const inp = el('input', { type: 'file', accept: '.json,application/json' });
    inp.addEventListener('change', async () => {
      if (!inp.files[0]) return;
      try {
        importFurnitureText(await inp.files[0].text());
      } catch (e) {
        UI.modal('Fichier illisible', 'Choisissez un fichier de meubles exporté par Maquetto, ou un plan Maquetto.', null);
      }
    });
    inp.click();
  };
  let customSig = '';
  const furnSig = () => JSON.stringify([M.state.custom, S3D.Lib.list()]);
  // rubriques repliées : choix gardé d'une session à l'autre ; sans choix, les enseignes démarrent repliées
  let folds = {};
  try {
    folds = JSON.parse(localStorage.getItem('simu3d.rubriques') || '{}') || {};
  } catch (e) { /* ignore */ }
  const foldOf = (cat) => (folds[cat.id] != null ? !!folds[cat.id] : !!cat.fold);
  // filtres : la recherche, la pièce et l'enseigne se combinent. Tant qu'il y en a un, toutes les rubriques concernées sont ouvertes ;
  // celles que l'on replie le restent jusqu'au prochain changement de filtre.
  const filtre = { mots: '', piece: '', enseigne: '' }, plies = new Set();
  const filtreActif = () => !!(filtre.mots || filtre.piece || filtre.enseigne);
  function filtrer(champs) {
    Object.assign(filtre, champs);
    plies.clear();
    renderCatalog();
    $('catalog').scrollTop = 0;
  }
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
  function renderCatalog() {
    const q = filtreActif(), root = $('catalog'), tous = C.list().filter((d) => d.cat !== 'perso').concat(C.customs());
    renderFiltres(tous);
    root.textContent = '';
    thumbWatch.disconnect();
    thumbWait.clear();
    customSig = furnSig();
    for (const cat of C.cats) {
      const items = tous.filter((d) => d.cat === cat.id && S3D.Filtres.convient(d, filtre));
      if (!items.length && (q || cat.id !== 'perso')) continue;
      // rubrique repliable : un clic sur son titre la plie ou la déplie
      const shut = q ? plies.has(cat.id) : foldOf(cat), title = el('button', { class: 'cat-title', type: 'button', 'aria-expanded': String(!shut) }, (shut ? '▸ ' : '▾ ') + cat.name, el('span', { class: 'cat-count' }, String(items.length)));
      title.onclick = () => {
        if (q) plies[shut ? 'delete' : 'add'](cat.id);
        else {
          folds[cat.id] = !shut;
          try {
            localStorage.setItem('simu3d.rubriques', JSON.stringify(folds));
          } catch (e) { /* ignore */ }
        }
        renderCatalog();
      };
      if (shut) {
        root.append(el('div', { class: 'cat' }, title));
        continue;
      }
      const grid = el('div', { class: 'cat-grid' });
      if (cat.id === 'perso' && !q) grid.append(el('div', { class: 'cat-tools' },
        el('button', { type: 'button', class: 'mini', title: 'Enregistrer mes meubles dans un fichier, pour les envoyer ou les garder', onclick: () => UI.exportFurniture() }, 'Exporter…'),
        el('button', { type: 'button', class: 'mini', title: 'Ajouter les meubles d’un fichier', onclick: () => UI.importFurniture() }, 'Importer…')));
      if (!items.length) grid.append(el('div', { class: 'cat-empty' }, 'Vos meubles sur mesure apparaîtront ici. Cliquez « ＋ Créer » pour en fabriquer un à vos dimensions, ou « Importer… » pour en reprendre d’un fichier.'));
      for (const d of items) grid.append(card(d));
      root.append(el('div', { class: 'cat' }, title, grid));
    }
    if (!root.children.length) root.append(el('p', { class: 'hint-text' }, 'Aucun meuble ne correspond.'));
  }

  // ------------------------------------------------------------------ atelier : créer / modifier un meuble sur mesure
  UI.furnitureDialog = function (opts) {
    opts = opts || {};
    const editing = opts.edit ? C.customModel(opts.edit) : null;
    const from = opts.from || null, fromDef = from ? C.get(from.type) : null;
    const s = editing
      ? Object.assign({}, editing)
      : from
        ? { name: fromDef.name + ' (perso)', base: fromDef.base || fromDef.id, w: from.w, d: from.d, h: from.h, elev: from.elev || 0, color: from.color, color2: from.color2, pieces: fromDef.pieces }
        : Object.assign({ name: 'Mon meuble', base: 'box', w: 1, d: 0.5, h: 0.8, elev: 0, color: '#c19a6b', color2: '#33363b' }, opts.preset);
    // `compose` : assemblage de pièces du modèle ; il reste proposé dans la liste si l'on essaie une autre forme
    const compose = s.pieces || null, COMPOSE = '#pieces';
    const baseDef = () => Object.assign({}, C.get(s.base) || C.get('box'), s.pieces && S3D.Assemblage.definition(s.pieces));
    const img = el('img', { class: 'preview', alt: 'Aperçu' });
    const preview = () => {
      const d = Object.assign({}, baseDef(), { w: s.w, d: s.d, h: s.h, c1: s.color, c2: s.color2 });
      const f = { type: s.base, w: s.w, d: s.d, h: s.h, color: s.color, color2: s.color2 };
      let url = null;
      if (V.ok) try {
        url = V.thumbs([{ key: 'p', def: d, f }], 256).p;
      } catch (e) { /* aperçu 2D à la place */ }
      img.src = url || icon2d(d);
    };
    const form = el('div');
    const frow = (label, ctl) => form.append(el('div', { class: 'row' }, el('span', { class: 'lab' }, label), el('div', { class: 'ctl' }, ctl)));
    const name = el('input', { type: 'text', value: s.name, spellcheck: 'false' });
    name.addEventListener('input', () => {
      s.name = name.value;
    });
    frow('Nom', name);
    const basics = C.basics(), others = C.list().filter((d) => !d.basic && !d.hole);
    const sel = el('select', null,
      compose ? el('option', { value: COMPOSE }, 'Composée de ' + compose.liste.length + ' pièces') : null,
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
      const labels = baseDef().labels || ['Couleur'];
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
      if (!s.pieces) s.base = sel.value;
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
          const data = { name: (s.name || '').trim() || 'Mon meuble', base: s.base, w: s.w, d: s.d, h: s.h, elev: s.elev || 0, color: s.color, color2: s.color2, pieces: s.pieces || undefined };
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
          renderCatalog();
          if (!editing && !from) E.place(data.id, freeSpot(C.get(data.id)));
          else rebuild();
          UI.toast(!kept ? NOSAVE : editing ? 'Modèle mis à jour' : '« ' + data.name + ' » ajouté à Mes meubles');
        } },
      ]);
  };

  // ------------------------------------------------------------------ import d'un meuble d'après une photo (API Claude)
  // La photo part de cette page vers api.anthropic.com avec la clé de l'utilisateur ; la clé ne quitte ce navigateur que pour cet appel.
  // Appel HTTP direct (pas de SDK) : la page est faite de scripts classiques ouverts en double-clic, sans étape de construction.
  const AI_KEY = 'simu3d.cleClaude', AI_MODEL = 'simu3d.modeleClaude';
  const AI_MODELS = [ // prix en dollars par million de tokens (entrée, sortie)
    { id: 'claude-opus-5-5', name: 'Opus 5.5 — le plus précis', pin: 4, pout: 20, fb: true },
    { id: 'claude-sonnet-5-5', name: 'Sonnet 5.5 — moitié prix', pin: 2, pout: 10, fb: true },
    { id: 'claude-haiku-5-5', name: 'Haiku 5.5 — presque gratuit, moins précis', pin: 0.1, pout: 0.5 },
  ];
  const lsGet = (k) => {
    try {
      return localStorage.getItem(k) || '';
    } catch (e) {
      return '';
    }
  };
  const lsSet = (k, v) => {
    try {
      if (v) localStorage.setItem(k, v);
      else localStorage.removeItem(k);
    } catch (e) { /* ignore */ }
  };
  // réduit la photo (1568 px au plus grand côté) et la convertit en JPEG : moins de tokens, envoi plus rapide
  const photoToJpeg = (file, maxSide) => new Promise((ok, ko) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, (maxSide || 1568) / Math.max(im.naturalWidth, im.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(im.naturalWidth * k));
      cv.height = Math.max(1, Math.round(im.naturalHeight * k));
      const cx = cv.getContext('2d');
      cx.fillStyle = '#fff';
      cx.fillRect(0, 0, cv.width, cv.height);
      cx.drawImage(im, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      const data = cv.toDataURL('image/jpeg', 0.85);
      ok({ url: data, data: data.slice(data.indexOf(',') + 1) });
    };
    im.onerror = () => {
      URL.revokeObjectURL(url);
      ko(new Error('Cette image ne peut pas être lue. Essayez une photo JPEG ou PNG.'));
    };
    im.src = url;
  });
  const aiBaseList = () => C.photoBases().map((d) => ({ id: d.id, name: d.name }));
  // site en ligne avec relais (server.js) : la photo passe par le serveur, qui garde la clé
  async function aiRelay(url, kind, jpeg, hint) {
    let r;
    try {
      r = await fetch(kind === 'plan' ? url.replace(/meuble$/, 'plan') : url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(kind === 'plan' ? { image: jpeg, hint } : { image: jpeg, hint, bases: aiBaseList() }) });
    } catch (e) {
      throw new Error('Connexion au serveur impossible : vérifiez l’accès à Internet.');
    }
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || !j.out) throw new Error((j && j.error) || 'Le serveur a refusé la demande (' + r.status + ').');
    return { out: j.out, cost: null };
  }
  // application de bureau : la clé est rangée par l'application et l'appel à Claude part d'elle, pas de la page
  async function aiApp(app, kind, model, jpeg, hint) {
    const r = await app.analyse({ kind, model: model.id, image: jpeg, hint, bases: kind === 'plan' ? undefined : aiBaseList() });
    if (!r || !r.out) throw new Error((r && r.error) || 'L’analyse a échoué.');
    const used = AI_MODELS.find((m) => m.id === r.model) || model, us = r.usage || {};
    return { out: r.out, cost: ((us.input_tokens || 0) * used.pin + (us.output_tokens || 0) * used.pout) / 1e6 };
  }
  const aiError = (status, j) => {
    const msg = (j && j.error && j.error.message) || '';
    if (status === 401) return 'Clé refusée par Claude : vérifiez-la (bouton « Changer la clé »).';
    if (/credit balance/i.test(msg)) return 'Plus de crédit sur ce compte Claude : ajoutez-en dans la Console (Billing).';
    if (status === 429) return 'Trop de demandes pour l’instant : réessayez dans une minute.';
    if (status >= 500) return 'Le service Claude est indisponible pour l’instant : réessayez plus tard.';
    return 'Demande refusée (' + status + ')' + (msg ? ' : ' + msg : '');
  };
  async function aiFurniture(key, model, kind, jpeg, hint) {
    const send = (fallback) => {
      const headers = { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' };
      const body = kind === 'plan' ? S3D_PHOTO.planParams(model.id, jpeg, hint) : S3D_PHOTO.params(model.id, jpeg, hint, aiBaseList());
      if (fallback) { // si le modèle refuse la demande, l'API la repasse d'elle-même à un autre modèle
        headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
        body.fallbacks = 'default';
      }
      return fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body) });
    };
    let r;
    try {
      r = await send(!!model.fb);
      if (r.status === 400 && model.fb) r = await send(false);
    } catch (e) {
      throw new Error('Connexion à Claude impossible : vérifiez l’accès à Internet.');
    }
    const j = await r.json().catch(() => null);
    if (!r.ok || !j) throw new Error(aiError(r.status, j));
    if (j.stop_reason === 'refusal') throw new Error('Claude n’a pas voulu analyser cette photo. Essayez-en une autre.');
    if (j.stop_reason !== 'end_turn') throw new Error('Réponse incomplète de Claude : réessayez.');
    const blk = (j.content || []).find((b) => b.type === 'text');
    let out = null;
    try {
      out = JSON.parse(blk.text);
    } catch (e) {
      throw new Error('Réponse illisible de Claude : réessayez.');
    }
    const used = AI_MODELS.find((m) => m.id === j.model) || model, u = j.usage || {};
    return { out, cost: ((u.input_tokens || 0) * used.pin + (u.output_tokens || 0) * used.pout) / 1e6 };
  }
  // Clé protégée par mot de passe, pour une mise en ligne : la clé est chiffrée (AES-GCM, clé dérivée du mot de passe par PBKDF2)
  // dans js/cle-protegee.js. Sans le mot de passe, le fichier ne donne pas la clé ; sa solidité est celle du mot de passe.
  const b64 = (buf) => btoa(String.fromCharCode.apply(null, new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const pwKey = async (pw, salt, iter) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
    await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  async function lockKey(key, pw) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iter = 600000;
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await pwKey(pw, salt, iter), new TextEncoder().encode(key));
    return { v: 1, iter, salt: b64(salt), iv: b64(iv), data: b64(data) };
  }
  async function unlockKey(box, pw) {
    try {
      const k = await pwKey(pw, unb64(box.salt), box.iter);
      return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, k, unb64(box.data)));
    } catch (e) {
      throw new Error('Mot de passe incorrect.');
    }
  }
  UI.lockDialog = function () {
    const form = el('div');
    const frow = (label, ctl) => form.append(el('div', { class: 'row' }, el('span', { class: 'lab' }, label), el('div', { class: 'ctl' }, ctl)));
    const mk = (ph) => el('input', { type: 'password', placeholder: ph, autocomplete: 'off', spellcheck: 'false' });
    const key = mk('sk-ant-…'), p1 = mk('12 caractères au moins'), p2 = mk('le même');
    frow('Clé API Claude', key);
    frow('Mot de passe', p1);
    frow('Encore une fois', p2);
    const status = el('p', { class: 'ai-status', role: 'status' }, 'Choisissez une longue phrase : c’est elle seule qui protège la clé.');
    form.append(status);
    const bad = (t) => {
      status.textContent = t;
      status.classList.add('bad');
    };
    UI.modal('Protéger la clé par un mot de passe',
      'Pour mettre Maquetto en ligne : la clé est chiffrée dans un fichier. Les personnes à qui vous donnez le mot de passe peuvent importer des photos sur votre compte ; les autres non.',
      form, [
        { label: 'Annuler' },
        { label: 'Créer le fichier', primary: true, action: () => {
          const k = key.value.trim(), pw = p1.value;
          if (!k) bad('Collez la clé API Claude.');
          else if (pw.length < 12) bad('Mot de passe trop court : 12 caractères au moins.');
          else if (pw !== p2.value) bad('Les deux mots de passe sont différents.');
          else if (!window.crypto || !crypto.subtle) bad('Ce navigateur ne permet pas le chiffrement ici.');
          else lockKey(k, pw).then((box) => {
            U.download('cle-protegee.js', '// Clé API Claude chiffrée par mot de passe (créée par Maquetto). Ne contient pas la clé en clair.\nwindow.S3D_CLE = ' + JSON.stringify(box) + ';\n', 'text/javascript');
            UI.closeModal();
            UI.toast('Fichier créé : remplacez js/cle-protegee.js par ce fichier avant la mise en ligne');
          }, () => bad('Le chiffrement a échoué.'));
          return false;
        } },
      ]);
  };
  function aiDialog(cfg) {
    const relay = window.S3D_RELAIS || '', appMode = window.S3D_APP || null;
    let shot = null, busy = false, hasKey = false;
    const form = el('div');
    const frow = (label, ctl) => form.append(el('div', { class: 'row' }, el('span', { class: 'lab' }, label), el('div', { class: 'ctl' }, ctl)));
    const img = el('img', { class: 'preview', alt: 'Photo choisie' });
    const status = el('p', { class: 'ai-status', role: 'status' }, cfg.empty);
    const say = (t, bad) => {
      status.textContent = t;
      status.classList.toggle('bad', !!bad);
    };
    const file = el('input', { type: 'file', accept: 'image/*' });
    file.addEventListener('change', async () => {
      shot = null;
      img.removeAttribute('src');
      if (!file.files[0]) return;
      try {
        shot = await photoToJpeg(file.files[0], cfg.maxSide);
        img.src = shot.url;
        say('Image prête. Cliquez « ' + cfg.go + ' ».');
      } catch (e) {
        say(e.message, true);
      }
    });
    frow(cfg.fileLabel, file);
    const hint = el('input', { type: 'text', placeholder: cfg.hintPh, spellcheck: 'false' });
    frow('Cote connue', hint);
    const sel = el('select', null, AI_MODELS.map((m) => el('option', { value: m.id }, m.name)));
    sel.value = AI_MODELS.some((m) => m.id === lsGet(AI_MODEL)) ? lsGet(AI_MODEL) : AI_MODELS[0].id;
    if (!relay) frow('Modèle', sel);
    const locked = window.S3D_CLE || null; // clé chiffrée fournie avec le site : on demande le mot de passe
    const key = el('input', { type: 'password', placeholder: locked ? 'mot de passe' : 'sk-ant-…', autocomplete: 'off', spellcheck: 'false' });
    const keyRow = el('div', { class: 'ai-key' });
    const drawKey = () => {
      keyRow.textContent = '';
      if (appMode ? hasKey : lsGet(AI_KEY)) keyRow.append(el('span', null, 'Enregistrée sur cet ordinateur'), el('button', { type: 'button', class: 'mini', onclick: () => {
        if (appMode) {
          hasKey = false;
          appMode.forgetKey();
        } else lsSet(AI_KEY, '');
        drawKey();
      } }, locked ? 'Oublier' : 'Changer la clé'));
      else keyRow.append(key, locked || appMode ? null : el('button', { type: 'button', class: 'mini', title: 'Pour une mise en ligne : chiffrer la clé par un mot de passe', onclick: () => UI.lockDialog() }, 'Protéger…'));
    };
    drawKey();
    if (appMode) appMode.keyState().then((st) => {
      hasKey = !!(st && st.has);
      drawKey();
    });
    if (!relay) frow(locked ? 'Mot de passe' : 'Clé API Claude', keyRow);
    form.append(status);
    const run = async () => {
      if (busy) return;
      if (!shot) return say('Choisissez d’abord une image.', true);
      let k = relay ? 'relais' : appMode ? (hasKey ? 'app' : '') : lsGet(AI_KEY);
      if (!k) {
        const typed = locked ? key.value : key.value.trim();
        if (!typed) return say(locked ? 'Tapez le mot de passe.' : 'Collez votre clé API Claude (Console Claude, rubrique API keys).', true);
        if (appMode) try {
          await appMode.setKey(typed);
          hasKey = true;
          k = 'app';
          drawKey();
        } catch (e) {
          return say('La clé n’a pas pu être enregistrée.', true);
        }
        else if (locked) try {
          k = await unlockKey(locked, typed);
        } catch (e) {
          return say(e.message, true);
        }
        else k = typed;
      }
      const model = AI_MODELS.find((m) => m.id === sel.value) || AI_MODELS[0];
      busy = true;
      say(cfg.wait);
      try {
        const { out, cost } = relay ? await aiRelay(relay, cfg.kind, shot.data, hint.value.trim()) : appMode ? await aiApp(appMode, cfg.kind, model, shot.data, hint.value.trim()) : await aiFurniture(k, model, cfg.kind, shot.data, hint.value.trim());
        if (!relay) {
          if (!appMode) lsSet(AI_KEY, k);
          lsSet(AI_MODEL, model.id);
        }
        if (!UI.modalOpen() || !status.isConnected) return; // fenêtre fermée entre-temps
        const done = cfg.onResult(out);
        UI.toast(cost == null ? done : done + ' — coût ≈ ' + (cost < 0.01 ? 'moins de 0,01' : cost.toFixed(2).replace('.', ',')) + ' $');
      } catch (e) {
        say(e.message, true);
      } finally {
        busy = false;
      }
    };
    UI.modal(cfg.title,
      cfg.sub + (relay ? '' : ' ' + cfg.costNote),
      el('div', { class: 'furn-form' }, form, img), [
        { label: 'Annuler' },
        { label: cfg.go, primary: true, action: () => {
          run();
          return false;
        } },
      ]);
  }
  UI.photoDialog = () => aiDialog({
    kind: 'meuble', title: 'Créer un meuble d’après une photo', go: 'Analyser la photo', fileLabel: 'Photo', hintPh: 'ex. largeur 120 cm',
    sub: 'Claude regarde la photo et modélise le meuble pièce par pièce, en version simplifiée, avec ses dimensions estimées. Vous vérifiez avant de créer le meuble.',
    costNote: 'Une analyse coûte de quelques centimes à 0,50 $ sur le compte de la clé, selon la complexité du meuble.',
    empty: 'Choisissez une photo où le meuble est entier et bien visible.', wait: 'Analyse en cours… (20 secondes à 2 minutes)',
    onResult: (out) => {
      const base = C.get(out.base) || C.get('box'), hex = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c.toLowerCase() : d);
      const n = (v, lo, hi, d) => (v > 0 || (lo === 0 && v === 0) ? U.clamp(v, lo, hi) : d * 100) / 100;
      UI.furnitureDialog({
        preset: { name: (out.name || '').trim() || base.name, base: base.id, w: n(out.width_cm, 1, 2000, base.w), d: n(out.depth_cm, 1, 2000, base.d), h: n(out.height_cm, 1, 1000, base.h), elev: n(out.elev_cm, 0, 1000, 0), color: hex(out.color, base.c1), color2: hex(out.color2, base.c2 || base.c1), pieces: S3D.Assemblage.depuisClaude(out) },
        note: 'Proposition de Claude (confiance ' + (out.confidence || 'moyenne') + ' sur les dimensions)' + (out.note ? ' — ' + out.note : '') + ' Corrigez les cotes si besoin, puis créez le meuble.',
      });
      return 'Photo analysée';
    },
  });
  // ---- plan d'après une image : murs redressés et raccordés, puis ouvertures et noms de pièces
  function applyPlan(out) {
    const r = S3D.planFromImage(out);
    E.fit();
    if (V.ok) V.fit();
    return r;
  }
  UI.planDialog = () => aiDialog({
    kind: 'plan', title: 'Créer le plan d’après une image', go: 'Analyser le plan', fileLabel: 'Image du plan', hintPh: 'ex. le séjour fait 339 cm de large', maxSide: 2400,
    sub: 'Claude relève les murs, les portes, les fenêtres et le nom des pièces d’un plan (photo, scan ou capture d’écran), pour un niveau. Le plan actuel sera remplacé ; vos meubles sur mesure sont conservés.',
    costNote: 'Une analyse coûte environ 0,20 à 0,50 $ sur le compte de la clé.',
    empty: 'Choisissez l’image d’un plan vu de dessus. Donnez une cote connue : l’échelle en dépend.', wait: 'Analyse en cours… (30 secondes à 2 minutes)',
    onResult: (out) => {
      const { nw, no } = applyPlan(out);
      UI.modal('Plan créé d’après l’image', nw + ' murs et ' + no + ' ouvertures placés. Confiance de Claude sur les dimensions : ' + (out.confidence || 'moyenne') + '.',
        el('div', null,
          out.scale_source ? el('p', null, 'Échelle : ' + out.scale_source) : null,
          out.note ? el('p', null, 'À vérifier : ' + out.note) : null,
          el('p', null, 'Comparez quelques cotes avec vos mesures. Si tout le plan est trop grand ou trop petit, utilisez « Ajuster l’échelle… » (panneau Projet) ; un double-clic sur une cote corrige un mur.')), [{ label: 'Fermer', primary: true }]);
      return 'Plan créé';
    },
  });

  // ------------------------------------------------------------------ niveaux
  function renderLevels() {
    const root = $('levels');
    root.textContent = '';
    M.state.levels.forEach((lv, i) => {
      root.append(el('button', { type: 'button', class: i === M.state.cur ? 'on' : '', title: 'Afficher ce niveau', onclick: () => M.setLevel(i) }, lv.name));
    });
    root.append(el('button', { type: 'button', class: 'add', title: 'Ajouter un étage au-dessus', onclick: addLevelDialog }, '＋ Étage'));
    $('levelMode').hidden = M.state.levels.length < 2;
  }
  function addLevelDialog() {
    const pick = (mode) => () => {
      UI.closeModal();
      M.addLevel(mode);
      UI.toast('Étage ajouté — le niveau du dessous reste visible en filigrane');
    };
    UI.modal('Ajouter un étage', 'Le nouvel étage est posé au-dessus du dernier niveau. Partir de :', el('div', { class: 'choice' },
      el('button', { type: 'button', onclick: pick('outer') }, el('b', null, 'Les murs extérieurs du niveau affiché'), el('span', null, 'Même enveloppe, intérieur libre : le cas le plus courant pour une maison ou un duplex.')),
      el('button', { type: 'button', onclick: pick('all') }, el('b', null, 'Tous les murs du niveau affiché'), el('span', null, 'Recopie aussi les cloisons, sans les portes ni les meubles.')),
      el('button', { type: 'button', onclick: pick('empty') }, el('b', null, 'Un étage vide'), el('span', null, 'Pour une mezzanine ou un plan complètement différent.'))),
    [{ label: 'Annuler' }]);
  }

  // ------------------------------------------------------------------ vues
  UI.view = 'split';
  UI.setView = function (v) {
    UI.view = v;
    $('views').className = v === '2d' ? 'v2d' : v === '3d' ? 'v3d' : 'vsplit';
    for (const b of $('viewSeg').children) b.classList.toggle('on', b.dataset.view === v);
    if (V.ok) V.setVisible(v !== '2d');
    try {
      localStorage.setItem('simu3d.vue', v);
    } catch (e) { /* ignore */ }
  };

  function updateStatus() {
    $('hint').textContent = V.ok && V.mode === 'walk' && S3D.activePane === '3d' ? 'Visite : flèches ou ZQSD pour avancer, glisser pour regarder, Échap pour revenir à la maquette' : E.hint();
    const n = M.state.levels.length, a = M.totalArea();
    let all = 0;
    for (let i = 0; i < n; i++) all += M.totalArea(i);
    $('areaTotal').textContent = n > 1 ? M.level.name + ' : ' + U.fmtArea(a) + ' · total ' + U.fmtArea(all) : 'Surface : ' + U.fmtArea(a);
  }
  function updateTools() {
    for (const b of $('tools').children) b.classList.toggle('on', b.dataset.tool === E.tool);
  }
  function updateHistory() {
    $('btnUndo').disabled = !M.canUndo();
    $('btnRedo').disabled = !M.canRedo();
  }

  function helpDialog() {
    const k = (s) => el('kbd', null, s), rows = [];
    const add = (keys, txt) => rows.push(el('div', null, keys), el('div', null, txt));
    const h = (t) => rows.push(el('h4', null, t));
    h('Dessiner le logement');
    add(k('M'), 'Outil Mur : cliquez point par point. Tapez une longueur (350 = 350 cm, 3,5 = 3,5 m) puis Entrée pour un mur exact.');
    add(k('P'), 'Outil Pièce : glissez un rectangle, les dimensions affichées sont les dimensions intérieures.');
    add('Double-clic', 'sur une cote du plan pour saisir la mesure exacte relevée chez vous.');
    add('Longueur d’un mur', 'Sélectionnez-le : « Côté… » est la mesure intérieure, de mur à mur, celle du mètre ruban. Les murs voisins suivent en restant parallèles.');
    add(k('Alt'), 'maintenu : désactive l’aimantation pendant un tracé ou un déplacement.');
    h('Meubler');
    add('Clic / glisser', 'un meuble du catalogue pour le poser ; il se plaque seul contre les murs.');
    add(k('R'), 'Tourner le meuble sélectionné de 90° (Maj+R dans l’autre sens). Les poignées du plan le redimensionnent et le pivotent.');
    add([k('Ctrl'), ' ', k('D')], 'Dupliquer la sélection.');
    add(k('Suppr'), 'Supprimer la sélection.');
    add('Flèches', 'Décaler le meuble sélectionné d’un pas de grille.');
    h('Naviguer');
    add('Molette', 'Zoom. Glisser dans le vide, clic droit ou Espace + glisser : déplacer le plan.');
    add('Vue 3D', 'Glisser pour tourner, clic droit pour décaler, molette pour zoomer. Cliquez un meuble pour le sélectionner, puis glissez-le pour le déplacer. Double-clic sur un sol pour passer en visite à cet endroit.');
    add([k('Ctrl'), ' ', k('Z'), ' / ', k('Ctrl'), ' ', k('Y')], 'Annuler / rétablir. Le projet est enregistré automatiquement dans ce navigateur ; « Enregistrer » en fait un fichier à conserver.');
    UI.modal('Aide et raccourcis', null, el('div', { class: 'help-grid' }, rows));
  }

  // ------------------------------------------------------------------ init
  UI.init = function () {
    // outils
    const tools = $('tools');
    for (const t of TOOLS)
      tools.append(el('button', { type: 'button', class: 'tool', 'data-tool': t.id, title: t.tip, onclick: () => E.setTool(t.id), html: '<svg viewBox="0 0 24 24" aria-hidden="true">' + t.icon + '</svg><span>' + t.name + '</span>' }));

    // barre du haut
    const pn = $('projName');
    pn.addEventListener('change', () => {
      M.state.name = pn.value.trim() || 'Mon appartement';
      M.commit();
    });
    pn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') pn.blur();
    });
    $('btnUndo').onclick = () => M.undo();
    $('btnRedo').onclick = () => M.redo();
    $('btnSave').onclick = UI.save;
    $('btnOpen').onclick = () => $('fileOpen').click();
    $('btnNew').onclick = () =>
      UI.modal('Nouveau plan', 'Le plan actuel sera remplacé (vos meubles sur mesure sont conservés). Pensez à l’enregistrer dans un fichier si vous voulez le garder.', null, [
        { label: 'Annuler' },
        { label: 'D’après une image…', action: () => {
          UI.planDialog();
          return false;
        } },
        { label: 'Plan vide', primary: true, action: () => M.load(Object.assign(M.blank(), { custom: JSON.parse(JSON.stringify(M.state.custom || [])) })) },
      ]);
    $('btnHelp').onclick = helpDialog;
    $('btnImages').onclick = (e) => {
      e.stopPropagation();
      $('menuImages').hidden = !$('menuImages').hidden;
    };
    document.addEventListener('click', () => {
      $('menuImages').hidden = true;
    });
    for (const b of $('menuImages').children)
      b.onclick = () => {
        const name = (M.state.name || 'plan').replace(/[^\p{L}\p{N}_-]+/gu, '_');
        if (b.dataset.img === '2d') U.download(name + '_plan.png', E.toPNG());
        else if (V.ok) {
          if (UI.view === '2d') return UI.toast('Affichez la vue 3D pour l’exporter');
          U.download(name + '_3d.png', V.capture());
        }
      };
    $('fileOpen').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        if (JSON.parse(text).app === 'simu3d-meubles') return importFurnitureText(text);
        M.importJSON(text);
        const n = S3D.Lib.missing().length;
        UI.toast('Projet « ' + M.state.name + ' » ouvert' + (n ? ' — ' + n + (n > 1 ? ' meubles ne sont' : ' meuble n’est') + (n > 1 ? ' pas dans votre bibliothèque : « ＋ » sur leur vignette pour les garder' : ' pas dans votre bibliothèque : « ＋ » sur sa vignette pour le garder') : ''));
      } catch (err) {
        UI.modal('Fichier illisible', 'Ce fichier n’est pas un projet Maquetto valide.', null);
      }
    });
    $('fileBg').addEventListener('change', (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const rd = new FileReader();
      rd.onload = () => {
        const img = new Image();
        img.onload = () => {
          const c = E.centerWorld(), mpp = 10 / img.width;
          M.setBg({ src: rd.result, x: c.x - 5, y: c.y - (img.height * mpp) / 2, mpp, opacity: 0.5 });
          UI.toast('Plan importé : calibrez maintenant son échelle');
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(file);
    });

    // vues
    for (const b of $('viewSeg').children) b.onclick = () => UI.setView(b.dataset.view);
    for (const b of $('tools2d').children)
      b.onclick = () => (b.dataset.z === 'fit' ? E.fit() : E.zoom(b.dataset.z === 'in' ? 1.25 : 0.8));
    for (const b of $('modeSeg').children) b.onclick = () => V.ok && V.setMode(b.dataset.mode);
    $('wallMode').onchange = (e) => V.ok && V.setWallMode(e.target.value);
    $('levelMode').onchange = (e) => V.ok && V.setLevelMode(e.target.value);
    $('btnFit3d').onclick = () => V.ok && V.fit();
    const div = $('divider'), views = $('views');
    div.addEventListener('pointerdown', (e) => {
      div.setPointerCapture(e.pointerId);
      const move = (ev) => {
        const r = views.getBoundingClientRect();
        views.style.setProperty('--split', U.clamp(((ev.clientX - r.left) / r.width) * 100, 20, 80) + '%');
      };
      const up = () => {
        div.removeEventListener('pointermove', move);
        div.removeEventListener('pointerup', up);
      };
      div.addEventListener('pointermove', move);
      div.addEventListener('pointerup', up);
    });

    // catalogue
    $('catSearch').addEventListener('input', () => filtrer({ mots: $('catSearch').value.trim() }));
    $('catPiece').onchange = (e) => filtrer({ piece: e.target.value });
    $('catEnseigne').onchange = (e) => filtrer({ enseigne: e.target.value });
    $('catEffacer').onclick = () => {
      $('catSearch').value = '';
      filtrer({ mots: '', piece: '', enseigne: '' });
    };
    $('btnNewFurn').onclick = () => UI.furnitureDialog();
    $('btnPhotoFurn').onclick = () => UI.photoDialog();

    // modèle → interface
    M.on('select', rebuild);
    M.on('change', () => {
      for (const f of refreshers) f();
      if (document.activeElement !== pn) pn.value = M.state.name;
      if (furnSig() !== customSig) renderCatalog();
      updateStatus();
    });
    M.on('history', updateHistory);
    M.on('level', renderLevels);
    M.on('load', () => {
      renderLevels();
      renderCatalog();
    });
    M.on('tool', () => {
      updateTools();
      updateStatus();
    });
    M.on('viewmode', () => {
      for (const b of $('modeSeg').children) b.classList.toggle('on', b.dataset.mode === V.mode);
      $('walkHint').hidden = V.mode !== 'walk';
      $('wallMode').disabled = V.mode === 'walk';
      updateStatus();
    });
    M.on('cursor', (p) => {
      $('coords').textContent = 'x ' + U.fmt(p.x, 2) + ' · y ' + U.fmt(p.y, 2) + ' m';
    });
    M.on('focusname', () => UI._focusName && UI._focusName());

    let v = 'split';
    try {
      v = localStorage.getItem('simu3d.vue') || 'split';
    } catch (e) { /* ignore */ }
    UI.setView(v);
    // largeur des panneaux latéraux : bord à tirer, flèches du clavier, double-clic pour revenir à la largeur d'origine
    const app = $('app'), PANNEAUX = { gripLeft: ['--pl', 'left', 1], gripRight: ['--pr', 'right', -1] };
    let largeurs = {};
    try {
      largeurs = JSON.parse(localStorage.getItem('simu3d.largeurs') || '{}') || {};
    } catch (e) { /* ignore */ }
    for (const [id, [variable, panneau, sens]] of Object.entries(PANNEAUX)) {
      const grip = $(id), largeur = () => $(panneau).getBoundingClientRect().width;
      const poser = (px, garder) => {
        if (px == null) app.style.removeProperty(variable);
        else app.style.setProperty(variable, U.clamp(Math.round(px), 200, 640) + 'px');
        grip.setAttribute('aria-valuenow', Math.round(largeur()));
        if (!garder) return;
        largeurs[panneau] = px == null ? undefined : Math.round(largeur());
        try {
          localStorage.setItem('simu3d.largeurs', JSON.stringify(largeurs));
        } catch (e) { /* ignore */ }
      };
      if (Number.isFinite(largeurs[panneau])) poser(largeurs[panneau]);
      grip.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        grip.setPointerCapture(e.pointerId);
        const x0 = e.clientX, l0 = largeur(), move = (ev) => poser(l0 + (ev.clientX - x0) * sens);
        grip.addEventListener('pointermove', move);
        grip.addEventListener('lostpointercapture', (ev) => {
          grip.removeEventListener('pointermove', move);
          if (largeur() !== l0) poser(largeur(), true);
        }, { once: true });
      });
      grip.addEventListener('dblclick', () => poser(null, true));
      grip.addEventListener('keydown', (e) => {
        const pas = { ArrowLeft: -16, ArrowRight: 16 }[e.key];
        if (!pas) return;
        e.preventDefault();
        e.stopPropagation();
        poser(largeur() + pas * sens, true);
      });
    }
    // panneaux latéraux repliables ; l'état ("l", "r" ou "lr" pour ceux qui sont repliés) est gardé d'une session à l'autre
    const sideBtn = { left: $('toggleLeft'), right: $('toggleRight') };
    let sideOff = '';
    try {
      sideOff = localStorage.getItem('simu3d.panneaux') || '';
    } catch (e) { /* ignore */ }
    const applySides = () => {
      for (const k of ['left', 'right']) {
        const off = sideOff.includes(k[0]), b = sideBtn[k];
        app.classList.toggle('no-' + k, off);
        b.textContent = (k === 'left') === off ? '›' : '‹';
        b.title = (off ? 'Afficher' : 'Replier') + (k === 'left' ? ' le panneau des outils et des meubles' : ' le panneau des réglages');
        b.setAttribute('aria-label', b.title);
        b.setAttribute('aria-expanded', String(!off));
      }
      try {
        localStorage.setItem('simu3d.panneaux', sideOff);
      } catch (e) { /* ignore */ }
    };
    for (const k of ['left', 'right'])
      sideBtn[k].addEventListener('click', () => {
        sideOff = sideOff.includes(k[0]) ? sideOff.replace(k[0], '') : sideOff + k[0];
        applySides();
      });
    applySides();
    updateTools();
    renderLevels();
    renderCatalog();
    rebuild();
    updateHistory();
    updateStatus();
  };

  UI.save = function () {
    const name = (M.state.name || 'plan').replace(/[^\p{L}\p{N}_-]+/gu, '_');
    U.download(name + '.maquetto.json', M.exportJSON(), 'application/json');
    UI.toast('Projet enregistré dans vos téléchargements');
  };
})();
