/* Éditeur de plan 2D (canvas) : état commun, cadrage, choix de l'outil. Le reste est dans :
   editor2d-aimant.js (aimantation, objet sous le curseur), editor2d-dessin.js (le plan), editor2d-reperes.js (sélection et outil en cours),
   editor2d-mesure.js (distances), editor2d-notes.js (notes), editor2d-outils.js (murs, pièces, ouvertures, échelle, cotes), editor2d-souris.js (souris et clavier),
   editor2d-comparer.js (deux plans), editor2d-face.js (mur vu de face), editor2d-impression.js (PDF à l'échelle). */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model;
  const E = (S3D.Editor = {});
  const OPEN_TOOLS = { door: 1, window: 1, bay: 1, passage: 1 };

  const canvas = U.el('canvas', { class: 'plan-canvas' }), ctx = canvas.getContext('2d');
  const view = (E.view = { scale: 70, ox: 120, oy: 120 }); // pixels par mètre, et position à l'écran du point (0, 0)
  const mouse = { sx: 0, sy: 0, w: { x: 0, y: 0 }, inside: false }; // sx, sy à l'écran ; w dans le plan
  const keys = { space: false, alt: false };
  // ce que l'on est en train de faire ; positions en mètres dans le plan
  const etat = {
    W: 0, H: 0, // taille du dessin, en pixels
    drag: null, // glisser en cours : { type, … }, voir editor2d-souris.js
    hover: null, // objet survolé : { kind, id }
    dropGhost: null, // meuble du catalogue qu'on glisse : { type, x, y }
    anneau: false, // le curseur est sur le rond qui tourne le meuble choisi
    snapInfo: null, // point aimanté sous le curseur, avec ses guides
    draft: null, typed: '', // mur en cours : { from }, et longueur tapée au clavier
    roomDraft: null, // pièce en cours : { a, b, click }
    ghost: null, // ouverture prête à poser : { wall, pos, w, kind, swing }
    mesureDe: null, mesures: [], // outil Mesurer : premier point cliqué, et mesures faites : [a, b]
    calib: null, // points cliqués sur l'image à décalquer : { pts }
    export: false, // pendant un export, seul le plan est dessiné : true pour une image, 'feuille' pour le PDF (sans grille, avec les cotes), 'vignette' pour un aperçu,
    // 'vue' pour comparer deux plans
    montrer: null, zone: null, // pour une feuille : ce qui se voit ({ meubles, elec, eau, notes, cotes }), et l'espace permis aux notes, en pixels
    noteHits: [], noteDraft: null, // notes affichées, et note qu'on pose : { a, b }
    dimHits: [], dimInput: null, // cotes affichées, et champ de saisie ouvert sur l'une d'elles
  };
  let dpr = 1, raf = 0;
  let cadre = true; // le plan est cadré par E.fit, sans zoom ni déplacement depuis : il le reste quand le volet change de taille
  E.tool = 'select';

  const toS = (p) => ({ x: p.x * view.scale + view.ox, y: p.y * view.scale + view.oy });
  const toW = (sx, sy) => ({ x: (sx - view.ox) / view.scale, y: (sy - view.oy) / view.scale });
  /** Redessine le plan à la prochaine image. Plusieurs demandes ne font qu'un dessin. */
  E.requestDraw = () => {
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0;
      E.draw();
    });
  };

  /** Pose le plan dans son volet et se branche sur le modèle. */
  E.init = function (container) {
    container.appendChild(canvas);
    new ResizeObserver(resize).observe(container);
    resize();
    E.base.ecouter();
    M.on('change', E.requestDraw);
    M.on('select', E.requestDraw);
    M.on('level', () => {
      cancelTool();
      E.fit();
    });
    M.on('load', () => E.fit());
  };
  // le volet a changé de taille : le dessin suit
  function resize() {
    const { W, H } = etat;
    etat.W = canvas.parentNode.clientWidth;
    etat.H = canvas.parentNode.clientHeight;
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(etat.W * dpr));
    canvas.height = Math.max(1, Math.round(etat.H * dpr));
    canvas.style.width = etat.W + 'px';
    canvas.style.height = etat.H + 'px';
    if (etat.W && etat.H && (E._needFit || (cadre && (W !== etat.W || H !== etat.H)))) E.fit();
    else if (W && H && etat.W && etat.H) {
      // vue choisie à la main : ce qui était au milieu y reste
      view.ox += (etat.W - W) / 2;
      view.oy += (etat.H - H) / 2;
    }
    E.draw();
  }
  // prépare le canvas ; faux s'il n'a pas encore de taille
  const effacer = (fond) => {
    if (!etat.W || !etat.H) return false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = fond;
    ctx.fillRect(0, 0, etat.W, etat.H);
    return true;
  };

  // dessine dans le canvas avec une autre taille et une autre vue, donne le canvas à `prendre`, puis remet la vue comme avant
  function autrement(W, H, densite, vue, dessiner, prendre) {
    const avant = Object.assign({}, view), taille = { W: etat.W, H: etat.H };
    Object.assign(etat, { W, H });
    Object.assign(view, vue);
    dpr = densite;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    try {
      effacer('#ffffff');
      dessiner();
      return prendre();
    } finally {
      Object.assign(view, avant);
      Object.assign(etat, taille);
    }
  }
  // image JPEG d'une feuille
  function surFeuille(W, H, densite, vue, dessiner) {
    try {
      return autrement(W, H, densite, vue, dessiner, () => ({ data: canvas.toDataURL('image/jpeg', 0.92), px: canvas.width, py: canvas.height }));
    } finally {
      resize();
    }
  }
  // recopie le dessin dans un autre canvas ; le plan n'est plus à sa taille, E.base.resize la lui rend une fois qu'on a fini
  const versCanvas = (cible, W, H, densite, vue, dessiner) => autrement(W, H, densite, vue, dessiner, () => {
    cible.width = canvas.width;
    cible.height = canvas.height;
    cible.getContext('2d').drawImage(canvas, 0, 0);
  });

  // ------------------------------------------------------------------ cadrage
  // cadre des murs et des meubles du niveau affiché ; null s'il est vide
  function contentBox() {
    const pts = [];
    for (const w of M.walls) pts.push(w.a, w.b);
    for (const f of M.furniture) pts.push(...M.furnCorners(f));
    return pts.length ? U.bbox(pts) : null;
  }
  /** Cadre tout le plan dans le volet. */
  E.fit = function () {
    if (!etat.W || !etat.H) {
      E._needFit = true;
      return;
    }
    E._needFit = false;
    cadre = true;
    const b = contentBox();
    if (!b) {
      view.scale = 70;
      view.ox = etat.W / 2 - 3 * 70;
      view.oy = etat.H / 2 - 2.5 * 70;
    } else {
      const m = Math.min(70, etat.W * 0.09, etat.H * 0.09) + 14;
      view.scale = U.clamp(Math.min((etat.W - 2 * m) / Math.max(b.w, 1), (etat.H - 2 * m - 30) / Math.max(b.h, 1)), 12, 160);
      view.ox = etat.W / 2 - ((b.x0 + b.x1) / 2) * view.scale;
      view.oy = etat.H / 2 + 15 - ((b.y0 + b.y1) / 2) * view.scale;
    }
    E.requestDraw();
  };
  // la vue a été choisie à la main : elle ne se recadre plus toute seule
  E.bouge = () => {
    cadre = false;
  };
  /** Zoome d'un facteur f autour d'un point de l'écran, le milieu du volet par défaut. */
  E.zoom = function (f, sx, sy) {
    E.bouge();
    if (sx == null) {
      sx = etat.W / 2;
      sy = etat.H / 2;
    }
    const p = toW(sx, sy), s = U.clamp(view.scale * f, 8, 700);
    view.scale = s;
    view.ox = sx - p.x * s;
    view.oy = sy - p.y * s;
    E.requestDraw();
  };
  /** Point du plan au milieu du volet : là où poser ce qu'on ajoute sans le glisser. */
  E.centerWorld = function () {
    if (etat.W && etat.H) return toW(etat.W / 2, etat.H / 2);
    const b = contentBox();
    return b ? { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 } : { x: 2, y: 2 };
  };

  // ------------------------------------------------------------------ outil choisi
  // oublie ce que l'outil avait commencé
  function cancelTool() {
    etat.draft = null;
    etat.roomDraft = null;
    etat.ghost = null;
    etat.calib = null;
    etat.mesureDe = null;
    etat.mesures = [];
    etat.noteDraft = null;
    etat.typed = '';
    etat.snapInfo = null;
  }
  /** Change d'outil : 'select', 'wall', 'room', 'door', 'window', 'bay', 'passage', 'measure', 'note' ou 'calib'. */
  E.setTool = function (t) {
    if (etat.draft) E.base.finirTrace();
    cancelTool();
    E.tool = t;
    if (t === 'calib') etat.calib = { pts: [] };
    canvas.style.cursor = t === 'select' ? 'default' : 'crosshair';
    M.emit('tool');
    E.requestDraw();
  };
  /** Phrase d'aide de l'outil en cours, pour la barre du bas. */
  E.hint = function () {
    switch (E.tool) {
      case 'wall':
        return etat.draft ? 'Cliquez le point suivant, ou tapez une longueur ' + (M.state.settings.wallLength === 'interieur' ? 'intérieure ' : '') + 'en cm puis Entrée. Double-clic ou Échap pour terminer.' : 'Cliquez pour commencer un mur';
      case 'room':
        return 'Glissez pour tracer la pièce (dimensions intérieures)';
      case 'door': case 'window': case 'bay': case 'passage':
        return 'Cliquez un mur pour la poser. Échap pour quitter.';
      case 'measure':
        return etat.mesureDe ? 'Cliquez le second point. Alt coupe l’aimantation.' : etat.mesures.length ? 'Cliquez pour une autre mesure. Échap pour effacer.' : 'Cliquez deux points pour mesurer leur distance';
      case 'note':
        return 'Cliquez où écrire, ou glissez de ce que vous montrez vers la place du texte pour ajouter une flèche';
      case 'calib':
        return 'Cliquez deux points de l’image dont vous connaissez la distance';
      default:
        return 'Clic pour sélectionner, glisser pour déplacer, molette pour zoomer, double-clic sur une cote pour la changer';
    }
  };

  const REGLAGES = { elec: 'showElec', eau: 'showEau', notes: 'showNotes' };
  /** Ce qui se voit sur le plan : 'meubles', 'elec', 'eau' ou 'notes'. */
  const visible = (quoi) => (etat.montrer ? etat.montrer[quoi] : !REGLAGES[quoi] || M.state.settings[REGLAGES[quoi]]);

  // ce que partagent les fichiers editor2d-*.js ; chacun y ajoute ses fonctions
  E.base = { OPEN_TOOLS, canvas, ctx, etat, view, mouse, keys, toS, toW, effacer, resize, surFeuille, versCanvas, visible, cancelTool };
})();
