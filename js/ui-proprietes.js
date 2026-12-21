/* Maquetto — interface, panneau de droite : réglages du projet, d’un mur, d’une ouverture, d’un meuble ou d’une pièce */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, X = S3D.Tex, E = S3D.Editor, V = S3D.View3D, UI = S3D.UI, el = U.el, cm = U.cm;
  const { $, colorPicker, WALL_COLORS, FURN_COLORS, FLOOR_COLORS } = UI.base;

  const ROOM_NAMES = ['Séjour', 'Salon', 'Cuisine', 'Chambre', 'Chambre 2', 'Salle de bain', 'Salle d’eau', 'WC', 'Entrée', 'Couloir', 'Bureau', 'Dressing', 'Cellier', 'Buanderie', 'Balcon', 'Terrasse', 'Garage', 'Mezzanine'];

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
  // remet à jour les champs du panneau sans le reconstruire
  UI.refreshProps = () => {
    for (const f of refreshers) f();
  };

  // --- projet (aucune sélection)
  function projectPanel() {
    const st = () => M.state.settings;
    head('Projet', 'Rien n’est sélectionné : réglages généraux');
    sect('Niveau affiché');
    text('Nom', () => M.level.name, (v) => {
      M.level.name = v || 'Niveau';
    }, { after: UI.renderLevels });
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

  // contenu d'un meuble à colonnes (caissons d'une PAX, cases d'une bibliothèque) : un aménagement tout prêt par colonne, puis case par case.
  // p.cases décrit la grille : voir formes-casiers.js et formes-pax.js
  function interieurPanel(id, def, p) {
    const X = p.cases, F = () => M.furnById(id) || {}, q = () => C.opt(F(), def);
    const larg = X.largeurs(q(), F()), n = larg.length, zones = X.zones(q(), F()), tout = X.modeles(zones), lu = () => X.mots(q(), n, zones);
    const change = (i, mot) => {
      const x = F(), l = lu();
      l[i] = mot;
      x.opt = Object.assign({}, x.opt, { [p.k]: l });
    };
    sect(X.titre);
    if (tout.length) larg.forEach((l, i) => select(X.colonne + ' ' + (i + 1) + ' (' + Math.round(l * 100) + ' cm)', [...tout, ['', 'À ma façon']], () => (tout.some(([m]) => m === lu()[i].slice(0, zones)) ? lu()[i].slice(0, zones) : ''), (mot) => {
      if (mot) change(i, mot + lu()[i].slice(zones)); // après les lettres des cases, le mot peut porter une largeur
    }));
    note(X.avis(q(), F()));
    const grille = el('div', { class: 'cell-grid', style: { gridTemplateColumns: 'repeat(' + n + ', minmax(58px, 1fr))' } });
    if (X.choixLargeur) for (let i = 0; i < n; i++) {
      const s = el('select', { 'aria-label': X.colonne + ' ' + (i + 1) + ', largeur' }, X.choixLargeur.map(([v, t]) => el('option', { value: v }, t)));
      const sync = () => {
        s.value = String(+(lu()[i] || '').slice(zones));
      };
      s.addEventListener('change', () => {
        change(i, lu()[i].slice(0, zones) + s.value);
        M.commit();
      });
      refreshers.push(sync);
      sync();
      grille.append(s);
    }
    for (let z = 0; z < zones; z++) for (let i = 0; i < n; i++) {
      const s = el('select', { 'aria-label': X.colonne + ' ' + (i + 1) + ', case ' + (z + 1) + ' en partant du haut' }, Object.entries(Array.isArray(X.contenus) ? X.contenus[z] : X.contenus).map(([v, t]) => el('option', { value: v }, t)));
      const sync = () => {
        s.value = (lu()[i] || '')[z];
        s.classList.toggle('on', s.value !== '-');
      };
      s.addEventListener('change', () => {
        const mot = lu()[i];
        change(i, mot.slice(0, z) + s.value + mot.slice(z + 1));
        M.commit();
      });
      refreshers.push(sync);
      sync();
      grille.append(s);
    }
    P.append(grille);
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
    const labels = C.couleurs(F(), def);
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
      // d'autres réglages apparaissent selon les choix faits (et selon la largeur, pour les caissons) : le panneau se refait alors
      const forme = () => {
        const q = C.opt(F(), def);
        return JSON.stringify(def.params.map((p) => [!p.si || p.si(q), p.cases && (!p.si || p.si(q)) ? [p.cases.largeurs(q, F()), p.cases.zones(q, F())] : 0]).concat(C.couleurs(F(), def)));
      }, avant = forme();
      refreshers.push(() => {
        if (M.furnById(id) && forme() !== avant) setTimeout(rebuild, 0);
      });
      for (const p of def.params) {
        if (p.cache || (p.si && !p.si(C.opt(F(), def)))) continue; // caché : gardé par un réglage calculé
        // réglage calculé (un angle, par exemple) : il lit et modifie d'autres réglages du meuble
        if (p.get) num(p.label, () => p.get(C.opt(F(), def), F()), (v) => {
          const x = F();
          x.opt = Object.assign({}, x.opt, p.set(C.opt(x, def), v));
        }, { unit: p.unit, min: p.min, max: p.max });
        else if (p.type === 'interieur') interieurPanel(id, def, p);
        else if (p.type === 'choix') select(p.label, p.options, () => C.opt(F(), def)[p.k], (v) => {
          const avant = C.opt(F(), def)[p.k];
          pset(p, p.options.find(([x]) => String(x) === v)[0]);
          if (p.effet) p.effet(F(), v, avant);
        });
        else if (p.type === 'check') check(p.label, () => pget(p), (v) => pset(p, !!v));
        else if (p.type === 'num') num(p.label, () => pget(p), (v) => pset(p, v), { unit: p.unit, min: p.min, max: p.max }); // nombre brut (un angle en degrés), sans conversion en cm
        else num(p.label, () => cm(pget(p)), (v) => pset(p, v / 100), { min: p.min, max: p.max });
      }
    }
    if (def.grid) {
      // casier à cases : chaque case peut recevoir un bloc porte, un bloc 2 tiroirs, une boîte ou une tablette
      const [gc, gr] = def.grid, KINDS = C.CASES, NAMES = { door: 'Porte', drawers: 'Tiroirs', box: 'Boîte', shelf: 'Tabl.' };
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
})();
