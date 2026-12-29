/* Interface, base commune : palettes, message, fenêtre, sélecteur de couleur, réglages gardés */
(function () {
  'use strict';
  const S3D = window.S3D, el = S3D.U.el;
  const UI = (S3D.UI = {});
  const $ = (id) => document.getElementById(id);

  const WALL_COLORS = ['#ffffff', '#f4f1ea', '#ece5d8', '#d9cfc1', '#cfd2d3', '#a3a8ab', '#6f767b', '#3c4348', '#c9d9e6', '#8fb1c9', '#486d8a', '#1e3a52', '#d5e0cf', '#9db59a', '#5c7a5f', '#2f4a3a', '#f3dcc6', '#e3b79a', '#c9785a', '#8c3b2e', '#f3e3a8', '#e0b84a', '#ecd3d0', '#c98d93', '#b7a7c9'];
  const FURN_COLORS = ['#f3f1ec', '#e8e2d6', '#b9b2a5', '#8d969c', '#77736d', '#3d3f45', '#1b1b1d', '#c19a6b', '#a9794c', '#7a5536', '#4a3122', '#2f4858', '#5d7a8c', '#6b8f71', '#4f7d4a', '#a05a3c', '#b8623c', '#d8a7a0', '#e0b84a', '#486d8a'];
  const FLOOR_COLORS = ['#e6d3b3', '#d6b48c', '#c49a6c', '#a9794c', '#7a5536', '#4a3122', '#f1eee8', '#d8d5ce', '#b4b2ad', '#8b8f93', '#4b4f55', '#32363c', '#dfe5e4', '#b8c9cf', '#a9bfa8', '#c9785a'];
  const NOSAVE = 'Impossible d’enregistrer « Mes meubles » sur cet ordinateur (stockage plein ou bloqué)';

  let toastT = 0;
  /** Message bref, effacé au bout de quelques secondes. */
  UI.toast = function (msg) {
    const t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => {
      t.hidden = true;
    }, 2800);
  };
  /** Ferme la fenêtre ouverte. */
  UI.closeModal = function () {
    const m = $('modal');
    m.hidden = true;
    m.textContent = '';
  };
  /** Vrai tant qu'une fenêtre est ouverte. */
  UI.modalOpen = () => !$('modal').hidden;
  /**
   * Ouvre une fenêtre par-dessus la page. Un clic à côté la ferme, et son premier champ reçoit le curseur.
   * @param {string} title
   * @param {?string} sub phrase sous le titre
   * @param {?Node} body
   * @param {{label: string, primary?: boolean, danger?: boolean, action?: function(): *}[]} [buttons] « Fermer » seul si rien n'est donné ;
   *   une action qui rend false laisse la fenêtre ouverte
   */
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

  /** Case à cocher avec son texte ; fn reçoit le nouvel état. */
  UI.caseACocher = (texte, coche, fn) => {
    const inp = el('input', { type: 'checkbox' });
    inp.checked = coche;
    inp.addEventListener('change', () => fn(inp.checked));
    return el('label', { class: 'option' }, inp, ' ' + texte);
  };

  // sélecteur de couleur réutilisable
  // get : la couleur en cours ; onPick(c) : couleur choisie ; onLive(c) : pendant le choix d'une couleur libre. Rend { el, sync }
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

  // réglages gardés d'une session à l'autre ; '' ou {} si le navigateur refuse le stockage
  const lire = (k) => {
    try {
      return localStorage.getItem(k) || '';
    } catch (e) {
      return '';
    }
  };
  // garder(k, '') efface le réglage
  const garder = (k, v) => {
    try {
      if (v) localStorage.setItem(k, v);
      else localStorage.removeItem(k);
    } catch (e) { /* ignore */ }
  };
  // réglage rangé en JSON
  const lireObjet = (k) => {
    try {
      return JSON.parse(lire(k) || '{}') || {};
    } catch (e) {
      return {};
    }
  };
  /** Rangée d'un formulaire : le libellé, puis son ou ses champs. */
  const ligne = (libelle, ...champs) => el('div', { class: 'row' }, el('span', { class: 'lab' }, libelle), el('div', { class: 'ctl' }, champs));
  /** La même, le libellé au-dessus du champ. */
  const ligneHaute = (libelle, ...champs) => {
    const r = ligne(libelle, champs);
    r.classList.add('col');
    return r;
  };
  /** Champ de nombre suivi de son unité, le centimètre si rien n'est dit. */
  const avecUnite = (champ, unite) => el('div', { class: 'num-wrap' }, champ, el('span', { class: 'unit' }, unite || 'cm'));
  /** Bouton simple : son texte, ce qu'il fait, sa classe. */
  const bouton = (texte, fn, cls) => el('button', { type: 'button', class: cls || '', onclick: fn }, texte);
  /** Pour le bouton d'une fenêtre : fait f et laisse la fenêtre ouverte. */
  const reste = (f) => () => {
    f();
    return false;
  };
  /** Fige la page derrière une vue qui prend tout l'écran (visite guidée, comparaison), ou la rend. */
  const figerPage = (oui) => [$('topbar'), $('app'), $('status')].forEach((x) => (x.inert = oui));
  // nom du plan ouvert, ou celui qu'on donne, sans les caractères refusés dans un nom de fichier
  const nomFichier = (nom) => (nom || S3D.Model.state.name || 'plan').replace(/[^\p{L}\p{N}_-]+/gu, '_');

  // ce que les autres fichiers ui-*.js partagent ; ils s'appellent entre eux par les fonctions de S3D.UI
  UI.base = { $, colorPicker, lire, garder, lireObjet, WALL_COLORS, FURN_COLORS, FLOOR_COLORS, NOSAVE, nomFichier, ligne, ligneHaute, avecUnite, bouton, reste, figerPage };
})();
