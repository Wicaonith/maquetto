/* Interface : outils, niveaux, vues, fichiers et démarrage. Les panneaux et les fenêtres sont dans ui-*.js */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor, V = S3D.View3D, UI = S3D.UI, el = U.el;
  const { $, lire, garder, lireObjet, nomFichier } = UI.base;

  const TOOLS = [
    { id: 'select', name: 'Sélection', tip: 'Sélectionner et déplacer (V)', icon: '<path d="M6 3l5.5 15 2.2-6.3L20 9.5z"/>' },
    { id: 'wall', name: 'Mur', tip: 'Tracer des murs point par point (M)', icon: '<path d="M3 9h18v6H3zM9 9v6M15 9v6"/>' },
    { id: 'room', name: 'Pièce', tip: 'Tracer une pièce rectangulaire (P)', icon: '<path d="M4 4h16v16h-6M9 20H4V4"/>' },
    { id: 'door', name: 'Porte', tip: 'Poser une porte sur un mur', icon: '<path d="M4 20h16M6 20V4h9v16"/><circle cx="12.3" cy="12.4" r=".7"/>' },
    { id: 'window', name: 'Fenêtre', tip: 'Poser une fenêtre sur un mur', icon: '<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M12 5v14M4 12h16"/>' },
    { id: 'bay', name: 'Baie vitrée', tip: 'Poser une baie vitrée / porte-fenêtre', icon: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M9 4v16M15 4v16"/>' },
    { id: 'passage', name: 'Passage', tip: 'Ouverture libre, sans porte', icon: '<path d="M4 20V6a2 2 0 012-2h12a2 2 0 012 2v14M9 20v-9h6v9"/>' },
    { id: 'measure', name: 'Mesurer', tip: 'Mesurer une distance entre deux points (D)', icon: '<path d="M3 15.5 15.5 3 21 8.5 8.5 21zM7 11.5l2 2M10 8.5l3 3M13 5.5l2 2"/>' },
  ];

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
      UI.toast('Étage ajouté. Le niveau du dessous s’affiche en gris clair.');
    };
    UI.modal('Ajouter un étage', 'Que voulez-vous reprendre sur le nouvel étage ?', el('div', { class: 'choice' },
      el('button', { type: 'button', onclick: pick('outer') }, el('b', null, 'Les murs extérieurs du niveau affiché'), el('span', null, 'L’étage a le même contour, sans cloisons.')),
      el('button', { type: 'button', onclick: pick('all') }, el('b', null, 'Tous les murs du niveau affiché'), el('span', null, 'Avec les cloisons, sans les portes ni les meubles.')),
      el('button', { type: 'button', onclick: pick('empty') }, el('b', null, 'Un étage vide'), el('span', null, 'Pour une mezzanine ou un plan différent.'))),
    [{ label: 'Annuler' }]);
  }
  UI.renderLevels = renderLevels;

  // ------------------------------------------------------------------ vues, état, aide
  UI.view = 'split';
  UI.setView = function (v) {
    UI.view = v;
    $('views').className = v === '2d' ? 'v2d' : v === '3d' ? 'v3d' : 'vsplit';
    for (const b of $('viewSeg').children) b.classList.toggle('on', b.dataset.view === v);
    if (V.ok) V.setVisible(v !== '2d');
    garder('simu3d.vue', v);
  };

  function updateStatus() {
    $('hint').textContent = V.ok && V.mode === 'walk' && S3D.activePane === '3d' ? 'Flèches ou ZQSD pour avancer, glisser pour regarder, Échap pour sortir' : E.hint();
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

  // raccourcis : touches (« + » entre celles qu'on tient ensemble), action
  const CTRL = /Mac/.test(navigator.platform) ? 'Cmd' : 'Ctrl';
  const RACCOURCIS = [
    ['V', 'Sélection'], ['M', 'Mur'], ['P', 'Pièce'], ['D', 'Mesurer'],
    ['R', 'Tourner le meuble de 90°'], ['Maj+R', 'Tourner dans l’autre sens'],
    ['Maj+clic', 'Ajouter un meuble à la sélection'], ['Maj+glisser', 'Sélectionner dans un cadre'],
    [CTRL + '+A', 'Tout sélectionner'], [CTRL + '+X', 'Couper'],
    [CTRL + '+C', 'Copier'], [CTRL + '+V', 'Coller à la souris'],
    [CTRL + '+G', 'Grouper'], [CTRL + '+Maj+G', 'Défaire le groupe'],
    ['Flèches', 'Décaler le meuble d’un pas de grille'], ['Maj+Flèches', 'Le décaler de dix pas'],
    [CTRL + '+D', 'Dupliquer'], ['Suppr', 'Supprimer'],
    [CTRL + '+Z', 'Annuler'], [CTRL + '+Y', 'Rétablir'],
    [CTRL + '+S', 'Enregistrer dans un fichier'], [CTRL + '+P', 'Plan à l’échelle, en PDF'],
    ['Alt', 'Couper l’aimantation (maintenir)'], ['Espace', 'Déplacer le plan (maintenir)'],
    ['Échap', 'Annuler ou quitter l’outil'], ['?', 'Ouvrir cette aide'],
  ];
  UI.helpDialog = function () {
    const touches = (t) => el('span', { class: 'touches' }, t.split('+').flatMap((x, i) => (i ? [' + ', el('kbd', null, x)] : [el('kbd', null, x)])));
    const raccourcis = el('div', { class: 'help-keys' }, RACCOURCIS.map(([t, quoi]) => el('div', null, touches(t), el('span', null, quoi)))), rows = [];
    const add = (quoi, txt) => rows.push(el('div', null, quoi), el('div', null, txt));
    const h = (t) => rows.push(el('h4', null, t));
    h('Dessiner le logement');
    add('Mur', 'Cliquez point par point, ou tapez une longueur (350 pour 350 cm, 3,5 pour 3,5 m) puis Entrée.');
    add('Longueur tapée', 'Celle de l’axe du mur, ou la cote intérieure de mur à mur. Le choix se fait à droite, dans « Nouveaux murs », quand rien n’est sélectionné.');
    add('Pièce', 'Glissez un rectangle ; ses dimensions sont prises à l’intérieur des murs.');
    add('Double-clic', 'Sur une cote du plan, pour taper votre mesure. Sur un mur, pour y ajouter un nœud. Sur un nœud entre deux murs alignés, pour le retirer.');
    add('Longueur d’un mur', 'Sélectionnez le mur et changez « Côté… », la mesure intérieure de mur à mur. Les murs voisins suivent.');
    add('Mesurer', 'Cliquez deux points : coins et bords des murs et des meubles attirent le curseur. Échap efface les mesures.');
    h('Meubler');
    add('Clic / glisser', 'Poser un meuble du catalogue. Il se colle aux murs proches. Ses poignées servent à le redimensionner et à le pivoter.');
    add('Plusieurs meubles', 'Maj + clic les ajoute un par un. Maj + glisser dans le vide trace un cadre. Ils se déplacent, tournent et se copient ensemble.');
    add('Groupe', 'Un clic prend tout le groupe, un double-clic un seul de ses meubles.');
    add('Contour orange', 'Le meuble en chevauche un autre ou entre dans un mur. Son panneau dit lequel. Cette alerte se coupe à droite, dans « Grille et aimantation ».');
    h('Naviguer');
    add('Molette', 'Zoomer. Pour déplacer le plan, glissez dans le vide ou avec le clic droit.');
    add('Vue 3D', 'Glisser pour tourner, clic droit pour décaler, molette pour zoomer. Un meuble se déplace une fois sélectionné.');
    add('Visite', 'Double-clic sur un sol en 3D pour visiter la pièce. Flèches ou ZQSD pour avancer, Échap pour sortir.');
    h('Garder et partager');
    add('Enregistrer', 'Votre plan est gardé automatiquement sur cet ordinateur. « Enregistrer » en fait un fichier.');
    add('Exporter', 'Images, plan à l’échelle en PDF avec les cotes, et liste des meubles par pièce à copier, à imprimer ou à ouvrir dans un tableur.');
    UI.modal('Aide et raccourcis', null, el('div', null, raccourcis, el('div', { class: 'help-grid' }, rows)));
    document.querySelector('.dialog').classList.add('large');
  };
  UI.save = function () {
    U.download(nomFichier() + '.maquetto.json', M.exportJSON(), 'application/json');
    UI.toast('Projet enregistré dans vos téléchargements');
  };

  // ------------------------------------------------------------------ démarrage : un branchement par zone de la page
  // outils de dessin et barre du haut
  function brancherBarre() {
    const tools = $('tools');
    for (const t of TOOLS)
      tools.append(el('button', { type: 'button', class: 'tool', 'data-tool': t.id, title: t.tip, onclick: () => E.setTool(t.id), html: '<svg viewBox="0 0 24 24" aria-hidden="true">' + t.icon + '</svg><span>' + t.name + '</span>' }));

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
      UI.modal('Nouveau plan', 'Le plan actuel sera remplacé. Enregistrez-le d’abord si vous voulez le garder. Vos meubles sur mesure ne sont pas supprimés.', null, [
        { label: 'Annuler' },
        { label: 'D’après une image…', action: () => {
          UI.planDialog();
          return false;
        } },
        { label: 'Plan vide', primary: true, action: () => M.load(Object.assign(M.blank(), { custom: JSON.parse(JSON.stringify(M.state.custom || [])) })) },
      ]);
    $('btnHelp').onclick = UI.helpDialog;
    UI.brancherExports();
  }

  // ouverture d’un projet ou d’un fichier de meubles, image de fond à décalquer
  function brancherFichiers() {
    $('fileOpen').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        if (JSON.parse(text).app === 'simu3d-meubles') return UI.importFurnitureText(text);
        M.importJSON(text);
        const n = S3D.Lib.missing().length;
        UI.toast('Projet « ' + M.state.name + ' » ouvert' + (n ? '. ' + n + (n > 1 ? ' meubles ne sont' : ' meuble n’est') + (n > 1 ? ' pas dans « Mes meubles ». Cliquez « ＋ » sur leur vignette pour les garder.' : ' pas dans « Mes meubles ». Cliquez « ＋ » sur sa vignette pour le garder.') : ''));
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
          UI.toast('Plan importé. Il reste à régler son échelle.');
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  }

  // boutons des deux vues
  function brancherVues() {
    for (const b of $('viewSeg').children) b.onclick = () => UI.setView(b.dataset.view);
    for (const b of $('tools2d').children)
      b.onclick = () => (b.dataset.z === 'fit' ? E.fit() : E.zoom(b.dataset.z === 'in' ? 1.25 : 0.8));
    for (const b of $('modeSeg').children) b.onclick = () => V.ok && V.setMode(b.dataset.mode);
    $('wallMode').onchange = (e) => V.ok && V.setWallMode(e.target.value);
    $('levelMode').onchange = (e) => V.ok && V.setLevelMode(e.target.value);
    $('btnFit3d').onclick = () => V.ok && V.fit();
  }

  // séparation entre le plan et la 3D
  function brancherSeparation() {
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
  }

  // modèle → interface
  function brancherModele() {
    const pn = $('projName');
    M.on('select', UI.rebuildProps);
    M.on('change', () => {
      UI.refreshProps();
      if (document.activeElement !== pn) pn.value = M.state.name;
      UI.refreshCatalog();
      updateStatus();
    });
    M.on('history', updateHistory);
    M.on('level', renderLevels);
    M.on('load', () => {
      renderLevels();
      UI.renderCatalog();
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
  }

  // largeur des panneaux latéraux : bord à tirer, flèches du clavier, double-clic pour revenir à la largeur d'origine
  function brancherLargeurs() {
    const app = $('app'), PANNEAUX = { gripLeft: ['--pl', 'left', 1], gripRight: ['--pr', 'right', -1] };
    const largeurs = lireObjet('simu3d.largeurs');
    for (const [id, [variable, panneau, sens]] of Object.entries(PANNEAUX)) {
      const grip = $(id), largeur = () => $(panneau).getBoundingClientRect().width;
      const poser = (px, retenir) => {
        if (px == null) app.style.removeProperty(variable);
        else app.style.setProperty(variable, U.clamp(Math.round(px), 200, 640) + 'px');
        grip.setAttribute('aria-valuenow', Math.round(largeur()));
        if (!retenir) return;
        largeurs[panneau] = px == null ? undefined : Math.round(largeur());
        garder('simu3d.largeurs', JSON.stringify(largeurs));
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
  }

  // panneaux latéraux repliables ; l'état ("l", "r" ou "lr" pour ceux qui sont repliés) est gardé d'une session à l'autre
  function brancherRepli() {
    const app = $('app'), sideBtn = { left: $('toggleLeft'), right: $('toggleRight') };
    let sideOff = lire('simu3d.panneaux');
    const applySides = () => {
      for (const k of ['left', 'right']) {
        const off = sideOff.includes(k[0]), b = sideBtn[k];
        app.classList.toggle('no-' + k, off);
        b.textContent = (k === 'left') === off ? '›' : '‹';
        b.title = (off ? 'Afficher' : 'Replier') + (k === 'left' ? ' le panneau des outils et des meubles' : ' le panneau des réglages');
        b.setAttribute('aria-label', b.title);
        b.setAttribute('aria-expanded', String(!off));
      }
      garder('simu3d.panneaux', sideOff);
    };
    for (const k of ['left', 'right'])
      sideBtn[k].addEventListener('click', () => {
        sideOff = sideOff.includes(k[0]) ? sideOff.replace(k[0], '') : sideOff + k[0];
        applySides();
      });
    applySides();
  }

  UI.init = function () {
    brancherBarre();
    brancherFichiers();
    brancherVues();
    brancherSeparation();
    UI.initCatalog();
    brancherModele();
    UI.setView(lire('simu3d.vue') || 'split');
    brancherLargeurs();
    brancherRepli();
    updateTools();
    renderLevels();
    UI.renderCatalog();
    UI.rebuildProps();
    updateHistory();
    updateStatus();
  };
})();
