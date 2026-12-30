/* Interface, panneau de droite : réglages d’un meuble */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, UI = S3D.UI, el = U.el, cm = U.cm;
  const { FURN_COLORS } = UI.base, { refreshers, ajoute, head, sect, note, actions, btn, num, select, check, color } = UI.champs;

  // Chaque partie du panneau reçoit F, qui relit le meuble dans le plan (annuler ou rétablir le remplace), et sa fiche du catalogue.
  UI.furniturePanel = function (id) {
    const F = () => M.furnById(id) || {}, def = C.get(F().type) || C.get('box'), cat = C.cats.find((c) => c.id === def.cat);
    head(def.name, def.custom ? 'Meuble personnalisé' : cat ? cat.name : '');
    chevauchements(id);
    if (F().groupe) duGroupe(id);
    dimensions(F, def);
    orientation(F);
    couleurs(F, def);
    if (def.params) reglages(F, def);
    if (def.grid) cases(F, def);
    sect('Actions');
    if (def.fitLevel) tremie(F, def);
    actions(btn('Dupliquer', () => M.duplicateSel()), btn('Supprimer', () => M.removeSel(), 'danger'));
    if (!def.hole) actions(btn('Enregistrer dans « Mes meubles »', () => UI.furnitureDialog({ from: F() })));
  };

  // dit avec quoi le meuble se chevauche ; rien si tout va bien
  function chevauchements(id) {
    const p = el('p', { class: 'alerte', role: 'status' }), nom = (x) => '«\u00a0' + (x.name || (C.get(x.type) || {}).name) + '\u00a0»';
    ajoute(p);
    // affiche ou cache l'alerte : avec quels meubles celui-ci se chevauche, et s'il entre dans un mur
    const sync = () => {
      if (S3D.Editor.base.etat.drag) return;
      const c = M.state.settings.showClash && S3D.Chevauchements.actuels().get(id), avec = c ? [...new Set(c.avec.map((x) => M.furnById(x)).filter(Boolean).map(nom))] : [];
      p.hidden = !c;
      p.textContent = c ? [avec.length && 'Chevauche ' + avec.join(', ') + '.', c.mur && 'Entre dans un mur.'].filter(Boolean).join(' ') : '';
    };
    sync();
    refreshers.push(sync);
  }

  // taille et hauteur de pose ; une prise ou une arrivée d'eau n'a que la hauteur de son milieu
  function dimensions(F, def) {
    if (def.reseau) {
      sect('Pose');
      if (def.auSol) return note('Au sol. Sur le plan, le symbole est plus grand que nature.');
      num('Hauteur du milieu', () => cm((F().elev || 0) + F().h / 2), (v) => {
        F().elev = U.r3(Math.max(0, v / 100 - F().h / 2));
      }, { min: 0, max: 1000 });
      return note((def.reseau === 'eau' ? 'Du sol au milieu de la sortie. À vérifier dans la notice de l’appareil.' : 'Du sol au milieu de la plaque.') + ' Sur le plan, le symbole est plus grand que nature.');
    }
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
      if (C.opt(F(), def).forme === 'droit') inclinaison(F);
    } else if (!def.hole) check('Garder les proportions', () => F().lock, (v) => {
      if (v) F().lock = true;
      else delete F().lock;
    });
    if (def.enterre) return note('Sous le sol. La profondeur et la pente se règlent plus bas.');
    num('Hauteur de pose', () => cm(F().elev || 0), (v) => {
      F().elev = v / 100;
    }, { min: 0, max: 1000 });
  }

  // escalier : la pente se déduit de la hauteur et de la longueur au sol ; la changer change la longueur, le haut reste en place
  function inclinaison(F) {
    num('Inclinaison', () => U.deg(Math.atan2(F().h, F().d)), (v) => {
      const x = F(), nd = U.r3(U.clamp(x.h / Math.tan(U.rad(v)), 0.2, 20)), k = (nd - x.d) / 2, a = U.rad(x.rot || 0);
      x.x = U.r3(x.x - Math.sin(a) * k);
      x.y = U.r3(x.y + Math.cos(a) * k);
      x.d = nd;
    }, { unit: '°', min: 15, max: 80 });
    note('L’inclinaison change la longueur au sol. Le haut de l’escalier ne bouge pas.');
  }

  // angle du meuble, au degré près ou par quarts de tour
  function orientation(F) {
    sect('Orientation');
    num('Rotation', () => Math.round(F().rot || 0), (v) => {
      F().rot = ((v % 360) + 360) % 360;
    }, { unit: '°', min: -360, max: 720, step: 15 });
    tourner();
  }

  const tourner = () => actions(btn('⟲ −90°', () => M.rotateSel(-90)), btn('⟳ +90°', () => M.rotateSel(90)));

  // ---------------------------------------------------------------- plusieurs meubles, groupe
  function duGroupe(id) {
    note('Ce meuble fait partie d’un groupe.');
    actions(btn('Prendre tout le groupe', () => M.selectFurn(M.groupe(id))), btn('Le sortir du groupe', () => M.degrouper()));
  }
  // boutons pour aligner les meubles choisis et, à partir de trois, les répartir
  function aligner() {
    const b = (texte, axe, ou) => btn(texte, () => M.alignSel(axe, ou));
    sect('Aligner');
    actions(b('À gauche', 'x', -1), b('Au centre', 'x', 0), b('À droite', 'x', 1));
    actions(b('En haut', 'y', -1), b('Au milieu', 'y', 0), b('En bas', 'y', 1));
    if (M.nbBlocs() < 3) return;
    actions(btn('Répartir en largeur', () => M.repartirSel('x')), btn('Répartir en hauteur', () => M.repartirSel('y')));
    note('Répartir met le même écart entre eux, sans bouger les deux du bout.');
  }
  /** Panneau de plusieurs meubles choisis : groupe, alignement, rotation d'un bloc. */
  UI.multiPanel = function () {
    const liste = M.selFurn(), groupe = M.estGroupe(liste), noms = new Map();
    head(groupe ? 'Groupe' : 'Sélection', liste.length + ' meubles');
    for (const f of liste) {
      const nom = f.name || (C.get(f.type) || {}).name || 'Meuble';
      noms.set(nom, (noms.get(nom) || 0) + 1);
    }
    ajoute(el('ul', { class: 'liste-sel' }, [...noms].map(([nom, n]) => el('li', null, nom + (n > 1 ? ' × ' + n : '')))));
    sect('Groupe');
    if (!groupe) actions(btn('Grouper', () => M.grouper()));
    if (liste.some((f) => f.groupe)) actions(btn(groupe ? 'Défaire le groupe' : 'Défaire les groupes', () => M.degrouper()));
    note(groupe ? 'Un clic sur l’un de ces meubles les prend tous. Un double-clic en prend un seul.' : 'Groupés, ils se sélectionnent et se déplacent ensemble.');
    actions(btn('Ranger dans « Mes groupes »', () => UI.rangerGroupe()));
    aligner();
    sect('Orientation');
    tourner();
    note('Ils tournent d’un bloc, autour de leur milieu.');
    sect('Actions');
    actions(btn('Dupliquer', () => M.duplicateSel()), btn('Supprimer', () => M.removeSel(), 'danger'));
  };

  // une ou deux couleurs, sous le nom que leur donne le modèle
  function couleurs(F, def) {
    const labels = C.couleurs(F(), def);
    if (!labels.length) return;
    sect('Couleurs');
    if (labels[0] && labels[0] !== '—') color(labels[0], () => F().color, (c) => {
      F().color = c;
    }, FURN_COLORS);
    if (labels[1]) color(labels[1], () => F().color2, (c) => {
      F().color2 = c;
    }, FURN_COLORS);
  }

  // ---------------------------------------------------------------- réglages propres au modèle (def.params)
  function reglages(F, def) {
    sect('Réglages du meuble');
    refaireAuBesoin(F, def);
    for (const p of def.params) if (!p.cache && (!p.si || p.si(C.opt(F(), def)))) reglage(F, def, p); // caché : gardé par un réglage calculé
  }

  // le panneau se refait quand un choix (ou la largeur, pour les caissons) fait apparaître ou disparaître des réglages
  function refaireAuBesoin(F, def) {
    const forme = () => {
      const q = C.opt(F(), def);
      return JSON.stringify(def.params.map((p) => [!p.si || p.si(q), p.cases && (!p.si || p.si(q)) ? [p.cases.largeurs(q, F()), p.cases.zones(q, F())] : 0]).concat(C.couleurs(F(), def)));
    }, avant = forme();
    refreshers.push(() => {
      if (F().id && forme() !== avant) setTimeout(UI.rebuildProps, 0);
    });
  }

  // le champ d'un réglage, selon son type ; une longueur est en mètres dans le meuble et en cm à l'écran
  function reglage(F, def, p) {
    const lire = () => {
      const x = F();
      return x.opt && x.opt[p.k] != null ? x.opt[p.k] : p.def;
    };
    const ecrire = (plus) => {
      const x = F();
      x.opt = Object.assign({}, x.opt, plus);
    };
    const garder = (v) => ecrire({ [p.k]: v }), bornes = { min: p.min, max: p.max };
    // réglage calculé (un angle, par exemple) : il lit et modifie d'autres réglages du meuble
    if (p.get) return num(p.label, () => p.get(C.opt(F(), def), F()), (v) => ecrire(p.set(C.opt(F(), def), v, F())), { unit: p.unit, ...bornes });
    if (p.type === 'interieur') return interieur(F, def, p);
    if (p.type === 'choix') return select(p.label, p.options, () => C.opt(F(), def)[p.k], (v) => {
      const avant = C.opt(F(), def)[p.k];
      garder(p.options.find(([x]) => String(x) === v)[0]);
      if (p.effet) p.effet(F(), v, avant);
    });
    if (p.type === 'check') return check(p.label, lire, (v) => garder(!!v));
    if (p.type === 'num') return num(p.label, lire, garder, { unit: p.unit, ...bornes });
    return num(p.label, () => cm(lire()), (v) => garder(v / 100), bornes);
  }

  // contenu d'un meuble à colonnes (caissons d'une PAX, cases d'une bibliothèque) : un aménagement tout prêt par colonne, puis case par case.
  // p.cases décrit la grille : voir formes-casiers.js et formes-pax.js
  function interieur(F, def, p) {
    const X = p.cases, q = () => C.opt(F(), def);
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
    // une liste de choix dans la grille : lire donne sa valeur, ecrire la change, apres ajuste la liste à chaque rafraîchissement
    const liste = (nom, options, lire, ecrire, apres) => {
      const s = el('select', { 'aria-label': X.colonne + ' ' + nom }, options.map(([v, t]) => el('option', { value: v }, t)));
      const sync = () => {
        s.value = lire();
        if (apres) apres(s);
      };
      s.addEventListener('change', () => {
        ecrire(s.value);
        M.commit();
      });
      refreshers.push(sync);
      sync();
      grille.append(s);
    };
    if (X.choixLargeur) for (let i = 0; i < n; i++) {
      liste((i + 1) + ', largeur', X.choixLargeur, () => String(+(lu()[i] || '').slice(zones)), (v) => change(i, lu()[i].slice(0, zones) + v));
    }
    for (let z = 0; z < zones; z++) for (let i = 0; i < n; i++) {
      liste((i + 1) + ', case ' + (z + 1) + ' en partant du haut', Object.entries(Array.isArray(X.contenus) ? X.contenus[z] : X.contenus), () => (lu()[i] || '')[z],
        (v) => change(i, lu()[i].slice(0, z) + v + lu()[i].slice(z + 1)), (s) => s.classList.toggle('on', s.value !== '-'));
    }
    ajoute(grille);
  }

  // ---------------------------------------------------------------- casier à cases (KALLAX) : une case = un bouton
  const NOMS_CASES = { door: 'Porte', drawers: 'Tiroirs', box: 'Boîte', shelf: 'Tabl.' };
  // un clic sur une case la fait passer au contenu suivant
  function cases(F, def) {
    const [gc, gr] = def.grid, KINDS = C.CASES;
    const cur = () => {
      const c = (F().cells || def.cells || []).slice(0, gc * gr);
      while (c.length < gc * gr) c.push('');
      return c;
    };
    sect('Contenu des cases');
    note('Cliquez une case pour changer son contenu (vide, porte, 2 tiroirs, boîte, tablette).');
    // met chaque bouton au contenu de sa case
    const sync = () => {
      const c = cur();
      boutons.forEach((b, i) => {
        b.textContent = NOMS_CASES[c[i]] || '—';
        b.classList.toggle('on', !!c[i]);
      });
    };
    const poser = (c) => {
      F().cells = c;
      M.commit();
      sync();
    };
    const boutons = cur().map((_, i) => btn('', () => {
      const c = cur();
      c[i] = KINDS[(KINDS.indexOf(c[i] || '') + 1) % KINDS.length];
      poser(c);
    }));
    ajoute(el('div', { class: 'cell-grid', style: { gridTemplateColumns: 'repeat(' + gc + ', 1fr)' } }, boutons));
    sync();
    refreshers.push(sync);
    actions(btn('Vider toutes les cases', () => poser(new Array(gc * gr).fill(''))));
  }

  // la trémie prend la forme de l'escalier ; des garde-corps la ferment, sauf du côté où l'on arrive. Un nouveau clic les remplace.
  function tremie(F, def) {
    note('L’escalier monte jusqu’à l’étage, dalle comprise. La trémie ouvre le plancher au-dessus, avec un garde-corps autour.');
    actions(btn('Créer la trémie à l’étage', () => {
      const up = M.state.levels[M.state.cur + 1];
      if (!up) return UI.toast('Ajoutez d’abord un étage (bouton « ＋ Étage » en haut du plan)');
      const r = def.poserTremie(F(), up);
      M.commit();
      UI.toast('Trémie' + (r.gardes ? ' et garde-corps ' : ' ') + (r.remplace ? 'remplacés' : 'créés') + ' sur « ' + up.name + ' »');
    }));
  }
})();
