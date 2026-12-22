// Murs, pièces, surfaces et cotes. Les valeurs attendues sont calculées à la main.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { U, M, C, neuf, contour, rectangle, position, presque } = require('./outils.js');

beforeEach(neuf);
const pieces = () => M.derived.rooms;
const surfaces = () => pieces().map((r) => r.area).sort((a, b) => a - b);
const cotes = (r) => r.runs.map((x) => U.r3(x.len));

// ------------------------------------------------------------------ pièces et surfaces
test('une pièce de 4 × 3 m d’axe en axe, murs de 20 cm, mesure 3,80 × 2,80 m dedans', () => {
  rectangle(4, 3);
  M.commit();
  assert.equal(pieces().length, 1);
  presque(pieces()[0].area, 10.64);
  assert.deepEqual(cotes(pieces()[0]), [3.8, 2.8, 3.8, 2.8]);
  presque(M.totalArea(), 10.64);
  assert.equal(pieces()[0].ceil, 2.5);
});

test('des murs d’épaisseurs différentes : chaque face est à sa place', () => {
  const [haut] = rectangle(4, 3);
  haut.t = 0.4;
  M.commit();
  presque(pieces()[0].area, 3.8 * 2.7);
});

test('une pièce en L', () => {
  contour([[0, 0], [5, 0], [5, 2], [2, 2], [2, 5], [0, 5]]);
  M.commit();
  // 4,8 × 1,8 pour la barre du haut, 1,8 × 3 pour la jambe
  presque(pieces()[0].area, 4.8 * 1.8 + 1.8 * 3);
  assert.equal(U.inPoly(pieces()[0].label, pieces()[0].inner), true);
});

test('un contour ouvert ne fait pas une pièce', () => {
  rectangle(4, 3);
  M.walls.pop();
  M.commit();
  assert.equal(pieces().length, 0);
  assert.equal(M.totalArea(), 0);
});

test('une cloison qui s’appuie sur deux murs les coupe et fait deux pièces', () => {
  rectangle(4, 3);
  M.addWall({ x: 2, y: 0 }, { x: 2, y: 3 }, { t: 0.2 });
  M.commit();
  assert.equal(M.walls.length, 7);
  assert.equal(pieces().length, 2);
  for (const a of surfaces()) presque(a, 1.8 * 2.8);
  for (const r of pieces()) assert.equal(r.runs.length, 4);
});

test('un mur coupé par une cloison extérieure garde une seule cote dedans', () => {
  rectangle(4, 3);
  M.addWall({ x: 2, y: 0 }, { x: 2, y: -2 }, { t: 0.2 });
  M.commit();
  assert.equal(M.walls.length, 6);
  assert.deepEqual(cotes(pieces()[0]).sort(), [2.8, 2.8, 3.8, 3.8]);
});

test('deux murs qui se croisent sont coupés en quatre', () => {
  M.addWall({ x: 0, y: 1 }, { x: 2, y: 1 });
  M.addWall({ x: 1, y: 0 }, { x: 1, y: 2 });
  M.commit();
  assert.equal(M.walls.length, 4);
  for (const w of M.walls) presque(M.wallLen(w), 1);
});

test('deux bouts à 1 cm l’un de l’autre se rejoignent et ferment la pièce', () => {
  const w = rectangle(4, 3);
  w[0].b = { x: 4.01, y: 0.01 };
  M.commit();
  assert.equal(pieces().length, 1);
});

test('une gaine maçonnée au milieu d’une pièce se retire de sa surface', () => {
  rectangle(6, 6);
  rectangle(1, 1, 2.5, 2.5);
  M.commit();
  // dehors : 5,8² moins l'emprise de 1,2² ; dedans : 0,8²
  assert.equal(pieces().length, 2);
  presque(M.roomAt({ x: 3, y: 3 }).area, 0.64);
  presque(M.roomAt({ x: 1, y: 1 }).area, 32.2);
});

test('un muret isolé retire son emprise', () => {
  rectangle(6, 6);
  M.addWall({ x: 2, y: 3 }, { x: 4, y: 3 }, { t: 0.2 });
  M.commit();
  presque(pieces()[0].area, 5.8 * 5.8 - 2 * 0.2);
});

test('un îlot appartient à la plus petite pièce qui le contient', () => {
  rectangle(10, 10);
  rectangle(6, 6, 2, 2);
  M.addWall({ x: 4, y: 5 }, { x: 6, y: 5 }, { t: 0.2 });
  M.commit();
  presque(M.roomAt({ x: 3, y: 3 }).area, 5.8 * 5.8 - 0.4);
  presque(M.roomAt({ x: 1, y: 1 }).area, 9.8 * 9.8 - 6.2 * 6.2);
});

test('des murs plus épais que la pièce ne donnent pas de surface négative', () => {
  rectangle(0.6, 0.6, 0, 0, { t: 0.7 });
  M.commit();
  assert.equal(pieces().length, 1);
  assert.ok(pieces()[0].area > 0);
});

test('une trémie d’escalier n’est pas du plancher', () => {
  rectangle(4, 3);
  const t = M.addFurniture('tremie', 2, 1.5, { w: 1, d: 2 });
  M.commit();
  presque(pieces()[0].area, 10.64 - 2);
  // en L, seul le L est retiré
  t.opt = { forme: 'L', larg: 0.4 };
  M.commit();
  presque(pieces()[0].area, 10.64 - (0.4 * 2 + 0.6 * 0.4));
});

test('une trémie qui dépasse de la pièce n’en retire que la partie dedans', () => {
  rectangle(4, 3);
  M.addFurniture('tremie', 0.6, 1.5, { w: 1.4, d: 1 }); // de x = -0,1 à 1,3 ; la pièce commence à 0,1
  M.addFurniture('tremie', 1.1, 1.5, { w: 1, d: 1 }); // recouvre la première : de 0,6 à 1,6
  M.commit();
  presque(pieces()[0].area, 10.64 - 1.5);
});

// ------------------------------------------------------------------ loi Carrez
test('loi Carrez : pas de sol compté sous 1,80 m de pente', () => {
  rectangle(4.2, 4.2);
  // mur bas de 1,20 m, puis 1,30 m de montée sur 1,72 m : 1,80 m atteint à 0,7938 m du mur
  const f = M.addFurniture('rampant', 2.1, 0.1 + 0.86, { w: 4 });
  M.commit();
  const [r] = pieces();
  presque(r.area, 16);
  presque(r.carrez, 16 - 4 * ((0.6 / 1.3) * 1.72));
  // la même pente contre le mur d'en face, tournée ; elle dépasse dans le mur sans rien changer
  Object.assign(f, { y: 4.1 - 0.86, rot: 180, w: 5 });
  M.commit();
  presque(pieces()[0].carrez, 16 - 4 * ((0.6 / 1.3) * 1.72));
  // toute la pente sous 1,80 m, puis toute au-dessus
  Object.assign(f, { w: 4, elev: 0.3 });
  M.commit();
  presque(pieces()[0].carrez, 16 - 4 * 1.72);
  f.elev = 1.8;
  M.commit();
  presque(pieces()[0].carrez, 16);
});

test('loi Carrez : les marches se déduisent, pas le sol dégagé sous le haut de l’escalier', () => {
  rectangle(4.2, 5.2);
  M.addFurniture('stairs', 2, 2.6, { w: 1, d: 3, h: 2.7, opt: { marches: 15 } });
  M.commit();
  // 15 marches de 18 cm : le dessous des 10 premières est à moins de 1,80 m, soit 10 × 20 cm
  presque(pieces()[0].area, 20);
  presque(pieces()[0].carrez, 18);
});

test('loi Carrez : une trémie et une pente qui se recouvrent ne se retirent qu’une fois', () => {
  rectangle(4.2, 4.2);
  M.addFurniture('rampant', 2.1, 1.1, { w: 4, d: 2, h: 1.2, elev: 1.2 }); // 1,80 m atteint à 1 m du mur
  M.addFurniture('tremie', 2.1, 1.1, { w: 1, d: 2 });
  M.commit();
  presque(pieces()[0].area, 14);
  presque(pieces()[0].carrez, 16 - 4 - 1);
});

test('loi Carrez : une gaine sous la pente ne se retire qu’une fois', () => {
  rectangle(6, 6);
  rectangle(1, 1, 2.5, 0.5); // emprise de 1,2 m, de y = 0,4 à 1,6
  M.addFurniture('rampant', 3, 1.1, { w: 5.8, d: 2, h: 1.2, elev: 1.2 }); // 1,80 m atteint à y = 1,1
  M.commit();
  const r = M.roomAt({ x: 1, y: 4 });
  presque(r.area, 5.8 * 5.8 - 1.44);
  presque(r.carrez, 5.8 * 4.8 - 1.2 * 0.5);
});

test('loi Carrez : rien sous un plafond trop bas, ni sur un balcon', () => {
  rectangle(4, 3, 0, 0, { h: 1.7 });
  rectangle(4, 3, 10, 0);
  rectangle(4, 3, 20, 0);
  M.commit();
  M.ensureSeed(M.roomAt({ x: 22, y: 1 })).ext = true;
  M.commit();
  presque(M.totalArea(), 2 * 10.64);
  presque(M.totalCarrez(), 10.64);
  presque(M.totalCarrez(0), 10.64);
});

test('un balcon ne compte pas dans la surface totale', () => {
  rectangle(4, 3);
  M.addWall({ x: 2, y: 0 }, { x: 2, y: 3 }, { t: 0.2 });
  M.commit();
  M.ensureSeed(M.roomAt({ x: 1, y: 1 })).ext = true;
  M.commit();
  presque(M.totalArea(), 5.04);
  presque(M.totalArea(0), 5.04);
});

// ------------------------------------------------------------------ murs nettoyés
test('un mur de moins de 2 cm disparaît avec ses ouvertures', () => {
  const w = M.addWall({ x: 0, y: 0 }, { x: 0.01, y: 0 });
  M.addOpening(w, 'door', 0);
  M.commit();
  assert.equal(M.walls.length + M.openings.length, 0);
});

test('un mur tracé deux fois n’en fait qu’un, et ses ouvertures ne bougent pas', () => {
  M.addWall({ x: 0, y: 0 }, { x: 5, y: 0 });
  const envers = M.addWall({ x: 5, y: 0 }, { x: 0, y: 0 }), meme = M.addWall({ x: 0, y: 0 }, { x: 5, y: 0 });
  const o = M.addOpening(envers, 'door', 1.5), o2 = M.addOpening(meme, 'window', 1.2);
  M.commit();
  assert.equal(M.walls.length, 1);
  presque(position(o).x, 3.5);
  presque(position(o2).x, 1.2);
});

test('une ouverture dont le mur n’existe plus est retirée', () => {
  M.addOpening({ id: 'absent' }, 'door', 1);
  M.commit();
  assert.equal(M.openings.length, 0);
});

test('couper un mur ne déplace pas ses ouvertures', () => {
  const [haut] = rectangle(6, 3);
  const g = M.addOpening(haut, 'door', 1.2), d = M.addOpening(haut, 'window', 4.7);
  M.addWall({ x: 3, y: 0 }, { x: 3, y: 3 }, { t: 0.2 });
  M.commit();
  assert.notEqual(g.wall, d.wall);
  presque(position(g).x, 1.2);
  presque(position(d).x, 4.7);
});

test('une ouverture reste dans son mur : elle se décale, puis se réduit', () => {
  const [haut] = rectangle(4, 3);
  const o = M.addOpening(haut, 'door', 0.1);
  M.commit();
  presque(o.pos, M.openingRange(haut, o.w).min);
  assert.ok(o.pos - o.w / 2 >= 0.1, 'elle ne mord pas sur le mur de gauche');
  o.w = 9;
  M.touch(); // pendant un glisser, la largeur choisie n'est pas perdue : l'ouverture se centre
  assert.equal(o.w, 9);
  presque(o.pos, 2);
  M.commit();
  assert.ok(o.w <= 3.8);
  o.h = 9;
  o.sill = 9;
  M.commit();
  assert.ok(o.sill + o.h <= haut.h);
});

test('une ouverture perdue par son mur pendant un glisser est laissée de côté', () => {
  const o = M.addOpening({ id: 'absent' }, 'door', 1);
  M.touch();
  assert.equal(o.pos, 1);
});

test('un mur sans longueur n’a pas de place pour une ouverture', () => {
  const w = M.addWall({ x: 0, y: 0 }, { x: 0, y: 0 });
  M.touch();
  presque(M.openingRange(w, 0.5).avail, -0.04);
});

// ------------------------------------------------------------------ longueurs saisies
test('une cote intérieure tapée à 339 cm donne bien 339 cm dedans, et la pièce reste d’équerre', () => {
  rectangle(4, 3);
  M.commit();
  M.setRunLength(pieces()[0].runs.find((r) => Math.abs(r.dir.x) > 0.9), 3.39);
  M.commit();
  assert.deepEqual(cotes(pieces()[0]).sort(), [2.8, 2.8, 3.39, 3.39]);
  presque(pieces()[0].area, 3.39 * 2.8);
  for (const w of M.walls) presque(M.wallSkew(w), 0);
});

test('le bout de droite bouge, sauf si l’on choisit l’autre', () => {
  for (const autre of [false, true]) {
    neuf();
    rectangle(4, 3);
    M.commit();
    for (const sens of [1, -1]) {
      const run = pieces()[0].runs.find((r) => r.dir.x * sens > 0.9);
      M.setRunLength(run, run.len + 0.5, autre);
      M.commit();
    }
    const b = U.bbox(M.walls.flatMap((w) => [w.a, w.b]));
    presque(b.x0, autre ? -1 : 0);
    presque(b.x1, autre ? 4 : 5);
  }
});

test('la longueur d’axe d’un mur, dans les deux sens de tracé', () => {
  for (const [a, b] of [[0, 3], [3, 0]]) {
    neuf();
    const w = M.addWall({ x: a, y: 0 }, { x: b, y: 0 });
    M.setWallLength(w, 4);
    presque(Math.max(w.a.x, w.b.x), 4);
    presque(Math.min(w.a.x, w.b.x), 0);
    M.setWallLength(w, 5, true);
    presque(Math.min(w.a.x, w.b.x), -1);
  }
});

test('retaper la même longueur ne change rien', () => {
  rectangle(4, 3);
  M.commit();
  const avant = JSON.stringify(M.walls);
  M.setWallLength(M.walls[0], 4.0001);
  M.setRunLength(pieces()[0].runs[0], pieces()[0].runs[0].len);
  assert.equal(JSON.stringify(M.walls), avant);
});

test('élargir une pièce emporte sa cloison sans ouvrir l’autre pièce', () => {
  rectangle(4, 3);
  M.addWall({ x: 2, y: 0 }, { x: 2, y: 3 }, { t: 0.2 });
  M.commit();
  M.setRunLength(M.roomAt({ x: 1, y: 1 }).runs.find((r) => Math.abs(r.dir.x) > 0.9), 2.3);
  M.commit();
  presque(M.roomAt({ x: 1, y: 1 }).area, 2.3 * 2.8);
  presque(M.roomAt({ x: 3.5, y: 1 }).area, 1.3 * 2.8);
});

test('redresser un mur, horizontal ou vertical, par un bout ou par l’autre', () => {
  const h = M.addWall({ x: 0, y: 0 }, { x: 4, y: 0.1 });
  presque(M.wallSkew(h), 0.1);
  M.squareWall(h);
  assert.deepEqual([h.a.y, h.b.y], [0, 0]);
  const v = M.addWall({ x: 8, y: 0 }, { x: 8.2, y: 3 });
  M.squareWall(v, true);
  assert.deepEqual([v.a.x, v.b.x], [8.2, 8.2]);
});

test('la cote d’une face de mur, et rien du côté extérieur', () => {
  rectangle(4, 3);
  M.commit();
  const w = M.walls[0], dedans = M.wallSideRoom(w.id, 'L') ? 'L' : 'R', dehors = dedans === 'L' ? 'R' : 'L';
  presque(M.wallRun(w.id, dedans).len, 3.8);
  assert.equal(M.wallRun(w.id, dehors), null);
  assert.equal(M.wallRun('absent', 'L'), null);
});

// ------------------------------------------------------------------ requêtes et couleurs
test('le mur le plus proche, dans la limite donnée', () => {
  const [haut] = rectangle(4, 3);
  assert.equal(M.nearestWall({ x: 2, y: 0.3 }, 0.6), haut);
  assert.equal(M.nearestWall({ x: 2, y: 1.5 }, 0.6), null);
  assert.equal(M.addOpeningAt({ x: 2, y: 1.5 }, 'door'), null);
  presque(M.addOpeningAt({ x: 1.5, y: 0.2 }, 'door').pos, 1.5);
});

test('la file de murs alignés suit les jonctions sans tourner aux angles', () => {
  rectangle(4, 3);
  M.addWall({ x: 2, y: 0 }, { x: 2, y: 3 });
  M.commit();
  const cles = M.chainKeys(M.walls.find((w) => w.a.y === 0 && w.b.y === 0));
  assert.equal(cles.size, 3);
  assert.equal(M.endpointsAt(cles).length, 7);
});

test('peindre une pièce ne peint que ses faces', () => {
  rectangle(4, 3);
  M.commit();
  M.paintRoom(pieces()[0], '#123456');
  for (const w of M.walls) assert.equal([w.colorL, w.colorR].filter((c) => c === '#123456').length, 1);
  M.paintRoom({ edges: [{ wall: 'absent', side: 'L' }] }, '#000000');
});

test('le nom et le sol d’une pièce la suivent quand elle change de taille', () => {
  rectangle(4, 3);
  M.commit();
  assert.equal(M.roomStyle(pieces()[0]), M.DEFAULT_ROOM);
  assert.equal(M.roomStyle(null), M.DEFAULT_ROOM);
  const s = M.ensureSeed(pieces()[0]);
  s.name = 'Séjour';
  assert.equal(M.ensureSeed(pieces()[0]), s);
  M.commit();
  M.setRunLength(pieces()[0].runs[0], 9);
  M.commit();
  assert.equal(M.roomStyle(pieces()[0]).name, 'Séjour');
  M.sel = { kind: 'room', x: 1, y: 1 };
  assert.equal(M.selRoom(), pieces()[0]);
  M.sel = null;
  assert.equal(M.selRoom(), null);
});

// ------------------------------------------------------------------ meubles
test('les coins d’un meuble tourné d’un quart de tour', () => {
  const f = { x: 5, y: 5, w: 2, d: 1, rot: 90 }, b = U.bbox(M.furnCorners(f));
  presque(b.w, 1);
  presque(b.h, 2);
  const c = U.bbox(M.furnCorners(f, 0, 0, 0));
  presque(c.x0, -1);
  presque(c.y0, -0.5);
});

test('un meuble approché d’un angle se plaque contre les deux murs', () => {
  rectangle(4, 3);
  M.commit();
  const f = M.addFurniture('box', 0, 0, { w: 1, d: 0.5 });
  const r = M.snapFurniture(f, 0.65, 0.4);
  presque(r.x, 0.6); // face du mur à 10 cm, demi-largeur de 50 cm
  presque(r.y, 0.35); // face du mur à 10 cm, demi-profondeur de 25 cm
  assert.deepEqual(M.snapFurniture(f, 0.653, 0.4, { free: true }), { x: 0.653, y: 0.4, rot: null });
});

test('au milieu de la pièce, un meuble suit la grille, ou rien si elle est coupée', () => {
  rectangle(4, 3);
  M.commit();
  const f = M.addFurniture('box', 0, 0, { w: 0.4, d: 0.4 });
  presque(M.snapFurniture(f, 1.98, 1.52).x, 2);
  M.state.settings.snap = false;
  presque(M.snapFurniture(f, 1.98, 1.52).x, 1.98, '', 1e-9);
});

test('un objet mural se tourne dos au mur, des quatre côtés', () => {
  rectangle(4, 3);
  M.commit();
  const f = M.addFurniture('khigh', 2, 1.5, { w: 0.9, d: 0.5 });
  const e = 0.1 + f.d / 2 + 0.02;
  const vu = [[2, e], [4 - e, 1.5], [2, 3 - e], [e, 1.5]].map(([x, y]) => {
    const r = M.snapFurniture(f, x, y);
    // le milieu de son dos (côté −y du meuble) touche la face du mur
    const dos = U.add(r, U.rot({ x: 0, y: -f.d / 2 }, U.rad(r.rot)));
    presque(Math.min(dos.x, dos.y, 4 - dos.x, 3 - dos.y), 0.1);
    return ((r.rot % 360) + 360) % 360;
  });
  assert.deepEqual([...vu].sort((a, b) => a - b), [0, 90, 180, 270]);
  assert.equal(M.snapFurniture(f, 2, 1.5).rot, null, 'loin des murs, il garde son sens');
});

test('ajouter un meuble : dimensions du modèle, modèle inconnu, escalier à la hauteur du niveau', () => {
  const d = C.get('box'), f = M.addFurniture('box', 1.23456, 2);
  assert.deepEqual([f.x, f.w, f.d, f.h], [1.235, d.w, d.d, d.h]);
  assert.equal(M.addFurniture('inconnu', 0, 0), null);
  presque(M.addFurniture('stairs', 0, 0).h, 2.7);
  assert.equal(M.addFurniture('stairs', 0, 0, { h: 2 }).h, 2);
});

// ------------------------------------------------------------------ mise à l'échelle
test('doubler l’échelle agrandit les murs et l’escalier, pas les meubles ni les portes', () => {
  const [haut] = rectangle(4, 3);
  const meuble = C.list().find((d) => !d.arch && !d.wall && !d.custom).id;
  const o = M.addOpening(haut, 'door', 2), f = M.addFurniture(meuble, 1, 1, { w: 1, d: 1 }), e = M.addFurniture('stairs', 2, 2, { w: 1, d: 2 });
  M.addFurniture(meuble, 3, 1).type = 'disparu';
  M.commit();
  M.ensureSeed(pieces()[0]).name = 'Séjour';
  M.bgs[M.level.id] = { src: '', x: 1, y: 2, mpp: 0.01 };
  assert.equal(M.rescale(2), true);
  presque(pieces()[0].area, 7.8 * 5.8);
  assert.equal(pieces()[0].seed.name, 'Séjour');
  presque(o.pos, 4);
  presque(o.w, 0.87);
  assert.deepEqual([f.x, f.w], [2, 1]);
  assert.deepEqual([e.x, e.w, e.d], [4, 2, 4]);
  assert.deepEqual(M.bg, { src: '', x: 2, y: 4, mpp: 0.02 });
  for (const k of [0, -1, NaN, Infinity, 1]) assert.equal(M.rescale(k), false);
});

// ------------------------------------------------------------------ murs en biais
test('une pièce triangulaire : chaque face est décalée de la demi-épaisseur', () => {
  contour([[0, 0], [4, 0], [0, 3]]);
  M.commit();
  // triangle 3-4-5 : cercle inscrit de 1 m, ramené à 0,9 m par des murs de 20 cm
  presque(pieces()[0].area, 6 * 0.9 * 0.9);
  assert.deepEqual(cotes(pieces()[0]).sort(), [2.7, 3.6, 4.5]);
  assert.ok(M.roomAt({ x: 1, y: 1 }));
  assert.equal(M.roomAt({ x: 3, y: 2 }), null, 'de l’autre côté du mur en biais');
  assert.equal(M.roomAt({ x: 3, y: 0.5 }), pieces()[0]);
});

test('l’emprise d’un mur en biais sans raccord est un rectangle', () => {
  const w = M.addWall({ x: 1, y: 1 }, { x: 4, y: 5 }, { t: 0.2 });
  M.commit();
  const p = M.derived.joints.get(w.id).poly;
  assert.equal(p.length, 4);
  presque(Math.abs(U.area(p)), 5 * 0.2);
  for (const c of p) presque(U.projSeg(c, w.a, w.b).d, 0.1);
});

test('des murs presque dans le prolongement l’un de l’autre ne font pas de pointe', () => {
  M.addWall({ x: 0, y: 0 }, { x: 2, y: 0 }, { t: 0.2 });
  M.addWall({ x: 2, y: 0 }, { x: 0, y: 0.1 }, { t: 0.2 });
  M.commit();
  for (const j of M.derived.joints.values()) for (const c of j.poly) assert.ok(c.x <= 2.2, 'pointe à ' + c.x);
});

test('les coins d’un meuble tourné de 30°', () => {
  const [a, , c] = M.furnCorners({ x: 0, y: 0, w: 2, d: 1, rot: 30 });
  // (−1 ; −0,5) tourné de 30° : −cos30 + 0,25 et −0,5 − 0,5·cos30
  presque(a.x, -0.616);
  presque(a.y, -0.933);
  presque(c.x, 0.616);
  presque(c.y, 0.933);
});

test('un objet mural se plaque à plat contre un mur en biais', () => {
  const w = M.addWall({ x: 0, y: 0 }, { x: 4, y: 4 }, { t: 0.2 });
  M.commit();
  M.state.settings.snap = false;
  const f = M.addFurniture('khigh', 0, 0, { w: 0.9, d: 0.5 });
  for (const cote of [1, -1]) {
    const loin = (0.1 + f.d / 2 + 0.05) * cote * Math.SQRT1_2;
    const r = M.snapFurniture(f, 2 - loin, 2 + loin);
    for (const x of [-f.w / 2, f.w / 2]) presque(U.projSeg(U.add(r, U.rot({ x, y: -f.d / 2 }, U.rad(r.rot))), w.a, w.b).d, 0.1);
  }
});

test('un mur n’attire rien au-delà de ses bouts', () => {
  M.addWall({ x: 2, y: 0 }, { x: 4, y: 0 }, { t: 0.2 });
  M.commit();
  M.state.settings.snap = false;
  const f = M.addFurniture('box', 0, 0, { w: 0.4, d: 0.4 }), m = M.addFurniture('khigh', 0, 0, { w: 0.9, d: 0.5 });
  for (const x of [0.5, 5.5]) {
    presque(M.snapFurniture(f, x, 0.35).y, 0.35, '', 1e-9);
    assert.equal(M.snapFurniture(m, x, 0.35).rot, null);
  }
  presque(M.snapFurniture(f, 3, 0.35).y, 0.3);
});

test('une ouverture : encadrement pour la porte seule, porte par défaut, allège plafonnée', () => {
  const [haut] = rectangle(4, 3);
  assert.equal(M.addOpening(haut, 'door', 1).frame, 0.02);
  assert.equal('frame' in M.addOpening(haut, 'window', 1), false);
  const o = M.addOpening(haut, 'inconnue', 2, { sill: 9 });
  assert.equal(o.w, M.OPENINGS.door.w);
  M.commit();
  presque(o.sill, 2.1); // 40 cm au moins sous le haut d'un mur de 2,50 m
});

// ------------------------------------------------------------------ mêmes règles dans l'autre sens
test('une cote verticale tapée au clavier, et un mur en biais allongé dans son axe', () => {
  rectangle(4, 3);
  M.commit();
  M.setRunLength(pieces()[0].runs.find((r) => Math.abs(r.dir.y) > 0.9), 2.45);
  M.commit();
  assert.deepEqual(cotes(pieces()[0]).sort(), [2.45, 2.45, 3.8, 3.8]);
  neuf();
  const w = M.addWall({ x: 1, y: 1 }, { x: 4, y: 5 });
  M.setWallLength(w, 10);
  presque(w.b.x, 7);
  presque(w.b.y, 9);
});

test('une ouverture poussée contre le bout droit s’arrête au mur suivant', () => {
  const [haut] = rectangle(4, 3);
  const o = M.addOpening(haut, 'door', 3.9);
  M.commit();
  presque(o.pos + o.w / 2, 3.88); // face du mur de droite à 3,90 m, moins 2 cm
});

test('des murs en biais se croisent au bon endroit', () => {
  M.addWall({ x: 0, y: 0 }, { x: 4, y: 2 });
  M.addWall({ x: 0, y: 2 }, { x: 4, y: 0 });
  M.commit();
  assert.equal(M.walls.length, 4);
  assert.equal(M.walls.flatMap((w) => [w.a, w.b]).filter((p) => Math.hypot(p.x - 2, p.y - 1) < 0.002).length, 4);
});

test('entre deux murs proches, le meuble va au plus près', () => {
  M.addWall({ x: 0, y: 0 }, { x: 4, y: 0 }, { t: 0.2 });
  M.addWall({ x: 0, y: 0.75 }, { x: 4, y: 0.75 }, { t: 0.2 });
  M.commit();
  M.state.settings.snap = false;
  const f = M.addFurniture('box', 0, 0, { w: 0.5, d: 0.4 });
  presque(M.snapFurniture(f, 2, 0.32).y, 0.3);
  presque(M.snapFurniture(f, 2, 0.43).y, 0.45);
});

test('l’ordre de tracé ne change pas la pièce à laquelle un îlot appartient', () => {
  rectangle(6, 6, 2, 2);
  rectangle(10, 10);
  M.addWall({ x: 4, y: 5 }, { x: 6, y: 5 }, { t: 0.2 });
  M.commit();
  presque(M.roomAt({ x: 3, y: 3 }).area, 5.8 * 5.8 - 0.4);
});

// ------------------------------------------------------------------ murs ouverts et nœuds
// un U ouvert vers le bas du plan : deux branches de 3 m d'axe, un fond de 4 m, murs de 20 cm
function enU() {
  const mur = (a, b) => M.addWall({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, { t: 0.2 });
  const g = mur([0, 0], [0, 3]), f = mur([0, 3], [4, 3]), d = mur([4, 3], [4, 0]);
  M.commit();
  return { g, f, d };
}

test('un mur ouvert se mesure de face à face, comme au mètre ruban', () => {
  const { g, f } = enU();
  presque(M.faceRun(f.id, 'R').len, 3.8);
  presque(M.faceRun(f.id, 'L').len, 4.2);
  presque(M.faceRun(g.id, 'R').len, 2.9);
  presque(M.faceRun(g.id, 'L').len, 3.1);
  assert.equal(M.faceRun('inconnu', 'L'), null);
});

test('changer la cote intérieure d’un U déplace une branche', () => {
  const { f, d } = enU();
  M.setRunLength(M.faceRun(f.id, 'R'), 3.5);
  M.commit();
  presque(M.faceRun(f.id, 'R').len, 3.5);
  presque(d.a.x, 3.7);
  presque(d.b.x, 3.7);
});

test('un nœud coupe le mur en deux, la cote reste celle de tout le fond', () => {
  const { f } = enU();
  const o = M.addOpening(f, 'door', 3);
  assert.equal(M.splitWall(f, { x: 0.03, y: 3 }), null);
  const n = M.splitWall(f, { x: 2, y: 3.4 });
  M.commit();
  assert.deepEqual([f.b, n.a, n.b], [{ x: 2, y: 3 }, { x: 2, y: 3 }, { x: 4, y: 3 }]);
  assert.equal(o.wall, n.id);
  presque(o.pos, 1);
  for (const id of [f.id, n.id]) {
    presque(M.faceRun(id, 'R').len, 3.8);
    assert.equal(M.faceRun(id, 'R').wallIds.length, 2);
  }
  // une moitié retournée compte aussi
  [n.a, n.b] = [n.b, n.a];
  M.commit();
  presque(M.faceRun(f.id, 'R').len, 3.8);
  presque(M.faceRun(n.id, 'L').len, 3.8);
});

test('retirer un nœud recolle les deux murs, ouvertures comprises', () => {
  const { f } = enU();
  const n = M.splitWall(f, { x: 2, y: 3 }), o = M.addOpening(n, 'door', 1, { hinge: 'a', swing: 1 });
  M.commit();
  M.sel = { kind: 'wall', id: n.id };
  assert.equal(M.joinAt({ x: 2, y: 3 }), f);
  M.commit();
  assert.equal(M.walls.length, 3);
  assert.deepEqual([f.a, f.b], [{ x: 0, y: 3 }, { x: 4, y: 3 }]);
  assert.deepEqual([o.wall, o.pos], [f.id, 3]);
  assert.deepEqual(M.sel, { kind: 'wall', id: f.id });
  presque(M.faceRun(f.id, 'R').len, 3.8);
});

test('retirer un nœud entre deux murs tracés dans des sens opposés', () => {
  const mur = (a, b, o) => M.addWall({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, Object.assign({ t: 0.2 }, o));
  // les deux partent du nœud
  const g = mur([2, 0], [0, 0], { colorL: '#111111', colorR: '#222222', zonesL: [{ f: 'bas', c: '#333333', h: 1 }] });
  mur([2, 0], [5, 0]);
  const o = M.addOpening(g, 'door', 0.5, { hinge: 'a', swing: 1 });
  M.commit();
  const w = M.joinAt({ x: 2, y: 0 });
  M.commit();
  assert.equal(w, g);
  assert.deepEqual([w.a, w.b], [{ x: 0, y: 0 }, { x: 5, y: 0 }]);
  assert.deepEqual([w.colorL, w.colorR, w.zonesL, w.zonesR], ['#222222', '#111111', undefined, [{ f: 'bas', c: '#333333', h: 1 }]]);
  assert.deepEqual([o.pos, o.hinge, o.swing], [1.5, 'b', -1]);
  // les deux arrivent au nœud
  const h = mur([0, 4], [2, 4]), k = mur([5, 4], [2, 4]), p = M.addOpening(k, 'window', 1);
  M.commit();
  M.joinAt({ x: 2, y: 4 });
  M.commit();
  assert.deepEqual([h.a, h.b, M.walls.includes(k)], [{ x: 0, y: 4 }, { x: 5, y: 4 }, false]);
  assert.deepEqual([p.wall, p.pos, p.hinge, p.swing], [h.id, 4, 'b', -1]);
  // le second porte le bout « b » au nœud : il passe devant
  const q = mur([2, 8], [5, 8]), r = mur([0, 8], [2, 8]);
  M.commit();
  assert.equal(M.joinAt({ x: 2, y: 8 }), r);
  assert.equal(M.walls.includes(q), false);
});

test('un nœud ne se retire qu’entre deux murs alignés et pareils', () => {
  const mur = (a, b, o) => M.addWall({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, Object.assign({ t: 0.2 }, o));
  mur([0, 0], [2, 0]);
  mur([2, 0], [2, 2]); // en équerre
  mur([0, 4], [2, 4]);
  mur([2, 4], [4, 4], { t: 0.1 }); // plus fin
  mur([0, 6], [2, 6]);
  mur([2, 6], [4, 6], { h: 1 }); // plus bas
  mur([0, 8], [2, 8]);
  mur([2, 8], [4, 8]);
  mur([2, 8], [2, 9]); // trois murs
  mur([6, 0], [9, 0]);
  mur([7, 0], [7, 1]); // un bout seul sur un mur : en T
  M.commit();
  for (const p of [[2, 0], [2, 4], [2, 6], [2, 8], [7, 0], [0, 0]]) assert.equal(M.joinAt({ x: p[0], y: p[1] }), null, p.join());
});

test('un bout libre recule, un bout relié ne bouge pas', () => {
  const g = M.addWall({ x: 0, y: 0 }, { x: 0, y: 3 }, { t: 0.2 }), f = M.addWall({ x: 0, y: 3 }, { x: 4, y: 3 }, { t: 0.2 });
  const o = M.addOpening(g, 'window', 1);
  M.commit();
  assert.equal(M.trimFreeEnd({ x: 0, y: 3 }, 0.1), false);
  assert.equal(M.trimFreeEnd({ x: 2, y: 3 }, 0.1), false); // au milieu d'un mur
  assert.equal(M.trimFreeEnd({ x: 9, y: 9 }, 0.1), false);
  assert.equal(M.trimFreeEnd({ x: 0, y: 0 }, 0.1), true);
  assert.equal(M.trimFreeEnd({ x: 4, y: 3 }, 0.1), true);
  assert.deepEqual([g.a, f.b, o.pos], [{ x: 0, y: 0.1 }, { x: 3.9, y: 3 }, 0.9]);
});
