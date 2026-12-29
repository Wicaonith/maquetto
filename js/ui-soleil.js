/* Interface, panneau de droite : le soleil de la vue 3D. Le nord et la ville sont gardés avec le plan, le jour et l'heure non */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, So = S3D.Soleil, V = S3D.View3D, UI = S3D.UI, el = U.el;
  const { $, ligne, avecUnite } = UI.base;
  const DEBUT = 240, FIN = 1380, SVG = 'http://www.w3.org/2000/svg'; // heures proposées : de 4 h à 23 h
  const deuxChiffres = (n) => String(n).padStart(2, '0');
  const aujourdhui = (d = new Date()) => d.getFullYear() + '-' + deuxChiffres(d.getMonth() + 1) + '-' + deuxChiffres(d.getDate());
  const nord = () => M.state.settings.nord || 0;
  let sync = () => {};

  // rose des vents à tourner : le haut est celui du plan
  function rose() {
    const forme = (nom, attr) => {
      const e = document.createElementNS(SVG, nom);
      for (const k in attr) e.setAttribute(k, attr[k]);
      return e;
    };
    const s = forme('svg', { viewBox: '-50 -50 100 100', class: 'rose', role: 'img', 'aria-label': 'Direction du nord sur le plan' }), aiguille = forme('g', {}), soleil = forme('circle', { r: 6, class: 'astre' });
    const lettre = forme('text', { y: -27, 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
    lettre.textContent = 'N';
    aiguille.append(forme('path', { d: 'M0-18 7 0H-7z', class: 'pointe' }), forme('path', { d: 'M0 18 7 0H-7z', class: 'queue' }), lettre);
    s.append(forme('circle', { r: 47, class: 'tour' }), aiguille, soleil);
    const tourner = (e) => {
      const b = s.getBoundingClientRect(), a = U.deg(Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)));
      M.state.settings.nord = Math.round((a + 360) % 360) % 360;
      M.emit('change', { transient: true });
    };
    s.addEventListener('pointerdown', (e) => {
      s.setPointerCapture(e.pointerId);
      tourner(e);
      s.addEventListener('pointermove', tourner);
      s.addEventListener('lostpointercapture', () => {
        s.removeEventListener('pointermove', tourner);
        M.commit();
      }, { once: true });
    });
    return { s, placer(p) {
      const a = U.rad(p.azimut + nord());
      aiguille.setAttribute('transform', 'rotate(' + nord() + ')');
      soleil.setAttribute('cx', 40 * Math.sin(a));
      soleil.setAttribute('cy', -40 * Math.cos(a));
      soleil.setAttribute('visibility', p.hauteur > 0 ? 'visible' : 'hidden');
    } };
  }

  // construit le panneau ; rend de quoi le remettre à jour (tout : refaire aussi les heures de soleil des pièces)
  function remplir(boite) {
    const r = rose(), degres = el('input', { type: 'number', min: 0, max: 359, 'aria-label': 'Direction du nord, en degrés' });
    degres.addEventListener('change', () => {
      const v = parseFloat(degres.value);
      if (Number.isFinite(v)) M.state.settings.nord = ((Math.round(v) % 360) + 360) % 360;
      M.commit();
    });
    const ville = el('select', { 'aria-label': 'Ville proche' }, Object.entries(So.VILLES).map(([id, v]) => el('option', { value: id }, v.nom)));
    ville.addEventListener('change', () => {
      M.state.settings.ville = ville.value;
      M.commit();
    });
    const jour = el('input', { type: 'date', 'aria-label': 'Jour' }), heure = el('input', { type: 'range', min: DEBUT, max: FIN, step: 5, 'aria-label': 'Heure' });
    jour.addEventListener('change', () => jour.value && V.setSoleil({ jour: jour.value }));
    heure.addEventListener('input', () => V.setSoleil({ heure: +heure.value }));
    const saison = (texte, mj) => el('button', { type: 'button', onclick: () => V.setSoleil({ jour: V.soleil.jour.slice(0, 4) + mj }) }, texte);
    const montre = el('b'), etat = el('p'), pieces = el('ul'), aide = el('p', { class: 'hint-text' }, 'Tournez la rose pour que le N montre le nord sur votre plan. Une carte ou la boussole d’un téléphone le donne.');
    boite.replaceChildren(
      el('div', { class: 'soleil-tete' }, el('h3', null, 'Soleil'), el('button', { type: 'button', class: 'icon', title: 'Éteindre le soleil', 'aria-label': 'Fermer', onclick: () => basculer(false) }, '×')),
      el('div', { class: 'soleil-nord' }, r.s, el('div', null, el('span', { class: 'lab' }, 'Nord du plan'), avecUnite(degres, '°'))), aide,
      ligne('Ville', ville), ligne('Jour', jour), el('div', { class: 'actions' }, saison('Hiver', '-12-21'), saison('Printemps', '-03-20'), saison('Été', '-06-21')),
      ligne('Heure', heure, montre), etat, el('h4', { class: 'p-sect' }, 'Soleil dans les pièces'), pieces,
      el('p', { class: 'hint-text' }, 'Sans compter les immeubles ni les arbres d’en face.'));
    // les heures des pièces ne changent pas avec l'heure affichée : on ne les refait que si le plan ou le jour change
    let vus = '';
    const lister = () => {
      const liste = So.pieces(V.soleil.jour), texte = JSON.stringify(liste);
      if (texte === vus) return;
      vus = texte;
      pieces.replaceChildren(...(liste.length ? liste.map((p) => el('li', null, el('span', null, p.nom), el('span', null, p.periodes.map(([a, b]) => So.heure(a) + ' à ' + So.heure(b)).join(', ') || 'pas de soleil'))) : [el('li', null, 'Aucune fenêtre ne donne dehors à ce niveau')]));
    };
    return (tout) => {
      const s = V.soleil, p = So.position(s.jour, s.heure);
      r.placer(p);
      if (document.activeElement !== degres) degres.value = nord();
      ville.value = M.state.settings.ville || 'paris';
      if (document.activeElement !== jour) jour.value = s.jour;
      heure.value = s.heure;
      montre.textContent = So.heure(s.heure);
      aide.hidden = M.state.settings.nord != null;
      const { lever, coucher } = So.journee(s.jour);
      etat.textContent = (p.hauteur > 0 ? 'Soleil ' + So.cote(p.azimut) + ', à ' + Math.round(p.hauteur) + '° de haut. ' : 'Il fait nuit. ') + 'Lever à ' + So.heure(lever) + ', coucher à ' + So.heure(coucher) + '.';
      if (tout) lister();
    };
  }

  // allume ou éteint le soleil ; au premier allumage, part de maintenant s'il fait jour
  function basculer(actif) {
    if (actif && !V.soleil.jour) {
      // maintenant s'il fait jour, sinon le milieu de la journée
      const d = new Date(), jour = aujourdhui(d), m = Math.round((d.getHours() * 60 + d.getMinutes()) / 5) * 5, j = So.journee(jour);
      Object.assign(V.soleil, { jour, heure: m > j.lever + 30 && m < j.coucher - 30 ? m : Math.round((j.lever + j.coucher) / 10) * 5 });
    }
    // des murs coupés à un mètre laisseraient passer le soleil
    const murs = $('wallMode'), bas = murs.querySelector('[value="low"]');
    bas.disabled = actif;
    if (actif && murs.value === 'low') {
      murs.value = 'auto';
      V.setWallMode('auto');
    }
    if (actif && $('app').classList.contains('no-right')) $('toggleRight').click(); // le panneau de droite est replié
    V.setSoleil({ actif });
    if (actif) $('right').scrollTop = 0;
  }

  /** À appeler au démarrage : le bouton du soleil et son panneau, tenus à jour avec le plan. */
  UI.brancherSoleil = function () {
    const boite = $('soleil'), b = $('btnSoleil');
    if (!V.ok) return b.remove();
    let jour = '';
    b.onclick = () => basculer(!V.soleil.actif);
    M.on('soleil', () => {
      const { actif } = V.soleil;
      b.classList.toggle('on', actif);
      b.setAttribute('aria-pressed', String(actif));
      if (actif && boite.hidden) {
        sync = remplir(boite);
        jour = '';
      }
      boite.hidden = !actif;
      if (actif) sync(jour !== V.soleil.jour);
      jour = V.soleil.jour;
    });
    // les réglages de ce qu'on choisit sont sous le panneau
    M.on('select', () => V.soleil.actif && M.sel && $('props').scrollIntoView({ block: 'start' }));
    for (const e of ['change', 'level', 'load']) M.on(e, () => V.soleil.actif && sync(true));
  };
})();
