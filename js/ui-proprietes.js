/* Interface, panneau de droite : réglages du projet, d’un mur, d’une ouverture ou d’une pièce. Ceux d’un meuble sont dans ui-meuble.js. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, X = S3D.Tex, E = S3D.Editor, V = S3D.View3D, UI = S3D.UI, el = U.el, cm = U.cm;
  const { $, WALL_COLORS, FLOOR_COLORS } = UI.base, { refreshers, vider, ajoute, cadre, head, sect, note, row, actions, btn, num, text, select, check, color } = UI.champs;

  const ROOM_NAMES = ['Séjour', 'Salon', 'Cuisine', 'Chambre', 'Chambre 2', 'Salle de bain', 'Salle d’eau', 'WC', 'Entrée', 'Couloir', 'Bureau', 'Dressing', 'Cellier', 'Buanderie', 'Balcon', 'Terrasse', 'Garage', 'Mezzanine'];

  function rebuild() {
    vider();
    const s = M.sel;
    if (s && s.kind === 'wall' && M.wallById(s.id)) wallPanel(s);
    else if (s && s.kind === 'opening' && M.openingById(s.id)) openingPanel(s.id);
    else if (s && s.kind === 'furniture' && M.furnById(s.id)) UI.furniturePanel(s.id);
    else if (s && s.kind === 'note' && M.noteById(s.id)) notePanel(s.id);
    else if (s && s.kind === 'multi' && M.selFurn().length) UI.multiPanel();
    else if (s && s.kind === 'room' && M.selRoom()) roomPanel();
    else projectPanel();
  }
  UI.rebuildProps = rebuild;

  // --- note
  function notePanel(id) {
    const N = () => M.noteById(id) || {};
    head('Note', 'Glissez-la, ou la pointe de sa flèche, dans le plan');
    const t = el('textarea', { rows: 4, maxlength: 500, 'aria-label': 'Texte de la note' }), sync = () => {
      if (document.activeElement !== t) t.value = N().texte || '';
    };
    t.addEventListener('change', () => {
      M.setNoteText(N(), t.value);
      M.commit();
    });
    sync();
    refreshers.push(sync);
    UI._focusName = () => t.focus();
    row('Texte', t, true);
    select('Taille', [['petite', 'Petite'], ['normale', 'Normale'], ['grande', 'Grande']], () => N().taille, (v) => {
      N().taille = v;
    });
    color('Fond', () => N().fond, (c) => {
      N().fond = c;
    }, M.FONDS_NOTE);
    check('Flèche', () => N().fx != null, (v) => {
      const n = N();
      if (v) Object.assign(n, { fx: n.x, fy: U.r3(n.y + 1) });
      else {
        delete n.fx;
        delete n.fy;
      }
    });
    sect('Actions');
    actions(btn('Dupliquer', () => M.duplicateSel()), btn('Supprimer', () => M.removeSel(), 'danger'));
  }

  // --- projet (aucune sélection)
  function projectPanel() {
    const st = () => M.state.settings;
    head('Projet', 'Réglages généraux');
    sect('Niveau affiché');
    text('Nom', () => M.level.name, (v) => {
      M.level.name = v || 'Niveau';
    }, { after: UI.renderLevels });
    num('Hauteur sous plafond', () => cm(M.level.height), (v) => M.setLevelHeight(v / 100), { min: 150, max: 600 });
    if (M.state.levels.length > 1)
      actions(btn('Supprimer ce niveau', () => {
        UI.modal('Supprimer « ' + M.level.name + ' » ?', 'Ses murs, ouvertures et meubles seront supprimés. Ctrl+Z pour annuler.', null, [
          { label: 'Annuler' },
          { label: 'Supprimer', danger: true, action: () => M.removeLevel(M.state.cur) },
        ]);
      }, 'danger'));

    sect('Nouveaux murs');
    num('Épaisseur', () => cm(st().wallThickness), (v) => {
      st().wallThickness = v / 100;
    }, { min: 2, max: 80 });
    select('Longueur tapée', [['axe', 'Axe du mur'], ['interieur', 'Intérieure, de mur à mur']], () => st().wallLength, (v) => {
      st().wallLength = v;
    });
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
    note('Alt coupe l’aimantation pendant un déplacement.');

    sect('Affichage du plan');
    for (const [texte, k] of [['Cotes', 'showDims'], ['Électricité', 'showElec'], ['Plomberie', 'showEau'], ['Notes', 'showNotes'], ['Chevauchements', 'showClash']]) check(texte, () => st()[k], (v) => {
      st()[k] = v;
    });

    sect('Plan à décalquer');
    const bg = M.bg;
    if (!bg) {
      note('Importez l’image d’un plan, réglez son échelle et tracez vos murs par-dessus.');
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
        UI.toast('Cliquez deux points dont vous connaissez la distance');
      }), btn('Retirer', () => M.setBg(null), 'danger'));
    }

    sect('Échelle du plan');
    note('Agrandit ou réduit tout le plan, tous niveaux compris.');
    actions(btn('Ajuster l’échelle…', scaleDialog));

    sect('Surfaces');
    const box = el('div');
    ajoute(box);
    const sync = () => {
      box.textContent = '';
      const t = el('table', { class: 'sum' }, el('tr', null, el('th'), el('th', null, 'Totale'), el('th', null, 'Loi Carrez')));
      let total = 0, carrez = 0;
      const multi = M.state.levels.length > 1;
      M.state.levels.forEach((lv, i) => {
        const rooms = M.derivedOf(i).rooms;
        if (multi) t.append(el('tr', { class: 'lv' }, el('td', { colspan: 3 }, lv.name)));
        if (!rooms.length) t.append(el('tr', null, el('td', { colspan: 3, style: { color: 'var(--muted)' } }, 'Aucune pièce fermée')));
        for (const r of rooms) {
          const ext = M.isExt(r);
          if (!ext) {
            total += r.area;
            carrez += r.carrez;
          }
          t.append(el('tr', ext ? { style: { color: 'var(--muted)' } } : null, el('td', null, ((r.seed && r.seed.name) || 'Pièce sans nom') + (ext ? ' (hors total)' : '')), el('td', null, U.fmtArea(r.area)), el('td', null, ext ? '' : U.fmtArea(r.carrez))));
        }
      });
      t.append(el('tr', { class: 'tot' }, el('td', null, 'Total'), el('td', null, U.fmtArea(total)), el('td', null, U.fmtArea(carrez))));
      box.append(t);
    };
    sync();
    refreshers.push(sync);
    note('Loi Carrez : le sol sous moins de 1,80 m de plafond et les marches ne comptent pas. C’est une estimation. Pour une vente, faites mesurer.');
    note('Cliquez une pièce pour changer son nom, son sol ou ses murs.');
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
      if (k < 0.2 || k > 5) return UI.toast('L’écart est trop grand. Vérifiez les deux longueurs.'), false;
      if (!M.rescale(k)) return true;
      E.fit();
      if (V.ok) V.fit();
      UI.toast('Plan mis à l’échelle (× ' + U.fmt(k, 3) + ')');
      return true;
    };
    for (const i of [a, b]) i.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && apply()) UI.closeModal();
    });
    UI.modal('Ajuster l’échelle du plan', 'Donnez la cote d’un mur sur le plan et sa mesure chez vous. Tous les murs changent dans le même rapport, pas les meubles.',
      el('div', null, line('Cote lue sur le plan', a), line('Mesure réelle', b)),
      [{ label: 'Annuler' }, { label: 'Appliquer', primary: true, action: apply }]);
  }

  // --- mur
  function sideLabel(id, side) {
    const r = M.wallSideRoom(id, side);
    if (r) return 'Côté ' + ((r.seed && r.seed.name) || 'pièce de ' + U.fmtArea(r.area));
    if (M.derived.wallRooms.has(id)) return 'Côté extérieur';
    // mur sans pièce : le côté se nomme d'après le plan
    const j = M.derived.joints.get(id), n = j ? (side === 'L' ? j.n : U.mul(j.n, -1)) : { x: 0, y: 0 };
    return Math.abs(n.y) >= Math.abs(n.x) ? (n.y < 0 ? 'Côté haut' : 'Côté bas') : n.x < 0 ? 'Côté gauche' : 'Côté droit';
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
    // un mur sans pièce se mesure aussi de face à face, d'un coin à l'autre
    const cote = (side) => M.wallRun(id, side) || (M.derived.wallRooms.has(id) ? null : M.faceRun(id, side));
    for (const side of ['L', 'R']) {
      if (!cote(side)) continue;
      num(sideLabel(id, side), () => {
        const r = cote(side);
        return r ? cm(r.len) : null;
      }, (v) => {
        const r = cote(side);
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
    note('« Côté… » est la mesure intérieure, de mur à mur. L’axe passe au milieu de l’épaisseur. Les murs voisins suivent.');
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
      note('Ce mur est un peu de travers. Le bouton le redresse en déplaçant le bout choisi ci-dessus.');
    }
    // une face par côté qui donne dans une pièce ; pour un mur isolé, les deux
    const cotes = ['L', 'R'].filter((s) => M.wallSideRoom(id, s) || !M.derived.wallRooms.has(id));
    sect('Vue de face');
    actions(...(sel.side === 'R' ? cotes.reverse() : cotes).map((s) => btn(cotes.length > 1 ? sideLabel(id, s) : 'Voir ce mur de face', () => UI.faceDialog(id, s))));
    note('Les meubles, les prises et les ouvertures avec leurs cotes, à imprimer à l’échelle.');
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
    note('Vous pouvez aussi cliquer la face à peindre en 3D. Gauche et droite sont vues de face.');
    const recollable = (w) => (w.a ? [w.a, w.b].filter((q) => M.joinable(q)) : []), noeuds = recollable(W()).length;
    refreshers.push(() => {
      if (recollable(W()).length !== noeuds) setTimeout(rebuild, 0);
    });
    actions(...[btn('Ajouter un nœud au milieu', () => {
      const w = W();
      if (w.a && M.splitWall(w, U.mid(w.a, w.b))) M.commit();
    }), noeuds ? btn('Retirer le nœud', () => {
      // les voisins alignés se recollent ; la sélection passe au mur qui reste
      for (const q of recollable(W())) M.joinAt(q);
      M.commit();
    }) : null, btn('Supprimer le mur', () => M.removeSel(), 'danger')].filter(Boolean));
    note('Un double-clic sur un mur y ajoute un nœud. Glissez-le ensuite pour faire un décrochement. Un double-clic sur le nœud le retire.');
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
    zones().forEach((z0, i) => cadre(() => {
      const Z = () => zones()[i] || {};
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
    }));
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
    const surfaces = (r) => 'Surface : ' + U.fmtArea(r.area) + (M.isExt(r) ? '' : ' · loi Carrez : ' + U.fmtArea(r.carrez));
    head(S().name || 'Pièce', surfaces(r0));
    const areaP = $('props').querySelector('.p-head p');
    refreshers.push(() => {
      const r = R();
      if (r && areaP) areaP.textContent = surfaces(r);
    });
    const nameInp = text('Nom', () => S().name, (v) => {
      seed().name = v;
    }, { list: ROOM_NAMES, placeholder: 'Séjour, Chambre…', after: rebuild });
    UI._focusName = () => nameInp.focus();

    check('Ne pas compter la surface', () => S().ext, (v) => {
      const s = seed();
      if (v) s.ext = true;
      else delete s.ext;
    });
    note('Pour un balcon, une terrasse ou une gaine. La pièce n’a pas de plafond et ne compte pas dans les totaux.');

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
    ajoute(chips);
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
      note('Le plafond se voit en mode « Visite ».');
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
    note('Pour un seul mur, cliquez-le dans le plan ou en 3D.');
    actions(btn('Visiter cette pièce en 3D', () => {
      const r = R();
      if (!r || !V.ok) return;
      if (UI.view === '2d') UI.setView('split');
      V.setMode('walk', r.label);
    }));
  }
})();
