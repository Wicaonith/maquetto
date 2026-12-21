/* Maquetto — meuble à tiroirs réglable (commodes, chevets, chiffonniers, caissons, meubles à chaussures) : nombre et hauteur des tiroirs, portes et niches,
   pose, poignées, couleurs, ce qui est posé dessus. Les cases se lisent comme celles d'une bibliothèque : une lettre chacune, celle du haut d'abord.
   Tant qu'aucun réglage n'est touché, le modèle garde son dessin d'origine. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { SYM, EP, mat, box, cyl, rod, legs, seeded, tiroir, battantes, battantesPlan, objets, rangeeDeLivres, lecteur, caler, entier } = C.atelier;

  const CONTENUS = { t: 'Tiroir', d: '2 petits tiroirs', p: 'Porte', n: 'Niche', a: 'Abattant' }, lire = lecteur(CONTENUS, 't');
  const POSES = [['sol', 'Au sol'], ['socle', 'Sur un socle'], ['pieds', 'Sur pieds droits'], ['fuseles', 'Sur pieds inclinés'], ['cadre', 'Sur un cadre'], ['roulettes', 'Sur roulettes'], ['mur', 'Suspendu au mur']];
  const POIGNEES = [['sans', 'Sans'], ['barre', 'Barres chromées'], ['noire', 'Barres noires'], ['laiton', 'Barres dorées'], ['bouton', 'Boutons'], ['coquille', 'Coquilles'], ['cuir', 'Languettes de cuir']];
  const HAUTEURS = [['egales', 'Toutes égales'], ['haut', 'Rangée du haut plus basse'], ['degrade', 'De plus en plus hauts vers le bas']];
  const TEINTES = { blanc: '#f4f3ef', gris: '#8d969c', vert: '#8fa08a', bleu: '#2f4858', rose: '#d8a7a0', chene: '#cfae7c', noyer: '#7a5a3c', noir: '#2a2b2e' };
  const NOMS_TEINTES = [['blanc', 'Blanc'], ['gris', 'Gris'], ['vert', 'Vert'], ['bleu', 'Bleu'], ['rose', 'Rose'], ['chene', 'Chêne'], ['noyer', 'Noyer'], ['noir', 'Noir']];
  const DESSUS = [['rien', 'Rien'], ['objets', 'Quelques objets'], ['livres', 'Des livres'], ['lampe', 'Une lampe'], ['miroir', 'Un miroir'], ['langer', 'Un plan à langer']];
  const surPieds = (q) => q.pose === 'pieds' || q.pose === 'fuseles' || q.pose === 'cadre';

  // jusqu'où sort un tiroir : au plus 50 cm
  const course = (prof) => Math.min(0.5, prof * 0.85);
  // aménagements tout prêts d'une colonne de z cases
  function modeles(z) {
    if (z < 2) return [];
    const l = [['t'.repeat(z), 'Tiroirs'], ['d' + 't'.repeat(z - 1), '2 petits tiroirs en haut'], ['t' + 'p'.repeat(z - 1), 'Tiroir, porte en bas'], ['n' + 't'.repeat(z - 1), 'Niche en haut'], ['p'.repeat(z), 'Porte entière'], ['n'.repeat(z), 'Étagères']];
    return l;
  }
  // la même valeur pour toutes les tailles, ou une fonction de la taille
  const selon = (x, l) => (typeof x === 'function' ? x(l) : x);

  /* Rend un meuble à tiroirs réglable. `reg` décrit son départ : cols et rangs (nombre, ou fonction de la largeur, de la hauteur), mots (contenu des
     colonnes, un mot par colonne ; à défaut des tiroirs), et la valeur de départ des réglages du même nom. */
  function commode(reg, ancien) {
    const nbCols = (q, w) => entier(q.cols, selon(reg.cols, w)), nbRangs = (q, h) => entier(q.rangs, selon(reg.rangs, h)), base = reg.mots || ['t'];
    const mots = (q, n, z) => Array.from({ length: n }, (_, i) => caler((q.int && q.int[i]) || base[i % base.length], z));
    const choix = (k, label, options, def, plus) => Object.assign({ k, label, type: 'choix', options, def: reg[k] || def }, plus);
    const params = [
      { label: 'Colonnes', unit: ' ', min: 1, max: 12, get: (q, f) => nbCols(q, f.w), set: (q, v) => ({ cols: Math.round(v) }) },
      { label: 'Tiroirs en hauteur', unit: ' ', min: 1, max: 12, get: (q, f) => nbRangs(q, f.h), set: (q, v) => ({ rangs: Math.round(v) }) },
      { k: 'cols', cache: true, def: 0 }, { k: 'rangs', cache: true, def: 0 },
      choix('hauteurs', 'Hauteur des tiroirs', HAUTEURS, 'egales'),
      // suspendu, le meuble quitte le sol ; sa hauteur de pose se règle ensuite avec ses dimensions
      choix('pose', 'Pose', POSES, 'sol', { effet: (f, v, avant) => (f.elev = v === 'mur' ? f.elev || 0.3 : avant === 'mur' ? 0 : f.elev) }),
      { k: 'hp', label: 'Hauteur des pieds', min: 3, max: 60, def: reg.hp || 0.12, si: surPieds },
      choix('poignees', 'Poignées', POIGNEES, 'barre'),
      choix('cfacade', 'Couleur des façades', [['corps', 'Comme le corps'], ...NOMS_TEINTES], 'corps'),
      choix('cplateau', 'Couleur du dessus', [['corps', 'Comme le corps'], ...NOMS_TEINTES, ['marbre', 'Marbre']], 'corps'),
      { k: 'ouvert', label: 'Ouvert', type: 'check', def: false },
      choix('dessus', 'Posé dessus', DESSUS, 'rien'),
      { k: 'int', type: 'interieur', def: null, lire, cases: {
        titre: 'Tiroirs, portes et niches', colonne: 'Colonne', contenus: CONTENUS, modeles,
        largeurs: (q, f) => new Array(nbCols(q, f.w)).fill(f.w / nbCols(q, f.w)), zones: (q, f) => nbRangs(q, f.h), mots,
        avis: () => 'Changez chaque case, de haut en bas. Des « Porte » l’une sous l’autre font une seule porte.',
      } },
    ];
    const depart = Object.fromEntries(params.filter((p) => p.k).map((p) => [p.k, p.def]));
    const intact = (q) => !!ancien && Object.keys(depart).every((k) => q[k] === depart[k]);
    return {
      params, sym: 'commode', labels: ['Corps', 'Pieds'], bicolore: surPieds,
      grille: (q, f) => mots(q, nbCols(q, f.w), nbRangs(q, f.h)),
      build: (g, o) => {
        const q = o.opt || depart;
        if (intact(q)) ancien(g, o);
        else dessiner(g, o, q, mots(q, nbCols(q, o.w), nbRangs(q, o.h)));
      },
    };
  }

  // ---------------------------------------------------------------- 3D
  // tiroir sorti de `sort` : sa façade, et derrière elle son bac, ouvert au-dessus
  function coulisse(g, l, h, x, y, z, sort, prof, o, style) {
    tiroir(g, l, h, x, y, z + sort, o, style);
    if (!sort) return;
    const m = mat('#e9e6df', 0.7), hb = h * 0.7, lb = l - 0.05, zc = z + sort - prof / 2;
    box(g, lb, 0.008, prof, x, y + 0.012, zc, m);
    for (const s of [-1, 1]) box(g, 0.012, hb, prof, x + s * (lb / 2 - 0.006), y + 0.012, zc, m);
  }

  // pieds, socle ou roulettes ; rend la hauteur à laquelle commence le corps
  function poserAuSol(g, o, q) {
    const { w, d, h } = o, m = mat(o.c2, 0.5), hp = Math.min(q.hp, h * 0.6);
    if (q.pose === 'socle') {
      const y = Math.min(0.06, h * 0.15);
      box(g, w - 0.02, y, d - 0.06, 0, 0, -0.03, mat(U.shade(o.c1, -0.12), 0.8));
      return y;
    }
    if (q.pose === 'roulettes') {
      const y = Math.min(0.055, h * 0.2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const c = cyl(g, y / 2, y / 2, 0.022, 0, 0, 0, mat('#1f2023', 0.6), 16);
        c.rotation.z = Math.PI / 2;
        c.position.set(sx * (w / 2 - 0.05), y / 2, sz * (d / 2 - 0.06));
      }
      return y;
    }
    if (!surPieds(q)) return 0;
    if (q.pose === 'pieds') legs(g, w, d, hp, m, Math.min(0.05, w * 0.2, d * 0.2), 0.018);
    else if (q.pose === 'fuseles') {
      const x = w / 2 - 0.02, z = d / 2 - 0.02, p = hp * 0.2 + 0.01;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(g, [sx * x, 0.005, sz * z], [sx * (x - p), hp, sz * (z - p)], 0.009, 0.017, m, 14);
    } else {
      const e = Math.min(0.022, hp / 2);
      for (const s of [-1, 1]) {
        for (const z of [-1, 1]) box(g, e, hp, e, s * (w / 2 - e), 0, z * (d / 2 - e), m);
        box(g, e, e, d - 2 * e, s * (w / 2 - e), 0, 0, m);
        box(g, w - 2 * e, e, e, 0, hp - e, s * (d / 2 - e), m);
      }
    }
    return hp;
  }

  // hauteur de chaque rangée, celle du haut d'abord
  function rangees(genre, z, total) {
    const poids = Array.from({ length: z }, (_, r) => (genre === 'haut' ? (r ? 1 : 0.6) : genre === 'degrade' ? 0.65 + (0.7 * r) / Math.max(1, z - 1) : 1)), somme = poids.reduce((a, b) => a + b);
    return poids.map((p) => (p * total) / somme);
  }

  function dessiner(g, o, q, grille) {
    const { w, d, h } = o, m = mat(o.c1, 0.7), n = grille.length, z = grille[0].length, t = Math.min(0.018, w * 0.05, h * 0.06), y0 = poserAuSol(g, o, q);
    const prof = d - EP, zc = -EP / 2, zf = d / 2 - EP, ht = h - t, cw = w / n, style = q.poignees, front = { c2: TEINTES[q.cfacade] || U.shade(o.c1, -0.035) };
    const l = rangees(q.hauteurs, z, ht - y0), bas = l.map((_, r) => ht - l.slice(0, r + 1).reduce((a, b) => a + b));

    // corps creux : on voit dedans quand il est ouvert
    for (let i = 0; i <= n; i++) box(g, t, ht - y0, prof, -w / 2 + t / 2 + (i * (w - t)) / n, y0, zc, m);
    box(g, w - 2 * t, ht - y0, 0.006, 0, y0, -d / 2 + 0.003, mat(U.shade(o.c1, -0.1), 0.8));
    for (const y of bas) box(g, w - 2 * t, t, prof - 0.004, 0, y, zc - 0.002, m);
    box(g, w, t, d, 0, ht, 0, q.cplateau === 'marbre' ? mat('#e4e2de', 0.15) : mat(TEINTES[q.cplateau] || o.c1, 0.6));

    grille.forEach((mot, i) => {
      const xa = -w / 2 + i * cw, xc = xa + cw / 2, lf = cw - 0.004, hasard = seeded(Math.round(w * 100) * 31 + i * 977 + z);
      for (let r = 0; r < z; r++) {
        const c = mot[r], hf = l[r] - 0.004, y = bas[r] + 0.002;
        // ouverts, les tiroirs du bas sortent plus que ceux du haut : on les voit tous
        const sort = q.ouvert ? course(prof) * (0.35 + (0.65 * (r + 1)) / z) : 0;
        if (c === 't') coulisse(g, lf, hf, xc, y, zf + EP / 2, sort, prof - 0.03, front, style);
        if (c === 'd') for (const s of [-1, 1]) coulisse(g, lf / 2 - 0.002, hf, xc + (s * cw) / 4, y, zf + EP / 2, sort, prof - 0.03, front, style);
        if (c === 'a') {
          const s = new T.Group();
          tiroir(s, lf, hf, 0, 0, 0, front, style);
          s.position.set(xc, y, zf + EP / 2);
          s.rotation.x = q.ouvert ? 0.7 : 0;
          g.add(s);
        }
        if (c === 'n' || (c === 'p' && q.ouvert)) objets(g, xa + t, cw - 2 * t, bas[r] + t, l[r] - t, zc, prof, hasard);
        if (c !== 'p' || mot[r - 1] === 'p') continue; // déjà couverte par la porte du dessus
        let fin = r;
        while (mot[fin + 1] === 'p') fin++;
        battantes(g, front, { xa: xa + 0.001, xb: xa + cw - 0.001, y: bas[fin] + 0.002, h: bas[r] + l[r] - bas[fin] - 0.004, z: zf - 0.002, gauche: i % 2 === 0, genre: () => 'plein', ouvert: q.ouvert, style });
      }
    });
    garnir(g, o, q);
  }

  // ce qui est posé sur le meuble, au-dessus de sa hauteur
  function garnir(g, o, q) {
    const { w, d, h } = o, hasard = seeded(Math.round(w * 100) + 7);
    if (q.dessus === 'objets') objets(g, -w * 0.42, w * 0.84, h, 0.3, 0, d * 0.7, hasard);
    if (q.dessus === 'livres') rangeeDeLivres(g, -w * 0.45, Math.min(0.45, w * 0.9), h, 0.26, -d / 2, d, hasard);
    if (q.dessus === 'lampe') lampe(g, w / 2 - Math.min(0.16, w / 2), h, -d * 0.08);
    if (q.dessus === 'miroir') {
      const l = Math.min(0.8, w * 0.8), s = new T.Group();
      box(s, l, 0.7, 0.02, 0, 0, 0, mat(o.c1, 0.6));
      box(s, l - 0.06, 0.64, 0.004, 0, 0.03, 0.011, mat('#dfe7ea', 0.05, 0.9));
      s.position.set(0, h, -d / 2 + 0.08);
      s.rotation.x = -0.08;
      g.add(s);
    }
    if (q.dessus === 'langer') {
      const l = Math.min(0.8, w), m = mat(o.c1, 0.6);
      for (const s of [-1, 1]) box(g, 0.018, 0.1, d, s * (l / 2 - 0.009), h, 0, m);
      box(g, l - 0.036, 0.1, 0.018, 0, h, -d / 2 + 0.009, m);
      box(g, l - 0.05, 0.05, d - 0.03, 0, h, 0.01, mat('#c9dcd6', 0.9), 0.02);
    }
  }
  function lampe(g, x, y, z) {
    const m = mat('#2b2d30', 0.4, 0.4);
    cyl(g, 0.05, 0.06, 0.02, x, y, z, m, 20);
    cyl(g, 0.01, 0.01, 0.22, x, y + 0.02, z, m, 10);
    cyl(g, 0.075, 0.12, 0.17, x, y + 0.23, z, mat('#fff3d6', 0.8, 0, { emissive: 0xffd9a0, emissiveIntensity: 0.5 }), 24);
  }

  // ---------------------------------------------------------------- plan
  SYM.commode = (ctx, f, px, d) => {
    const q = C.opt(f, d);
    if (q.ouvert) {
      const l = d.grille(q, f), cw = f.w / l.length, y = f.d / 2;
      ctx.save();
      ctx.setLineDash([4 * px, 3 * px]);
      l.forEach((mot, i) => {
        const x = -f.w / 2 + i * cw, s = /[td]/.test(mot) ? course(f.d - EP) : mot.includes('a') ? 0.2 : 0;
        if (s) {
          ctx.beginPath();
          ctx.rect(x, y, cw, s);
          ctx.fill();
          ctx.stroke();
        }
        if (mot.includes('p')) battantesPlan(ctx, x, x + cw, y, i % 2 === 0);
      });
      ctx.restore();
    }
    SYM.cab(ctx, f, px, d);
  };

  Object.assign(C.atelier, { commode, coulisse, course, lampe });
})();
