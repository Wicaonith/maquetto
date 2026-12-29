/* Interface, comparaison de deux plans : le plan ouvert et un autre, côte à côte, en 2D ou en 3D. Les deux bougent et zooment ensemble */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor, V = S3D.View3D, Cp = S3D.Comparaison, Plans = S3D.Plans, UI = S3D.UI, el = U.el;
  const { $, bouton, figerPage } = UI.base;
  // genre → nom dans la liste, et couleur
  const GENRES = { deplace: ['Déplacé', '#d97f00'], change: ['Changé', '#3568c9'], ajoute: ['Ajouté', '#23915a'], retire: ['Retiré', '#cc3f33'] };

  let c = null; // comparaison ouverte
  const densite = () => Math.min(window.devicePixelRatio || 1, 2);
  const nombre = (n, un) => n + ' ' + un + (n > 1 ? 's' : '');

  // ------------------------------------------------------------------ dessin
  // Ce qu'on montre dans chaque plan : le premier porte ce qui a été retiré ou quitté, le second ce qui est nouveau.
  // L'ancienne place ne se voit que pour la différence choisie dans la liste : toutes ensemble, on s'y perd.
  const marques = (k) => c.niveaux.flatMap((n, i) => n.ecarts.filter((e) => (k ? e.b : e.a)).map((e) => {
    const place = Cp.place(e.quoi, k ? e.b : e.a), choisi = e === c.choisi;
    return { i, place, couleur: GENRES[e.genre][1], choisi, avant: k && choisi && e.a ? Cp.place(e.quoi, e.a) : null };
  }));
  // redessine les deux plans, en 2D ou en 3D, à la taille de leur volet
  function dessiner() {
    c.attente = 0;
    const W = c.toiles[0].parentNode.clientWidth, H = c.toiles[0].parentNode.clientHeight;
    if (!W || !H) return;
    if (c.cadrer) cadrer(W, H);
    if (c.vue === '3d') c.trois.dessiner(c.toiles, W, H, densite());
    else c.toiles.forEach((cv, k) => {
      if (c.absent[k]) {
        cv.width = cv.height = 1;
        return;
      }
      const { s, x, y } = c.oeil;
      E.dessinerPlan(cv, W, H, densite(), { scale: s, ox: W / 2 - x * s, oy: H / 2 - y * s }, c.plans[k], marques(k).filter((m) => m.i === c.i), c.cotes);
    });
  }
  const redessiner = () => {
    if (c && !c.attente) c.attente = requestAnimationFrame(() => c && dessiner());
  };
  // tout ce niveau, dans les deux plans
  function cadrer(W, H) {
    c.cadrer = false;
    if (c.vue === '3d') {
      c.trois.dessiner(c.toiles, W, H, densite()); // donne ses proportions à la caméra
      c.trois.cadrer();
      return;
    }
    const b = c.plans.map((p) => E.cadrePlan(p, c.i)).filter(Boolean), pts = b.flatMap((r) => [{ x: r.x0, y: r.y0 }, { x: r.x1, y: r.y1 }]), r = pts.length ? U.bbox(pts) : { x0: 0, y0: 0, x1: 6, y1: 5, w: 6, h: 5 };
    c.oeil = { s: U.clamp(Math.min((W - 50) / Math.max(r.w, 1), (H - 50) / Math.max(r.h, 1)), 8, 200), x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 };
  }

  // ------------------------------------------------------------------ souris
  function brancherSouris(zone, volets) {
    const temoins = volets.map((v) => v.querySelector('.temoin'));
    const local = (e, v) => {
      const r = v.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
    };
    const sous = (e) => volets.findIndex((v) => v.contains(e.target));
    let tire = null;
    // le bouton d'un volet reste un bouton, il ne tire pas le plan
    for (const v of volets) v.querySelector('.volet-nom').addEventListener('pointerdown', (e) => e.stopPropagation());
    zone.addEventListener('pointerdown', (e) => {
      if (c.vue !== '2d') return;
      tire = { x: e.clientX, y: e.clientY };
      zone.setPointerCapture(e.pointerId);
    });
    zone.addEventListener('pointermove', (e) => {
      const k = sous(e), p = k >= 0 && c.vue === '2d' && !tire ? local(e, volets[k]) : null;
      // la croix montre le même endroit dans l'autre plan
      temoins.forEach((t, q) => {
        t.hidden = !p || q === k;
        if (!t.hidden) Object.assign(t.style, { left: p.x + 'px', top: p.y + 'px' });
      });
      if (!tire) return;
      c.oeil.x -= (e.clientX - tire.x) / c.oeil.s;
      c.oeil.y -= (e.clientY - tire.y) / c.oeil.s;
      tire = { x: e.clientX, y: e.clientY };
      redessiner();
    });
    for (const nom of ['pointerup', 'pointercancel']) zone.addEventListener(nom, () => {
      tire = null;
    });
    zone.addEventListener('pointerleave', () => temoins.forEach((t) => {
      t.hidden = true;
    }));
    zone.addEventListener('wheel', (e) => {
      const k = sous(e);
      if (c.vue !== '2d' || k < 0) return;
      e.preventDefault();
      const p = local(e, volets[k]), o = c.oeil, dx = p.x - p.w / 2, dy = p.y - p.h / 2, s = U.clamp(o.s * Math.exp(-e.deltaY * 0.0014), 8, 700);
      // le point sous la souris ne bouge pas
      o.x += dx / o.s - dx / s;
      o.y += dy / o.s - dy / s;
      o.s = s;
      redessiner();
    }, { passive: false });
  }

  // ------------------------------------------------------------------ ce qui se règle
  function choisirNiveau(i) {
    c.i = i;
    c.plans.forEach((p, k) => {
      const n = p.state.levels.length;
      c.absent[k] = i >= n;
      p.state.cur = Math.min(i, n - 1);
      c.volets[k].querySelector('.absent').hidden = !c.absent[k] || c.vue === '3d';
    });
    if (c.trois) c.trois.construire();
    barre();
    redessiner();
  }
  // passe en 2D ou en 3D ; la vue 3D n'est créée qu'à la première demande
  function choisirVue(vue) {
    c.vue = vue;
    c.cadrer = true;
    if (vue === '3d' && !c.trois) {
      c.trois = V.ouvrirComparaison(c.plans.map((plan, k) => ({ plan, get marques() {
        return marques(k);
      } })), c.zone);
      c.trois.controls.addEventListener('change', redessiner);
    }
    if (c.trois) c.trois.controls.enabled = vue === '3d';
    choisirNiveau(c.i);
  }
  // choisit une différence de la liste (un second clic l'oublie) et va la montrer ; i : son niveau
  function choisirEcart(e, i) {
    c.choisi = c.choisi === e ? null : e;
    if (i !== c.i) c.cadrer = true;
    if (i !== c.i || c.trois) choisirNiveau(i);
    if (c.choisi && !c.cadrer) {
      // on ne bouge que s'il est hors de l'image
      const p = Cp.place(e.quoi, e.b || e.a);
      if (c.vue === '3d') c.trois.viser(p, M.avecPlan(c.plans[e.b ? 1 : 0], () => M.levelBase(i)) + (p.y0 + p.y1) / 2);
      else if (Math.abs(p.x - c.oeil.x) * c.oeil.s > c.toiles[0].clientWidth * 0.45 || Math.abs(p.y - c.oeil.y) * c.oeil.s > c.toiles[0].clientHeight * 0.45) Object.assign(c.oeil, { x: p.x, y: p.y });
    }
    liste();
    redessiner();
  }
  // boutons du haut, d'après l'état
  function barre() {
    const seg = (options, choix, fn) => el('div', { class: 'seg' }, options.map(([v, t]) => el('button', { type: 'button', class: v === choix ? 'on' : '', onclick: () => fn(v) }, t)));
    c.boite.querySelector('.comparer-choix').replaceChildren(...[
      c.niveaux.length > 1 ? seg(c.niveaux.map((n, i) => [i, n.nom]), c.i, (i) => {
        c.cadrer = true;
        choisirNiveau(i);
      }) : null,
      V.ok ? seg([['2d', '2D'], ['3d', '3D']], c.vue, choisirVue) : null,
      bouton('Cadrer', () => {
        c.cadrer = true;
        redessiner();
      }),
      c.vue === '2d' ? UI.caseACocher('Cotes', c.cotes, (oui) => {
        c.cotes = oui;
        redessiner();
      }) : null,
    ].filter(Boolean));
  }
  // liste des différences, par niveau puis par genre
  function liste() {
    const total = c.niveaux.reduce((s, n) => s + n.ecarts.length, 0), blocs = [el('h3', null, total ? nombre(total, 'différence') : 'Aucune différence')];
    if (!total) blocs.push(el('p', { class: 'hint-text' }, 'Les murs, les ouvertures et les meubles sont les mêmes.'));
    c.niveaux.forEach((n, i) => {
      if (!n.ecarts.length) return;
      if (c.niveaux.length > 1) blocs.push(el('h4', { class: 'p-sect' }, n.nom));
      for (const [genre, [nom, couleur]] of Object.entries(GENRES)) for (const e of n.ecarts.filter((x) => x.genre === genre)) {
        blocs.push(el('button', { type: 'button', class: 'ecart' + (e === c.choisi ? ' on' : ''), onclick: () => choisirEcart(e, i) },
          el('i', { style: { background: couleur } }), el('span', null, el('b', null, e.nom), el('small', null, nom + (e.detail ? ' · ' + e.detail : '')))));
      }
    });
    const l = c.boite.querySelector('.comparer-liste'), haut = l.scrollTop;
    l.replaceChildren(...blocs);
    l.scrollTop = haut;
  }

  // ------------------------------------------------------------------ ouvrir et fermer
  const resume = (plan) => M.avecPlan(plan, () => {
    const lv = M.state.levels, s = lv.reduce((t, x, i) => t + M.totalArea(i), 0), n = lv.reduce((t, x) => t + x.furniture.length, 0);
    return U.fmtArea(s) + ' · ' + nombre(n, 'meuble');
  });
  // la page derrière ne reçoit aucune touche
  function clavier(e) {
    e.stopPropagation();
    if (e.key === 'Escape') fermer();
  }
  // ferme la comparaison et rend la page
  function fermer() {
    if (!c) return;
    if (c.trois) c.trois.fermer();
    cancelAnimationFrame(c.attente);
    c.observateur.disconnect();
    c = null;
    $('comparer').hidden = true;
    $('comparer').replaceChildren();
    figerPage(false);
    window.removeEventListener('keydown', clavier, true);
    E.base.resize();
  }
  /** Compare le plan ouvert à un autre plan de la liste. */
  UI.comparer = async function (id) {
    const plans = [M.lirePlan(M.exportJSON()), M.lirePlan(await Plans.fichier(id))], boite = $('comparer');
    const volet = (plan, badge) => el('div', { class: 'volet' }, el('canvas'), el('p', { class: 'absent', hidden: true }, 'Ce plan n’a pas ce niveau'), el('span', { class: 'temoin', hidden: true }),
      el('div', { class: 'volet-nom' }, el('b', null, plan.state.name), el('span', null, resume(plan)), badge));
    const ouvrir = bouton('Ouvrir ce plan', () => {
      fermer();
      Plans.ouvrir(id).catch(() => UI.toast('Ce plan n’a pas pu être ouvert'));
    }, 'mini');
    const volets = [volet(plans[0], el('span', { class: 'badge' }, 'Ouvert')), volet(plans[1], ouvrir)], zone = el('div', { class: 'comparer-zone' }, volets), fin = bouton('Fermer', fermer, 'primary');
    boite.replaceChildren(el('header', null, el('h2', null, 'Comparer deux plans'), el('div', { class: 'comparer-choix' }), el('span', { class: 'spacer' }), fin), zone, el('aside', { class: 'comparer-liste' }));
    boite.hidden = false;
    c = { plans, niveaux: Cp.comparer(...plans), boite, zone, volets, toiles: volets.map((v) => v.querySelector('canvas')), absent: [false, false], i: M.state.cur, vue: '2d', cotes: false, choisi: null, oeil: null, cadrer: true, trois: null, attente: 0 };
    c.observateur = new ResizeObserver(redessiner);
    c.observateur.observe(zone);
    figerPage(true);
    window.addEventListener('keydown', clavier, true);
    brancherSouris(zone, volets);
    liste();
    choisirNiveau(c.i);
    fin.focus();
  };
})();
