/* Vue 3D : la flèche qui monte et descend le meuble choisi. Elle est posée par-dessus l'image, et suit la caméra. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, V = S3D.View3D, H = S3D.Hauteur, T = window.THREE;
  const { etat } = V.base, el = U.el;
  const ECART = 30, BORD = 20; // en pixels : au-dessus du meuble, et au plus près du bord de la vue
  let fleche = null, cote = null, traits = null; // éléments de page
  let prise = null; // glisser en cours : { id, y0, s0, appuis, appui, moved }

  // le meuble à régler : un seul meuble choisi, sur le niveau courant
  function meuble() {
    const f = M.sel && M.sel.kind === 'furniture' ? M.furnById(M.sel.id) : null;
    return f && H.reglable(f) ? f : null;
  }
  const niveau = () => etat.niveaux[M.state.cur];
  // point du niveau courant (x, z au sol, y en hauteur) vers l'écran ; null derrière la caméra
  function versEcran(x, y, z) {
    const p = niveau().group.localToWorld(new T.Vector3(x, y, z)).project(etat.camera);
    return Math.abs(p.z) > 1 ? null : { x: ((p.x + 1) / 2) * etat.container.clientWidth, y: ((1 - p.y) / 2) * etat.container.clientHeight };
  }
  // hauteur du point de l'axe vertical du meuble le plus proche du rayon de la souris ; null si on regarde presque d'aplomb
  function surAxe(e, f) {
    const { origin, direction: d } = V.base.rayon(e), k = 1 - d.y * d.y;
    if (k < 0.02) return null;
    const w = origin.clone().sub(niveau().group.localToWorld(new T.Vector3(f.x, 0, f.y)));
    return (w.y - d.y * w.dot(d)) / k;
  }
  const chemin = (pts) => (pts.every(Boolean) ? 'M' + pts.map((p) => p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('L') : '');
  // du sol au meuble, sur son coin le plus proche de la caméra ; et le tour du dessus qui l'attire
  function dessinTraits(f) {
    const c = etat.camera.position, coin = M.furnCorners(f).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.z) - Math.hypot(b.x - c.x, b.y - c.z))[0];
    const appui = prise && prise.appui, tour = appui ? M.furnCorners(appui).map((p) => versEcran(p.x, appui.elev + appui.h, p.y)) : [];
    return (f.elev > 0 ? chemin([versEcran(coin.x, 0, coin.y), versEcran(coin.x, f.elev, coin.y)]) : '') + (tour.length && chemin(tour) ? chemin(tour) + 'Z' : '');
  }

  /** Place la flèche au-dessus du meuble choisi, ou la cache. Appelée après chaque image. */
  V.base.placerHauteur = function () {
    const f = meuble(), W = etat.container.clientWidth, h = etat.container.clientHeight, p = f && niveau() ? versEcran(f.x, (f.elev || 0) + f.h, f.y) : null;
    const vu = !!p && p.x > 0 && p.x < W && p.y > 0 && p.y < h + ECART;
    fleche.hidden = cote.hidden = !vu;
    traits.style.display = vu ? '' : 'none';
    if (!vu) return;
    const y = U.clamp(p.y - ECART, BORD, h - BORD), v = U.cm(H.lire(f)), nom = prise && prise.appui && H.nom(prise.appui);
    fleche.style.transform = cote.style.transform = 'translate(' + p.x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px)';
    cote.textContent = U.fmt(v, 0) + ' cm' + (nom ? ' · ' + nom : '');
    fleche.setAttribute('aria-valuenow', v);
    fleche.setAttribute('aria-valuemax', U.cm(H.maxi(f)));
    traits.firstChild.setAttribute('d', dessinTraits(f));
  };

  // ------------------------------------------------------------------ gestes
  function appui(e) {
    const f = meuble(), s0 = f && surAxe(e, f);
    if (e.button !== 0 || s0 == null) return;
    e.preventDefault();
    S3D.activePane = '3d';
    fleche.setPointerCapture(e.pointerId);
    prise = { id: f.id, y0: f.elev || 0, s0, appuis: H.appuis(f), appui: null, moved: false };
  }
  function glisse(e) {
    const f = prise && M.furnById(prise.id), s = f ? surAxe(e, f) : null;
    if (s == null) return;
    const r = H.aimanter(f, prise.y0 + s - prise.s0, prise.appuis, e.altKey);
    if (!prise.moved && r.elev === prise.y0) return;
    prise.moved = true;
    prise.appui = r.appui;
    f.elev = r.elev;
    M.touch();
  }
  function relache() {
    const moved = prise && prise.moved;
    prise = null;
    etat.needRender = true;
    if (moved) M.commit();
  }
  // au clavier : 5 cm par appui, 1 cm avec Alt
  function touche(e) {
    const sens = { ArrowUp: 1, ArrowDown: -1 }[e.key], f = meuble();
    if (!sens || !f) return;
    e.preventDefault();
    e.stopPropagation(); // sinon le meuble avance aussi sur le plan
    f.elev = H.aimanter(f, (f.elev || 0) + sens * (e.altKey ? 0.01 : 0.05), [], e.altKey).elev;
    M.commit();
  }

  /** Crée la flèche dans la vue 3D. */
  V.base.creerHauteur = function () {
    fleche = el('div', { class: 'hauteur-fleche', role: 'slider', tabindex: 0, title: 'Monter ou baisser', 'aria-label': 'Hauteur de pose, en centimètres', 'aria-orientation': 'vertical', 'aria-valuemin': 0 });
    fleche.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M7.5 7.5 12 3l4.5 4.5M7.5 16.5 12 21l4.5-4.5"/></svg>';
    cote = el('div', { class: 'hauteur-cote' });
    traits = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    traits.setAttribute('class', 'hauteur-traits');
    traits.innerHTML = '<path/>';
    etat.container.append(traits, fleche, cote);
    fleche.addEventListener('pointerdown', appui);
    fleche.addEventListener('pointermove', glisse);
    fleche.addEventListener('pointerup', relache);
    fleche.addEventListener('pointercancel', relache);
    fleche.addEventListener('keydown', touche);
  };
})();
