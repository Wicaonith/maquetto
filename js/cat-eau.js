/* Rubrique Plomberie : arrivées d'eau, évacuations, gaz. Les tuyaux sont dans cat-tuyaux.js.
   Mêmes règles que l'électricité (cat-elec.js). Les hauteurs sont celles qu'on voit d'habitude, à régler selon l'appareil. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog;
  const { def, SYM, box, cyl, mat, point } = C.atelier, { trait, rond, ecrit } = point;
  const FROID = '#1f6fd1', CHAUD = '#d13a2f', USEE = '#6d5436', GAZ = '#c99700', LAITON = '#b98f4a', PVC = '#b9bcbe';

  // ---------------------------------------------------------------- symboles : le mur est en haut (y = -d/2), la pièce en bas
  // rond plein au bout d'un trait, avec ses lettres
  function arrivee(ctx, f, px, r, y0, x, couleur, lettres) {
    ctx.strokeStyle = couleur;
    trait(ctx, [x, y0], [x, y0 + 0.4 * r]);
    rond(ctx, x, y0 + 1.3 * r, 0.9 * r, couleur);
    ecrit(ctx, f, px, lettres, x, y0 + 1.3 * r, r * 0.85, '#fff', false);
  }
  // deux triangles pointe à pointe
  function vanne(ctx, f, px, r, y0, couleur) {
    const c = y0 + 1.3 * r;
    ctx.strokeStyle = couleur;
    trait(ctx, [0, y0], [0, c]);
    ctx.beginPath();
    ctx.moveTo(-r, c - 0.6 * r);
    ctx.lineTo(r, c + 0.6 * r);
    ctx.lineTo(r, c - 0.6 * r);
    ctx.lineTo(-r, c + 0.6 * r);
    ctx.closePath();
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.stroke();
  }
  const SIGNES = {
    froid: (ctx, f, px, r, y0) => arrivee(ctx, f, px, r, y0, 0, FROID, 'EF'),
    chaud: (ctx, f, px, r, y0) => arrivee(ctx, f, px, r, y0, 0, CHAUD, 'EC'),
    // face au mur, l'eau chaude est à gauche
    deux(ctx, f, px, r, y0) {
      arrivee(ctx, f, px, r, y0, -r, CHAUD, 'EC');
      arrivee(ctx, f, px, r, y0, r, FROID, 'EF');
    },
    gaz: (ctx, f, px, r, y0) => arrivee(ctx, f, px, r, y0, 0, GAZ, 'G'),
    vanne: (ctx, f, px, r, y0, couleur) => vanne(ctx, f, px, r, y0, couleur),
    // cercle vide et diamètre en millimètres, devant les arrivées qui sont souvent au même endroit ; au sol, pas de trait vers le mur
    evacuation(ctx, f, px, r, y0, diametre) {
      const sol = !C.get(f.type).wall, c = C.centrePoint(f, px).y;
      ctx.strokeStyle = USEE;
      if (!sol) trait(ctx, [0, y0], [0, c]);
      rond(ctx, 0, c, r, '#fff');
      ecrit(ctx, f, px, diametre, 0, c, r * 0.85, USEE, false);
    },
    siphon(ctx, f, px, r) {
      ctx.strokeStyle = USEE;
      ctx.fillStyle = '#fff';
      ctx.fillRect(-r, -r, 2 * r, 2 * r);
      ctx.strokeRect(-r, -r, 2 * r, 2 * r);
      rond(ctx, 0, 0, 0.55 * r, '#fff');
      trait(ctx, [-0.39 * r, -0.39 * r], [0.39 * r, 0.39 * r]);
      trait(ctx, [-0.39 * r, 0.39 * r], [0.39 * r, -0.39 * r]);
    },
    // carré à sa taille s'il est plus grand que le symbole
    regard(ctx, f, px, r) {
      const c = Math.max(r, f.w / 2);
      ctx.strokeStyle = USEE;
      ctx.fillStyle = '#fff';
      ctx.fillRect(-c, -c, 2 * c, 2 * c);
      ctx.strokeRect(-c, -c, 2 * c, 2 * c);
      ecrit(ctx, f, px, 'R', 0, 0, r * 1.1, USEE, false);
    },
    boitier(ctx, f, px, r, y0, lettres) {
      ctx.strokeStyle = FROID;
      ctx.fillStyle = '#fff';
      ctx.fillRect(-1.2 * r, y0 + 0.2 * r, 2.4 * r, 2.2 * r);
      ctx.strokeRect(-1.2 * r, y0 + 0.2 * r, 2.4 * r, 2.2 * r);
      ecrit(ctx, f, px, lettres, 0, y0 + 1.3 * r, r * 0.9, FROID, false);
    },
  };
  SYM.eau = function (ctx, f, px, d) {
    ctx.lineWidth = 1.5 * px;
    ctx.lineCap = 'round';
    SIGNES[d.signe[0]](ctx, f, px, C.rayonPoint(px), -f.d / 2, d.signe[1]);
  };

  // ---------------------------------------------------------------- 3D
  // cylindre qui sort du mur, de son dos (z0) vers la pièce
  const sortie = (g, r, l, x, y, z0, m) => {
    const c = cyl(g, r, r, l, 0, 0, 0, m, 24);
    c.rotation.x = Math.PI / 2;
    c.position.set(x, y, z0 + l / 2);
  };
  const tuyau = (g, o, x, couleur) => {
    const y = o.h / 2, z = -o.d / 2;
    sortie(g, 0.03, 0.006, x, y, z, mat('#e8e6e0', 0.4));
    sortie(g, 0.011, o.d, x, y, z, mat(LAITON, 0.35, 0.8));
    sortie(g, 0.015, 0.01, x, y, z + o.d * 0.6, mat(couleur, 0.5));
  };
  const un = (couleur) => (g, o) => tuyau(g, o, 0, couleur);
  const paire = (g, o) => {
    tuyau(g, o, -o.w / 2 + 0.03, CHAUD);
    tuyau(g, o, o.w / 2 - 0.03, FROID);
  };
  const robinet = (couleur) => (g, o) => {
    tuyau(g, o, 0, couleur);
    box(g, 0.05, 0.012, 0.012, 0, o.h / 2 + 0.014, o.d / 2 - 0.012, mat(couleur, 0.5), 0.003);
  };
  const manchon = (g, o) => {
    sortie(g, o.w / 2, o.d, 0, o.h / 2, -o.d / 2, mat(PVC, 0.6));
    sortie(g, o.w / 2 - 0.004, 0.002, 0, o.h / 2, o.d / 2 - 0.001, mat('#33373b', 0.9));
  };
  const manchonSol = (g, o) => {
    cyl(g, o.w / 2, o.w / 2, o.h - 0.002, 0, 0, 0, mat(PVC, 0.6), 24);
    cyl(g, o.w / 2 - 0.004, o.w / 2 - 0.004, 0.002, 0, o.h - 0.002, 0, mat('#33373b', 0.9), 24);
  };
  const grille = (g, o) => {
    box(g, o.w, o.h * 0.7, o.d, 0, 0, 0, mat('#c3c7cc', 0.3, 0.8), 0.002);
    for (const k of [-1, 0, 1]) box(g, o.w * 0.7, o.h * 0.3, 0.012, 0, o.h * 0.7, k * o.d * 0.25, mat('#4b4f55', 0.6));
  };
  const couvercle = (g, o) => {
    box(g, o.w, o.h * 0.6, o.d, 0, 0, 0, mat('#a9a8a3', 0.95), 0.002);
    box(g, o.w * 0.86, o.h * 0.4, o.d * 0.86, 0, o.h * 0.6, 0, mat('#8f8e89', 0.95), 0.002);
    for (const k of [-1, 1]) cyl(g, 0.012, 0.012, 0.001, k * o.w * 0.3, o.h - 0.001, 0, mat('#33373b', 0.9), 16);
  };
  const compteur = (g, o) => {
    sortie(g, o.h / 2, o.d, 0, o.h / 2, -o.d / 2, mat(FROID, 0.4));
    box(g, o.w, 0.026, 0.026, 0, o.h / 2 - 0.013, -o.d / 4, mat(LAITON, 0.35, 0.8), 0.005);
  };
  const nourrice = (g, o) => {
    const n = 5, m = mat(LAITON, 0.35, 0.8);
    for (const [y, couleur] of [[o.h * 0.72, CHAUD], [o.h * 0.16, FROID]]) {
      box(g, o.w, 0.03, 0.03, 0, y, -o.d / 2 + 0.015, m, 0.006);
      for (let i = 0; i < n; i++) sortie(g, 0.011, o.d - 0.03, (i - (n - 1) / 2) * (o.w / n), y + 0.015, -o.d / 2 + 0.03, mat(couleur, 0.5));
    }
  };

  // sigles de la vue de face
  const SIGLES = { deux: 'EC+EF', douche: 'EC+EF', froide: 'EF', chaude: 'EC', wc: 'EF', machine: 'EF', evac32: 'Ø 32', evac40: 'Ø 40', evac100: 'Ø 100', sol40: 'Ø 40', sol100: 'Ø 100', siphon: 'siphon', regard: 'regard', arret: 'arrêt', compteur: 'compteur', nourrice: 'nourrice', gaz: 'gaz', gaz_arret: 'arrêt gaz' };
  const eau = (id, nom, l, p, h, signe, build, plus) => def('eau_' + id, nom, 'eau', l, p, h, Object.assign({ c1: '#e8e6e0', labels: [], reseau: 'eau', sym: 'eau', sigle: SIGLES[id], signe, build }, plus));
  // milieu : hauteur du centre au-dessus du sol
  const mural = (id, nom, l, p, h, milieu, signe, build) => eau(id, nom, l, p, h, signe, build, { elev: U.r3(milieu - h / 2), wall: true, recul: signe[0] === 'evacuation' ? 3.4 : 1.3 });
  const auSol = (id, nom, l, h, signe, build) => eau(id, nom, l, l, h, signe, build, { auSol: true });

  mural('deux', 'Arrivées chaude et froide (lavabo, évier)', 0.16, 0.06, 0.06, 0.6, ['deux'], paire);
  mural('douche', 'Arrivées de mitigeur mural (douche)', 0.21, 0.06, 0.06, 1.1, ['deux'], paire);
  mural('froide', 'Arrivée d’eau froide', 0.06, 0.06, 0.06, 0.6, ['froid'], un(FROID));
  mural('chaude', 'Arrivée d’eau chaude', 0.06, 0.06, 0.06, 0.6, ['chaud'], un(CHAUD));
  mural('wc', 'Arrivée d’eau de WC', 0.06, 0.06, 0.06, 0.2, ['froid'], un(FROID));
  mural('machine', 'Arrivée de lave-linge ou lave-vaisselle', 0.06, 0.06, 0.06, 0.75, ['froid'], robinet(FROID));
  mural('evac32', 'Évacuation 32 mm (lavabo)', 0.032, 0.05, 0.032, 0.5, ['evacuation', '32'], manchon);
  mural('evac40', 'Évacuation 40 mm (évier, machine)', 0.04, 0.05, 0.04, 0.5, ['evacuation', '40'], manchon);
  mural('evac100', 'Évacuation de WC 100 mm, au mur', 0.1, 0.05, 0.1, 0.18, ['evacuation', '100'], manchon);
  auSol('sol40', 'Évacuation 40 mm au sol (douche, bain)', 0.04, 0.05, ['evacuation', '40'], manchonSol);
  auSol('sol100', 'Évacuation de WC 100 mm, au sol', 0.1, 0.05, ['evacuation', '100'], manchonSol);
  auSol('siphon', 'Siphon de sol', 0.15, 0.01, ['siphon'], grille);
  auSol('regard', 'Regard d’évacuation', 0.4, 0.02, ['regard'], couvercle);
  mural('arret', 'Robinet d’arrêt', 0.06, 0.06, 0.06, 0.6, ['vanne', FROID], robinet(FROID));
  mural('compteur', 'Compteur d’eau', 0.19, 0.1, 0.1, 0.5, ['boitier', 'CPT'], compteur);
  mural('nourrice', 'Nourrice (collecteur)', 0.35, 0.09, 0.2, 0.5, ['boitier', 'N'], nourrice);
  mural('gaz', 'Arrivée de gaz', 0.06, 0.06, 0.06, 0.6, ['gaz'], un(GAZ));
  mural('gaz_arret', 'Robinet d’arrêt du gaz', 0.06, 0.06, 0.06, 0.6, ['vanne', GAZ], robinet(GAZ));
})();
