/* Ce que partagent les meubles réglables (formes-*.js) : couleurs, réglages du panneau, dessin d'origine, déplacements. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog;

  // ---------------------------------------------------------------- couleurs
  const TEINTES = {
    BLANC: '#f4f3ef', CHENE: '#cfae7c', CHENE_FONCE: '#a27b4f', NOYER: '#7a5a3c', PIN: '#dcc08f', NOIR: '#2a2b2e', GRIS: '#8d969c', FONCE: '#4b4f55', BEIGE: '#d9cdb8',
    GRAPHITE: '#5b5f64', TAUPE: '#9c8e80', SAUGE: '#8fa08a', BLEU: '#2f4858', ROSE: '#d8a7a0', CERAMIQUE: '#f6f6f4', DORE: '#b9975b',
  };
  // couleurs qu'un réglage propose, par leur nom dans le plan enregistré : ne pas renommer
  const NUANCES = {
    blanc: TEINTES.BLANC, beige: TEINTES.BEIGE, gris: TEINTES.GRIS, vert: TEINTES.SAUGE, bleu: TEINTES.BLEU, rose: TEINTES.ROSE, chene: TEINTES.CHENE, noyer: TEINTES.NOYER, noir: TEINTES.NOIR,
  };
  const NOMS_NUANCES = { blanc: 'Blanc', beige: 'Beige', gris: 'Gris', vert: 'Vert', bleu: 'Bleu', rose: 'Rose', chene: 'Chêne', noyer: 'Noyer', noir: 'Noir' };

  /**
   * Options d'une liste de couleurs, à lire ensuite dans NUANCES.
   * @param {...string} cles noms pris dans NUANCES, dans l'ordre voulu
   * @returns {string[][]} paires [valeur, libellé]
   */
  const nuances = (...cles) => cles.map((c) => [c, NOMS_NUANCES[c]]);

  // ---------------------------------------------------------------- réglages du panneau
  /**
   * Fabrique les listes de choix d'un modèle.
   * @param {Object} reg départ du modèle : une valeur par réglage à changer
   * @returns {function(string, string, Array, *, Object=): Object} (clé, libellé, options, valeur par défaut, reste de la fiche)
   */
  const listeDeChoix = (reg) => (k, label, options, def, plus) => Object.assign({ k, label, type: 'choix', options, def: reg[k] || def }, plus);

  /**
   * Longueur que le modèle calcule lui-même tant qu'on ne la choisit pas.
   * @param {string} k clé où garder le choix, en mètres ; 0 : calculée
   * @param {string} label
   * @param {number} min en cm
   * @param {number} max en cm
   * @param {function(Object, Object): number} lire (réglages, meuble) → longueur affichée, en cm
   * @param {function(Object): boolean} [si] condition d'affichage
   * @returns {Object[]} le réglage affiché, et celui, caché, qui garde le choix
   */
  const longueurAuto = (k, label, min, max, lire, si) => [{ label, min, max, si, get: lire, set: (q, v) => ({ [k]: v / 100 }) }, { k, cache: true, def: 0 }];
  /** Le même principe pour un nombre entier, à partir de 1. */
  const nombreAuto = (k, label, max, lire) => [{ label, unit: ' ', min: 1, max, get: lire, set: (q, v) => ({ [k]: Math.round(v) }) }, { k, cache: true, def: 0 }];

  /**
   * Assemble les réglages d'un meuble et son dessin. Tant qu'aucun réglage n'a été touché, le meuble garde le dessin d'origine du modèle :
   * les plans déjà faits ne changent pas.
   * @param {Object[]} params réglages du panneau
   * @param {?function(Object, Object)} ancien dessin d'origine (groupe, meuble) ; sans lui, le meuble est toujours dessiné d'après ses réglages
   * @param {function(Object, Object, Object)} dessiner (groupe, meuble, réglages)
   * @returns {{params: Object[], intact: function(Object): boolean, build: function(Object, Object)}}
   */
  function reglable(params, ancien, dessiner) {
    const depart = Object.fromEntries(params.filter((p) => p.k).map((p) => [p.k, p.def]));
    const intact = (q) => !!ancien && Object.keys(depart).every((k) => q[k] === depart[k]);
    return {
      params, intact,
      build: (g, o) => {
        const q = o.opt || depart;
        if (intact(q)) ancien(g, o);
        else dessiner(g, o, q);
      },
    };
  }

  /**
   * Symbole de plan d'un meuble réglable : celui d'origine tant qu'aucun réglage n'a été touché, sinon `dessin`.
   * @param {function(CanvasRenderingContext2D, Object, number, Object, Object)} dessin (ctx, meuble, px, réglages, mesures)
   * @returns {function(CanvasRenderingContext2D, Object, number, Object)} le symbole, à ranger dans SYM
   */
  const symboleRegle = (dessin) => (ctx, f, px, d) => {
    const q = C.opt(f, d);
    if (d.intact(q)) return C.atelier.SYM[d.symAncien](ctx, f, px, d);
    return dessin(ctx, f, px, q, d.mesures(q, f));
  };

  // ---------------------------------------------------------------- grilles
  const MAX = 12, entier = (v, auto) => U.clamp(Math.round(v > 0 ? v : auto), 1, MAX), selon = (x, l) => (typeof x === 'function' ? x(l) : x);
  /**
   * Meuble découpé en colonnes et en rangées.
   * @param {{cols: (number|function(number): number), rangs: (number|function(number): number)}} reg nombre, ou fonction de la largeur, de la hauteur
   * @param {string} label nom du réglage des rangées
   */
  function decoupe(reg, label) {
    const nbCols = (q, w) => entier(q.cols, selon(reg.cols, w)), nbRangs = (q, h) => entier(q.rangs, selon(reg.rangs, h));
    return {
      nbCols, nbRangs, params: [...nombreAuto('cols', 'Colonnes', MAX, (q, f) => nbCols(q, f.w)), ...nombreAuto('rangs', label, MAX, (q, f) => nbRangs(q, f.h))],
      largeurs: (q, f) => new Array(nbCols(q, f.w)).fill(f.w / nbCols(q, f.w)), zones: (q, f) => nbRangs(q, f.h),
    };
  }
  /** Cale le contenu d'une colonne (une lettre par case, celle du haut d'abord) sur le bas d'un meuble de z rangées. */
  const caler = (mot, z) => (mot.length >= z ? mot.slice(-z) : mot.padStart(z, mot[0]));
  /**
   * Lecteur des colonnes enregistrées dans un plan.
   * @param {Object} contenus lettres permises
   * @param {string} defaut contenu qui remplace un mot abîmé
   * @returns {function(*): ?string[]} null s'il n'y a rien d'utilisable
   */
  function lecteur(contenus, defaut) {
    const valide = (s) => typeof s === 'string' && s.length > 0 && s.length <= MAX && [...s].every((c) => Object.hasOwn(contenus, c));
    return (v) => (Array.isArray(v) && v.length ? v.slice(0, MAX).map((s) => (valide(s) ? s : defaut)) : null);
  }

  // ---------------------------------------------------------------- place dans la pièce
  /** Déplace un meuble de dx vers sa droite et de dz vers son avant, quelle que soit son orientation. */
  function decaler(f, dx, dz) {
    const r = U.rad(f.rot || 0), cos = Math.cos(r), sin = Math.sin(r);
    f.x = U.r3(f.x + cos * dx - sin * dz);
    f.y = U.r3(f.y + sin * dx + cos * dz);
  }
  /** Change la profondeur d'un meuble sans décoller son dos du mur. */
  function changerProfondeur(f, d) {
    const d0 = f.d;
    f.d = U.r3(d);
    decaler(f, 0, (f.d - d0) / 2);
  }

  Object.assign(C.atelier, { TEINTES, NUANCES, nuances, listeDeChoix, longueurAuto, nombreAuto, reglable, symboleRegle, decoupe, caler, lecteur, decaler, changerProfondeur });
})();
