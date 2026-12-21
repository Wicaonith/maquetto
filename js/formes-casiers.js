/* Maquetto — rangements à cases réglables (bibliothèques, meubles TV, rangements bas) et portes battantes, partagées avec la PAX.
   Un meuble est une grille de colonnes et de rangées. Le contenu d'une colonne est gardé en un mot, une lettre par case, celle du haut d'abord :
   voir CONTENUS. Si le nombre de rangées change, les mots restent calés sur le bas du meuble. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { SYM, mat, glass, chrome, box, cyl, ball, legs, ln, seeded, rangeeDeLivres } = C.atelier;
  const EP = 0.018, MAX = 12;

  // ---------------------------------------------------------------- portes battantes
  const noirceur = (style) => (style === 'bouton' || style === 'noire' ? mat('#2b2d30', 0.4, 0.5) : style === 'laiton' ? mat('#b9975b', 0.35, 0.7) : style === 'cuir' ? mat('#8a5a3a', 0.9) : chrome());
  // une porte de la couleur o.c2, centrée sur x et z, tournée vers l'avant ; `poignee` : -1 à gauche, 1 à droite, 0 aucune
  function porte(l, h, o, genre, poignee, style) {
    const s = new T.Group(), m = mat(o.c2, 0.6), ep = EP - 0.002;
    if (genre === 'verre') {
      const b = Math.min(0.055, l * 0.2, h * 0.2);
      for (const c of [-1, 1]) {
        box(s, b, h, ep, c * (l / 2 - b / 2), 0, 0, m);
        box(s, l - 2 * b, b, ep, 0, c < 0 ? 0 : h - b, 0, m);
      }
      box(s, l - 2 * b, h - 2 * b, 0.005, 0, b, 0, glass());
    } else box(s, l, h, ep, 0, 0, 0, m);
    if (genre === 'miroir') box(s, l - 0.006, h - 0.006, 0.004, 0, 0.003, ep / 2, mat('#dfe7ea', 0.05, 0.9));
    if (poignee && style === 'bouton') ball(s, 0.012, poignee * (l / 2 - 0.035), h * 0.5, ep / 2 + 0.012, noirceur(style));
    else if (poignee) box(s, 0.012, Math.min(0.2, h * 0.3), 0.024, poignee * (l / 2 - 0.035), h * 0.46, ep / 2 + 0.01, noirceur(style));
    return s;
  }
  // une seule porte jusqu'à 60 cm de large, deux au-delà
  const battants = (l) => (l > 0.6 ? 2 : 1);
  // portes battantes entre les abscisses xa et xb, posées sur la façade z ; p.gauche : gonds à gauche quand il n'y en a qu'une
  function battantes(g, o, p) {
    const l = p.xb - p.xa, n = battants(l), lp = l / n - 0.004;
    for (let k = 0; k < n; k++) {
      const gauche = n === 2 ? k === 0 : p.gauche, s = porte(lp, p.h, o, p.genre(k), p.style === 'sans' ? 0 : gauche ? 1 : -1, p.style);
      if (p.ouvert) {
        s.rotation.y = gauche ? -Math.PI / 2 : Math.PI / 2;
        s.position.set(gauche ? p.xa + EP / 2 + 0.001 : p.xb - EP / 2 - 0.001, p.y, p.z + 0.003 + lp / 2);
      } else s.position.set(p.xa + (k + 0.5) * (l / n), p.y, p.z + 0.002 + EP / 2);
      g.add(s);
    }
  }
  // les mêmes portes, ouvertes, sur le plan
  function battantesPlan(ctx, xa, xb, y, gauche) {
    const l = xb - xa, n = battants(l);
    for (const s of n === 2 ? [0, 1] : [gauche ? 0 : 1]) {
      const x = s ? xb - 0.01 : xa + 0.01;
      ln(ctx, x, y, x, y + l / n);
    }
  }

  // ---------------------------------------------------------------- cases
  const CONTENUS = {
    '-': 'Vide', l: 'Livres', o: 'Objets', b: 'Boîtes', p: 'Porte', g: 'Grande porte', v: 'Vitrine', h: 'Grande vitrine', t: 'Tiroir', d: '2 tiroirs',
  };
  const FACADES = 'pgvhtd', caler = (mot, z) => (mot.length >= z ? mot.slice(-z) : mot.padStart(z, mot[0]));
  // relit des mots enregistrés : celui qui a d'autres lettres que celles de `contenus` est remplacé par `defaut`
  const lecteur = (contenus, defaut) => {
    const valide = (s) => typeof s === 'string' && s.length > 0 && s.length <= MAX && [...s].every((c) => Object.hasOwn(contenus, c));
    return (v) => (Array.isArray(v) && v.length ? v.slice(0, MAX).map((s) => (valide(s) ? s : defaut)) : null);
  };
  const lire = lecteur(CONTENUS, '-');
  const entier = (v, auto) => U.clamp(Math.round(v > 0 ? v : auto), 1, MAX);
  const POSES = [['sol', 'Au sol'], ['socle', 'Sur un socle'], ['pieds', 'Sur pieds'], ['mur', 'Suspendu au mur']];
  const POIGNEES = [['sans', 'Sans'], ['barre', 'Barres'], ['bouton', 'Boutons']];

  // aménagements tout prêts d'une colonne de z cases
  function modeles(z) {
    if (z < 2) return [];
    const bas = Math.max(1, Math.round(z * 0.4)), haut = z - bas, r = (c, n) => c.repeat(n);
    const l = [
      [r('l', z), 'Livres'], [r('-', z), 'Vide'], ['lo'.repeat(z).slice(0, z), 'Livres et objets'], [r('l', haut) + r('g', bas), 'Livres, porte en bas'],
      [r('h', haut) + r('g', bas), 'Vitrine, porte en bas'], [r('h', z), 'Vitrine entière'], [r('g', z), 'Porte entière'], [r('l', z - 1) + 't', 'Livres, tiroir en bas'],
      [r('l', haut) + r('b', bas), 'Livres, boîtes en bas'], [r('t', z), 'Tiroirs'],
    ];
    return l.filter(([mot], i) => l.findIndex(([m]) => m === mot) === i); // peu de cases : certains se confondent
  }

  /* Rend un meuble à cases réglable. `reg` décrit son départ :
       cols(w), rangs(h)   nombre de colonnes et de rangées selon la taille, tant qu'on ne les choisit pas
       mot(z, i)           contenu de départ de la colonne i
       pose, poignees, sur départ des réglages du même nom
       socle               couleur du socle, à défaut celle du corps
       pieds               la deuxième couleur est celle des pieds, et non celle des façades
     `ancien` est le dessin d'origine du modèle : il sert tant qu'aucun réglage n'a été touché, pour que les plans déjà faits ne changent pas. */
  function casier(reg, ancien) {
    const nbCols = (q, w) => entier(q.cols, reg.cols(w)), nbRangs = (q, h) => entier(q.rangs, reg.rangs(h));
    const mots = (q, n, z) => Array.from({ length: n }, (_, i) => caler((q.int && q.int[i]) || reg.mot(z, i), z));
    const params = [
      { label: 'Colonnes', unit: ' ', min: 1, max: MAX, get: (q, f) => nbCols(q, f.w), set: (q, v) => ({ cols: Math.round(v) }) },
      { label: 'Cases en hauteur', unit: ' ', min: 1, max: MAX, get: (q, f) => nbRangs(q, f.h), set: (q, v) => ({ rangs: Math.round(v) }) },
      { k: 'cols', cache: true, def: 0 }, { k: 'rangs', cache: true, def: 0 },
      { k: 'sur', label: 'Surmeuble : hauteur (0 = sans)', min: 0, max: 100, def: reg.sur || 0 },
      // suspendu, le meuble quitte le sol ; sa hauteur de pose se règle ensuite avec ses dimensions
      { k: 'pose', label: 'Pose', type: 'choix', options: POSES, def: reg.pose || 'sol', effet: (f, v) => (f.elev = v === 'mur' ? f.elev || 0.3 : 0) },
      { k: 'poignees', label: 'Poignées', type: 'choix', options: POIGNEES, def: reg.poignees || 'sans' },
      ...(reg.pieds ? [] : [{ k: 'duo', label: 'Façades d’une autre couleur', type: 'check', def: false }]),
      { k: 'ouvert', label: 'Portes ouvertes', type: 'check', def: false },
      { k: 'int', type: 'interieur', def: reg.int || null, lire, cases: {
        titre: 'Contenu des cases', colonne: 'Colonne', contenus: CONTENUS, modeles,
        largeurs: (q, f) => new Array(nbCols(q, f.w)).fill(f.w / nbCols(q, f.w)), zones: (q, f) => nbRangs(q, f.h), mots,
        avis: () => 'Changez chaque case, de haut en bas. Des « Grande porte » ou « Grande vitrine » l’une sous l’autre font une seule porte.',
      } },
    ];
    const depart = Object.fromEntries(params.filter((p) => p.k).map((p) => [p.k, p.def]));
    const intact = (q) => ancien && Object.keys(depart).every((k) => q[k] === depart[k]);

    function build(g, o) {
      const { w, d, h } = o, q = o.opt || depart;
      if (intact(q)) return ancien(g, o);
      const n = nbCols(q, w), z = nbRangs(q, h), grille = mots(q, n, z), t = Math.min(0.02, w * 0.05, h * 0.1), m = mat(o.c1, 0.7);
      const teinte = { c2: q.duo ? o.c2 : U.shade(o.c1, -0.035) }; // couleur des façades
      const y0 = q.pose === 'pieds' ? Math.min(0.14, h * 0.3) : q.pose === 'socle' ? Math.min(0.06, h * 0.15) : 0;
      const zf = d / 2 - (grille.some((mot) => [...mot].some((c) => FACADES.includes(c))) ? EP + 0.002 : 0), z0 = -d / 2, prof = zf - z0, zc = (z0 + zf) / 2;
      if (q.pose === 'pieds') legs(g, w, d, y0, reg.pieds ? mat(o.c2, 0.5) : mat('#2b2d30', 0.5, 0.3), 0.05, 0.018);
      if (q.pose === 'socle') box(g, w - 0.02, y0, prof - 0.03, 0, 0, zc - 0.015, reg.socle ? mat(reg.socle, 0.8) : m);

      // corps, montants et planches ; le surmeuble est un second corps posé sur le premier
      const sur = z > 1 ? U.clamp(q.sur, 0, (h - y0) * 0.6) : 0, zh = (h - y0 - t - sur) / (z - (sur ? 1 : 0));
      const bas = (r) => (sur ? h - t - (r === 0 ? sur : sur + r * zh) : h - t - (r + 1) * zh), haut = (r) => (r === 0 ? h - t : bas(r - 1)), cw = (w - t) / n;
      for (let i = 0; i <= n; i++) box(g, t, h - y0, prof, -w / 2 + t / 2 + i * cw, y0, zc, m);
      box(g, w - 2 * t, h - y0, 0.006, 0, y0, z0 + 0.003, mat(U.shade(o.c1, -0.1), 0.8));
      box(g, w - 2 * t, t, prof, 0, h - t, zc, m);
      for (let r = 0; r < z; r++) box(g, w - 2 * t, sur && r === 0 ? 2 * t : t, prof - 0.004, 0, bas(r), zc - 0.002, m);

      grille.forEach((mot, i) => {
        const xa = -w / 2 + t + i * cw, l = cw - t, xc = xa + l / 2, hasard = seeded(Math.round(w * 100) * 31 + Math.round(h * 100) + i * 977);
        for (let r = 0; r < z; r++) {
          const c = mot[r], y = bas(r) + t * (sur && r === 0 ? 2 : 1), libre = haut(r) - y;
          const vu = c === 'v' || c === 'h' || (q.ouvert && (c === 'p' || c === 'g'));
          if (c === 'l') rangeeDeLivres(g, xa, l, y, libre - 0.025, z0, prof, hasard);
          else if (c === 'o' || vu) objets(g, xa, l, y, libre, zc, prof, hasard);
          else if (c === 'b') boites(g, xc, l, y, libre, zc, prof, hasard);
          else if (c === 't' || c === 'd') {
            const k = c === 'd' ? 2 : 1, hf = (haut(r) - bas(r)) / k;
            for (let e = 0; e < k; e++) tiroir(g, cw - 0.004, hf - 0.004, xc, bas(r) + e * hf + 0.002 + (r === z - 1 && !e ? 0 : t / 2), zf + 0.002 + EP / 2, teinte, q.poignees);
          }
          if (!'pgvh'.includes(c) || ((c === 'g' || c === 'h') && mot[r - 1] === c)) continue; // déjà couverte par la porte du dessus
          let fin = r;
          while ((c === 'g' || c === 'h') && mot[fin + 1] === c) fin++;
          const yb = bas(fin) + (fin === z - 1 ? 0 : t / 2), yh = haut(r) + (r === 0 ? t : t / 2);
          battantes(g, teinte, { xa: xa - t / 2, xb: xa + l + t / 2, y: yb + 0.002, h: yh - yb - 0.004, z: zf, gauche: i % 2 === 0, genre: () => (c === 'v' || c === 'h' ? 'verre' : 'plein'), ouvert: q.ouvert, style: q.poignees });
        }
      });
    }
    return { params, build, sym: 'casier', labels: reg.pieds ? ['Corps & façades', 'Pieds'] : ['Corps', 'Façades'], bicolore: (q) => reg.pieds || q.duo };
  }

  function tiroir(g, l, h, x, y, z, o, style) {
    box(g, l, h, EP - 0.002, x, y, z, mat(o.c2, 0.6));
    if (style === 'barre' || style === 'noire' || style === 'laiton') box(g, Math.min(0.16, l * 0.4), 0.012, 0.024, x, y + h * 0.7, z + EP / 2 + 0.01, noirceur(style));
    else if (style === 'bouton') ball(g, 0.012, x, y + h * 0.6, z + EP / 2 + 0.01, noirceur(style));
    else if (style === 'coquille') box(g, Math.min(0.085, l * 0.4), Math.min(0.032, h * 0.4), 0.022, x, y + h * 0.55, z + EP / 2 + 0.009, noirceur(style), 0.01);
    else if (style === 'cuir') box(g, 0.022, Math.min(0.06, h * 0.5), 0.006, x, y + h * 0.45, z + EP / 2 + 0.002, noirceur(style));
    else box(g, l, 0.004, 0.004, x, y + h - 0.003, z + EP / 2 - 0.001, mat(U.shade(o.c2, -0.3), 0.9)); // l'ombre du jour entre deux tiroirs
  }
  const COULEURS = ['#d9d4c9', '#a56a55', '#5c7a5f', '#2f4858', '#c9a063', '#b9bcc0', '#8b9a83'];
  const auHasard = (hasard) => mat(COULEURS[Math.floor(hasard() * COULEURS.length)], 0.7);
  // quelques objets posés sur une planche : vase, boule, cadre, petite boîte
  function objets(g, xa, l, y, libre, z, prof, hasard) {
    const n = Math.max(1, Math.floor(l / 0.24)), hm = Math.min(libre - 0.03, 0.26);
    if (hm < 0.05) return;
    for (let i = 0; i < n; i++) {
      const x = xa + ((i + 0.5) * l) / n, r = Math.min(0.05, prof * 0.25, l * 0.3), q = hasard(), m = auHasard(hasard), hh = hm * (0.55 + hasard() * 0.45);
      if (q < 0.3) cyl(g, r * 0.6, r, hh, x, y, z, m, 18);
      else if (q < 0.5) ball(g, Math.min(r, hm / 2), x, y + Math.min(r, hm / 2), z, m);
      else if (q < 0.75) box(g, Math.min(0.16, l * 0.6), hh, 0.015, x, y, z - prof * 0.2, m);
      else box(g, Math.min(0.15, l * 0.6), Math.min(0.1, hh), Math.min(0.13, prof * 0.6), x, y, z, m, 0.006);
    }
  }
  function boites(g, xc, l, y, libre, z, prof, hasard) {
    const n = Math.max(1, Math.round(l / 0.38)), lb = l / n, hb = Math.min(libre - 0.02, 0.33), m = mat(COULEURS[Math.floor(hasard() * 3)], 0.95);
    if (hb < 0.04) return;
    for (let i = 0; i < n; i++) {
      const x = xc - l / 2 + (i + 0.5) * lb;
      box(g, lb - 0.015, hb, prof - 0.03, x, y, z, m, 0.01);
      box(g, lb * 0.3, 0.025, 0.004, x, y + hb * 0.72, z + (prof - 0.03) / 2, mat('#3c3f44', 0.9));
    }
  }

  // ---------------------------------------------------------------- plan
  SYM.casier = (ctx, f, px) => {
    SYM.cab(ctx, f, px);
    const d = C.get(f.type), q = C.opt(f, d), p = d.params.find((x) => x.k === 'int');
    if (!q.ouvert) return;
    const larg = p.cases.largeurs(q, f), n = larg.length;
    p.cases.mots(q, n, p.cases.zones(q, f)).forEach((mot, i) => {
      if (/[pgvh]/.test(mot)) battantesPlan(ctx, -f.w / 2 + i * larg[i], -f.w / 2 + (i + 1) * larg[i], f.d / 2, i % 2 === 0);
    });
  };

  // ---------------------------------------------------------------- départs
  const parLargeur = (l) => (w) => Math.round(w / l), etages = (h) => Math.round(h / 0.36);
  const CASIERS = {
    livres: { cols: parLargeur(0.8), rangs: etages, mot: (z) => 'l'.repeat(z) },
    ouvert: { cols: parLargeur(0.8), rangs: etages, mot: (z) => '-'.repeat(z) },
    vitrine: { cols: parLargeur(0.9), rangs: etages, mot: (z) => 'h'.repeat(Math.ceil(z / 2)) + 'g'.repeat(Math.floor(z / 2)), pose: 'socle', poignees: 'bouton' },
    tv: { cols: parLargeur(0.6), rangs: () => 1, mot: (z) => 'p'.repeat(z) },
  };
  // portes d'un rangement dessiné à l'origine par B.cabinet(…, p)
  CASIERS.portes = (p) => ({ cols: (w) => p.cols || w / (p.colW || 0.5), rangs: (h) => p.rows || h / 0.4, mot: (z) => (p.rows ? 'p' : 'g').repeat(z), poignees: p.handle === false ? 'sans' : 'barre', pose: p.legs ? 'pieds' : p.plinth ? 'socle' : 'sol', pieds: !!p.legs, socle: '#2b2d30' });

  Object.assign(C.atelier, { EP, porte, battants, battantes, battantesPlan, tiroir, objets, lecteur, caler, entier, casier, CASIERS });
})();
