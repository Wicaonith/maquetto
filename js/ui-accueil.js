/* Visite guidée : quelques bulles qui montrent où se trouve l'essentiel. S'ouvre au premier lancement, puis depuis l'aide */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, UI = S3D.UI, el = U.el;
  const { $, lire, garder, bouton, figerPage } = UI.base, VU = 'simu3d.accueil', MARGE = 14, BORD = 6;

  // zone de la page à montrer (aucune : bulle au milieu), titre et texte
  const ETAPES = [
    [null, 'Bienvenue dans Maquetto', 'Ce petit tour montre où se trouve l’essentiel.'],
    ['#tools', 'Dessiner', '« Pièce » trace un rectangle, « Mur » un mur à la fois. Les portes et les fenêtres se posent sur les murs.'],
    ['#meubles', 'Meubler', 'Glissez un meuble sur le plan. « ＋ Créer » en fait un à vos mesures.'],
    ['#right', 'Régler', 'Cliquez un mur, une pièce ou un meuble : ses mesures et ses couleurs sont ici. Un double-clic sur une cote du plan la change aussi.'],
    ['#pane3d', 'Voir en 3D', 'Glissez pour tourner autour. « Visite » vous fait marcher dans l’appartement, escaliers compris.'],
    ['#mesPlans', 'Vos plans', 'Ils s’enregistrent tout seuls. « Nouveau » en commence un autre, sans toucher à celui-ci.'],
  ];

  let etape = -1, exemple = false; // exemple : premier lancement, sur l'appartement d'exemple

  // met le trou sur la zone de l'étape, et la bulle à côté sans sortir de la fenêtre
  function placer() {
    const zone = ETAPES[etape][0] && document.querySelector(ETAPES[etape][0]).getBoundingClientRect(), a = $('accueil');
    const trou = a.querySelector('.trou'), bulle = a.querySelector('.bulle'), L = window.innerWidth, H = window.innerHeight, b = bulle.getBoundingClientRect();
    const visible = zone && zone.width > 0 && zone.height > 0;
    const r = visible ? { x0: zone.left - BORD, y0: zone.top - BORD, x1: zone.right + BORD, y1: zone.bottom + BORD } : { x0: L / 2, y0: H / 2, x1: L / 2, y1: H / 2 };
    Object.assign(trou.style, { left: r.x0 + 'px', top: r.y0 + 'px', width: r.x1 - r.x0 + 'px', height: r.y1 - r.y0 + 'px' });
    let x = (r.x0 + r.x1 - b.width) / 2, y = (r.y0 + r.y1 - b.height) / 2;
    if (visible) {
      // à droite de la zone, sinon à gauche, sinon dessous
      if (r.x1 + MARGE + b.width < L) x = r.x1 + MARGE;
      else if (r.x0 - MARGE - b.width > 0) x = r.x0 - MARGE - b.width;
      else if (r.y1 + MARGE + b.height < H) y = r.y1 + MARGE;
    }
    Object.assign(bulle.style, { left: U.clamp(x, MARGE, Math.max(MARGE, L - b.width - MARGE)) + 'px', top: U.clamp(y, MARGE, Math.max(MARGE, H - b.height - MARGE)) + 'px' });
  }
  // affiche l'étape i : son texte et ses boutons, qui changent à la dernière
  function montrer(i) {
    etape = i;
    const [, titre, texte] = ETAPES[i], fin = i === ETAPES.length - 1;
    const suite = fin && exemple ? bouton('Commencer mon plan', () => {
      fermer();
      UI.nouveauDialog();
    }, 'primary') : fin ? bouton('Terminer', fermer, 'primary') : bouton(i ? 'Suivant' : 'Commencer', () => montrer(i + 1), 'primary');
    $('accueil').querySelector('.bulle').replaceChildren(
      el('h2', null, titre), el('p', null, (exemple && !i ? 'Voici un appartement d’exemple. ' : '') + texte),
      el('div', { class: 'actions' }, el('span', { class: 'compte' }, i + 1 + ' sur ' + ETAPES.length),
        i && !(fin && exemple) ? bouton('Retour', () => montrer(i - 1)) : null, fin && !exemple ? null : bouton(fin ? 'Garder l’exemple' : 'Passer', fermer), suite));
    placer();
    suite.focus();
  }
  // ferme la visite et retient qu'elle a été vue
  function fermer() {
    garder(VU, '1');
    $('accueil').hidden = true;
    figerPage(false);
    window.removeEventListener('resize', placer);
    window.removeEventListener('keydown', clavier, true);
  }
  // la page derrière ne reçoit aucune touche
  function clavier(e) {
    e.stopPropagation();
    if (e.key === 'Escape') fermer();
    else if (e.key === 'ArrowRight' && etape < ETAPES.length - 1) montrer(etape + 1);
    else if (e.key === 'ArrowLeft' && etape > 0) montrer(etape - 1);
  }

  /** @param {boolean} [premiere] vrai au premier lancement */
  UI.visiteGuidee = function (premiere) {
    const a = $('accueil');
    if (!a.hidden) return;
    exemple = !!premiere;
    a.replaceChildren(el('div', { class: 'trou' }), el('div', { class: 'bulle', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Visite guidée' }));
    a.hidden = false;
    figerPage(true);
    window.addEventListener('resize', placer);
    window.addEventListener('keydown', clavier, true);
    montrer(0);
  };
  /** À appeler au démarrage, quand le plan d'exemple vient d'être posé. */
  UI.accueillir = () => lire(VU) || UI.visiteGuidee(true);
})();
