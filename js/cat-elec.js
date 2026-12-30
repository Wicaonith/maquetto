/* Rubrique Électricité : prises, interrupteurs, points lumineux. Le plan les montre par leur symbole, plus grand que nature pour rester lisible.
   d.reseau marque ces modèles, 'elec' ici et 'eau' dans cat-eau.js : ils se dessinent par-dessus les murs, se masquent à part et n'ont pas de poignées. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, C = S3D.Catalog;
  const { def, SYM, box, cyl, mat } = C.atelier;
  const ENCRE = '#1d4f91', BLANC = '#f7f6f2';

  /** Rayon d'un symbole en mètres ; px : taille d'un pixel. */
  C.rayonPoint = (px) => Math.max(0.09, 9 * px);
  /** Milieu du symbole dans le repère de l'objet : devant le mur (d.recul, en rayons), ou sur place au plafond et au sol. */
  C.centrePoint = function (f, px) {
    const d = C.get(f.type);
    return { x: 0, y: d.wall ? -f.d / 2 + C.rayonPoint(px) * (d.recul || 1.2) : 0 };
  };

  // ---------------------------------------------------------------- symboles : le mur est en haut (y = -d/2), la pièce en bas
  const trait = (ctx, ...pts) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  // un rond rempli de la couleur fond, cerné du trait en cours
  const rond = (ctx, x, y, r, fond) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fond;
    ctx.fill();
    ctx.stroke();
  };
  // texte toujours à l'endroit, en pixels d'écran ; halo : bord blanc, pour ce qui n'est pas sur un fond uni
  function ecrit(ctx, f, px, s, x, y, taille, couleur = ENCRE, halo = true) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-U.rad(f.rot || 0));
    ctx.scale(px, px);
    ctx.font = '600 ' + taille / px + 'px system-ui, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    if (halo) ctx.strokeText(s, 0, 0);
    ctx.fillStyle = couleur;
    ctx.fillText(s, 0, 0);
    ctx.restore();
  }
  // symbole d'un point du réseau : le signe du modèle (d.signe : son nom dans `signes`, puis ses lettres), d'un trait fin aux bouts ronds
  const symbole = (signes, encre) => function (ctx, f, px, d) {
    if (encre) ctx.strokeStyle = encre;
    ctx.lineWidth = 1.5 * px;
    ctx.lineCap = 'round';
    signes[d.signe[0]](ctx, f, px, C.rayonPoint(px), -f.d / 2, d.signe[1]);
  };
  C.atelier.point = { trait, rond, ecrit, symbole };
  const SIGNES = {
    // demi-cercle et trait de terre ; à côté, le nombre de prises ou l'intensité
    prise(ctx, f, px, r, y0, texte) {
      ctx.beginPath();
      ctx.arc(0, y0 + 1.5 * r, r, Math.PI, 2 * Math.PI);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.stroke();
      trait(ctx, [0, y0], [0, y0 + 0.5 * r]);
      trait(ctx, [-r, y0 + 0.5 * r], [r, y0 + 0.5 * r]);
      if (texte) ecrit(ctx, f, px, texte, 0, y0 + 2.2 * r, r * 1.05);
    },
    courant(ctx, f, px, r, y0, texte) {
      trait(ctx, [0, y0], [0, y0 + 0.4 * r]);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-r * 1.1, y0 + 0.4 * r, r * 2.2, r * 1.5);
      ctx.strokeRect(-r * 1.1, y0 + 0.4 * r, r * 2.2, r * 1.5);
      ecrit(ctx, f, px, texte, 0, y0 + 1.15 * r, r * 0.95);
    },
    // un trait par commande ; un second bras pour le va-et-vient
    inter(ctx, f, px, r, y0, genre) {
      const c = y0 + 0.45 * r, bras = (s) => {
        const [x, y] = [s * 1.25 * r, c + 1.5 * r], n = genre === 'double' ? 2 : 1;
        trait(ctx, [0, c], [x, y]);
        for (let i = 0; i < n; i++) {
          const k = 1 - i * 0.28;
          trait(ctx, [x * k, c + 1.5 * r * k], [x * k - s * 0.5 * r, c + 1.5 * r * k + 0.42 * r]);
        }
      };
      bras(1);
      if (genre === 'va') bras(-1);
      rond(ctx, 0, c, 0.42 * r, genre === 'pousse' ? '#fff' : ENCRE);
      if (genre === 'pousse') rond(ctx, 0, c, 0.14 * r, ENCRE);
    },
    lampe(ctx, f, px, r, y0, genre) {
      const c = genre === 'mur' ? y0 + 1.4 * r : 0, k = (genre === 'spot' ? 0.6 : 1) * r, q = k * Math.SQRT1_2;
      if (genre === 'mur') trait(ctx, [0, y0], [0, c]);
      rond(ctx, 0, c, k, '#fff8dc');
      trait(ctx, [-q, c - q], [q, c + q]);
      trait(ctx, [-q, c + q], [q, c - q]);
    },
    sigle(ctx, f, px, r, y0, texte) {
      rond(ctx, 0, C.centrePoint(f, px).y, r, '#fff');
      ecrit(ctx, f, px, texte, 0, C.centrePoint(f, px).y, r * 0.95);
    },
    tableau(ctx, f, px, r, y0) {
      const l = Math.max(f.w, 2 * r), h = Math.max(f.d, r);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-l / 2, y0, l, h);
      ctx.strokeRect(-l / 2, y0, l, h);
      ctx.beginPath();
      ctx.moveTo(-l / 2, y0 + h);
      ctx.lineTo(l / 2, y0);
      ctx.lineTo(l / 2, y0 + h);
      ctx.closePath();
      ctx.fillStyle = ENCRE;
      ctx.fill();
    },
  };
  SYM.elec = symbole(SIGNES, ENCRE);

  // ---------------------------------------------------------------- 3D
  // plaque murale à n postes ; `poste` dessine chacun, à partir de son milieu
  const plaque = (n, poste) => (g, o) => {
    const m = mat(o.c1, 0.5), l = o.w / n;
    box(g, o.w, o.h, o.d, 0, 0, 0, m, 0.004);
    for (let i = 0; i < n; i++) poste(g, o, (i - (n - 1) / 2) * l, Math.min(l, o.h));
  };
  const creux = (g, o, x, c) => {
    const r = cyl(g, c * 0.27, c * 0.27, 0.002, x, 0, 0, mat('#cfccc4', 0.7), 24);
    r.rotation.x = Math.PI / 2;
    r.position.set(x, o.h / 2, o.d / 2);
  };
  const touche = (n) => (g, o, x, c) => {
    for (let i = 0; i < n; i++) box(g, (c * 0.72) / n - 0.002, c * 0.72, 0.004, x + (i - (n - 1) / 2) * ((c * 0.72) / n), o.h / 2 - c * 0.36, o.d / 2 + 0.002, mat('#fffefb', 0.35), 0.001);
  };
  const port = (g, o, x, c) => box(g, c * 0.24, c * 0.2, 0.002, x, o.h / 2 - c * 0.1, o.d / 2, mat('#4b4f55', 0.6));
  const disque = (g, o) => cyl(g, o.w / 2, o.w / 2, o.h, 0, 0, 0, mat(o.c1, 0.5), 32);
  const spot = (g, o) => {
    cyl(g, o.w / 2, o.w / 2, o.h, 0, 0, 0, mat(o.c1, 0.5), 32);
    cyl(g, o.w * 0.33, o.w * 0.33, 0.002, 0, -0.001, 0, mat('#fff3cf', 0.4, 0, { emissive: '#ffe9b0', emissiveIntensity: 1 }), 24);
  };
  const coffret = (g, o) => {
    box(g, o.w, o.h, o.d, 0, 0, 0, mat(o.c1, 0.5), 0.006);
    box(g, o.w * 0.86, o.h * 0.88, 0.006, 0, o.h * 0.06, o.d / 2, mat('#e3e0d8', 0.4), 0.003);
  };

  // hauteur : milieu de la plaque au-dessus du sol, comme sur un plan d'électricien
  const mural = (id, nom, l, h, milieu, signe, build, plus) => def('elec_' + id, nom, 'elec', l, 0.012, h, Object.assign({ c1: BLANC, labels: ['Plaque'], elev: U.r3(milieu - h / 2), wall: true, reseau: 'elec', sym: 'elec', signe, build }, plus));
  const plafond = (id, nom, l, h, signe, build) => def('elec_' + id, nom, 'elec', l, l, h, { c1: BLANC, labels: ['Boîtier'], elev: 2.5 - h, plafond: true, reseau: 'elec', sym: 'elec', signe, build });

  mural('prise', 'Prise simple', 0.08, 0.08, 0.3, ['prise'], plaque(1, creux));
  mural('prise2', 'Prise double', 0.15, 0.08, 0.3, ['prise', '2'], plaque(2, creux));
  mural('prise3', 'Prise triple', 0.22, 0.08, 0.3, ['prise', '3'], plaque(3, creux));
  mural('prise_plan', 'Prise double de plan de travail', 0.15, 0.08, 1.1, ['prise', '2'], plaque(2, creux));
  mural('prise20', 'Prise spécialisée 20 A (four, lave-linge)', 0.08, 0.08, 0.3, ['prise', '20A'], plaque(1, creux));
  mural('prise32', 'Prise de cuisson 32 A', 0.1, 0.1, 0.3, ['prise', '32A'], plaque(1, creux));
  mural('rj45', 'Prise réseau RJ45', 0.08, 0.08, 0.3, ['courant', 'RJ'], plaque(1, port));
  mural('tv', 'Prise d’antenne', 0.08, 0.08, 0.3, ['courant', 'TV'], plaque(1, port));
  mural('inter', 'Interrupteur', 0.08, 0.08, 1.1, ['inter', 'simple'], plaque(1, touche(1)));
  mural('inter2', 'Interrupteur double', 0.08, 0.08, 1.1, ['inter', 'double'], plaque(1, touche(2)));
  mural('va', 'Va-et-vient', 0.08, 0.08, 1.1, ['inter', 'va'], plaque(1, touche(1)));
  mural('poussoir', 'Bouton poussoir', 0.08, 0.08, 1.1, ['inter', 'pousse'], plaque(1, touche(1)));
  plafond('dcl', 'Point lumineux au plafond', 0.1, 0.03, ['lampe', 'plafond'], disque);
  plafond('spot', 'Spot encastré', 0.09, 0.02, ['lampe', 'spot'], spot);
  mural('applique', 'Point lumineux mural', 0.08, 0.08, 1.8, ['lampe', 'mur'], plaque(1, creux));
  mural('tableau', 'Tableau électrique', 0.26, 0.5, 1.4, ['tableau'], coffret, { d: 0.1 });
  mural('thermostat', 'Thermostat', 0.09, 0.09, 1.4, ['sigle', 'T'], plaque(1, touche(1)));
  plafond('fumee', 'Détecteur de fumée', 0.11, 0.04, ['sigle', 'DF'], disque);
})();
