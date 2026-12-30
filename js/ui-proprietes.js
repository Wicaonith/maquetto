/* Interface, panneau de droite : réglages du projet, d’un mur, d’une ouverture ou d’une pièce. Ceux d’un meuble sont dans ui-meuble.js. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, X = S3D.Tex, Ha = S3D.Habillage, E = S3D.Editor, V = S3D.View3D, UI = S3D.UI, el = U.el, cm = U.cm;
  const { $, WALL_COLORS, FLOOR_COLORS, ligne, avecUnite } = UI.base, { refreshers, vider, ajoute, cadre, head, sect, note, row, actions, btn, num, text, select, check, color } = UI.champs;

  const ROOM_NAMES = ['Séjour', 'Salon', 'Cuisine', 'Chambre', 'Chambre 2', 'Salle de bain', 'Salle d’eau', 'WC', 'Entrée', 'Couloir', 'Bureau', 'Dressing', 'Cellier', 'Buanderie', 'Balcon', 'Terrasse', 'Garage', 'Mezzanine'];

  // panneau de chaque sorte de sélection : [ce qui est choisi existe encore, panneau à montrer]
  const PANNEAUX = {
    wall: [(s) => M.wallById(s.id), (s) => wallPanel(s)],
    opening: [(s) => M.openingById(s.id), (s) => openingPanel(s.id)],
    furniture: [(s) => M.furnById(s.id), (s) => UI.furniturePanel(s.id)],
    note: [(s) => M.noteById(s.id), (s) => notePanel(s.id)],
    multi: [() => M.selFurn().length, () => UI.multiPanel()],
    room: [() => M.selRoom(), () => roomPanel()],
  };
  /** Refait le panneau de droite d'après la sélection. Sans sélection, ou si l'objet choisi n'existe plus : les réglages du projet. */
  function rebuild() {
    vider();
    const s = M.sel, p = s && PANNEAUX[s.kind];
    if (p && p[0](s)) p[1](s);
    else projectPanel();
  }
  UI.rebuildProps = rebuild;

  // --- note
  // texte de la note, sa taille, son fond, sa flèche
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
  const st = () => M.state.settings;
  const AFFICHAGES = [['Cotes', 'showDims'], ['Électricité', 'showElec'], ['Plomberie', 'showEau'], ['Notes', 'showNotes'], ['Chevauchements', 'showClash']];
  // réglages du projet, quand rien n'est choisi
  function projectPanel() {
    head('Projet', 'Réglages généraux');
    niveauAffiche();
    nouveauxMurs();
    grilleEtAffichage();
    planADecalquer();
    sect('Échelle du plan');
    note('Agrandit ou réduit tout le plan, tous niveaux compris.');
    actions(btn('Ajuster l’échelle…', scaleDialog));
    surfaces();
  }
  // nom et hauteur du niveau affiché ; il se supprime s'il en reste un autre
  function niveauAffiche() {
    sect('Niveau affiché');
    text('Nom', () => M.level.name, (v) => {
      M.level.name = v || 'Niveau';
    }, { after: UI.renderLevels });
    num('Hauteur sous plafond', () => cm(M.level.height), (v) => M.setLevelHeight(v / 100), { min: 150, max: 600 });
    if (M.state.levels.length < 2) return;
    actions(btn('Supprimer ce niveau', () => {
      UI.modal('Supprimer « ' + M.level.name + ' » ?', 'Ses murs, ouvertures et meubles seront supprimés. Ctrl+Z pour annuler.', null, [
        { label: 'Annuler' },
        { label: 'Supprimer', danger: true, action: () => M.removeLevel(M.state.cur) },
      ]);
    }, 'danger'));
  }
  // épaisseur et peinture des murs à venir, et ce que mesure une longueur tapée
  function nouveauxMurs() {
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
  }
  // pas de la grille, aimantation, et ce que le plan montre
  function grilleEtAffichage() {
    sect('Grille et aimantation');
    select('Pas de la grille', [['0.01', '1 cm'], ['0.05', '5 cm'], ['0.1', '10 cm'], ['0.25', '25 cm'], ['0.5', '50 cm']], () => st().grid, (v) => {
      st().grid = parseFloat(v);
    });
    check('Aimantation', () => st().snap, (v) => {
      st().snap = v;
    });
    note('Alt coupe l’aimantation pendant un déplacement.');
    sect('Affichage du plan');
    for (const [texte, k] of AFFICHAGES) check(texte, () => st()[k], (v) => {
      st()[k] = v;
    });
  }
  // image d'un plan posée sous le tracé : son opacité, son échelle
  function planADecalquer() {
    sect('Plan à décalquer');
    const bg = M.bg;
    if (!bg) {
      note('Importez l’image d’un plan, réglez son échelle et tracez vos murs par-dessus.');
      actions(btn('Importer une image…', () => $('fileBg').click()));
      return;
    }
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
  // surfaces pièce par pièce, niveau par niveau ; une pièce hors total est grisée et ne compte pas
  function tableSurfaces() {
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
    return t;
  }
  // tableau des surfaces, tenu à jour quand le plan change
  function surfaces() {
    sect('Surfaces');
    const box = el('div');
    ajoute(box);
    const sync = () => box.replaceChildren(tableSurfaces());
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
    // met le plan à l'échelle : la longueur relevée sur le plan devient la vraie ; rend false pour garder la fenêtre ouverte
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
      el('div', null, ligne('Cote lue sur le plan', avecUnite(a)), ligne('Mesure réelle', avecUnite(b))),
      [{ label: 'Annuler' }, { label: 'Appliquer', primary: true, action: apply }]);
  }

  // --- mur
  // nom d'un côté du mur : la pièce où il donne, « extérieur », ou sa place sur le plan
  function sideLabel(id, side) {
    const r = M.wallSideRoom(id, side);
    if (r) return 'Côté ' + ((r.seed && r.seed.name) || 'pièce de ' + U.fmtArea(r.area));
    if (M.derived.wallRooms.has(id)) return 'Côté extérieur';
    // mur sans pièce : le côté se nomme d'après le plan
    const j = M.derived.joints.get(id), n = j ? (side === 'L' ? j.n : U.mul(j.n, -1)) : { x: 0, y: 0 };
    return Math.abs(n.y) >= Math.abs(n.x) ? (n.y < 0 ? 'Côté haut' : 'Côté bas') : n.x < 0 ? 'Côté gauche' : 'Côté droit';
  }
  let wallEnd = 'end', wallEndFor = null; // bout qui bouge quand on saisit une longueur ('end' = droite / bas), choisi mur par mur
  const autreBout = () => wallEnd === 'start';
  const mur = (id) => M.wallById(id) || {};
  // vrai si le mur va plutôt de gauche à droite sur le plan
  const couche = (id) => {
    const w = mur(id);
    return !w.a || Math.abs(w.b.x - w.a.x) >= Math.abs(w.b.y - w.a.y);
  };
  // panneau d'un mur ; sel.side : la face cliquée, s'il y en a une
  function wallPanel(sel) {
    const id = sel.id;
    head('Mur', 'Glissez le mur, ou ses extrémités, dans le plan');
    if (wallEndFor !== id) {
      wallEndFor = id;
      wallEnd = 'end';
    }
    longueursMur(id);
    redressementMur(id);
    facesMur(sel);
    dimensionsMur(id);
    habillageMur(sel);
    noeudsMur(id);
  }
  // longueurs : la cote intérieure de chaque côté (celle du mètre ruban), puis l'axe du mur
  function longueursMur(id) {
    const W = () => mur(id);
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
        if (r) M.setRunLength(r, v / 100, autreBout());
      }, { min: 5, max: 9000 });
    }
    num('Axe du mur', () => (W().a ? cm(M.wallLen(W())) : null), (v) => W().a && M.setWallLength(W(), v / 100, autreBout()), { min: 5, max: 9000 });
    select('Bout qui bouge', couche(id) ? [['end', 'À droite'], ['start', 'À gauche']] : [['end', 'En bas'], ['start', 'En haut']], () => wallEnd, (v) => {
      wallEnd = v;
    });
    note('« Côté… » est la mesure intérieure, de mur à mur. L’axe passe au milieu de l’épaisseur. Les murs voisins suivent.');
  }
  // le bouton de redressement apparaît ou disparaît dès que le mur change d'état, sans attendre une nouvelle sélection
  function redressementMur(id) {
    const W = () => mur(id), skewed = !!W().a && M.wallSkew(W()) > 0.002;
    refreshers.push(() => {
      const w = W();
      if (w.a && M.wallSkew(w) > 0.002 !== skewed) setTimeout(rebuild, 0);
    });
    if (!skewed) return;
    actions(btn(couche(id) ? 'Remettre à l’horizontale' : 'Remettre à la verticale', () => {
      M.squareWall(W(), autreBout());
      M.commit();
      rebuild();
    }));
    note('Ce mur est un peu de travers. Le bouton le redresse en déplaçant le bout choisi ci-dessus.');
  }
  // une face par côté qui donne dans une pièce ; pour un mur isolé, les deux
  function facesMur(sel) {
    const id = sel.id, cotes = ['L', 'R'].filter((s) => M.wallSideRoom(id, s) || !M.derived.wallRooms.has(id));
    sect('Vue de face');
    actions(...(sel.side === 'R' ? cotes.reverse() : cotes).map((s) => btn(cotes.length > 1 ? sideLabel(id, s) : 'Voir ce mur de face', () => UI.faceDialog(id, s))));
    note('Les meubles, les prises et les ouvertures avec leurs cotes, à imprimer à l’échelle.');
  }
  // épaisseur et hauteur
  function dimensionsMur(id) {
    const W = () => mur(id);
    sect('Dimensions');
    num('Épaisseur', () => cm(W().t), (v) => {
      W().t = v / 100;
    }, { min: 2, max: 80 });
    num('Hauteur', () => cm(W().h), (v) => {
      W().h = v / 100;
    }, { min: 20, max: 600 });
  }
  // peinture, papier peint, soubassement et parties peintes de chaque face ; la face cliquée vient en premier
  function habillageMur(sel) {
    const id = sel.id, W = () => mur(id);
    sect('Peinture et papier peint');
    for (const side of sel.side === 'R' ? ['R', 'L'] : ['L', 'R']) {
      const r = color(sideLabel(id, side), () => W()['color' + side], (c) => {
        W()['color' + side] = c;
      }, WALL_COLORS, { noLive: !!W()['papier' + side] });
      if (sel.side === side) r.querySelector('.lab').append(' ', el('span', { class: 'badge' }, 'face cliquée'));
      const habit = (quoi) => ({ lire: () => W()[quoi + side], ecrire: (v) => M.setWallHabit(id, side, quoi, v) });
      papierPanel(habit('papier'));
      soubassementPanel({ ...habit('soubas'), len: () => M.wallFace(id, side).len, pente: true });
      zonesPanel(id, side);
      if (M.wallSideRoom(id, side) && M.HABILLAGE.some((k) => W()[k + side])) actions(btn('Pareil sur toute la pièce', () => copierHabillage(id, side)));
    }
    note('Vous pouvez aussi cliquer la face à peindre en 3D. Gauche et droite sont vues de face.');
  }
  // nœud à ajouter ou à retirer, suppression du mur
  function noeudsMur(id) {
    const W = () => mur(id), recollable = (w) => (w.a ? [w.a, w.b].filter((q) => M.joinable(q)) : []), noeuds = recollable(W()).length;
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

  // reconstruit le panneau quand annuler ou rétablir change la liste des champs à montrer ; forme : ce dont elle dépend
  function surveiller(forme) {
    const avant = forme();
    refreshers.push(() => {
      if (forme() !== avant) setTimeout(rebuild, 0);
    });
  }
  // choix d'un papier peint ; son fond est la couleur du mur
  function papierPanel({ lire, ecrire }) {
    const P = () => Ha.lirePapier(lire()), boite = el('div', { class: 'motifs' });
    // rend le clic d'un motif : pose ce papier peint en gardant la taille du motif déjà choisie ; sans id, l'enlève
    const choisir = (id) => () => {
      const p = P();
      ecrire(id && Object.assign(Ha.papier(id), p && { k: p.k }));
      M.commit();
      rebuild();
    };
    const choix = (id, nom, contenu) => el('button', { type: 'button', class: 'motif' + ((P() || {}).m === id ? ' on' : ''), title: nom, 'aria-label': nom, onclick: choisir(id) }, contenu);
    boite.append(choix(undefined, 'Sans papier peint', 'Aucun'), ...Ha.MOTIFS.map((m) => choix(m.id, m.nom, el('img', { src: X.vignettePapier(m.id), alt: '' }))));
    surveiller(() => (P() || {}).m);
    row('Papier peint' + (P() ? ' : ' + Ha.motif(P().m).nom.toLowerCase() : ''), boite, true);
    if (!P()) return;
    const change = (v) => P() && ecrire(Object.assign(P(), v));
    color('Couleur du motif', () => (P() || {}).c2, (c2) => change({ c2 }), WALL_COLORS, { noLive: true });
    num('Taille du motif', () => (P() || {}).k * 100, (v) => change({ k: v / 100 }), { min: 20, max: 500, step: 10, unit: '%' });
  }
  // soubassement et plinthe ; o = { lire, ecrire, len, pente } : pente si on peut le faire suivre un escalier
  function soubassementPanel({ lire, ecrire, len, pente }) {
    const S = () => Ha.lireSoubassement(lire()), v = (k) => () => (S() || {})[k], enPente = () => !!(S() && (S().g || S().d));
    const change = (x) => S() && ecrire(Object.assign(S(), x)), cote = (k, libelle, min, max) => num(libelle, () => cm(v(k)()), (n) => change({ [k]: n / 100 }), { min, max });
    surveiller(() => (S() ? S().m + enPente() : ''));
    select('Soubassement', [['', 'Aucun'], ...Ha.MODELES], () => (S() || {}).m || '', (m) => {
      const s = S();
      ecrire(m ? Object.assign(Ha.soubassement(m, s ? s.c : '#f4f3f0'), s && { h: s.h, g: s.g, d: s.d, ph: s.ph, pc: s.pc }) : null);
    }, { rebuild: true });
    const s0 = S();
    if (!s0) return;
    cadre(() => {
      if (s0.m !== 'plinthe') {
        cote('h', 'Hauteur', 10, 600);
        if (Ha.largeur(s0.m)) cote('l', s0.m === 'lames' ? 'Largeur d’une lame' : 'Largeur d’un panneau', s0.m === 'lames' ? 3 : 25, 500);
        color('Couleur du soubassement', v('c'), (c) => change({ c }), WALL_COLORS);
      }
      cote('ph', 'Hauteur de la plinthe', 0, 50);
      color('Couleur de la plinthe', v('pc'), (pc) => change({ pc }), WALL_COLORS);
      if (!pente) return;
      check('En pente, le long d’un escalier', enPente, (oui) => {
        change({ g: 0, d: oui ? U.r3(Math.min(2.5, len() * 0.8)) : 0 });
        setTimeout(rebuild, 0);
      });
      if (!enPente()) return;
      cote('g', 'Bas du soubassement à gauche', 0, 600);
      cote('d', 'Bas du soubassement à droite', 0, 600);
    });
  }
  // la pente ne suit que l'escalier de ce mur : elle n'est pas copiée
  function copierHabillage(id, side) {
    const w = M.wallById(id), room = M.wallSideRoom(id, side), couleur = w['color' + side], plat = w['soubas' + side] && Object.assign({}, w['soubas' + side], { g: 0, d: 0 });
    if (w['papier' + side]) M.paintRoom(room, couleur);
    M.setRoomHabit(room, 'zones', w['zones' + side]);
    M.setRoomHabit(room, 'papier', w['papier' + side]);
    M.setRoomHabit(room, 'soubas', plat);
    M.commit();
    UI.toast('Copié sur tous les murs de la pièce');
  }

  // parties d'une face peintes d'une autre couleur (moitié, soubassement, bande…)
  function zonesPanel(id, side) {
    const PE = S3D.Peinture, key = 'zones' + side, zones = () => PE.lire((M.wallById(id) || {})[key]);
    const change = (fn) => {
      const l = JSON.parse(JSON.stringify(zones()));
      fn(l);
      M.setWallHabit(id, side, 'zones', l);
    };
    const redo = (fn) => {
      change(fn);
      M.commit();
      rebuild();
    };
    const make = (f, c) => PE.nouvelle(f, M.wallFace(id, side).len, M.wallById(id).h, c);
    surveiller(() => zones().map((z) => z.f).join());
    zones().forEach((z0, i) => cadre(() => {
      const Z = () => zones()[i] || {};
      select('Partie peinte', PE.FORMES.map((f) => [f.id, f.nom]), () => Z().f, (f) => change((l) => {
        l[i] = Object.assign({}, l[i], make(f, l[i].c));
      }), { rebuild: true });
      for (const [k, label, , sur] of PE.FORMES.find((f) => f.id === z0.f).cotes) num(label, () => cm(Z()[k]), (v) => change((l) => {
        l[i][k] = v / 100;
      }), { min: 0, max: sur === 'l' ? 9000 : 600 });
      color('Couleur de cette partie', () => Z().c, (c) => change((l) => {
        l[i].c = c;
      }), WALL_COLORS, { noLive: !!Z().m });
      papierPanel({ lire: Z, ecrire: (p) => change((l) => {
        for (const k of ['m', 'c2', 'k']) delete l[i][k];
        Object.assign(l[i], p);
      }) });
      actions(btn('Retirer cette partie', () => redo((l) => l.splice(i, 1))));
    }));
    const n = zones().length;
    if (n < PE.MAX) actions(btn(n ? '＋ Une autre partie' : '＋ Peindre une partie du mur', () => redo((l) => l.push(make('bas', '#486d8a')))));
  }

  // --- ouverture
  // panneau d'une porte, d'une fenêtre ou d'un passage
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
  // échantillon d'un sol dans sa couleur, gardé en mémoire
  function floorSwatch(type, col) {
    const k = type + col;
    if (!swatchCache.has(k)) swatchCache.set(k, X.swatch(type, col, 72));
    return swatchCache.get(k);
  }
  const piece = () => M.selRoom(), style = () => M.roomStyle(piece());
  // réglages propres à la pièce choisie, créés au besoin
  const graine = () => {
    const r = piece();
    return r ? M.ensureSeed(r) : {};
  };
  // panneau de la pièce choisie
  function roomPanel() {
    entetePiece();
    solPiece();
    if (!style().ext) {
      sect('Plafond');
      color('Peinture', () => style().ceilColor || M.DEFAULT_CEIL, (c) => {
        graine().ceilColor = c;
      }, WALL_COLORS);
      note('Le plafond se voit en mode « Visite ».');
    }
    mursPiece();
  }
  // nom et surface, et la case qui sort la pièce des totaux
  function entetePiece() {
    const surfaces = (r) => 'Surface : ' + U.fmtArea(r.area) + (M.isExt(r) ? '' : ' · loi Carrez : ' + U.fmtArea(r.carrez));
    head(style().name || 'Pièce', surfaces(piece()));
    const areaP = $('props').querySelector('.p-head p');
    refreshers.push(() => {
      const r = piece();
      if (r && areaP) areaP.textContent = surfaces(r);
    });
    const nameInp = text('Nom', () => style().name, (v) => {
      graine().name = v;
    }, { list: ROOM_NAMES, placeholder: 'Séjour, Chambre…', after: rebuild });
    UI._focusName = () => nameInp.focus();
    check('Ne pas compter la surface', () => style().ext, (v) => {
      const s = graine();
      if (v) s.ext = true;
      else delete s.ext;
    });
    note('Pour un balcon, une terrasse ou une gaine. La pièce n’a pas de plafond et ne compte pas dans les totaux.');
  }
  // revêtement du sol, sa teinte, le sens du motif
  function solPiece() {
    sect('Sol');
    const chips = el('div', { class: 'chips' });
    for (const fl of X.FLOORS)
      chips.append(el('button', { type: 'button', class: 'chip' + (style().floor === fl.id ? ' on' : ''), title: fl.name, onclick: () => {
        const s = graine();
        s.floor = fl.id;
        s.floorColor = fl.color;
        M.commit();
        rebuild();
      } }, el('img', { src: floorSwatch(fl.id, fl.color), alt: '' }), fl.name));
    ajoute(chips);
    color('Teinte', () => style().floorColor, (c) => {
      graine().floorColor = c;
    }, FLOOR_COLORS, { noLive: true });
    check('Tourner le motif de 90°', () => style().floorRot, (v) => {
      graine().floorRot = v;
    });
  }
  // la couleur que tous les murs de la pièce ont en commun, null s'ils diffèrent
  function couleurDesMurs() {
    const r = piece();
    if (!r) return null;
    let c = null;
    for (const e of r.edges) {
      const w = M.wallById(e.wall), v = w && w['color' + e.side];
      if (c === null) c = v;
      else if (c !== v) return null;
    }
    return c;
  }
  // peinture et habillage de tous les murs de la pièce à la fois, et la visite en 3D
  function mursPiece() {
    sect('Murs de la pièce');
    color('Repeindre tous les murs', couleurDesMurs, (c) => {
      const r = piece();
      if (r) M.paintRoom(r, c);
    }, WALL_COLORS);
    // ce que tous les murs de la pièce ont en commun, null sinon
    const habit = (quoi) => ({
      lire: () => {
        const l = (piece() || { edges: [] }).edges.map((e) => (M.wallById(e.wall) || {})[quoi + e.side]);
        return l.length && l.every((v) => JSON.stringify(v) === JSON.stringify(l[0])) ? l[0] : null;
      },
      ecrire: (v) => piece() && M.setRoomHabit(piece(), quoi, v),
    });
    papierPanel(habit('papier'));
    soubassementPanel(habit('soubas'));
    note('Pour un seul mur, cliquez-le dans le plan ou en 3D.');
    actions(btn('Visiter cette pièce en 3D', () => {
      const r = piece();
      if (!r || !V.ok) return;
      if (UI.view === '2d') UI.setView('split');
      V.setMode('walk', r.label);
    }));
  }
})();
