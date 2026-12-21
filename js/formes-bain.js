/* Maquetto — meuble de salle de bain réglable : caisson composé par colonnes, plan, vasques, robinets, miroir et colonne de rangement.
   La hauteur du meuble est celle du plan de toilette ; la vasque, le robinet, le miroir et la colonne dépassent au-dessus.
   Tant qu'aucun réglage n'est touché, le modèle garde son dessin d'origine. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog, T = window.THREE;
  const { SYM, EP, mat, chrome, box, cyl, legs, ln, ell, battantes, battantesPlan, tiroir } = C.atelier;
  const MAX = 6, SORTIE = 0.32; // longueur dont un tiroir ouvert avance

  const CONTENUS = { t: '1 tiroir', d: '2 tiroirs', r: '3 tiroirs', p: 'Portes', n: 'Serviettes', '-': 'Vide' };
  const TIROIRS = { t: 1, d: 2, r: 3 };
  const VASQUES = [['ovale', 'Posée, ovale'], ['ronde', 'Posée, ronde'], ['rect', 'Posée, rectangulaire'], ['enc', 'Moulée dans le plan']];
  const POSES = [['mur', 'Suspendu au mur'], ['pieds', 'Sur pieds'], ['socle', 'Sur un socle']];
  const PLANS = { blanc: '#f3f1ec', pierre: '#9a9c9d', bois: '#c79a6a', noir: '#26282b' };
  const EMAUX = { blanc: '#f7f6f3', gris: '#a9adb0', beige: '#d3c6b1', noir: '#1b1c1e' };
  const METAUX = { chrome: ['#d9dcde', 0.15, 0.9], noir: ['#17181a', 0.45, 0.3], laiton: ['#b8935a', 0.3, 0.8] };
  const MIROIRS = [['sans', 'Sans'], ['simple', 'Simple'], ['lum', 'Lumineux'], ['rond', 'Rond, un par vasque'], ['arm', 'Armoire de toilette']];
  const COTES = [['sans', 'Sans'], ['g', 'À gauche'], ['d', 'À droite']];

  const lire = (v) => (Array.isArray(v) && v.length ? v.slice(0, MAX).map((c) => (typeof c === 'string' && Object.hasOwn(CONTENUS, c) ? c : 'd')) : null);
  const metal = (q) => mat(...METAUX[q.metal]);

  // place de chaque chose, dans le repère du meuble
  function mesures(q, f, reg) {
    const { w, d, h } = f, lc = q.colonne === 'sans' ? 0 : Math.min(q.larg, w * 0.6), xa = -w / 2 + (q.colonne === 'g' ? lc : 0), xb = w / 2 - (q.colonne === 'd' ? lc : 0), l = xb - xa;
    const nv = U.clamp(Math.round(q.vasques), 0, 3), moule = q.vasque === 'enc' && nv > 0, ep = Math.min(moule ? 0.06 : 0.025, h * 0.2), libre = h - ep;
    // bas du caisson : au ras du sol pour un meuble accroché de lui-même (posé en hauteur), sinon ce que laisse la hauteur choisie
    const auto = q.pose === 'pieds' ? libre - Math.min(0.18, h * 0.25) : h > 0.75 ? 0.5 : libre;
    const hc = q.pose === 'socle' ? libre - Math.min(0.08, h * 0.12) : U.clamp(q.corps || auto, libre * 0.15, libre), y0 = libre - hc;
    const part = l / Math.max(1, nv), bw0 = Math.min(q.lv || Math.min(0.5, part * 0.6), part * 0.94), bd = Math.min(moule ? d * 0.62 : 0.36, d * 0.72), bw = q.vasque === 'ronde' ? Math.min(bw0, d * 0.78) : bw0;
    const prof = q.vasque === 'ronde' ? bw : bd, bz = d / 2 - prof / 2 - Math.min(0.03, d * 0.06), marge = Math.max(0, l / 2 - bw / 2 - 0.02);
    const xv = Array.from({ length: nv }, (_, i) => (nv === 1 ? (xa + xb) / 2 + U.clamp(q.dec, -marge, marge) : xa + (i + 0.5) * part));
    const n = U.clamp(Math.round(q.cols || reg.cols(l)), 1, MAX), mots = Array.from({ length: n }, (_, i) => (q.int && q.int[i]) || reg.mot || 'd');
    return { lc, xa, xb, l, ep, hc, y0, bw, bd: prof, bz, xv, moule, n, mots };
  }

  /* Rend un meuble vasque réglable. `reg` décrit son départ : cols(l) nombre de colonnes selon la largeur, mot (contenu d'une colonne),
     pieds (la deuxième couleur est celle des pieds), labels, et la valeur de départ des réglages du même nom. */
  function meubleVasque(reg, ancien, symAncien) {
    reg = Object.assign({ cols: (l) => l / 0.6 }, reg);
    const M = (q, f) => mesures(q, f, reg), choix = (k, label, options, def, plus) => Object.assign({ k, label, type: 'choix', options, def: reg[k] || def }, plus);
    const params = [
      { k: 'vasques', label: 'Vasques', type: 'num', unit: ' ', min: 0, max: 3, def: reg.vasques || 1 },
      choix('vasque', 'Forme des vasques', VASQUES, 'ovale', { si: (q) => q.vasques > 0 }),
      { label: 'Largeur des vasques', min: 20, max: 140, si: (q) => q.vasques > 0, get: (q, f) => Math.round(M(q, f).bw * 100), set: (q, v) => ({ lv: v / 100 }) }, { k: 'lv', cache: true, def: 0 },
      { k: 'dec', label: 'Vasque décalée vers la droite', min: -120, max: 120, def: 0, si: (q) => q.vasques === 1 },
      choix('email', 'Couleur des vasques', [['blanc', 'Blanc'], ['gris', 'Gris'], ['beige', 'Beige'], ['noir', 'Noir']], 'blanc', { si: (q) => q.vasques > 0 }),
      choix('robinet', 'Robinet', [['plan', 'Posé sur le plan'], ['haut', 'Haut, sur le plan'], ['mur', 'Sortant du mur'], ['sans', 'Sans']], 'plan', { si: (q) => q.vasques > 0 }),
      choix('metal', 'Robinet et pieds', [['chrome', 'Chromés'], ['noir', 'Noirs'], ['laiton', 'Laiton']], 'chrome'),
      choix('plan', 'Plan de toilette', [['blanc', 'Blanc'], ['pierre', 'Pierre grise'], ['bois', 'Bois'], ['noir', 'Noir'], ['corps', 'Comme le meuble']], 'blanc', { si: (q) => q.vasque !== 'enc' || !q.vasques }),
      // un meuble accroché en hauteur descend au sol avec des pieds ou un socle : le plan reste à la même hauteur
      choix('pose', 'Pose', POSES, 'mur', { effet: (f, v) => {
        if (v === 'mur' || !(f.elev > 0)) return;
        f.h = U.r3(f.h + f.elev);
        f.elev = 0;
      } }),
      { label: 'Hauteur du caisson', min: 10, max: 100, si: (q) => q.pose !== 'socle', get: (q, f) => Math.round(M(q, f).hc * 100), set: (q, v) => ({ corps: v / 100 }) }, { k: 'corps', cache: true, def: 0 },
      choix('poignees', 'Poignées', [['sans', 'Sans'], ['barre', 'Barres'], ['bouton', 'Boutons']], 'barre'),
      { k: 'ouvert', label: 'Tiroirs et portes ouverts', type: 'check', def: false },
      choix('miroir', 'Miroir', MIROIRS, 'sans'),
      { k: 'hm', label: 'Hauteur du miroir', min: 30, max: 140, def: 0.7, si: (q) => q.miroir !== 'sans' && q.miroir !== 'rond' },
      // la colonne s'ajoute à côté du meuble, qui garde sa largeur et sa place
      choix('colonne', 'Colonne de rangement', COTES, 'sans', { effet: (f, v, avant) => {
        const l = C.opt(f).larg, dx = (l / 2) * ((v === 'd') - (v === 'g') - (avant === 'd') + (avant === 'g')), r = U.rad(f.rot || 0);
        f.w = U.r3(Math.max(0.3, f.w + l * ((v !== 'sans') - (avant !== 'sans'))));
        f.x = U.r3(f.x + Math.cos(r) * dx);
        f.y = U.r3(f.y + Math.sin(r) * dx);
      } }),
      { k: 'larg', label: 'Largeur de la colonne', min: 15, max: 80, def: 0.35, si: (q) => q.colonne !== 'sans' },
      { k: 'hcol', label: 'Hauteur de la colonne', min: 60, max: 240, def: 1.7, si: (q) => q.colonne !== 'sans' },
      { label: 'Colonnes du caisson', unit: ' ', min: 1, max: MAX, get: (q, f) => M(q, f).n, set: (q, v) => ({ cols: Math.round(v) }) }, { k: 'cols', cache: true, def: 0 },
      { k: 'int', type: 'interieur', def: null, lire, cases: {
        titre: 'Contenu du caisson', colonne: 'Colonne', contenus: CONTENUS, modeles: () => [], zones: () => 1,
        largeurs: (q, f) => new Array(M(q, f).n).fill(M(q, f).l / M(q, f).n), mots: (q, n) => Array.from({ length: n }, (_, i) => (q.int && q.int[i]) || reg.mot || 'd'),
        avis: () => 'De gauche à droite. « Vide » laisse la place libre sous le plan, pour un tabouret ou un panier à linge.',
      } },
    ];
    const depart = Object.fromEntries(params.filter((p) => p.k).map((p) => [p.k, p.def]));
    const intact = (q) => !!ancien && Object.keys(depart).every((k) => q[k] === depart[k]);
    return {
      params, sym: 'meubleVasque', labels: reg.labels || ['Meuble'], intact, symAncien, mesures: M, bicolore: (q) => !reg.pieds || q.pose === 'pieds',
      build: (g, o) => {
        const q = o.opt || depart;
        if (intact(q)) ancien(g, o);
        else dessiner(g, o, q, M(q, o), reg);
      },
    };
  }

  // ---------------------------------------------------------------- 3D
  function dessiner(g, o, q, m, reg) {
    const { w, d, h } = o, corps = mat(o.c1, 0.7), teinte = { c2: U.shade(o.c1, -0.035) }, fini = metal(q), pied = reg.pieds ? mat(o.c2, 0.5) : fini;
    // ce qui porte un caisson, entre xa et xb
    const porter = (xa, xb, prof) => {
      const s = new T.Group();
      s.position.set((xa + xb) / 2, 0, -d / 2 + prof / 2);
      g.add(s);
      if (q.pose === 'pieds' && m.y0 > 0.01) legs(s, xb - xa, prof, m.y0, pied, 0.04, 0.014);
      if (q.pose === 'socle') box(s, xb - xa - 0.02, m.y0, prof - 0.07, 0, 0, -0.025, mat('#2b2d30', 0.8));
    };

    // caisson du plan : une colonne vide ne garde que le plan au-dessus d'elle
    const lc = m.l / m.n, zf = d / 2 - EP - 0.002, prof = zf + d / 2, zc = (zf - d / 2) / 2, t = Math.min(0.018, lc * 0.1);
    porter(m.xa, m.xb, d);
    m.mots.forEach((c, i) => {
      const xa = m.xa + i * lc, xb = xa + lc, x = xa + lc / 2;
      if (c === '-') {
        // les côtés portent le plan aux deux bouts, et le siphon reste visible sous la vasque
        if (i === 0) box(g, t, m.hc, prof, xa + t / 2, m.y0, zc, corps);
        if (i === m.n - 1) box(g, t, m.hc, prof, xb - t / 2, m.y0, zc, corps);
        for (const xv of m.xv) if (xv >= xa && xv < xb) siphon(g, xv, h - m.ep, m.bz, d, Math.min(0.2, m.hc), fini);
        return;
      }
      if (c === 'n') {
        for (const s of [-1, 1]) box(g, t, m.hc, prof, x + s * (lc / 2 - t / 2), m.y0, zc, corps);
        box(g, lc - 2 * t, m.hc, 0.006, x, m.y0, -d / 2 + 0.003, mat(U.shade(o.c1, -0.08), 0.8));
        for (let k = 0; k < 3; k++) box(g, lc - 2 * t, t, prof - 0.004, x, m.y0 + (k * (m.hc - t)) / 2, zc - 0.002, corps);
        for (let k = 0; k < 2; k++) serviettes(g, x, m.y0 + t + (k * (m.hc - t)) / 2, zc, lc - 2 * t, (m.hc - t) / 2 - t, prof, k);
        return;
      }
      box(g, lc, m.hc, prof, x, m.y0, zc, corps);
      if (c === 'p') battantes(g, teinte, { xa, xb, y: m.y0 + 0.002, h: m.hc - 0.004, z: zf, gauche: i % 2 === 0, genre: () => 'plein', ouvert: q.ouvert, style: q.poignees });
      else for (let k = 0, n = TIROIRS[c], hf = m.hc / n; k < n; k++) {
        // ouverts, les tiroirs sortent en escalier : on voit dans chacun
        const sortie = q.ouvert ? SORTIE * (1 - (k * 0.5) / n) : 0, y = m.y0 + k * hf;
        tiroir(g, lc - 0.004, hf - 0.004, x, y + 0.002, zf + sortie + 0.002 + EP / 2, teinte, q.poignees);
        if (sortie) for (const s of [-1, 0, 1]) box(g, s ? 0.012 : lc - 0.04, s ? hf * 0.6 : 0.01, sortie, x + s * (lc / 2 - 0.026), y + 0.02, zf + sortie / 2, mat('#e9e6df', 0.7));
      }
    });

    plan(g, o, q, m);
    m.xv.forEach((x) => {
      if (!m.moule) cuve(g, x, h, m, q);
      robinet(g, x, h, m, q, d, fini);
    });

    // miroir : contre le mur, au-dessus des robinets
    const ym = h + 0.34, xm = (m.xa + m.xb) / 2, lm = m.l - 0.02, zm = -d / 2, glace = mat('#dfe7ea', 0.05, 0.9), lueur = mat('#fff6e2', 0.4, 0, { emissive: '#ffe9bd', emissiveIntensity: 0.9 });
    if (q.miroir === 'simple' || q.miroir === 'lum') {
      box(g, lm, q.hm, 0.02, xm, ym, zm + 0.01, q.miroir === 'lum' ? lueur : fini);
      box(g, lm - 0.02, q.hm - 0.02, 0.012, xm, ym + 0.01, zm + 0.02, glace);
    } else if (q.miroir === 'rond') for (const x of m.xv.length ? m.xv : [xm]) {
      const r = Math.min(0.35, m.l / Math.max(1, m.xv.length) / 2 - 0.02);
      for (const [rr, ep, c] of [[r, 0.02, fini], [r - 0.012, 0.026, glace]]) {
        const s = cyl(g, rr, rr, ep, 0, 0, 0, c, 48);
        s.rotation.x = Math.PI / 2;
        s.position.set(x, ym + r, zm + ep / 2);
      }
    } else if (q.miroir === 'arm') {
      const n = Math.max(1, Math.ceil(lm / 1.2)), l = lm / n;
      box(g, lm, q.hm, 0.13, xm, ym, zm + 0.065, corps);
      for (let i = 0; i < n; i++) battantes(g, teinte, { xa: xm - lm / 2 + i * l, xb: xm - lm / 2 + (i + 1) * l, y: ym + 0.002, h: q.hm - 0.004, z: zm + 0.13, gauche: true, genre: () => 'miroir', ouvert: q.ouvert, style: 'sans' });
    }

    // colonne : deux portes l'une sur l'autre
    if (!m.lc) return;
    const xa = q.colonne === 'g' ? -w / 2 : m.xb, xb = xa + m.lc, pc = Math.min(d, 0.38), z = -d / 2 + pc - EP - 0.002, bas = q.hcol * 0.42;
    porter(xa, xb, pc);
    box(g, m.lc - 0.002, q.hcol, z + d / 2, (xa + xb) / 2, m.y0, (z - d / 2) / 2, corps);
    for (const [y, hp] of [[m.y0, bas], [m.y0 + bas, q.hcol - bas]]) battantes(g, teinte, { xa, xb, y: y + 0.002, h: hp - 0.004, z, gauche: q.colonne === 'g', genre: () => 'plein', ouvert: q.ouvert, style: q.poignees });
  }

  // plan de toilette ; moulé, il est creusé d'un bac par vasque
  function plan(g, o, q, m) {
    const { d, h } = o, y = h - m.ep, xm = (m.xa + m.xb) / 2;
    if (!m.moule) {
      box(g, m.l, m.ep, d, xm, y, 0, mat(PLANS[q.plan] || o.c1, 0.35), 0.003);
      return;
    }
    const e = mat(EMAUX[q.email], 0.15), z0 = m.bz - m.bd / 2, z1 = m.bz + m.bd / 2, fond = mat(U.shade(EMAUX[q.email], -0.05), 0.2);
    box(g, m.l, m.ep, z0 + d / 2, xm, y, (z0 - d / 2) / 2, e);
    box(g, m.l, m.ep, d / 2 - z1, xm, y, (z1 + d / 2) / 2, e);
    let x = m.xa;
    for (const xv of [...m.xv, null]) {
      const fin = xv == null ? m.xb : xv - m.bw / 2;
      box(g, fin - x, m.ep, m.bd, (x + fin) / 2, y, m.bz, e);
      if (xv == null) break;
      x = xv + m.bw / 2;
      box(g, m.bw, 0.008, m.bd, xv, y, m.bz, fond);
      cyl(g, 0.02, 0.02, 0.004, xv, y + 0.008, m.bz, chrome(), 20);
    }
  }
  // vasque posée sur le plan, creuse
  function cuve(g, x, y, m, q) {
    const c = EMAUX[q.email], hv = 0.12, e = mat(c, 0.15, 0, { side: T.DoubleSide });
    if (q.vasque === 'rect') {
      const t = 0.014;
      for (const s of [-1, 1]) {
        box(g, t, hv, m.bd, x + s * (m.bw / 2 - t / 2), y, m.bz, e);
        box(g, m.bw - 2 * t, hv, t, x, y, m.bz + s * (m.bd / 2 - t / 2), e);
      }
      box(g, m.bw - 2 * t, 0.02, m.bd - 2 * t, x, y, m.bz, mat(U.shade(c, -0.05), 0.2));
    } else {
      const profil = [[0, 0], [0.34, 0], [0.42, 0.25], [0.485, 0.75], [0.5, 1], [0.475, 1], [0.44, 0.7], [0.33, 0.25], [0, 0.17]].map(([r, v]) => new T.Vector2(r, v * hv)), bol = new T.Mesh(new T.LatheGeometry(profil, 48), e);
      bol.scale.set(m.bw, 1, m.bd);
      bol.position.set(x, y, m.bz);
      bol.castShadow = bol.receiveShadow = true;
      g.add(bol);
    }
    cyl(g, 0.02, 0.02, 0.004, x, y + 0.021, m.bz, chrome(), 20);
  }
  function robinet(g, x, y, m, q, d, fini) {
    if (q.robinet === 'sans') return;
    const mur = q.robinet === 'mur', arriere = m.bz - m.bd / 2, z = mur ? -d / 2 : Math.max(-d / 2 + 0.02, (arriere - d / 2) / 2), bec = Math.max(0.06, m.bz - m.bd * 0.12 - z);
    const ht = q.robinet === 'haut' ? 0.3 : m.moule ? 0.14 : 0.21;
    if (mur) {
      box(g, 0.022, 0.018, bec, x, y + ht, z + bec / 2, fini, 0.006);
      for (const s of [-1, 1]) box(g, 0.035, 0.035, 0.045, x + s * 0.09, y + ht - 0.008, z + 0.0225, fini, 0.01);
      return;
    }
    cyl(g, 0.014, 0.017, ht, x, y, z, fini, 14);
    box(g, 0.022, 0.018, bec, x, y + ht - 0.02, z + bec / 2, fini, 0.006);
    box(g, 0.012, 0.012, 0.06, x, y + ht + 0.004, z - 0.005, fini, 0.004);
  }
  function siphon(g, x, y, z, d, h, m) {
    cyl(g, 0.016, 0.016, h * 0.5, x, y - h * 0.5, z, m, 14);
    cyl(g, 0.034, 0.034, h * 0.4, x, y - h * 0.8, z, m, 18);
    box(g, 0.026, 0.026, z + d / 2, x, y - h * 0.5, (z - d / 2) / 2, m, 0.01);
  }
  // piles de serviettes pliées sur une tablette
  function serviettes(g, xc, y, z, l, libre, prof, k) {
    const n = Math.max(1, Math.floor(l / 0.32)), e = 0.045, c = ['#e6dfd2', '#9fb0a8', '#c9b8a2'], nb = Math.min(4, Math.floor((libre - 0.02) / e));
    for (let i = 0; i < n; i++) for (let j = 0; j < nb; j++) box(g, Math.min(0.3, l / n - 0.03), e - 0.004, Math.min(0.24, prof - 0.06), xc - l / 2 + ((i + 0.5) * l) / n, y + j * e, z + 0.03, mat(c[(i + j + k) % 3], 1), 0.015);
  }

  // ---------------------------------------------------------------- plan
  SYM.meubleVasque = (ctx, f, px, d) => {
    const q = C.opt(f, d);
    if (d.intact(q)) return SYM[d.symAncien](ctx, f, px, d);
    const m = d.mesures(q, f), y0 = -f.d / 2, y1 = f.d / 2, cadre = (xa, xb, a, b) => {
      ctx.beginPath();
      ctx.rect(xa, a, xb - xa, b - a);
      ctx.fill();
      ctx.stroke();
    };
    cadre(m.xa, m.xb, y0, y1);
    for (const x of m.xv) {
      if (q.vasque === 'rect' || m.moule) cadre(x - m.bw / 2, x + m.bw / 2, m.bz - m.bd / 2, m.bz + m.bd / 2);
      else {
        ell(ctx, x, m.bz, m.bw / 2, m.bd / 2);
        ctx.stroke();
      }
      ell(ctx, x, m.bz, 0.02, 0.02);
      ctx.stroke();
    }
    const pc = Math.min(f.d, 0.38), xa = q.colonne === 'g' ? -f.w / 2 : m.xb, arm = q.miroir === 'arm';
    if (m.lc) {
      cadre(xa, xa + m.lc, y0, y0 + pc);
      ln(ctx, xa, y0, xa + m.lc, y0 + pc);
    }
    if (q.miroir !== 'sans') ln(ctx, m.xa + 0.01, y0 + (arm ? 0.15 : 0.03), m.xb - 0.01, y0 + (arm ? 0.15 : 0.03));
    if (!q.ouvert) return;
    // la place prise par les tiroirs et les portes ouverts
    ctx.save();
    ctx.setLineDash([4 * px, 3 * px]);
    const lc = m.l / m.n;
    m.mots.forEach((c, i) => {
      const x = m.xa + i * lc;
      if (c === 'p') battantesPlan(ctx, x, x + lc, y1, i % 2 === 0);
      else if (TIROIRS[c]) {
        ctx.beginPath();
        ctx.rect(x + 0.01, y1, lc - 0.02, SORTIE);
        ctx.stroke();
      }
    });
    if (m.lc) battantesPlan(ctx, xa, xa + m.lc, y0 + pc, q.colonne === 'g');
    ctx.restore();
  };

  C.atelier.meubleVasque = meubleVasque;
})();
