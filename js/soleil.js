/* Le soleil : sa place dans le ciel selon la ville, le jour et l'heure, les pièces qu'il éclaire, et le toit qui l'arrête.
   Les angles sont en degrés. Un azimut part du nord et tourne comme une montre : 90 à l'est, 180 au sud. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, T = window.THREE;
  const So = (S3D.Soleil = {});
  const JOUR = 1440, PAS = 5; // en minutes. PAS : entre deux essais pour savoir quand une pièce a du soleil
  const RASANT = 0.1; // sous environ 6 degrés, le soleil frôle la vitre sans entrer

  // nom, latitude, longitude, heures d'avance sur le temps universel en hiver, heure d'été ou non
  const ville = (nom, lat, lon, utc = 1, ete = true) => ({ nom, lat, lon, utc, ete });
  So.VILLES = {
    ajaccio: ville('Ajaccio', 41.93, 8.74), amiens: ville('Amiens', 49.89, 2.3), annecy: ville('Annecy', 45.9, 6.13), avignon: ville('Avignon', 43.95, 4.81),
    bayonne: ville('Bayonne', 43.49, -1.47), besancon: ville('Besançon', 47.24, 6.02), bordeaux: ville('Bordeaux', 44.84, -0.58), brest: ville('Brest', 48.39, -4.49),
    bruxelles: ville('Bruxelles', 50.85, 4.35), caen: ville('Caen', 49.18, -0.37), cayenne: ville('Cayenne', 4.92, -52.31, -3, false), clermont: ville('Clermont-Ferrand', 45.78, 3.09),
    dijon: ville('Dijon', 47.32, 5.04), fort_de_france: ville('Fort-de-France', 14.6, -61.07, -4, false), geneve: ville('Genève', 46.2, 6.14), grenoble: ville('Grenoble', 45.19, 5.72),
    larochelle: ville('La Rochelle', 46.16, -1.15), lehavre: ville('Le Havre', 49.49, 0.11), lemans: ville('Le Mans', 48.01, 0.2), lille: ville('Lille', 50.63, 3.06),
    limoges: ville('Limoges', 45.83, 1.26), lyon: ville('Lyon', 45.76, 4.84), marseille: ville('Marseille', 43.3, 5.37), metz: ville('Metz', 49.12, 6.18),
    montpellier: ville('Montpellier', 43.61, 3.88), nantes: ville('Nantes', 47.22, -1.55), nice: ville('Nice', 43.7, 7.27), orleans: ville('Orléans', 47.9, 1.9),
    paris: ville('Paris', 48.86, 2.35), pau: ville('Pau', 43.3, -0.37), perpignan: ville('Perpignan', 42.69, 2.9), poitiers: ville('Poitiers', 46.58, 0.34),
    reims: ville('Reims', 49.26, 4.03), rennes: ville('Rennes', 48.11, -1.68), rouen: ville('Rouen', 49.44, 1.1), saint_denis: ville('Saint-Denis (La Réunion)', -20.88, 55.45, 4, false),
    strasbourg: ville('Strasbourg', 48.57, 7.75), toulouse: ville('Toulouse', 43.6, 1.44), tours: ville('Tours', 47.39, 0.69),
  };
  /** Ville choisie pour le plan, Paris par défaut. */
  So.ville = () => So.VILLES[M.state.settings.ville] || So.VILLES.paris;

  // ------------------------------------------------------------------ place dans le ciel
  // heure d'été : du dernier dimanche de mars au dernier dimanche d'octobre
  const dernierDimanche = (an, mois) => 31 - new Date(Date.UTC(an, mois - 1, 31)).getUTCDay();
  const enEte = (an, mois, jour) => (mois > 3 || (mois === 3 && jour >= dernierDimanche(an, 3))) && (mois < 10 || (mois === 10 && jour < dernierDimanche(an, 10)));
  const lireJour = (jour) => jour.split('-').map(Number);

  /**
   * @param {string} jour 'AAAA-MM-JJ' @param {number} minutes depuis minuit, à l'heure de la montre @param {Object} [v] ville
   * @returns {{hauteur: number, azimut: number}} hauteur au-dessus de l'horizon, négative la nuit
   */
  So.position = function (jour, minutes, v = So.ville()) {
    const [an, mois, j] = lireJour(jour), avance = v.utc + (v.ete && enEte(an, mois, j) ? 1 : 0);
    // formules de l'Astronomical Almanac, justes au centième de degré ; d : jours depuis le 1er janvier 2000 à midi
    const d = Date.UTC(an, mois - 1, j, 0, minutes) / 864e5 - avance / 24 - 10957.5, sin = (a) => Math.sin(U.rad(a)), cos = (a) => Math.cos(U.rad(a));
    const g = 357.529 + 0.98560028 * d, l = 280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439 - 0.00000036 * d;
    const ascension = U.deg(Math.atan2(cos(e) * sin(l), cos(l))), declinaison = U.deg(Math.asin(sin(e) * sin(l)));
    const h = (18.697374558 + 24.06570982441908 * d) * 15 + v.lon - ascension; // angle horaire
    const hauteur = U.deg(Math.asin(sin(v.lat) * sin(declinaison) + cos(v.lat) * cos(declinaison) * cos(h)));
    const azimut = U.deg(Math.atan2(-sin(h) * cos(declinaison), sin(declinaison) * cos(v.lat) - cos(declinaison) * cos(h) * sin(v.lat)));
    return { hauteur, azimut: (azimut + 360) % 360 };
  };
  /** Lever et coucher, en minutes depuis minuit. */
  So.journee = function (jour, v) {
    const vu = [];
    for (let m = 0; m < JOUR; m++) if (So.position(jour, m, v).hauteur > -0.833) vu.push(m); // le bord du soleil, relevé par l'air
    return { lever: vu[0], coucher: vu[vu.length - 1] };
  };
  /**
   * Vers le soleil, dans le repère de la 3D (y vers le haut).
   * @param {{hauteur: number, azimut: number}} p @param {number} [nord] où pointe le nord sur le plan : 0 en haut, 90 à droite
   */
  So.direction = function (p, nord = M.state.settings.nord || 0) {
    const a = U.rad(p.azimut + nord), h = U.rad(p.hauteur);
    return { x: Math.cos(h) * Math.sin(a), y: Math.sin(h), z: -Math.cos(h) * Math.cos(a) };
  };
  const POINTS = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
  /** Point cardinal le plus proche : « au sud-ouest », « à l'est ». */
  So.cote = function (azimut) {
    const p = POINTS[Math.round(azimut / 45) % 8];
    return (/^[eo]/.test(p) ? 'à l’' : 'au ') + p;
  };
  So.heure = (m) => Math.floor(m / 60) + '\u00a0h\u00a0' + String(Math.round(m) % 60).padStart(2, '0');

  // ------------------------------------------------------------------ pièces au soleil
  const vitree = (o) => o.kind === 'window' || o.kind === 'bay' || (o.kind === 'door' && !!o.glass);
  // vers le dehors, à travers chaque vitre d'une pièce
  function vitres(i) {
    const lv = M.state.levels[i], d = M.derivedOf(i), out = new Map();
    const noter = (r, n) => out.set(r, (out.get(r) || []).concat(n));
    for (const o of lv.openings.filter(vitree)) {
      const { L, R } = d.wallRooms.get(o.wall) || {}, dedans = (r) => r && !M.isExt(r), n = d.joints.get(o.wall).n;
      if (dedans(L) === dedans(R)) continue; // entre deux pièces, ou dehors des deux côtés
      noter(dedans(L) ? L : R, dedans(L) ? { x: -n.x, y: 0, z: -n.y } : { x: n.x, y: 0, z: n.y });
    }
    for (const f of lv.furniture) {
      const r = (C.get(f.type) || {}).toiture && d.rooms.find((x) => M.inRoom(f, x) && !M.isExt(x));
      if (!r) continue;
      // couchée dans la pente : elle regarde en l'air, et vers le bas du toit
      const l = Math.hypot(f.d, f.h), bas = U.rot({ x: 0, y: -1 }, U.rad(f.rot || 0));
      noter(r, { x: (bas.x * f.h) / l, y: f.d / l, z: (bas.y * f.h) / l });
    }
    return out;
  }
  /**
   * Quand le soleil entre dans chaque pièce qui donne dehors. Ce qu'il y a en face n'est pas connu.
   * @param {string} jour @param {number} [i] niveau
   * @returns {{nom: string, periodes: number[][]}[]} périodes [début, fin] en minutes ; aucune si le soleil n'entre pas
   */
  So.pieces = function (jour, i = M.state.cur) {
    const out = [...vitres(i)].map(([r, normales]) => ({ nom: M.roomStyle(r).name || 'Pièce sans nom', normales, periodes: [] }));
    for (let m = 0; m < JOUR; m += PAS) {
      const p = So.position(jour, m);
      if (p.hauteur <= 0) continue;
      const s = So.direction(p);
      for (const x of out) {
        if (!x.normales.some((n) => n.x * s.x + n.y * s.y + n.z * s.z > RASANT)) continue;
        const l = x.periodes[x.periodes.length - 1];
        if (l && l[1] === m - PAS) l[1] = m;
        else x.periodes.push([m, m]);
      }
    }
    return out.map(({ nom, periodes }) => ({ nom, periodes: periodes.filter(([a, b]) => b > a) }));
  };

  // ------------------------------------------------------------------ toit
  const CADRE = 0.055; // largeur du cadre d'une fenêtre de toit
  /**
   * Ce qui arrête le soleil en haut et en bas d'un niveau : plafonds, pentes percées de leurs fenêtres de toit, plancher d'un étage.
   * @param {number} i niveau
   * @returns {{x: number, y: number, z: number}[][]} triangles, dans le repère de la 3D, depuis le sol du niveau
   */
  So.toit = function (i) {
    const def = (f) => C.get(f.type) || {}, lv = M.state.levels[i], dessus = M.state.levels[i + 1], out = [];
    const pentes = lv.furniture.filter((f) => def(f).dessous), trous = (dessus ? dessus.furniture : []).filter((f) => def(f).hole).flatMap((f) => U.triangles(def(f).contourPlan(f)));
    const poser = (polys, y) => {
      for (const p of polys) for (let k = 2; k < p.length; k++) out.push([p[0], p[k - 1], p[k]].map((q) => ({ x: q.x, y: y(q), z: q.y })));
    };
    const plats = trous.concat(pentes.map((f) => M.furnCorners(f))), tremies = lv.furniture.filter((f) => def(f).hole).flatMap((f) => U.triangles(def(f).contourPlan(f)));
    for (const r of M.derivedOf(i).rooms) {
      const iles = r.holes.filter((h) => h.closed).map((h) => h.poly), v2 = (l) => l.map((p) => new T.Vector2(p.x, p.y)), points = r.poly.concat(...iles);
      for (const t of T.ShapeUtils.triangulateShape(v2(r.poly), iles.map(v2))) {
        const triangle = t.map((k) => points[k]);
        if (!M.isExt(r)) poser(U.sans(triangle, plats), () => r.ceil);
        if (i) poser(U.sans(triangle, tremies), () => -M.state.settings.slab / 2);
      }
    }
    const vitrages = lv.furniture.filter((f) => def(f).toiture).map((f) => M.furnCorners(Object.assign({}, f, { w: f.w - 2 * CADRE, d: f.d * (1 - (2 * CADRE) / Math.hypot(f.d, f.h)) })));
    for (const f of pentes) poser(U.sans(M.furnCorners(f), vitrages), (q) => def(f).dessous(f, U.rot(U.sub(q, f), -U.rad(f.rot || 0))));
    return out;
  };
})();
