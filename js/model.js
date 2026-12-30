/* Modèle de données : le plan ouvert, ses signaux, son historique, son enregistrement et ses niveaux.
   La suite est dans les fichiers model-*.js : murs, pièces, requêtes, éditions. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U;
  const M = (S3D.Model = {});
  const base = (M.base = {}); // fonctions internes que les fichiers model-*.js se partagent
  const LS_KEY = 'simu3d.projet.v1';

  // Signaux : ce qui affiche le plan écoute 'change' ({ transient: true } pendant un glisser), 'select', 'level', 'load', 'history'…
  // La liste est dans docs/architecture.md.
  const listeners = {};
  M.on = (e, f) => {
    (listeners[e] = listeners[e] || []).push(f);
  };
  M.emit = (e, d) => {
    (listeners[e] || []).forEach((f) => f(d));
  };

  // sortes d'ouvertures, avec leurs dimensions de départ
  M.OPENINGS = {
    // w = largeur hors tout, encadrement compris ; frame = largeur d'un montant de l'encadrement (porte de 83 dans 87)
    door: { name: 'Porte', w: 0.87, h: 2.04, sill: 0, frame: 0.02 },
    passage: { name: 'Passage libre', w: 0.9, h: 2.1, sill: 0 },
    window: { name: 'Fenêtre', w: 1.2, h: 1.25, sill: 0.9 },
    bay: { name: 'Baie vitrée', w: 1.8, h: 2.15, sill: 0 },
  };
  M.CARREZ = 1.8; // hauteur de plafond à partir de laquelle le sol compte dans la surface loi Carrez
  // plafond et sol d'une pièce qui n'a pas encore son style
  M.DEFAULT_CEIL = '#f6f5f2';
  M.DEFAULT_ROOM = { name: '', floor: 'parquet', floorColor: '#c49a6c', floorRot: false };

  const newLevel = (name, height) => ({ id: U.uid(), name, height, walls: [], openings: [], furniture: [], rooms: [], notes: [] });
  const defSettings = () => ({ wallHeight: 2.5, wallThickness: 0.15, wallLength: 'axe', wallColor: '#f4f1ea', slab: 0.2, grid: 0.05, snap: true, showDims: true, showClash: true, showElec: true, showEau: true, showNotes: true });
  /** Plan vide : un rez-de-chaussée et les réglages de départ. */
  M.blank = () => ({ app: 'simu3d', version: 1, name: 'Mon appartement', settings: defSettings(), levels: [newLevel('Rez-de-chaussée', 2.5)], cur: 0, custom: [] });

  M.state = M.blank(); // le plan ouvert : tout ce qui s'enregistre
  M.sel = null; // la sélection : { kind, id }, { kind: 'multi', ids } (selection.js), { kind: 'room', x, y } ou null
  M.bgs = {}; // images à décalquer, par niveau : { src, x, y, mpp (mètres par pixel), opacity }. Hors historique
  M.bgImgs = {}; // les mêmes, une fois chargées

  /**
   * Ce qui se déduit des murs d'un niveau (M.derived, M.derivedOf). Recalculé à chaque changement, jamais enregistré.
   * @typedef {Object} Derive
   * @property {Map<string, Jonction>} joints par identifiant de mur
   * @property {Piece[]} rooms
   * @property {Map<string, {L: Piece, R: Piece}>} wallRooms pièce de chaque côté d'un mur, quand il y en a une
   */
  /**
   * Emprise d'un mur une fois raccordé à ses voisins.
   * @typedef {Object} Jonction
   * @property {{x: number, y: number}} d direction, du bout a vers le bout b
   * @property {{x: number, y: number}} n normale, tournée vers le côté L
   * @property {number} L longueur d'axe
   * @property {{x: number, y: number}} aL coin du bout a, côté L ; de même aR, bL et bR
   * @property {number} aN nombre de murs qui se touchent au bout a ; de même bN
   * @property {{x: number, y: number}[]} poly contour du mur
   */
  /**
   * @typedef {Object} Piece
   * @property {{x: number, y: number}[]} poly contour par l'axe des murs
   * @property {{x: number, y: number}[]} inner contour par leurs faces
   * @property {number} area surface en m², sans les îlots ni les trémies ; rawArea : îlots et trémies compris
   * @property {number} carrez surface loi Carrez
   * @property {number} ceil hauteur sous plafond : celle du plus haut de ses murs
   * @property {Object[]} holes îlots : murs ou pièces isolés au milieu
   * @property {Object[]} runs côtés, de coin à coin : { p0, p1, len, dir, n, kStart, kEnd, wallIds }
   * @property {{wall: string, side: string}[]} edges faces de murs qui la bordent
   * @property {{x: number, y: number}} label où écrire son nom
   * @property {?Object} seed son nom et son style, gardés dans level.rooms
   */
  const EMPTY = { joints: new Map(), rooms: [], wallRooms: new Map() };
  let derivedAll = [];

  // raccourcis vers le niveau affiché
  Object.defineProperties(M, {
    level: { get: () => M.state.levels[M.state.cur] },
    walls: { get: () => M.level.walls },
    openings: { get: () => M.level.openings },
    furniture: { get: () => M.level.furniture },
    derived: { get: () => derivedAll[M.state.cur] || EMPTY },
    bg: { get: () => M.bgs[M.level.id] || null },
    bgImg: { get: () => M.bgImgs[M.level.id] || null },
  });
  /** @returns {Derive} ce qui se déduit des murs du niveau i */
  M.derivedOf = (i) => derivedAll[i] || EMPTY;
  /** Hauteur du sol du niveau i, dalles comprises. */
  M.levelBase = (i) => {
    let y = 0;
    for (let j = 0; j < i; j++) y += M.state.levels[j].height + M.state.settings.slab;
    return y;
  };

  // recherche par identifiant, dans le niveau affiché ou dans lv
  M.wallById = (id, lv) => (lv || M.level).walls.find((w) => w.id === id);
  M.openingById = (id, lv) => (lv || M.level).openings.find((o) => o.id === id);
  M.furnById = (id, lv) => (lv || M.level).furniture.find((f) => f.id === id);
  // direction d'un mur (de longueur 1, du bout a vers le bout b) et longueur de son axe
  M.wallDir = (w) => U.norm(U.sub(w.b, w.a));
  M.wallLen = (w) => U.dist(w.a, w.b);

  /** Recalcule ce qui se déduit des murs, pour tous les niveaux. @param {boolean} shrink rétrécir les ouvertures qui ne tiennent plus dans leur mur */
  M.recompute = function (shrink) {
    derivedAll = M.state.levels.map((lv) => base.computeLevel(lv, shrink));
  };

  // ------------------------------------------------------------------
  // Historique / persistance
  // ------------------------------------------------------------------
  let hist = [], hi = -1; // états du plan, en texte, et place de celui qui est affiché ; 150 au plus
  function syncSeeds() {
    M.state.levels.forEach((lv, i) => {
      const keep = [];
      for (const r of derivedAll[i].rooms) if (r.seed) {
        r.seed.x = U.r3(r.label.x);
        r.seed.y = U.r3(r.label.y);
        keep.push(r.seed);
      }
      lv.rooms = keep;
    });
  }
  // oublie une sélection qui n'existe plus ; une pièce sélectionnée suit sa pièce
  function checkSel() {
    const s = M.sel;
    if (!s) return;
    let ok = true;
    if (s.kind === 'wall') ok = !!M.wallById(s.id);
    else if (s.kind === 'opening') ok = !!M.openingById(s.id);
    else if (s.kind === 'furniture' || s.kind === 'multi') {
      if (M.nettoieSel()) M.emit('select');
    }
    else if (s.kind === 'note') ok = !!M.noteById(s.id);
    else if (s.kind === 'room') {
      const r = M.roomAt(s);
      ok = !!r;
      if (r) {
        s.x = r.label.x;
        s.y = r.label.y;
      }
    }
    if (!ok) {
      M.sel = null;
      M.emit('select');
    }
  }
  M.planId = null; // identifiant du plan ouvert dans « Mes plans » (plans.js) ; il n'est pas dans le fichier du plan
  M.garde = 'tout'; // ce que la dernière écriture a pu garder : 'tout', 'sansImages' (à décalquer), ou '' si le stockage refuse
  M.gardeLe = 0;
  M.imagesManquantes = false; // vrai tant que des images laissées de côté n'ont pas été retrouvées
  // écrit le plan ouvert dans localStorage, avec ses images à décalquer s'il y a la place
  function persist() {
    const o = { id: M.planId, date: (M.gardeLe = Date.now()), state: M.state };
    // tente une écriture ; false si le stockage est plein ou bloqué
    const ecrire = (plus) => {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(Object.assign({}, o, plus)));
        return true;
      } catch (e) {
        return false; // stockage plein ou bloqué
      }
    };
    M.garde = !M.imagesManquantes && ecrire({ bgs: M.bgs }) ? 'tout' : ecrire({ sansImages: true }) ? 'sansImages' : '';
    M.emit('garde');
  }
  M.persist = persist;

  // changement transitoire (pendant un glisser) : pas d'entrée d'historique
  M.touch = function () {
    M.recompute(false);
    M.emit('change', { transient: true });
  };
  // changement validé
  M.commit = function () {
    M.state.levels.forEach(base.normalizeLevel);
    M.recompute(true);
    syncSeeds();
    const j = JSON.stringify(M.state);
    if (hist[hi] !== j) {
      hist.length = hi + 1;
      hist.push(j);
      if (hist.length > 150) hist.shift();
      hi = hist.length - 1;
    }
    persist();
    checkSel();
    M.emit('change', {});
    M.emit('history');
  };
  // revient à l'état i de l'historique et prévient tout le monde
  function restoreAt(i) {
    hi = i;
    const before = M.state.cur;
    M.state = JSON.parse(hist[hi]);
    M.recompute(false);
    persist();
    checkSel();
    if (M.state.cur !== before) M.emit('level');
    M.emit('change', {});
    M.emit('select');
    M.emit('history');
  }
  // annuler, rétablir
  M.undo = () => {
    if (hi > 0) restoreAt(hi - 1);
  };
  M.redo = () => {
    if (hi < hist.length - 1) restoreAt(hi + 1);
  };
  M.canUndo = () => hi > 0;
  M.canRedo = () => hi < hist.length - 1;

  /** Change la sélection et prévient. @param {?Object} sel voir M.sel */
  M.select = function (sel) {
    M.sel = sel || null;
    M.emit('select');
  };

  // complète un plan venu d'un fichier : ce qui manque prend sa valeur de départ
  function sanitize(st) {
    const b = M.blank();
    st.settings = Object.assign(b.settings, st.settings || {});
    st.name = st.name || b.name;
    st.custom = Array.isArray(st.custom) ? st.custom : [];
    if (!Array.isArray(st.levels) || !st.levels.length) st.levels = b.levels;
    for (const lv of st.levels) {
      lv.id = lv.id || U.uid();
      lv.name = lv.name || 'Niveau';
      lv.height = lv.height || st.settings.wallHeight;
      for (const k of ['walls', 'openings', 'furniture', 'rooms']) if (!Array.isArray(lv[k])) lv[k] = [];
      lv.notes = M.lireNotes(lv.notes);
    }
    st.cur = U.clamp(st.cur | 0, 0, st.levels.length - 1);
    return st;
  }
  // ------------------------------------------------------------------
  // Un autre plan que celui qui est ouvert, pour le montrer sans l'ouvrir
  // ------------------------------------------------------------------
  /**
   * Fait tout ce que fait fn comme si ce plan était ouvert : lecture, dessin, 3D. fn ne doit ni attendre, ni modifier le plan.
   * @param {{state: Object, derives: Object[]}} plan lu par M.lirePlan
   */
  M.avecPlan = function (plan, fn) {
    const avant = [M.state, derivedAll, M.sel, M.bgs];
    [M.state, derivedAll, M.sel, M.bgs] = [plan.state, plan.derives, null, {}];
    try {
      return fn();
    } finally {
      [M.state, derivedAll, M.sel, M.bgs] = avant;
    }
  };
  /** Lit le texte d'un fichier de plan sans l'ouvrir. */
  M.lirePlan = function (texte) {
    const plan = { state: sanitize(JSON.parse(texte).state), derives: [] };
    M.avecPlan(plan, () => {
      M.state.levels.forEach(base.normalizeLevel);
      M.recompute(true);
      plan.derives = derivedAll;
    });
    return plan;
  };
  /**
   * Ouvre un plan à la place du plan ouvert, avec un historique neuf. Un plan abîmé lève une erreur et laisse l'autre en place.
   * @param {Object} state @param {Object} [bgs] images à décalquer, par niveau
   */
  M.load = function (state, bgs) {
    const before = M.state;
    if (!M.planId) M.planId = U.uid();
    M.state = sanitize(state);
    try {
      M.state.levels.forEach(base.normalizeLevel);
      M.recompute(true);
    } catch (e) { // plan abîmé : le plan ouvert reste en place
      M.state = before;
      M.recompute(false);
      throw e;
    }
    M.bgs = bgs || {};
    M.bgImgs = {};
    for (const id in M.bgs) loadBgImg(id);
    M.sel = null;
    hist = [];
    hi = -1;
    M.commit();
    M.emit('load');
    M.emit('level');
    M.emit('select');
  };
  /** Reprend le plan gardé dans localStorage. @returns {boolean} faux s'il n'y en a pas, ou s'il est illisible */
  M.restore = function () {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return false;
      const o = JSON.parse(raw);
      if (!o || !o.state || !Array.isArray(o.state.levels)) return false;
      M.planId = o.id || null;
      M.repriseDu = o.date || 0;
      M.imagesManquantes = !!o.sansImages;
      M.load(o.state, o.bgs);
      return true;
    } catch (e) {
      return false;
    }
  };
  /** Texte du fichier d'un plan, images à décalquer comprises. */
  M.exportJSON = () => JSON.stringify({ app: 'simu3d', version: 1, state: M.state, bgs: M.bgs });
  /** Ouvre le texte d'un fichier de plan. Lève « Fichier non reconnu » si ce n'en est pas un. */
  M.importJSON = function (text) {
    const o = JSON.parse(text);
    const st = o && o.state ? o.state : o;
    if (!st || !Array.isArray(st.levels)) throw new Error('Fichier non reconnu');
    M.load(st, o.bgs);
  };

  // charge l'image à décalquer gardée sous cet identifiant, puis fait redessiner
  function loadBgImg(id) {
    const bg = M.bgs[id];
    if (!bg) return;
    const img = new Image();
    img.onload = () => {
      M.bgImgs[id] = img;
      M.emit('change', { transient: true });
    };
    img.src = bg.src;
  }
  /** Pose l'image à décalquer du niveau affiché, ou la retire (null). */
  M.setBg = function (bg) {
    const id = M.level.id;
    if (bg) {
      M.bgs[id] = bg;
      loadBgImg(id);
    } else {
      delete M.bgs[id];
      delete M.bgImgs[id];
    }
    persist();
    M.emit('change', { transient: true });
    M.emit('select');
  };

  // ------------------------------------------------------------------
  // Niveaux (étages)
  // ------------------------------------------------------------------
  M.setLevel = function (i) {
    i = U.clamp(i, 0, M.state.levels.length - 1);
    if (i === M.state.cur) return;
    M.state.cur = i;
    M.sel = null;
    persist();
    M.emit('level');
    M.emit('change', {});
    M.emit('select');
  };
  /** Ajoute un étage et l'affiche. @param {string} mode 'empty' : vide ; 'all' : avec tous les murs du niveau affiché ; sinon ses seuls murs extérieurs */
  M.addLevel = function (mode) {
    const s = M.state, src = M.level, d = M.derived;
    const lv = newLevel('Étage ' + s.levels.length, s.settings.wallHeight);
    if (mode !== 'empty') for (const w of src.walls) {
      const wr = d.wallRooms.get(w.id) || {};
      const ext = !!wr.L !== !!wr.R;
      if (mode !== 'all' && !ext) continue;
      const nw = Object.assign(JSON.parse(JSON.stringify(w)), { id: U.uid(), h: lv.height, colorL: s.settings.wallColor, colorR: s.settings.wallColor });
      for (const k of M.HABILLAGE) for (const c of 'LR') delete nw[k + c];
      lv.walls.push(nw);
    }
    s.levels.push(lv);
    s.cur = s.levels.length - 1;
    M.sel = null;
    M.commit();
    M.emit('level');
    M.emit('select');
  };
  /** Retire le niveau i. Il en reste toujours un. */
  M.removeLevel = function (i) {
    const s = M.state;
    if (s.levels.length < 2) return;
    const lv = s.levels[i];
    delete M.bgs[lv.id];
    delete M.bgImgs[lv.id];
    s.levels.splice(i, 1);
    s.cur = U.clamp(s.cur > i ? s.cur - 1 : s.cur, 0, s.levels.length - 1);
    M.sel = null;
    M.commit();
    M.emit('level');
    M.emit('select');
  };
  /** Change la hauteur sous plafond du niveau affiché. Les murs qui avaient l'ancienne hauteur suivent. */
  M.setLevelHeight = function (h) {
    const lv = M.level, old = lv.height;
    lv.height = h;
    for (const w of lv.walls) if (Math.abs(w.h - old) < 0.001) w.h = h;
    // ce qui est fixé au plafond le suit
    for (const f of lv.furniture) if ((S3D.Catalog.get(f.type) || {}).plafond && Math.abs(f.elev + f.h - old) < 0.01) f.elev = U.r3(h - f.h);
  };
})();
